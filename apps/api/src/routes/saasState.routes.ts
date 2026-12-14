import type { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma.ts';
import { sseHub } from '../lib/sseHub.ts';

const SAAS_STATE_KEY = 'mednivo_unified_saas_db_v2';

function mergeById(primary: any[] = [], secondary: any[] = []): any[] {
  const map = new Map<string, any>();
  for (const item of primary) {
    if (item && typeof item === 'object' && item.id) map.set(String(item.id), item);
  }
  for (const item of secondary) {
    if (item && typeof item === 'object' && item.id && !map.has(String(item.id))) {
      map.set(String(item.id), item);
    }
  }
  return Array.from(map.values());
}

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

    let merged = incoming;
    if (current && Array.isArray(current.tenants)) {
      const incomingNewer = !current.updatedAt || !incoming.updatedAt || String(incoming.updatedAt) >= String(current.updatedAt);
      const primary = incomingNewer ? incoming : current;
      const secondary = incomingNewer ? current : incoming;
      merged = {
        ...primary,
        customProducts: mergeById(primary.customProducts, secondary.customProducts),
        missions: mergeById(primary.missions, secondary.missions),
        reservations: mergeById(primary.reservations, secondary.reservations),
        multiOrders: mergeById(primary.multiOrders, secondary.multiOrders),
        customerRequests: mergeById(primary.customerRequests, secondary.customerRequests),
        draftBills: mergeById(primary.draftBills, secondary.draftBills),
        customerOrders: mergeById(primary.customerOrders, secondary.customerOrders),
        updatedAt: new Date().toISOString(),
      };
    }

    await prisma.platformState.upsert({
      where: { key: SAAS_STATE_KEY },
      update: { value: merged },
      create: { key: SAAS_STATE_KEY, value: merged },
    });

    sseHub.publish('saas:global', 'saas_state_updated', {
      updatedAt: merged.updatedAt || new Date().toISOString(),
    });
    return reply.status(200).send({ ok: true, updatedAt: merged.updatedAt });
  });
}
