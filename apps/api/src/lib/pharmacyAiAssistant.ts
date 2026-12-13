import { prisma } from './prisma.ts';

export interface AssistantQueryResult {
  toolUsed: string;
  period: string;
  dataSource: string;
  hasData: boolean;
  rows: unknown[];
  summaryText: string;
}

/**
 * Fixed, parameterized Prisma queries strictly scoped to a single pharmacyId.
 * The LLM never writes SQL and cannot access any other tenant.
 */
async function getNearExpiryBatches(pharmacyId: string, withinDays = 45): Promise<AssistantQueryResult> {
  const days = Math.min(Math.max(1, Number(withinDays) || 45), 365);
  const now = new Date();
  const cutoff = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const batches = await prisma.inventoryBatch.findMany({
    where: {
      pharmacyId,
      qty: { gt: 0 },
      expiryDate: { lte: cutoff },
    },
    include: { product: { select: { brandName: true, strength: true } } },
    orderBy: { expiryDate: 'asc' },
    take: 20,
  });

  const rows = batches.map(b => ({
    batchNumber: b.batchNumber,
    medicine: `${b.product.brandName} (${b.product.strength})`,
    qty: b.qty,
    reservedQty: b.reservedQty,
    expiryDate: b.expiryDate.toISOString().slice(0, 10),
    expired: b.expiryDate < now,
  }));

  return {
    toolUsed: 'getNearExpiryBatches',
    period: `Next ${days} days (including already expired)`,
    dataSource: `PostgreSQL inventory_batches (pharmacy_id=${pharmacyId})`,
    hasData: rows.length > 0,
    rows,
    summaryText:
      rows.length === 0
        ? `No data: No batches expiring within ${days} days were found for this pharmacy.`
        : `Found ${rows.length} near-expiry/expired batch(es) within ${days} days:\n` +
          rows.slice(0, 8).map(r => `- ${r.medicine} [${r.batchNumber}]: ${r.qty} units, exp ${r.expiryDate}${r.expired ? ' (EXPIRED)' : ''}`).join('\n'),
  };
}

async function getLowStockProducts(pharmacyId: string): Promise<AssistantQueryResult> {
  const batches = await prisma.inventoryBatch.findMany({
    where: { pharmacyId, expiryDate: { gt: new Date() } },
    include: { product: { select: { id: true, brandName: true, strength: true } } },
  });

  const byProd = new Map<string, { medicine: string; usableQty: number; threshold: number }>();
  for (const b of batches) {
    const usable = Math.max(0, b.qty - b.reservedQty);
    const cur = byProd.get(b.productId) || {
      medicine: `${b.product.brandName} (${b.product.strength})`,
      usableQty: 0,
      threshold: b.lowStockThreshold,
    };
    cur.usableQty += usable;
    cur.threshold = Math.max(cur.threshold, b.lowStockThreshold);
    byProd.set(b.productId, cur);
  }

  const rows = Array.from(byProd.entries())
    .filter(([, v]) => v.usableQty <= v.threshold)
    .map(([productId, v]) => ({ productId, ...v }))
    .sort((a, b) => a.usableQty - b.usableQty);

  return {
    toolUsed: 'getLowStockProducts',
    period: 'Live current snapshot',
    dataSource: `PostgreSQL inventory_batches (pharmacy_id=${pharmacyId})`,
    hasData: rows.length > 0,
    rows,
    summaryText:
      rows.length === 0
        ? 'No data: All stocked medicines are currently above their reorder threshold.'
        : `${rows.length} medicine(s) are at or below reorder threshold:\n` +
          rows.slice(0, 8).map(r => `- ${r.medicine}: ${r.usableQty} usable (threshold ${r.threshold})`).join('\n'),
  };
}

