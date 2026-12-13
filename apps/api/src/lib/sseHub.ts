import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { verifyAccessToken } from './auth.ts';

interface SseClient {
  id: string;
  channel: string;
  reply: FastifyReply;
}

interface BufferedEvent {
  id: number;
  event: string;
  data: unknown;
}

class SseHub {
  private clients = new Map<string, SseClient>();
  private eventSeq = 1;
  private recentByChannel = new Map<string, BufferedEvent[]>();
  private heartbeatTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.heartbeatTimer = setInterval(() => {
      for (const client of this.clients.values()) {
        try {
          client.reply.raw.write(': heartbeat\n\n');
        } catch {
          this.clients.delete(client.id);
        }
      }
    }, 15000);
    this.heartbeatTimer.unref?.();
  }

  subscribe(channel: string, request: FastifyRequest, reply: FastifyReply) {
    reply.hijack();
    reply.raw.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': request.headers.origin || '*',
      'Access-Control-Allow-Credentials': 'true',
    });

    const clientId = `${channel}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.clients.set(clientId, { id: clientId, channel, reply });

    reply.raw.write(`retry: 3000\n`);
    reply.raw.write(`event: connected\ndata: ${JSON.stringify({ channel, ts: new Date().toISOString() })}\n\n`);

    const lastEventIdRaw = request.headers['last-event-id'];
    const lastId = lastEventIdRaw ? Number(lastEventIdRaw) : 0;
    if (Number.isFinite(lastId) && lastId > 0) {
      const missed = (this.recentByChannel.get(channel) || []).filter(e => e.id > lastId);
      for (const ev of missed) {
        reply.raw.write(`id: ${ev.id}\nevent: ${ev.event}\ndata: ${JSON.stringify(ev.data)}\n\n`);
      }
    }

    request.raw.on('close', () => {
      this.clients.delete(clientId);
    });
  }

  publish(channel: string, event: string, data: unknown) {
    const id = this.eventSeq++;
    const list = this.recentByChannel.get(channel) || [];
    list.push({ id, event, data });
    if (list.length > 50) list.shift();
    this.recentByChannel.set(channel, list);

    const payload = `id: ${id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients.values()) {
      if (client.channel === channel) {
        try {
          client.reply.raw.write(payload);
        } catch {
          this.clients.delete(client.id);
        }
      }
    }
  }

  closeAll() {
    for (const client of this.clients.values()) {
      try {
        client.reply.raw.end();
      } catch {
        // ignore
      }
    }
    this.clients.clear();
  }
}

export const sseHub = new SseHub();

export async function registerSseRoutes(app: FastifyInstance) {
  app.addHook('onClose', async () => {
    sseHub.closeAll();
  });
  app.get('/events/patient/:requestId', async (request, reply) => {
    const { requestId } = request.params as { requestId: string };
    const query = request.query as { token?: string };
    const authHeader = request.headers.authorization;
    const rawToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : query?.token;
    if (!rawToken) {
      return reply.status(401).send({ error: 'UNAUTHORIZED', message: 'Token required for patient SSE' });
    }
    try {
      verifyAccessToken(rawToken);
    } catch {
      return reply.status(401).send({ error: 'INVALID_TOKEN', message: 'Invalid token' });
    }
    sseHub.subscribe(`patient:${requestId}`, request, reply);
  });

  app.get('/events/pharmacy/:pharmacyId', async (request, reply) => {
    const { pharmacyId } = request.params as { pharmacyId: string };
    const query = request.query as { token?: string };
    const authHeader = request.headers.authorization;
    const rawToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : query?.token;
    if (!rawToken) {
      return reply.status(401).send({ error: 'UNAUTHORIZED', message: 'Token required for pharmacy SSE' });
    }
    try {
      const user = verifyAccessToken(rawToken);
      if (
        user.role !== 'super_admin' &&
        user.role !== 'super_staff' &&
        !user.pharmacyIds.includes(pharmacyId)
      ) {
        return reply.status(403).send({ error: 'TENANT_ISOLATION_DENIED', message: 'Forbidden pharmacy stream' });
      }
    } catch {
      return reply.status(401).send({ error: 'INVALID_TOKEN', message: 'Invalid token' });
    }
    sseHub.subscribe(`pharmacy:${pharmacyId}`, request, reply);
  });

  app.get('/events/saas', async (request, reply) => {
    sseHub.subscribe('saas:global', request, reply);
  });
}
