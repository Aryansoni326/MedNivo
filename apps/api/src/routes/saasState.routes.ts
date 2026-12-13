import type { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma.ts';
import { sseHub } from '../lib/sseHub.ts';

const SAAS_STATE_KEY = 'mednivo_unified_saas_db_v2';

export async function registerSaasStateRoutes(app: FastifyInstance) {
  app.get('/api/saas-state', async (_request, reply) => {
    const record = await prisma.platformState.findUnique({
      where: { key: SAAS_STATE_KEY },
    });
    if (!record) {
      return reply.status(200).send({ empty: true });
    }
    return reply.status(200).send(record.value);
  });

  app.post('/api/saas-state', async (request, reply) => {
    const body = request.body;
    if (!body || typeof body !== 'object') {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'JSON object state required' });
    }
    const existing = await prisma.platformState.findUnique({
      where: { key: SAAS_STATE_KEY },
    });
    const incoming = body as Record<string, any>;
    const current = (existing?.value as Record<string, any> | undefined) || null;
    if (current?.updatedAt && incoming.updatedAt && String(current.updatedAt) > String(incoming.updatedAt)) {
      return reply.status(200).send({ ok: true, state: current });
    }

    await prisma.platformState.upsert({
      where: { key: SAAS_STATE_KEY },
      update: { value: incoming },
      create: { key: SAAS_STATE_KEY, value: incoming },
    });

    sseHub.publish('saas:global', 'saas_state_updated', {
      updatedAt: incoming.updatedAt || new Date().toISOString(),
    });
    return reply.status(200).send({ ok: true });
  });
}