async function getInventoryValue(pharmacyId: string): Promise<AssistantQueryResult> {
  const batches = await prisma.inventoryBatch.findMany({
    where: { pharmacyId, qty: { gt: 0 }, expiryDate: { gt: new Date() } },
    select: { qty: true, purchasePriceInr: true, sellingPriceInr: true },
  });

  if (batches.length === 0) {
    return {
      toolUsed: 'getInventoryValue',
      period: 'Live current snapshot',
      dataSource: `PostgreSQL inventory_batches (pharmacy_id=${pharmacyId})`,
      hasData: false,
      rows: [],
      summaryText: 'No data: No active non-expired inventory batches found for this pharmacy.',
    };
  }

  const totalUnits = batches.reduce((s, b) => s + b.qty, 0);
  const purchaseValueInr = Number(batches.reduce((s, b) => s + b.qty * b.purchasePriceInr, 0).toFixed(2));
  const retailValueInr = Number(batches.reduce((s, b) => s + b.qty * b.sellingPriceInr, 0).toFixed(2));

  return {
    toolUsed: 'getInventoryValue',
    period: 'Live current snapshot',
    dataSource: `PostgreSQL inventory_batches (pharmacy_id=${pharmacyId})`,
    hasData: true,
    rows: [{ activeBatches: batches.length, totalUnits, purchaseValueInr, retailValueInr }],
    summaryText: `Current non-expired inventory across ${batches.length} batch(es) (${totalUnits} units): Purchase value ₹${purchaseValueInr}, Retail value ₹${retailValueInr}.`,
  };
}

async function getTopSellers(pharmacyId: string, periodDays = 30): Promise<AssistantQueryResult> {
  const days = Math.min(Math.max(1, Number(periodDays) || 30), 365);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const items = await prisma.orderItem.findMany({
    where: {
      order: { pharmacyId, createdAt: { gte: since } },
    },
    select: { productId: true, productName: true, quantity: true, lineTotalInr: true },
  });

  if (items.length === 0) {
    return {
      toolUsed: 'getTopSellers',
      period: `Last ${days} days (since ${since.toISOString().slice(0, 10)})`,
      dataSource: `PostgreSQL orders + order_items (pharmacy_id=${pharmacyId})`,
      hasData: false,
      rows: [],
      summaryText: `No data: No completed sales recorded in the last ${days} days for this pharmacy.`,
    };
  }

  const agg = new Map<string, { productName: string; unitsSold: number; revenueInr: number }>();
  for (const i of items) {
    const cur = agg.get(i.productId) || { productName: i.productName, unitsSold: 0, revenueInr: 0 };
    cur.unitsSold += i.quantity;
    cur.revenueInr = Number((cur.revenueInr + i.lineTotalInr).toFixed(2));
    agg.set(i.productId, cur);
  }
  const rows = Array.from(agg.values()).sort((a, b) => b.unitsSold - a.unitsSold).slice(0, 10);

  return {
    toolUsed: 'getTopSellers',
    period: `Last ${days} days (since ${since.toISOString().slice(0, 10)})`,
    dataSource: `PostgreSQL orders + order_items (pharmacy_id=${pharmacyId})`,
    hasData: true,
    rows,
    summaryText:
      `Top selling products in the last ${days} days:\n` +
      rows.slice(0, 5).map(r => `- ${r.productName}: ${r.unitsSold} units (₹${r.revenueInr})`).join('\n'),
  };
}

async function getSalesSummary(pharmacyId: string, periodDays = 30): Promise<AssistantQueryResult> {
  const days = Math.min(Math.max(1, Number(periodDays) || 30), 365);
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: { pharmacyId, createdAt: { gte: since } },
    select: { totalInr: true, taxInr: true },
  });

  if (orders.length === 0) {
    return {
      toolUsed: 'getSalesSummary',
      period: `Last ${days} days (since ${since.toISOString().slice(0, 10)})`,
      dataSource: `PostgreSQL orders (pharmacy_id=${pharmacyId})`,
      hasData: false,
      rows: [],
      summaryText: `No data: No sales orders recorded in the last ${days} days for this pharmacy.`,
    };
  }

  const revenueInr = Number(orders.reduce((s, o) => s + o.totalInr, 0).toFixed(2));
  const taxInr = Number(orders.reduce((s, o) => s + o.taxInr, 0).toFixed(2));

  return {
    toolUsed: 'getSalesSummary',
    period: `Last ${days} days (since ${since.toISOString().slice(0, 10)})`,
    dataSource: `PostgreSQL orders (pharmacy_id=${pharmacyId})`,
    hasData: true,
    rows: [{ orderCount: orders.length, revenueInr, taxInr }],
    summaryText: `${orders.length} order(s) in the last ${days} days totaling ₹${revenueInr} (including ₹${taxInr} GST).`,
  };
}

