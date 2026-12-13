import type { Prisma, PrismaClient } from '../generated/prisma/client.ts';
import { haversineKm, type Coordinates } from './distance.ts';

export type DbClient = PrismaClient | Prisma.TransactionClient;

export interface OptimizableItem {
  prescriptionItemId: string;
  matchedProductId: string | null;
  medicineName: string;
  saltComposition: string | null;
  strength: string;
  dosageForm: string;
  quantity: number;
}

export interface PlannedAssignment {
  prescriptionItemId: string;
  medicineName: string;
  productId: string | null;
  pharmacyId: string | null;
  pharmacyName: string | null;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
  distanceKm: number;
  status: 'PLANNED' | 'UNAVAILABLE';
  note: string;
}

export interface OptimizationPlanResult {
  coveredCount: number;
  totalItems: number;
  pharmacyCount: number;
  totalPriceInr: number;
  totalDistanceKm: number;
  items: PlannedAssignment[];
  summary: string;
}

interface CandidateOffer {
  pharmacyId: string;
  pharmacyName: string;
  productId: string;
  unitPriceInr: number;
  distanceKm: number;
  availableQty: number;
}

function norm(v: string | null | undefined): string {
  return (v || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Deterministic multi-pharmacy constrained set-cover optimizer.
 * Tie-break order:
 * 1. Maximize coveredCount
 * 2. Minimize pharmacyCount (fewer pharmacies)
 * 3. Minimize totalPriceInr
 * 4. Minimize totalDistanceKm (Haversine)
 * 5. Lowest pharmacyId (lexicographic)
 */
export async function optimizeFulfilment(
  db: DbClient,
  items: OptimizableItem[],
  patientCoords: Coordinates,
  excludedPairs: Set<string> = new Set(),
  staleMinutes = Number(process.env.STALE_INVENTORY_MINUTES || 30)
): Promise<OptimizationPlanResult> {
  const now = new Date();
  const staleCutoff = new Date(now.getTime() - staleMinutes * 60 * 1000);

  const allHaveMatchedIds = items.length > 0 && items.every(i => Boolean(i.matchedProductId));
  const productIds = Array.from(
    new Set(items.map(i => i.matchedProductId).filter((id): id is string => Boolean(id)))
  );

  // Load candidate batches: non-expired, non-stale, active pharmacy, usable stock > 0
  const batches = await db.inventoryBatch.findMany({
    where: {
      ...(allHaveMatchedIds && productIds.length > 0 ? { productId: { in: productIds } } : {}),
      expiryDate: { gt: now },
      updatedAt: { gte: staleCutoff },
      pharmacy: { isOpen: true },
    },
    include: {
      pharmacy: {
        select: { id: true, name: true, lat: true, lng: true },
      },
      product: {
        select: {
          id: true,
          brandName: true,
          saltComposition: true,
          genericName: true,
          strength: true,
          dosageForm: true,
          sellingPriceInr: true,
        },
      },
    },
  });

  // Aggregate available stock per (pharmacyId, productId)
  const offersByItem = new Map<string, CandidateOffer[]>();
  for (const item of items) {
    const itemOffersMap = new Map<string, CandidateOffer>();

    for (const b of batches) {
      const avail = b.qty - b.reservedQty;
      if (avail <= 0) continue;

      const pairKey = `${b.pharmacyId}:${b.productId}`;
      const itemPairKey = `${b.pharmacyId}:${item.prescriptionItemId}`;
      if (excludedPairs.has(pairKey) || excludedPairs.has(itemPairKey)) continue;

      // Exact product match when matchedProductId is known; otherwise strict salt + strength + dosageForm match
      const exactIdMatch = Boolean(item.matchedProductId && b.productId === item.matchedProductId);
      const strictSaltMatch =
        !item.matchedProductId &&
        norm(b.product.saltComposition || b.product.genericName) ===
          norm(item.saltComposition || item.medicineName) &&
        norm(b.product.strength) === norm(item.strength) &&
        norm(b.product.dosageForm) === norm(item.dosageForm);

      if (!exactIdMatch && !strictSaltMatch) continue;

      const existing = itemOffersMap.get(pairKey);
      const dist = haversineKm(patientCoords, { lat: b.pharmacy.lat, lng: b.pharmacy.lng });
      const price = b.sellingPriceInr || b.product.sellingPriceInr;
      if (!existing) {
        itemOffersMap.set(pairKey, {
          pharmacyId: b.pharmacyId,
          pharmacyName: b.pharmacy.name,
          productId: b.productId,
          unitPriceInr: price,
          distanceKm: dist,
          availableQty: avail,
        });
      } else {
        existing.availableQty += avail;
        existing.unitPriceInr = Math.min(existing.unitPriceInr, price);
      }
    }

    const validOffers = Array.from(itemOffersMap.values())
      .filter(o => o.availableQty >= item.quantity)
      .sort((a, b) => {
        if (a.unitPriceInr !== b.unitPriceInr) return a.unitPriceInr - b.unitPriceInr;
        if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
        return a.pharmacyId.localeCompare(b.pharmacyId);
      });

    offersByItem.set(item.prescriptionItemId, validOffers);
  }

  // Exact search over coverable items (branch-and-bound / backtracking for hackathon scale)
  const coverableIndices = items
    .map((item, idx) => ({ item, idx, offers: offersByItem.get(item.prescriptionItemId) || [] }))
    .filter(x => x.offers.length > 0);

  type CandidateChoice = {
    assignments: Map<number, CandidateOffer>;
    coveredCount: number;
    pharmacyCount: number;
    totalPriceInr: number;
    totalDistanceKm: number;
    pharmacySignature: string;
  };

  let best: CandidateChoice | null = null;

  const isBetter = (a: CandidateChoice, b: CandidateChoice | null): boolean => {
    if (!b) return true;
    if (a.coveredCount !== b.coveredCount) return a.coveredCount > b.coveredCount;
    if (a.pharmacyCount !== b.pharmacyCount) return a.pharmacyCount < b.pharmacyCount;
    if (Math.abs(a.totalPriceInr - b.totalPriceInr) > 0.001) return a.totalPriceInr < b.totalPriceInr;
    if (Math.abs(a.totalDistanceKm - b.totalDistanceKm) > 0.001) return a.totalDistanceKm < b.totalDistanceKm;
    return a.pharmacySignature.localeCompare(b.pharmacySignature) < 0;
  };

  // Track cumulative search work to stay fast even on larger prescriptions
  let nodesVisited = 0;
  const MAX_NODES = 25000;
  const current = new Map<number, CandidateOffer>();

  const scoreCurrent = (): CandidateChoice => {
    const usedPharmacies = new Map<string, number>();
    let totalPriceInr = 0;
    for (const [idx, offer] of current.entries()) {
      const qty = items[idx].quantity;
      totalPriceInr += offer.unitPriceInr * qty;
      if (!usedPharmacies.has(offer.pharmacyId)) {
        usedPharmacies.set(offer.pharmacyId, offer.distanceKm);
      }
    }
    const totalDistanceKm = Array.from(usedPharmacies.values()).reduce((s, d) => s + d, 0);
    const sig = Array.from(usedPharmacies.keys()).sort().join(',');
    return {
      assignments: new Map(current),
      coveredCount: current.size,
      pharmacyCount: usedPharmacies.size,
      totalPriceInr: Number(totalPriceInr.toFixed(2)),
      totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
      pharmacySignature: sig,
    };
  };

  const dfs = (pos: number) => {
    if (nodesVisited++ > MAX_NODES) return;
    if (pos === coverableIndices.length) {
      const candidate = scoreCurrent();
      if (isBetter(candidate, best)) best = candidate;
      return;
    }

    // Prune if even covering all remaining items cannot beat best.coveredCount
    const maxPossibleCovered = current.size + (coverableIndices.length - pos);
    if (best && maxPossibleCovered < best.coveredCount) return;

    const { idx, offers } = coverableIndices[pos];
    // Try offers that reuse an already-selected pharmacy first for tighter pruning
    const orderedOffers = [...offers].sort((a, b) => {
      const aUsed = Array.from(current.values()).some(c => c.pharmacyId === a.pharmacyId) ? 0 : 1;
      const bUsed = Array.from(current.values()).some(c => c.pharmacyId === b.pharmacyId) ? 0 : 1;
      if (aUsed !== bUsed) return aUsed - bUsed;
      if (a.unitPriceInr !== b.unitPriceInr) return a.unitPriceInr - b.unitPriceInr;
      return a.distanceKm - b.distanceKm;
    });

    for (const offer of orderedOffers.slice(0, 6)) {
      current.set(idx, offer);
      dfs(pos + 1);
      current.delete(idx);
    }
  };

  dfs(0);

  const chosen = best || scoreCurrent();
  const assignments: PlannedAssignment[] = items.map((item, idx) => {
    const offer = chosen.assignments.get(idx);
    if (!offer) {
      return {
        prescriptionItemId: item.prescriptionItemId,
        medicineName: item.medicineName,
        productId: item.matchedProductId,
        pharmacyId: null,
        pharmacyName: null,
        quantity: item.quantity,
        unitPriceInr: 0,
        lineTotalInr: 0,
        distanceKm: 0,
        status: 'UNAVAILABLE',
        note: 'No participating pharmacy currently has fresh, non-expired stock.',
      };
    }
    return {
      prescriptionItemId: item.prescriptionItemId,
      medicineName: item.medicineName,
      productId: offer.productId,
      pharmacyId: offer.pharmacyId,
      pharmacyName: offer.pharmacyName,
      quantity: item.quantity,
      unitPriceInr: offer.unitPriceInr,
      lineTotalInr: Number((offer.unitPriceInr * item.quantity).toFixed(2)),
      distanceKm: offer.distanceKm,
      status: 'PLANNED',
      note: `${offer.pharmacyName} (${offer.distanceKm.toFixed(1)} km)`,
    };
  });

  const coveredCount = assignments.filter(a => a.status === 'PLANNED').length;
  const summary =
    coveredCount === items.length
      ? `Full coverage (${coveredCount}/${items.length} items) across ${chosen.pharmacyCount} pharmacy(s) • ₹${chosen.totalPriceInr}`
      : `Partial coverage (${coveredCount}/${items.length} items) across ${chosen.pharmacyCount} pharmacy(s) • ${items.length - coveredCount} unavailable`;

  return {
    coveredCount,
    totalItems: items.length,
    pharmacyCount: chosen.pharmacyCount,
    totalPriceInr: chosen.totalPriceInr,
    totalDistanceKm: chosen.totalDistanceKm,
    items: assignments,
    summary,
  };
}
