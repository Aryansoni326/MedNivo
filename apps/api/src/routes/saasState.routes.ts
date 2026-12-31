import type { FastifyInstance } from 'fastify';
import { prisma, withDbRetry } from '../lib/prisma.ts';
import { sseHub } from '../lib/sseHub.ts';

const SAAS_STATE_KEY = 'mednivo_unified_saas_db_v2';
let cachedSaasState: Record<string, any> | null = null;
let cachedAtMs = 0;
const SAAS_CACHE_TTL_MS = 30_000;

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

function mergeTenants(primary: any[] = [], secondary: any[] = []): any[] {
  const map = new Map<string, any>();
  for (const item of primary) {
    if (item && typeof item === 'object' && item.branchId) map.set(String(item.branchId), item);
  }
  for (const item of secondary) {
    if (item && typeof item === 'object' && item.branchId && !map.has(String(item.branchId))) {
      map.set(String(item.branchId), item);
    }
  }
  return Array.from(map.values());
}

function mergeBranchStocks(
  primary: Record<string, Record<string, any>> = {},
  secondary: Record<string, Record<string, any>> = {},
  archivedSet: Set<string>
): Record<string, Record<string, any>> {
  const merged: Record<string, Record<string, any>> = {};
  const branchIds = new Set([...Object.keys(secondary), ...Object.keys(primary)]);
  for (const bId of branchIds) {
    const pMap = primary[bId] || {};
    const sMap = secondary[bId] || {};
    const combined: Record<string, any> = {};
    const prodIds = new Set([...Object.keys(sMap), ...Object.keys(pMap)]);
    for (const prodId of prodIds) {
      if (archivedSet.has(prodId)) continue;
      const pEntry = pMap[prodId];
      const sEntry = sMap[prodId];
      if (pEntry && sEntry) {
        combined[prodId] = String(pEntry.updatedAt || '') >= String(sEntry.updatedAt || '') ? pEntry : sEntry;
      } else {
        combined[prodId] = pEntry || sEntry;
      }
    }
    merged[bId] = combined;
  }
  return merged;
}

function mergeInvoicesByBranch(
  primary: Record<string, any[]> = {},
  secondary: Record<string, any[]> = {}
): Record<string, any[]> {
  const merged: Record<string, any[]> = {};
  const branchIds = new Set([...Object.keys(secondary), ...Object.keys(primary)]);
  for (const bId of branchIds) {
    merged[bId] = mergeById(primary[bId] || [], secondary[bId] || []);
  }
  return merged;
}

export async function registerSaasStateRoutes(app: FastifyInstance) {
  app.get('/api/saas-state', async (_request, reply) => {
    if (cachedSaasState && Date.now() - cachedAtMs < SAAS_CACHE_TTL_MS) {
      return reply.status(200).send(cachedSaasState);
    }
    const record = await withDbRetry(() =>
      prisma.platformState.findUnique({
        where: { key: SAAS_STATE_KEY },
      })
    );
    if (!record) {
      return reply.status(200).send({ empty: true });
    }
    cachedSaasState = record.value as Record<string, any>;
    cachedAtMs = Date.now();
    return reply.status(200).send(record.value);
  });

  app.post('/api/saas-state', async (request, reply) => {
    const body = request.body;
    if (!body || typeof body !== 'object') {
      return reply.status(400).send({ error: 'VALIDATION_ERROR', message: 'JSON object state required' });
    }
    const existing = await withDbRetry(() =>
      prisma.platformState.findUnique({
        where: { key: SAAS_STATE_KEY },
      })
    );
    const incoming = body as Record<string, any>;
    const current = (existing?.value as Record<string, any> | undefined) || null;

    let merged = incoming;
    if (current && Array.isArray(current.tenants)) {
      const incomingNewer = !current.updatedAt || !incoming.updatedAt || String(incoming.updatedAt) >= String(current.updatedAt);
      const primary = incomingNewer ? incoming : current;
      const secondary = incomingNewer ? current : incoming;
      const mergedArchivedIds = Array.from(
        new Set([...(primary.archivedProductIds || []), ...(secondary.archivedProductIds || [])])
      );
      const archivedSet = new Set<string>(mergedArchivedIds);

      merged = {
        ...primary,
        tenants: mergeTenants(primary.tenants, secondary.tenants),
        archivedProductIds: mergedArchivedIds,
        branchStocks: mergeBranchStocks(primary.branchStocks, secondary.branchStocks, archivedSet),
        invoicesByBranch: mergeInvoicesByBranch(primary.invoicesByBranch, secondary.invoicesByBranch),
        purchasesByBranch: mergeInvoicesByBranch(primary.purchasesByBranch, secondary.purchasesByBranch),
        customProducts: mergeById(primary.customProducts, secondary.customProducts).filter(
          (p: any) => !archivedSet.has(String(p.id))
        ),
        missions: mergeById(primary.missions, secondary.missions),
        reservations: mergeById(primary.reservations, secondary.reservations),
        multiOrders: mergeById(primary.multiOrders, secondary.multiOrders),
        customerRequests: mergeById(primary.customerRequests, secondary.customerRequests),
        draftBills: mergeById(primary.draftBills, secondary.draftBills),
        customerOrders: mergeById(primary.customerOrders, secondary.customerOrders),
        updatedAt: new Date().toISOString(),
      };
    }

    await withDbRetry(() =>
      prisma.platformState.upsert({
        where: { key: SAAS_STATE_KEY },
        update: { value: merged },
        create: { key: SAAS_STATE_KEY, value: merged },
      })
    );

    cachedSaasState = merged;
    cachedAtMs = Date.now();

    sseHub.publish('saas:global', 'saas_state_updated', {
      updatedAt: merged.updatedAt || new Date().toISOString(),
    });
    return reply.status(200).send({ ok: true, updatedAt: merged.updatedAt });
  });
}