const TOOL_DECLARATIONS = [
  {
    name: 'getNearExpiryBatches',
    description: 'Get batches near expiry or already expired for this pharmacy.',
    parameters: {
      type: 'OBJECT',
      properties: { withinDays: { type: 'INTEGER', description: 'Number of days ahead to check (default 45)' } },
    },
  },
  {
    name: 'getLowStockProducts',
    description: 'Get products currently at or below their low-stock reorder threshold.',
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'getInventoryValue',
    description: 'Get total active inventory units, purchase cost value, and retail value.',
    parameters: { type: 'OBJECT', properties: {} },
  },
  {
    name: 'getTopSellers',
    description: 'Get best-selling medicines by units sold over a period in days.',
    parameters: {
      type: 'OBJECT',
      properties: { periodDays: { type: 'INTEGER', description: 'Lookback days (default 30)' } },
    },
  },
  {
    name: 'getSalesSummary',
    description: 'Get total orders, revenue, and GST over a period in days.',
    parameters: {
      type: 'OBJECT',
      properties: { periodDays: { type: 'INTEGER', description: 'Lookback days (default 30)' } },
    },
  },
];

async function executeTool(pharmacyId: string, name: string, args: Record<string, any> = {}): Promise<AssistantQueryResult> {
  switch (name) {
    case 'getNearExpiryBatches':
      return getNearExpiryBatches(pharmacyId, args.withinDays);
    case 'getLowStockProducts':
      return getLowStockProducts(pharmacyId);
    case 'getInventoryValue':
      return getInventoryValue(pharmacyId);
    case 'getTopSellers':
      return getTopSellers(pharmacyId, args.periodDays);
    case 'getSalesSummary':
    default:
      return getSalesSummary(pharmacyId, args.periodDays);
  }
}

function pickToolDeterministically(question: string): { name: string; args: Record<string, any> } {
  const q = question.toLowerCase();
  if (q.includes('expir')) return { name: 'getNearExpiryBatches', args: { withinDays: 45 } };
  if (q.includes('low') || q.includes('reorder') || q.includes('out of stock')) return { name: 'getLowStockProducts', args: {} };
  if (q.includes('value') || q.includes('worth')) return { name: 'getInventoryValue', args: {} };
  if (q.includes('top') || q.includes('most') || q.includes('best') || q.includes('slow')) return { name: 'getTopSellers', args: { periodDays: 30 } };
  return { name: 'getSalesSummary', args: { periodDays: 30 } };
}

export async function runPharmacyAiAssistant(pharmacyId: string, question: string) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  // Always choose and run one of the 5 safe parameterized queries
  let chosenTool = pickToolDeterministically(question);
  let mode: 'gemini_tool_calling' | 'deterministic_db_query' = 'deterministic_db_query';

  if (apiKey && apiKey !== 'pending') {
    try {
      const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash';
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `You are MedNivo PharmaOS Assistant for pharmacy ${pharmacyId}. Select the single best tool to answer: "${question}"`,
                },
              ],
            },
          ],
          tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        }),
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as any;
        const call = json?.candidates?.[0]?.content?.parts?.find((p: any) => p.functionCall)?.functionCall;
        if (call?.name) {
          chosenTool = { name: call.name, args: call.args || {} };
          mode = 'gemini_tool_calling';
        }
      }
    } catch {
      // Fall back cleanly to deterministic tool selection
    }
  }

  const queryRes = await executeTool(pharmacyId, chosenTool.name, chosenTool.args);

  return {
    ok: true,
    pharmacyId,
    mode,
    toolUsed: queryRes.toolUsed,
    period: queryRes.period,
    dataSource: queryRes.dataSource,
    hasData: queryRes.hasData,
    answer: `${queryRes.summaryText}\n\nPeriod: ${queryRes.period}\nSource: ${queryRes.dataSource}`,
    rows: queryRes.rows,
  };
}
