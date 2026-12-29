import { useState, useEffect } from 'react';
import {
  MEDICINE_CATALOGUE,
  SEEDED_PHARMACIES,
  SEEDED_BRANCHES,
  generateInitialInventorySignals,
  DrugSchedule,
  DosageForm,
} from '@mednivo/types';
import {
  ALL_CATALOG_PRODUCTS,
  NearbyPharmacyCardData,
  WellnessProduct,
} from '../data/wellnessCatalog';
import { findBestProductMatch } from '../utils/productMatcher';
import {
  MedRouteMissionOrder,
  PosCartItem,
  PurchaseOrderRecord,
  SalesInvoiceRecord,
  StockReservationRecord,
} from '../surfaces/pharmacy-partner/pharmaOsTypes';
import { getApiBaseUrl, mednivoApi } from '../api-client/mednivoApi';

export const MEDNIVO_SAAS_DB_KEY = 'mednivo_unified_saas_db_v2';
const DB_CHANGE_EVENT = 'mednivo-saas-db-changed';

export interface SaasDbSyncStatus {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  lastSyncedAt: string | null;
}

let memorySaasDb: MedNivoSaasDbState | null = null;
let lastRemoteUpdatedAt = '';
let hasCompletedInitialRemotePull = false;
let syncStatusState: SaasDbSyncStatus = {
  status: 'loading',
  error: null,
  lastSyncedAt: null,
};
const SYNC_STATUS_EVENT = 'mednivo-saas-sync-status';

export function isSaasDbInitialSyncDone(): boolean {
  return hasCompletedInitialRemotePull;
}

export function getSaasDbSyncStatus(): SaasDbSyncStatus {
  return syncStatusState;
}

function setSyncStatus(next: SaasDbSyncStatus): void {
  syncStatusState = next;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SYNC_STATUS_EVENT));
  }
}

export function useSaasDbSyncStatus(): SaasDbSyncStatus {
  const [status, setStatus] = useState<SaasDbSyncStatus>(() => getSaasDbSyncStatus());
  useEffect(() => {
    const onChange = () => setStatus(getSaasDbSyncStatus());
    window.addEventListener(SYNC_STATUS_EVENT, onChange);
    return () => window.removeEventListener(SYNC_STATUS_EVENT, onChange);
  }, []);
  return status;
}

function mergeById<T extends { id: string }>(primary: T[] = [], secondary: T[] = []): T[] {
  const map = new Map<string, T>();
  primary.forEach(item => map.set(item.id, item));
  secondary.forEach(item => {
    if (!map.has(item.id)) map.set(item.id, item);
  });
  return Array.from(map.values());
}

function mergeSaasStates(local: MedNivoSaasDbState, remote: MedNivoSaasDbState): MedNivoSaasDbState {
  const localNewer = (local.updatedAt || '') >= (remote.updatedAt || '');
  const primary = localNewer ? local : remote;
  const secondary = localNewer ? remote : local;

  const tenantMap = new Map<string, RegisteredPharmacyTenant>();
  primary.tenants.forEach(t => tenantMap.set(t.branchId, t));
  secondary.tenants.forEach(t => {
    if (!tenantMap.has(t.branchId)) tenantMap.set(t.branchId, t);
  });
  const b02 = tenantMap.get('branch_02');
  if (b02) {
    tenantMap.set('branch_02', { ...b02, pharmacyName: 'Micro Labs Ltd - Satellite' });
  }

  const mergedInvoicesByBranch: Record<string, any[]> = {
    ...(secondary.invoicesByBranch || {}),
    ...(primary.invoicesByBranch || {}),
  };

  const mergedPurchasesByBranch: Record<string, PurchaseOrderRecord[]> = {
    ...(secondary.purchasesByBranch || {}),
    ...(primary.purchasesByBranch || {}),
  };
  Object.keys(mergedPurchasesByBranch).forEach(bId => {
    mergedPurchasesByBranch[bId] = mergeById(
      primary.purchasesByBranch?.[bId] || [],
      secondary.purchasesByBranch?.[bId] || []
    );
  });

  const mergedArchivedIds = Array.from(
    new Set([...(primary.archivedProductIds || []), ...(secondary.archivedProductIds || [])])
  );
  const archivedSet = new Set(mergedArchivedIds);

  // Merge branchStocks per branchId and per productId using newest entry.updatedAt
  const mergedBranchStocks: Record<string, Record<string, BranchStockEntry>> = {};
  const allBranchIds = new Set([
    ...Object.keys(secondary.branchStocks || {}),
    ...Object.keys(primary.branchStocks || {}),
  ]);
  allBranchIds.forEach(bId => {
    const pMap = primary.branchStocks?.[bId] || {};
    const sMap = secondary.branchStocks?.[bId] || {};
    const combined: Record<string, BranchStockEntry> = {};
    const allProdIds = new Set([...Object.keys(sMap), ...Object.keys(pMap)]);
    allProdIds.forEach(prodId => {
      if (archivedSet.has(prodId)) return;
      const pEntry = pMap[prodId];
      const sEntry = sMap[prodId];
      if (pEntry && sEntry) {
        combined[prodId] = (pEntry.updatedAt || '') >= (sEntry.updatedAt || '') ? pEntry : sEntry;
      } else if (pEntry) {
        combined[prodId] = pEntry;
      } else if (sEntry) {
        combined[prodId] = sEntry;
      }
    });
    mergedBranchStocks[bId] = combined;
  });

  return {
    ...primary,
    tenants: Array.from(tenantMap.values()),
    customProducts: mergeById(primary.customProducts, secondary.customProducts).filter(
      p => !archivedSet.has(p.id)
    ),
    archivedProductIds: mergedArchivedIds,
    branchStocks: mergedBranchStocks,
    missions: mergeById(primary.missions, secondary.missions),
    reservations: mergeById(primary.reservations, secondary.reservations),
    multiOrders: mergeById(primary.multiOrders, secondary.multiOrders),
    customerRequests: mergeById(primary.customerRequests, secondary.customerRequests).filter(
      r => r.id !== 'CREQ-501' && r.id !== 'CREQ-502'
    ),
    draftBills: mergeById(primary.draftBills, secondary.draftBills),
    customerOrders: mergeById(primary.customerOrders || [], secondary.customerOrders || []),
    invoicesByBranch: mergedInvoicesByBranch,
    purchasesByBranch: mergedPurchasesByBranch,
  };
}

let pushTimer: ReturnType<typeof setTimeout> | null = null;
let pushRetryTimer: ReturnType<typeof setTimeout> | null = null;
let pendingPushState: MedNivoSaasDbState | null = null;
let inFlightPullPromise: Promise<void> | null = null;
let initialRetryTimer: ReturnType<typeof setTimeout> | null = null;

function persistSaasDbSnapshot(state: MedNivoSaasDbState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(MEDNIVO_SAAS_DB_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

if (typeof window !== 'undefined') {
  const flushPendingOnExit = () => {
    if (!pendingPushState) return;
    try {
      void fetch(`${getApiBaseUrl()}/api/saas-state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pendingPushState),
        keepalive: true,
      });
    } catch {
      // localStorage already persisted synchronously
    }
  };
  window.addEventListener('pagehide', flushPendingOnExit);
  window.addEventListener('beforeunload', flushPendingOnExit);
}

async function pushSaasDbToRemote(state: MedNivoSaasDbState, retryAttempt = 0): Promise<void> {
  if (typeof window === 'undefined') return;
  pendingPushState = state;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(async () => {
    const toSend = pendingPushState;
    pushTimer = null;
    if (!toSend) return;
    try {
      await mednivoApi.saveSaasState(toSend);
      if (pendingPushState === toSend) pendingPushState = null;
    } catch {
      if (retryAttempt < 3) {
        if (pushRetryTimer) clearTimeout(pushRetryTimer);
        pushRetryTimer = setTimeout(() => {
          if (pendingPushState) void pushSaasDbToRemote(pendingPushState, retryAttempt + 1);
        }, 1500 * (retryAttempt + 1));
      }
    }
  }, 120);
}

async function pullSaasDbFromRemote(onUpdated: (state: MedNivoSaasDbState) => void): Promise<void> {
  if (typeof window === 'undefined') return;
  if (inFlightPullPromise) {
    await inFlightPullPromise;
    return;
  }
  inFlightPullPromise = (async () => {
    let succeeded = false;
    try {
      const data = await mednivoApi.getSaasState<MedNivoSaasDbState>();
      succeeded = true;
      setSyncStatus({
        status: 'ready',
        error: null,
        lastSyncedAt: new Date().toISOString(),
      });
      if (!data || data.empty || !data.version || Number(data.version) < 7 || !Array.isArray(data.tenants)) {
        return;
      }
      const local = loadSaasDb();
      const merged = mergeSaasStates(local, data);
      const localStockCount = Object.values(local.branchStocks || {}).reduce(
        (sum, m) => sum + Object.keys(m || {}).length,
        0
      );
      const mergedStockCount = Object.values(merged.branchStocks || {}).reduce(
        (sum, m) => sum + Object.keys(m || {}).length,
        0
      );
      const countsChanged =
        (merged.customerOrders?.length || 0) !== (local.customerOrders?.length || 0) ||
        merged.draftBills.length !== local.draftBills.length ||
        merged.reservations.length !== local.reservations.length ||
        merged.customerRequests.length !== local.customerRequests.length ||
        merged.tenants.length !== local.tenants.length ||
        merged.customProducts.length !== local.customProducts.length ||
        mergedStockCount !== localStockCount;
      const remoteHasNewerStamp = Boolean(data.updatedAt && data.updatedAt !== lastRemoteUpdatedAt);

      if (countsChanged || remoteHasNewerStamp) {
        lastRemoteUpdatedAt = data.updatedAt || merged.updatedAt;
        memorySaasDb = merged;
        persistSaasDbSnapshot(merged);
        onUpdated(merged);
        window.dispatchEvent(new CustomEvent(DB_CHANGE_EVENT));
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Unable to connect to MedNivo database';
      setSyncStatus({
        status: hasCompletedInitialRemotePull ? 'ready' : 'error',
        error: errMsg,
        lastSyncedAt: syncStatusState.lastSyncedAt,
      });
      // Offline or API booting — retry fast if initial sync hasn't completed
      if (!hasCompletedInitialRemotePull && !initialRetryTimer) {
        initialRetryTimer = setTimeout(() => {
          initialRetryTimer = null;
          void pullSaasDbFromRemote(onUpdated);
        }, 1200);
      }
    } finally {
      inFlightPullPromise = null;
      if (succeeded && !hasCompletedInitialRemotePull) {
        hasCompletedInitialRemotePull = true;
        window.dispatchEvent(new CustomEvent(DB_CHANGE_EVENT));
      }
    }
  })();
  await inFlightPullPromise;
}

export async function forceSyncSaasDbNow(): Promise<void> {
  await pullSaasDbFromRemote(() => {});
}

export interface RegisteredPharmacyTenant {
  branchId: string;
  pharmacyId: string;
  pharmacyName: string;
  legalName: string;
  addressLine1: string;
  locality: string;
  city: string;
  pincode: string;
  latitude: number;
  longitude: number;
  phone: string;
  gstin: string;
  drugLicenseForm20: string;
  drugLicenseForm21: string;
  registeredPharmacistName: string;
  openingTime: string;
  closingTime: string;
  is24x7: boolean;
  hasDelivery: boolean;
  hasPickup: boolean;
  deliveryMinMinutes: number;
  deliveryFeeInr: number;
  isVerified: boolean;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  distanceMeters: number;
}

export interface SaasProductRecord {
  id: string;
  brandName: string;
  genericComposition: string;
  strength: string;
  dosageForm: DosageForm;
  packSize: string;
  mrp: number;
  sellingPrice: number;
  manufacturer: string;
  barcode: string;
  rxRequired: boolean;
  schedule: DrugSchedule;
  storageConditions: string;
  therapeuticCategory: string;
  categoryName: string;
  hsnCode: string;
  imageUrl?: string;
  addedByBranchId?: string;
}

export interface BranchStockEntry {
  branchId: string;
  productId: string;
  quantity: number;
  reservedQty: number;
  sellingPrice: number;
  mrp: number;
  batchNumber: string;
  mfgDate: string;
  expiryDate: string;
  rack: string;
  minStockLevel: number;
  maxStockLevel: number;
  updatedAt: string;
}

export interface MultiOrderRecord {
  id: string;
  createdAt: string;
  sourceSurface: 'MOBILE_APP' | 'WEBSITE' | 'PHARMACY_APP';
  fulfilmentType: 'DELIVERY' | 'PICKUP';
  totalAmount: number;
  pharmaciesCount: number;
  stops: Array<{
    branchId: string;
    pharmacyName: string;
    missionId: string;
    reservationId: string;
    qrToken: string;
    items: Array<{ productId: string; name: string; qty: number; unitPrice: number }>;
    subtotal: number;
  }>;
}

export interface RequestEvaluatedLine {
  queryName: string;
  productId: string;
  brandName: string;
  genericComposition: string;
  strength: string;
  schedule: DrugSchedule;
  rxRequired: boolean;
  requestedQty: number;
  availableQty: number;
  approvedQty: number;
  batchNumber: string;
  mrp: number;
  unitPrice: number;
}

export interface CustomerRequestBranchApproval {
  branchId: string;
  pharmacyName: string;
  locality: string;
  distanceMeters: number;
  stockSummary: 'ALL_IN_STOCK' | 'PARTIAL_STOCK' | 'OUT_OF_STOCK';
  status: 'PENDING_HITL' | 'APPROVED_ALL' | 'APPROVED_PARTIAL' | 'DECLINED' | 'RESERVED';
  items: RequestEvaluatedLine[];
  totalQuoted: number;
  approvedByStaff?: string;
  approvedAt?: string;
  reservationId?: string;
  draftBillId?: string;
  qrToken?: string;
}

export interface CustomerMedicineRequestRecord {
  id: string;
  createdAt: string;
  sourceSurface: 'MOBILE_APP' | 'WEBSITE';
  patientAlias: string;
  locationText: string;
  attachmentLabel?: string;
  requestedItems: Array<{ queryName: string; requestedQty: number }>;
  branchApprovals: Record<string, CustomerRequestBranchApproval>;
}

export interface DraftReservationBillRecord {
  id: string;
  draftNumber: string;
  branchId: string;
  reservationId: string;
  qrToken: string;
  requestId?: string;
  customerAlias: string;
  customerPhone: string;
  createdAt: string;
  items: PosCartItem[];
  subtotal: number;
  discountTotal: number;
  gstTotal: number;
  grandTotal: number;
  status: 'DRAFT_RESERVED' | 'FINALIZED' | 'CANCELLED';
  finalInvoiceNumber?: string;
}

export interface CustomerOrderRecord {
  id: string;
  orderNumber: string;
  createdAt: string;
  sourceSurface: 'MOBILE_APP' | 'WEBSITE';
  branchId: string;
  pharmacyName: string;
  customerName: string;
  customerPhone: string;
  deliveryAddressText: string;
  fulfilmentType: 'DELIVERY' | 'PICKUP';
  otpCode: string;
  otpVerified: boolean;
  status:
    | 'PENDING_CONFIRMATION'
    | 'CONFIRMED_RESERVED'
    | 'COMPLETED_DELIVERED'
    | 'COMPLETED_PICKED_UP'
    | 'CANCELLED';
  estimatedMinutes?: number;
  replannedMessage?: string;
  rejectedHistory?: Array<{
    branchId: string;
    pharmacyName: string;
    reason: string;
    rejectedAt: string;
  }>;
  items: PosCartItem[];
  subtotal: number;
  gstTotal: number;
  deliveryFee: number;
  grandTotal: number;
  paymentMode: 'UPI' | 'CARD' | 'CASH';
  draftBillId: string;
  draftNumber: string;
  reservationId: string;
  finalInvoiceNumber?: string;
  deliveredAt?: string;
}

export interface MedNivoSaasDbState {
  version: number;
  tenants: RegisteredPharmacyTenant[];
  customProducts: SaasProductRecord[];
  archivedProductIds: string[];
  branchStocks: Record<string, Record<string, BranchStockEntry>>;
  missions: MedRouteMissionOrder[];
  reservations: StockReservationRecord[];
  multiOrders: MultiOrderRecord[];
  customerRequests: CustomerMedicineRequestRecord[];
  draftBills: DraftReservationBillRecord[];
  customerOrders: CustomerOrderRecord[];
  invoicesByBranch?: Record<string, SalesInvoiceRecord[]>;
  purchasesByBranch?: Record<string, PurchaseOrderRecord[]>;
  updatedAt: string;
}

function mapDosageToCat(dosage: string): string {
  const d = dosage.toUpperCase();
  if (d === 'TABLET') return 'Tablet';
  if (d === 'CAPSULE') return 'Capsule';
  if (d === 'SYRUP') return 'Syrup';
  if (d === 'INJECTION') return 'Injection';
  if (d === 'DROPS') return 'Drops';
  if (d === 'OINTMENT') return 'Ointment';
  if (d === 'INHALER' || d === 'RESPULES') return 'Inhaler';
  return 'Healthcare Products';
}

export function getBaseSaasCatalog(): SaasProductRecord[] {
  const medItems: SaasProductRecord[] = MEDICINE_CATALOGUE.map((m, idx) => ({
    id: m.id,
    brandName: m.brandName,
    genericComposition: m.genericComposition,
    strength: m.strength,
    dosageForm: m.dosageForm,
    packSize: m.packSize,
    mrp: m.mrp,
    sellingPrice: m.discountedPrice ?? Math.round(m.mrp * 0.92),
    manufacturer: m.manufacturer,
    barcode: m.barcode,
    rxRequired: m.rxRequired,
    schedule: m.schedule,
    storageConditions: m.storageConditions,
    therapeuticCategory: m.therapeuticCategory,
    categoryName: mapDosageToCat(m.dosageForm),
    hsnCode: m.rxRequired ? '30049099' : '30049011',
    imageUrl: ALL_CATALOG_PRODUCTS[idx % ALL_CATALOG_PRODUCTS.length]?.images?.[0],
  }));

  const seenIds = new Set(medItems.map(m => m.id));
  const extraWellness: SaasProductRecord[] = ALL_CATALOG_PRODUCTS.filter(wp => !seenIds.has(wp.id)).map(
    (wp, idx) => ({
      id: wp.id,
      brandName: wp.name,
      genericComposition: wp.categoryName,
      strength: wp.packSize,
      dosageForm: 'OINTMENT',
      packSize: wp.packSize,
      mrp: wp.mrp || wp.price,
      sellingPrice: wp.price,
      manufacturer: wp.brand,
      barcode: `8901234500${100 + idx}`,
      rxRequired: wp.rxRequired,
      schedule: wp.rxRequired ? 'SCHEDULE_H' : 'OTC',
      storageConditions: 'Store in a cool dry place',
      therapeuticCategory: wp.categoryName,
      categoryName: wp.categoryName.toLowerCase().includes('nutrition')
        ? 'Nutrition Products'
        : wp.categoryName.toLowerCase().includes('device')
          ? 'Medical Device'
          : 'Healthcare Products',
      hsnCode: '33049990',
      imageUrl: wp.images?.[0],
    })
  );

  return [...medItems, ...extraWellness];
}

function buildInitialSaasDb(): MedNivoSaasDbState {
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem(MEDNIVO_SAAS_DB_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as MedNivoSaasDbState;
        if (parsed && Number(parsed.version) >= 7 && Array.isArray(parsed.tenants)) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted local cache
    }
  }
  // Cleared seeded pharmacies & medicines: only approved MedNivo-registered pharmacies appear
  return {
    version: 8,
    tenants: [],
    customProducts: [],
    archivedProductIds: [],
    branchStocks: {},
    missions: [],
    reservations: [],
    multiOrders: [],
    customerRequests: [],
    draftBills: [],
    customerOrders: [],
    invoicesByBranch: {},
    updatedAt: '1970-01-01T00:00:00.000Z',
  };
}

export function syncApprovedPharmaciesIntoSaasDb(
  approved: Array<{
    id: string;
    pharmacyId?: string | null;
    pharmacyName: string;
    ownerName: string;
    mobileNumber: string;
    location: string;
    district: string;
    city: string;
    state: string;
    pincode: string;
    drugLicenseNumber: string;
    gstNumber: string;
    openingHours?: string | null;
    deliverySupported: boolean;
    lat: number;
    lng: number;
  }>
): void {
  const current = loadSaasDb();
  const existingByBranch = new Map(current.tenants.map((t) => [t.branchId, t]));
  const nextTenants: RegisteredPharmacyTenant[] = approved.map((reg, idx) => {
    const branchId = reg.pharmacyId || `phm_${reg.id.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase()}`;
    const prev = existingByBranch.get(branchId);
    return {
      branchId,
      pharmacyId: branchId,
      pharmacyName: reg.pharmacyName,
      legalName: reg.pharmacyName,
      addressLine1: reg.location,
      locality: reg.district || reg.city,
      city: reg.city,
      pincode: reg.pincode,
      latitude: reg.lat,
      longitude: reg.lng,
      phone: reg.mobileNumber,
      gstin: reg.gstNumber,
      drugLicenseForm20: reg.drugLicenseNumber,
      drugLicenseForm21: reg.drugLicenseNumber,
      registeredPharmacistName: reg.ownerName,
      openingTime: (reg.openingHours || '08:00 AM - 10:00 PM').split('-')[0]?.trim() || '08:00 AM',
      closingTime: (reg.openingHours || '08:00 AM - 10:00 PM').split('-')[1]?.trim() || '10:00 PM',
      is24x7: false,
      hasDelivery: reg.deliverySupported,
      hasPickup: true,
      deliveryMinMinutes: 25,
      deliveryFeeInr: 0,
      isVerified: true,
      isActive: true,
      rating: prev?.rating ?? 4.9,
      reviewCount: prev?.reviewCount ?? 1,
      distanceMeters: prev?.distanceMeters ?? 550 + idx * 400,
    };
  });

  const nextStocks = { ...current.branchStocks };
  nextTenants.forEach((t) => {
    if (!nextStocks[t.branchId]) {
      nextStocks[t.branchId] = {};
    }
  });

  saveSaasDb(
    {
      ...current,
      tenants: nextTenants,
      branchStocks: nextStocks,
    },
    true
  );
}

export function loadSaasDb(): MedNivoSaasDbState {
  if (!memorySaasDb) {
    memorySaasDb = buildInitialSaasDb();
  }
  return memorySaasDb;
}

export function saveSaasDb(next: MedNivoSaasDbState, notify = true): void {
  const stamped: MedNivoSaasDbState = {
    ...next,
    updatedAt: new Date().toISOString(),
  };
  lastRemoteUpdatedAt = stamped.updatedAt;
  memorySaasDb = stamped;
  persistSaasDbSnapshot(stamped);
  if (notify && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DB_CHANGE_EVENT));
    void pushSaasDbToRemote(stamped);
  }
}

export function updateSaasDb(
  updater: (prev: MedNivoSaasDbState) => MedNivoSaasDbState
): MedNivoSaasDbState {
  const current = loadSaasDb();
  const next = updater(current);
  saveSaasDb(next, true);
  return next;
}

export function useMedNivoSaasDb(): [
  MedNivoSaasDbState,
  (updater: (prev: MedNivoSaasDbState) => MedNivoSaasDbState) => void,
] {
  const [db, setDb] = useState<MedNivoSaasDbState>(() => loadSaasDb());

  useEffect(() => {
    const sync = () => setDb(loadSaasDb());
    const syncRemote = () => {
      void pullSaasDbFromRemote(merged => setDb(merged));
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncRemote();
      }
    };

    window.addEventListener(DB_CHANGE_EVENT, sync);
    window.addEventListener('focus', syncRemote);
    window.addEventListener('online', syncRemote);
    document.addEventListener('visibilitychange', onVisibilityChange);
    const unsubscribeSse = mednivoApi.subscribeSaasEvents(syncRemote);
    const pollTimer = window.setInterval(syncRemote, 15000);

    syncRemote();

    return () => {
      window.removeEventListener(DB_CHANGE_EVENT, sync);
      window.removeEventListener('focus', syncRemote);
      window.removeEventListener('online', syncRemote);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearInterval(pollTimer);
      unsubscribeSse();
    };
  }, []);

  const mutate = (updater: (prev: MedNivoSaasDbState) => MedNivoSaasDbState) => {
    const next = updateSaasDb(updater);
    setDb(next);
  };

  return [db, mutate];
}

// Convert SaasProductRecord -> WellnessProduct so Website & Mobile App render pharmacy-added products seamlessly!
export function toConsumerWellnessProduct(
  prod: SaasProductRecord,
  providerBranchId?: string,
  overridePrice?: number,
  tenants?: RegisteredPharmacyTenant[],
  overrideDistanceMeters?: number
): WellnessProduct {
  const baseMatch = ALL_CATALOG_PRODUCTS.find(
    wp => wp.id === prod.id && wp.name.toLowerCase() === prod.brandName.toLowerCase()
  );
  const effectivePrice = overridePrice ?? prod.sellingPrice;
  const effectiveMrp = prod.mrp || baseMatch?.mrp || effectivePrice;
  const discountPercent =
    effectiveMrp > effectivePrice
      ? Math.round(((effectiveMrp - effectivePrice) / effectiveMrp) * 100)
      : baseMatch?.discountPercent || 0;
  const branchId = providerBranchId || prod.addedByBranchId || 'branch_01';
  const liveTenant = tenants?.find(t => t.branchId === branchId);
  const branch = SEEDED_BRANCHES.find(b => b.id === branchId);
  const providerName = liveTenant?.pharmacyName || branch?.branchName || 'MedNivo Partner Pharmacy';
  const distM = overrideDistanceMeters ?? liveTenant?.distanceMeters ?? 650;
  const packMatch = (prod.packSize || '').match(/(\d+)\s*(?:tab|cap|unit|strip|pc)/i);
  const parsedUnits = packMatch ? Number(packMatch[1]) : 0;
  const isStripForm = prod.dosageForm === 'TABLET' || prod.dosageForm === 'CAPSULE';
  const unitsPerPack =
    baseMatch?.unitsPerPack ??
    (parsedUnits > 1 ? parsedUnits : isStripForm ? 10 : 1);

  return {
    id: prod.id,
    name: prod.brandName || baseMatch?.name || 'MedNivo Product',
    brand: prod.manufacturer || baseMatch?.brand || 'MedNivo Partner',
    categoryId:
      baseMatch?.categoryId ||
      (prod.categoryName.toLowerCase().includes('nutrition')
        ? 'nutrition'
        : prod.categoryName.toLowerCase().includes('device')
          ? 'devices'
          : 'medicine'),
    medicineSubCategoryId: baseMatch?.medicineSubCategoryId,
    categoryName: prod.categoryName || baseMatch?.categoryName || 'Medicine',
    price: effectivePrice,
    mrp: effectiveMrp,
    discountPercent,
    rating: baseMatch?.rating ?? 4.8,
    reviewCount: baseMatch?.reviewCount ?? 42,
    packSize: prod.packSize || baseMatch?.packSize || (unitsPerPack > 1 ? `${unitsPerPack} ${prod.dosageForm === 'CAPSULE' ? 'Capsules' : 'Tablets'}` : '1 Pack'),
    unitsPerPack,
    dosageForm: prod.dosageForm,
    description:
      baseMatch?.description ||
      `${prod.genericComposition} (${prod.strength}) - ${prod.storageConditions}`,
    images: prod.imageUrl
      ? [prod.imageUrl]
      : baseMatch?.images?.length
        ? baseMatch.images
        : [
            'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80',
          ],
    rxRequired: prod.rxRequired,
    providerPharmacyId: branchId,
    providerPharmacyName: providerName,
    providerDistanceText: formatDistanceMeters(distM),
    weeklyOrders: baseMatch?.weeklyOrders ?? 120,
    repeatBuyRate: baseMatch?.repeatBuyRate ?? 0.45,
  };
}

export function getAllActiveSaasProducts(db: MedNivoSaasDbState): SaasProductRecord[] {
  const archived = new Set(db.archivedProductIds);
  const byId = new Map<string, SaasProductRecord>();
  db.customProducts.forEach(p => {
    if (!archived.has(p.id)) byId.set(p.id, p);
  });
  getBaseSaasCatalog().forEach(p => {
    if (!archived.has(p.id) && !byId.has(p.id)) byId.set(p.id, p);
  });
  return Array.from(byId.values());
}

/** Strict Owner-Admin scoped catalog for a single pharmacy branch */
export function getBranchOwnedSaasProducts(
  db: MedNivoSaasDbState,
  branchId: string
): SaasProductRecord[] {
  const stockMap = db.branchStocks[branchId] || {};
  return getAllActiveSaasProducts(db).filter(
    p => stockMap[p.id] !== undefined || p.addedByBranchId === branchId
  );
}

/** Consumer products strictly stocked & available in ONE specific pharmacy branch */
export function getConsumerProductsForBranch(
  db: MedNivoSaasDbState,
  branchId: string,
  locationText = 'Vastrapur, Ahmedabad - 380015'
): WellnessProduct[] {
  const refCoords = resolveCoordinatesFromLocation(locationText);
  const tenant = db.tenants.find(t => t.branchId === branchId);
  if (!tenant || !tenant.isActive || !tenant.isVerified) return [];
  const distM = haversineDistanceMeters(refCoords.lat, refCoords.lng, tenant.latitude, tenant.longitude);
  const stockMap = db.branchStocks[branchId] || {};
  return getAllActiveSaasProducts(db)
    .filter(p => {
      const st = stockMap[p.id];
      return st && st.quantity - st.reservedQty > 0;
    })
    .map(p => {
      const st = stockMap[p.id];
      return toConsumerWellnessProduct(p, branchId, st.sellingPrice, db.tenants, distM);
    });
}

/** Consumer products across Mobile App & Website strictly stocked by active registered pharmacies */
export function getAllConsumerStockedProducts(
  db: MedNivoSaasDbState,
  locationText = 'Vastrapur, Ahmedabad - 380015'
): WellnessProduct[] {
  const refCoords = resolveCoordinatesFromLocation(locationText);
  const activeTenants = db.tenants
    .filter(t => t.isActive && t.isVerified)
    .map(t => ({
      tenant: t,
      distM: haversineDistanceMeters(refCoords.lat, refCoords.lng, t.latitude, t.longitude),
    }))
    .sort((a, b) => a.distM - b.distM);

  const products = getAllActiveSaasProducts(db);
  const result: WellnessProduct[] = [];

  for (const prod of products) {
    let chosen: { tenant: RegisteredPharmacyTenant; distM: number; entry: BranchStockEntry } | null = null;
    for (const cand of activeTenants) {
      const st = db.branchStocks[cand.tenant.branchId]?.[prod.id];
      if (st && st.quantity - st.reservedQty > 0) {
        chosen = { tenant: cand.tenant, distM: cand.distM, entry: st };
        break;
      }
    }
    if (chosen) {
      result.push(
        toConsumerWellnessProduct(
          prod,
          chosen.tenant.branchId,
          chosen.entry.sellingPrice,
          db.tenants,
          chosen.distM
        )
      );
    }
  }
  return result;
}

// -------------------- MULTI-PRODUCT LIST PARSER & MINIMUM-PHARMACY SOLVER --------------------

export interface MultiListItem {
  productId: string;
  name: string;
  genericComposition: string;
  strength: string;
  packSize: string;
  mrp: number;
  price: number;
  qty: number;
  rxRequired: boolean;
  imageUrl?: string;
}

export interface PharmacyPlanStop {
  tenant: RegisteredPharmacyTenant;
  items: Array<MultiListItem & { unitPrice: number; availableQty: number; batchNumber: string }>;
  subtotal: number;
}

export interface MinimumPharmacyPlanResult {
  mode: 'SINGLE_PHARMACY' | 'MULTI_PHARMACY_SPLIT' | 'UNAVAILABLE';
  stops: PharmacyPlanStop[];
  unavailableItems: MultiListItem[];
  totalItemsRequested: number;
  totalItemsCovered: number;
  grandTotal: number;
}

export function parseMultiProductListInput(
  rawText: string,
  db: MedNivoSaasDbState
): { matched: MultiListItem[]; unmatchedLines: string[] } {
  const catalog = getAllActiveSaasProducts(db);
  const lines = rawText
    .split(/\r?\n|,|;/)
    .map(l => l.trim())
    .filter(Boolean);

  const matchedMap = new Map<string, MultiListItem>();
  const unmatchedLines: string[] = [];

  for (const line of lines) {
    // Extract optional qty e.g. "Augmentin 625 x2", "Dolo 650 - 3 strips", "2x Telma 40"
    let qty = 1;
    let queryClean = line;
    const prefixMatch = line.match(/^(\d+)\s*[xX*]?\s+(.+)$/);
    const suffixMatch = line.match(/^(.+?)\s*(?:x|X|\*|-|qty:?)\s*(\d+)\s*(?:strips?|tabs?|bottles?|packs?)?$/i);
    if (suffixMatch) {
      queryClean = suffixMatch[1].trim();
      qty = Math.max(1, parseInt(suffixMatch[2], 10) || 1);
    } else if (prefixMatch && prefixMatch[2].length >= 3) {
      qty = Math.max(1, parseInt(prefixMatch[1], 10) || 1);
      queryClean = prefixMatch[2].trim();
    }

    const qLower = queryClean.toLowerCase();
    // 1. Direct match across shared SaaS catalog (including custom pharmacy-added products)
    let hit =
      catalog.find(p => p.brandName.toLowerCase() === qLower) ||
      catalog.find(
        p =>
          p.brandName.toLowerCase().includes(qLower) ||
          p.genericComposition.toLowerCase().includes(qLower) ||
          qLower.includes(p.brandName.toLowerCase().split(' ')[0])
      );

    // 2. Fallback to fuzzy productMatcher
    if (!hit) {
      const m = findBestProductMatch(queryClean);
      const id = m.medicine?.id || m.wellnessProduct?.id;
      if (id) hit = catalog.find(p => p.id === id);
    }

    if (hit) {
      const existing = matchedMap.get(hit.id);
      if (existing) {
        existing.qty += qty;
      } else {
        matchedMap.set(hit.id, {
          productId: hit.id,
          name: hit.brandName,
          genericComposition: hit.genericComposition,
          strength: hit.strength,
          packSize: hit.packSize,
          mrp: hit.mrp,
          price: hit.sellingPrice,
          qty,
          rxRequired: hit.rxRequired,
          imageUrl: hit.imageUrl,
        });
      }
    } else {
      unmatchedLines.push(line);
    }
  }

  return { matched: Array.from(matchedMap.values()), unmatchedLines };
}

/**
 * Minimum-Pharmacy Set-Cover Solver:
 * - Prefers 1 single registered pharmacy if ALL requested items are in stock there.
 * - Otherwise greedily selects the pharmacy covering the MOST remaining items at each step
 *   (e.g. 10 items -> 7 at Pharmacy A + 3 at Pharmacy B -> 2 pharmacies, fewest possible!).
 */
export function solveMinimumPharmacyPlan(
  items: MultiListItem[],
  db: MedNivoSaasDbState
): MinimumPharmacyPlanResult {
  if (items.length === 0) {
    return {
      mode: 'SINGLE_PHARMACY',
      stops: [],
      unavailableItems: [],
      totalItemsRequested: 0,
      totalItemsCovered: 0,
      grandTotal: 0,
    };
  }

  const activeTenants = db.tenants.filter(t => t.isActive && t.isVerified);

  const getCoverableItems = (tenant: RegisteredPharmacyTenant, pool: MultiListItem[]) => {
    const stockMap = db.branchStocks[tenant.branchId] || {};
    return pool
      .filter(it => {
        const st = stockMap[it.productId];
        return st && st.quantity - st.reservedQty >= it.qty;
      })
      .map(it => {
        const st = stockMap[it.productId];
        return {
          ...it,
          unitPrice: st.sellingPrice,
          availableQty: st.quantity - st.reservedQty,
          batchNumber: st.batchNumber,
        };
      });
  };

  // 1. Check if ANY single registered pharmacy can fulfill ALL items at once
  const singlePharmacyCandidates = activeTenants
    .map(t => ({ tenant: t, covered: getCoverableItems(t, items) }))
    .filter(c => c.covered.length === items.length)
    .sort((a, b) => {
      const priceA = a.covered.reduce((s, it) => s + it.unitPrice * it.qty, 0);
      const priceB = b.covered.reduce((s, it) => s + it.unitPrice * it.qty, 0);
      if (priceA !== priceB) return priceA - priceB;
      return a.tenant.distanceMeters - b.tenant.distanceMeters;
    });

  if (singlePharmacyCandidates.length > 0) {
    const best = singlePharmacyCandidates[0];
    const subtotal = best.covered.reduce((s, it) => s + it.unitPrice * it.qty, 0);
    return {
      mode: 'SINGLE_PHARMACY',
      stops: [{ tenant: best.tenant, items: best.covered, subtotal }],
      unavailableItems: [],
      totalItemsRequested: items.length,
      totalItemsCovered: items.length,
      grandTotal: subtotal,
    };
  }

  // 2. Greedy Set-Cover: Minimize number of pharmacies!
  let remaining = [...items];
  const usedBranchIds = new Set<string>();
  const stops: PharmacyPlanStop[] = [];

  while (remaining.length > 0) {
    let bestTenant: RegisteredPharmacyTenant | null = null;
    let bestCovered: PharmacyPlanStop['items'] = [];
    let bestSubtotal = Number.MAX_SAFE_INTEGER;

    for (const tenant of activeTenants) {
      if (usedBranchIds.has(tenant.branchId)) continue;
      const covered = getCoverableItems(tenant, remaining);
      if (covered.length === 0) continue;
      const sub = covered.reduce((s, it) => s + it.unitPrice * it.qty, 0);

      if (
        covered.length > bestCovered.length ||
        (covered.length === bestCovered.length && sub < bestSubtotal)
      ) {
        bestTenant = tenant;
        bestCovered = covered;
        bestSubtotal = sub;
      }
    }

    if (!bestTenant || bestCovered.length === 0) break;

    usedBranchIds.add(bestTenant.branchId);
    stops.push({
      tenant: bestTenant,
      items: bestCovered,
      subtotal: bestSubtotal,
    });
    const coveredIds = new Set(bestCovered.map(c => c.productId));
    remaining = remaining.filter(r => !coveredIds.has(r.productId));
  }

  const totalItemsCovered = items.length - remaining.length;
  const grandTotal = stops.reduce((s, st) => s + st.subtotal, 0);

  return {
    mode:
      stops.length === 0
        ? 'UNAVAILABLE'
        : stops.length === 1 && remaining.length === 0
          ? 'SINGLE_PHARMACY'
          : 'MULTI_PHARMACY_SPLIT',
    stops,
    unavailableItems: remaining,
    totalItemsRequested: items.length,
    totalItemsCovered,
    grandTotal,
  };
}

export function commitMultiPharmacyOrderToSaasDb(
  plan: MinimumPharmacyPlanResult,
  fulfilmentType: 'DELIVERY' | 'PICKUP',
  sourceSurface: 'MOBILE_APP' | 'WEBSITE' | 'PHARMACY_APP',
  patientAlias = 'MedNivo User'
): MultiOrderRecord {
  const orderId = `MORD-${Math.floor(10000 + Math.random() * 89999)}`;
  const createdAt = new Date().toISOString();

  const stopsPayload: MultiOrderRecord['stops'] = [];
  const newMissions: MedRouteMissionOrder[] = [];
  const newReservations: StockReservationRecord[] = [];
  const newDraftBills: DraftReservationBillRecord[] = [];
  const newCustomerOrders: CustomerOrderRecord[] = [];

  plan.stops.forEach((stop, idx) => {
    const missionId = `MSN-${Math.floor(8000 + Math.random() * 1900) + idx}`;
    const reservationId = `RES-${Math.floor(5000 + Math.random() * 4900) + idx}-TK`;
    const otpCode = String(Math.floor(1000 + Math.random() * 9000));
    const qrToken = `MN-OTP-${otpCode}`;
    const gstTotal = Math.round(stop.subtotal * 0.12);
    const draftId = `draft_${Date.now()}_${idx}`;
    const draftNumber = `DRAFT-${Math.floor(2000 + Math.random() * 7900) + idx}`;
    const orderNumber = `ORD-2026-${Math.floor(3100 + Math.random() * 6800) + idx}`;
    const posItems: PosCartItem[] = stop.items.map(it => ({
      medicineId: it.productId,
      batchId: `${stop.tenant.branchId}_${it.productId}`,
      batchNumber: it.batchNumber,
      medicineName: it.name,
      genericComposition: it.genericComposition,
      strength: it.strength,
      schedule: it.rxRequired ? 'SCHEDULE_H' : 'OTC',
      rxRequired: it.rxRequired,
      mrp: it.mrp,
      sellingPrice: it.unitPrice,
      gstPercent: 12,
      discountPercent: 0,
      quantity: it.qty,
      availableQty: it.availableQty,
    }));

    newDraftBills.push({
      id: draftId,
      draftNumber,
      branchId: stop.tenant.branchId,
      reservationId,
      qrToken,
      customerAlias: patientAlias,
      customerPhone: '+91 98*** ***10',
      createdAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      items: posItems,
      subtotal: stop.subtotal,
      discountTotal: 0,
      gstTotal,
      grandTotal: stop.subtotal + gstTotal,
      status: 'DRAFT_RESERVED',
    });

    newCustomerOrders.push({
      id: `cord_${Date.now()}_${idx}`,
      orderNumber,
      createdAt,
      sourceSurface: sourceSurface === 'PHARMACY_APP' ? 'WEBSITE' : sourceSurface,
      branchId: stop.tenant.branchId,
      pharmacyName: stop.tenant.pharmacyName,
      customerName: patientAlias,
      customerPhone: '+91 98*** ***10',
      deliveryAddressText: stop.tenant.locality || stop.tenant.city,
      fulfilmentType,
      otpCode,
      otpVerified: false,
      status: 'PENDING_CONFIRMATION',
      items: posItems,
      subtotal: stop.subtotal,
      gstTotal,
      deliveryFee: 0,
      grandTotal: stop.subtotal + gstTotal,
      paymentMode: 'UPI',
      draftBillId: draftId,
      draftNumber,
      reservationId,
    });

    stopsPayload.push({
      branchId: stop.tenant.branchId,
      pharmacyName: stop.tenant.pharmacyName,
      missionId,
      reservationId,
      qrToken,
      items: stop.items.map(it => ({
        productId: it.productId,
        name: it.name,
        qty: it.qty,
        unitPrice: it.unitPrice,
      })),
      subtotal: stop.subtotal,
    });

    newMissions.push({
      id: `mr_${Date.now()}_${idx}`,
      missionId,
      customerOrderId: orderId,
      patientAlias: `${patientAlias} (${stop.tenant.branchId})`,
      distanceDisplay: `${(stop.tenant.distanceMeters / 1000).toFixed(1)} km away`,
      items: stop.items.map(it => ({
        medicineId: it.productId,
        medicineName: it.name,
        strength: it.strength,
        requestedQty: it.qty,
        availableQty: it.availableQty,
        mrp: it.mrp,
        quotedPrice: it.unitPrice,
      })),
      hasPrescription: stop.items.some(it => it.rxRequired),
      patientInstructions: `Multi-List ${fulfilmentType} order from ${sourceSurface.replace('_', ' ')}`,
      fulfilmentType,
      fulfilmentEta:
        fulfilmentType === 'DELIVERY' ? `${stop.tenant.deliveryMinMinutes} mins` : '15 mins pickup',
      receivedAgo: 'Just now',
      status: 'NEW',
    });

    stop.items.forEach((it, j) => {
      newReservations.push({
        id: `res_${Date.now()}_${idx}_${j}`,
        reservationId,
        missionId,
        medicineId: it.productId,
        medicineName: it.name,
        batchId: `${stop.tenant.branchId}_${it.productId}`,
        batchNumber: it.batchNumber,
        quantity: it.qty,
        expiresInMins: 60,
        qrToken,
        status: 'ACTIVE',
      });
    });
  });

  const record: MultiOrderRecord = {
    id: orderId,
    createdAt,
    sourceSurface,
    fulfilmentType,
    totalAmount: plan.grandTotal,
    pharmaciesCount: plan.stops.length,
    stops: stopsPayload,
  };

  updateSaasDb(prev => {
    const nextStocks = { ...prev.branchStocks };
    plan.stops.forEach(stop => {
      const bMap = { ...(nextStocks[stop.tenant.branchId] || {}) };
      stop.items.forEach(it => {
        const entry = bMap[it.productId];
        if (entry) {
          bMap[it.productId] = {
            ...entry,
            reservedQty: entry.reservedQty + it.qty,
            updatedAt: createdAt,
          };
        }
      });
      nextStocks[stop.tenant.branchId] = bMap;
    });

    return {
      ...prev,
      branchStocks: nextStocks,
      missions: [...newMissions, ...prev.missions],
      reservations: [...newReservations, ...prev.reservations],
      draftBills: [...newDraftBills, ...prev.draftBills],
      customerOrders: [...newCustomerOrders, ...(prev.customerOrders || [])],
      multiOrders: [record, ...prev.multiOrders],
    };
  });

  return record;
}

// -------------------- HITL MEDICINE REQUEST & DRAFT RESERVATION BILL ENGINE --------------------

export function evaluateRequestStockForBranch(
  req: CustomerMedicineRequestRecord,
  branchId: string,
  db: MedNivoSaasDbState
): CustomerRequestBranchApproval {
  const existing = req.branchApprovals[branchId];
  if (existing && existing.status !== 'PENDING_HITL') {
    return existing;
  }

  const tenant = db.tenants.find(t => t.branchId === branchId) || db.tenants[0];
  const catalog = getAllActiveSaasProducts(db);
  const stockMap = db.branchStocks[branchId] || {};

  const evaluatedLines: RequestEvaluatedLine[] = req.requestedItems.map(item => {
    const qLower = item.queryName.trim().toLowerCase();
    let prod =
      catalog.find(p => p.brandName.toLowerCase() === qLower) ||
      catalog.find(
        p =>
          p.brandName.toLowerCase().includes(qLower) ||
          p.genericComposition.toLowerCase().includes(qLower) ||
          qLower.includes(p.brandName.toLowerCase().split(' ')[0])
      );
    if (!prod) {
      const m = findBestProductMatch(item.queryName);
      const id = m.medicine?.id || m.wellnessProduct?.id;
      if (id) prod = catalog.find(p => p.id === id);
    }

    if (!prod) {
      return {
        queryName: item.queryName,
        productId: `unmatched_${qLower.replace(/\W+/g, '_')}`,
        brandName: item.queryName,
        genericComposition: 'Unmatched item',
        strength: '-',
        schedule: 'OTC',
        rxRequired: false,
        requestedQty: item.requestedQty,
        availableQty: 0,
        approvedQty: 0,
        batchNumber: '-',
        mrp: 0,
        unitPrice: 0,
      };
    }

    const st = stockMap[prod.id];
    const avail = st ? Math.max(0, st.quantity - st.reservedQty) : 0;
    const approvedQty = Math.min(item.requestedQty, avail);
    return {
      queryName: item.queryName,
      productId: prod.id,
      brandName: prod.brandName,
      genericComposition: prod.genericComposition,
      strength: prod.strength,
      schedule: prod.schedule,
      rxRequired: prod.rxRequired,
      requestedQty: item.requestedQty,
      availableQty: avail,
      approvedQty,
      batchNumber: st?.batchNumber || 'N/A',
      mrp: st?.mrp ?? prod.mrp,
      unitPrice: st?.sellingPrice ?? prod.sellingPrice,
    };
  });

  const fullyCoveredCount = evaluatedLines.filter(l => l.availableQty >= l.requestedQty).length;
  const anyAvailableCount = evaluatedLines.filter(l => l.availableQty > 0).length;
  const stockSummary: CustomerRequestBranchApproval['stockSummary'] =
    fullyCoveredCount === evaluatedLines.length && evaluatedLines.length > 0
      ? 'ALL_IN_STOCK'
      : anyAvailableCount > 0
        ? 'PARTIAL_STOCK'
        : 'OUT_OF_STOCK';

  const totalQuoted = evaluatedLines.reduce((s, l) => s + l.approvedQty * l.unitPrice, 0);

  return {
    branchId,
    pharmacyName: tenant.pharmacyName,
    locality: tenant.locality,
    distanceMeters: tenant.distanceMeters,
    stockSummary,
    status: existing?.status || 'PENDING_HITL',
    items: evaluatedLines,
    totalQuoted,
  };
}

export function submitCustomerMedicineRequestToSaasDb(params: {
  medicines: string[];
  attachmentLabel?: string;
  locationText: string;
  sourceSurface: 'MOBILE_APP' | 'WEBSITE';
  patientAlias?: string;
}): CustomerMedicineRequestRecord {
  const newReq: CustomerMedicineRequestRecord = {
    id: `CREQ-${Math.floor(510 + Math.random() * 480)}`,
    createdAt: new Date().toISOString(),
    sourceSurface: params.sourceSurface,
    patientAlias: params.patientAlias || 'MedNivo Patient',
    locationText: params.locationText,
    attachmentLabel: params.attachmentLabel,
    requestedItems: (params.medicines.length > 0 ? params.medicines : ['Dolo 650']).map(m => ({
      queryName: m,
      requestedQty: 1,
    })),
    branchApprovals: {},
  };

  updateSaasDb(prev => ({
    ...prev,
    customerRequests: [newReq, ...prev.customerRequests],
  }));

  return newReq;
}

export function approveCustomerRequestHitl(
  requestId: string,
  branchId: string,
  approvedLines: RequestEvaluatedLine[],
  staffName = 'Pharmacy Staff'
): void {
  updateSaasDb(prev => {
    const req = prev.customerRequests.find(r => r.id === requestId);
    if (!req) return prev;
    const baseEval = evaluateRequestStockForBranch(req, branchId, prev);
    const activeLines = approvedLines.filter(l => l.approvedQty > 0);
    const allMatch =
      approvedLines.length > 0 && approvedLines.every(l => l.approvedQty >= l.requestedQty);
    const totalQuoted = activeLines.reduce((s, l) => s + l.approvedQty * l.unitPrice, 0);

    const approval: CustomerRequestBranchApproval = {
      ...baseEval,
      items: approvedLines,
      totalQuoted,
      status: activeLines.length === 0 ? 'DECLINED' : allMatch ? 'APPROVED_ALL' : 'APPROVED_PARTIAL',
      stockSummary:
        activeLines.length === 0
          ? 'OUT_OF_STOCK'
          : allMatch
            ? 'ALL_IN_STOCK'
            : 'PARTIAL_STOCK',
      approvedByStaff: staffName,
      approvedAt: new Date().toISOString(),
    };

    return {
      ...prev,
      customerRequests: prev.customerRequests.map(r =>
        r.id === requestId
          ? {
              ...r,
              branchApprovals: { ...r.branchApprovals, [branchId]: approval },
            }
          : r
      ),
    };
  });
}

export function declineCustomerRequestHitl(
  requestId: string,
  branchId: string,
  staffName = 'Pharmacy Staff'
): void {
  updateSaasDb(prev => {
    const req = prev.customerRequests.find(r => r.id === requestId);
    if (!req) return prev;
    const baseEval = evaluateRequestStockForBranch(req, branchId, prev);
    return {
      ...prev,
      customerRequests: prev.customerRequests.map(r =>
        r.id === requestId
          ? {
              ...r,
              branchApprovals: {
                ...r.branchApprovals,
                [branchId]: {
                  ...baseEval,
                  status: 'DECLINED',
                  approvedByStaff: staffName,
                  approvedAt: new Date().toISOString(),
                },
              },
            }
          : r
      ),
    };
  });
}

export function reserveApprovedRequestFromConsumer(
  requestId: string,
  branchId: string
): DraftReservationBillRecord | null {
  let createdDraft: DraftReservationBillRecord | null = null;

  updateSaasDb(prev => {
    const req = prev.customerRequests.find(r => r.id === requestId);
    const approval = req?.branchApprovals[branchId];
    if (!req || !approval || approval.status === 'RESERVED' || approval.status === 'DECLINED') {
      return prev;
    }

    const reservationId = `RES-${Math.floor(6000 + Math.random() * 3500)}-TK`;
    const qrToken = `MN-QR-${Math.floor(1000 + Math.random() * 8999)}-VALID`;
    const draftId = `draft_${Date.now()}`;
    const draftNumber = `DRAFT-${Math.floor(1000 + Math.random() * 8999)}`;

    const nextStocks = { ...prev.branchStocks };
    const bMap = { ...(nextStocks[branchId] || {}) };
    const cartItems: PosCartItem[] = [];
    const newResRecords: StockReservationRecord[] = [];

    approval.items
      .filter(l => l.approvedQty > 0)
      .forEach((line, idx) => {
        const entry = bMap[line.productId];
        const batchNo = entry?.batchNumber || line.batchNumber;
        if (entry) {
          bMap[line.productId] = {
            ...entry,
            reservedQty: entry.reservedQty + line.approvedQty,
            updatedAt: new Date().toISOString(),
          };
        }

        cartItems.push({
          medicineId: line.productId,
          batchId: `${branchId}_${line.productId}`,
          batchNumber: batchNo,
          medicineName: line.brandName,
          genericComposition: line.genericComposition,
          strength: line.strength,
          schedule: line.schedule,
          rxRequired: line.rxRequired,
          mrp: line.mrp,
          sellingPrice: line.unitPrice,
          gstPercent: 12,
          discountPercent: 0,
          quantity: line.approvedQty,
          availableQty: entry ? entry.quantity : line.availableQty,
        });

        newResRecords.push({
          id: `res_${Date.now()}_${idx}`,
          reservationId,
          missionId: requestId,
          medicineId: line.productId,
          medicineName: line.brandName,
          batchId: `${branchId}_${line.productId}`,
          batchNumber: batchNo,
          quantity: line.approvedQty,
          expiresInMins: 60,
          qrToken,
          status: 'ACTIVE',
        });
      });

    nextStocks[branchId] = bMap;
    const subtotal = cartItems.reduce((s, c) => s + c.sellingPrice * c.quantity, 0);
    const gstTotal = Math.round(subtotal * 0.12);
    const grandTotal = subtotal + gstTotal;

    createdDraft = {
      id: draftId,
      draftNumber,
      branchId,
      reservationId,
      qrToken,
      requestId,
      customerAlias: req.patientAlias,
      customerPhone: '+91 98*** ***10',
      createdAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      items: cartItems,
      subtotal,
      discountTotal: 0,
      gstTotal,
      grandTotal,
      status: 'DRAFT_RESERVED',
    };

    return {
      ...prev,
      branchStocks: nextStocks,
      reservations: [...newResRecords, ...prev.reservations],
      draftBills: [createdDraft, ...prev.draftBills],
      customerRequests: prev.customerRequests.map(r =>
        r.id === requestId
          ? {
              ...r,
              branchApprovals: {
                ...r.branchApprovals,
                [branchId]: {
                  ...approval,
                  status: 'RESERVED',
                  reservationId,
                  draftBillId: draftId,
                  qrToken,
                },
              },
            }
          : r
      ),
    };
  });

  return createdDraft;
}

export function finalizeDraftBillInSaasDb(
  draftId: string,
  finalInvoiceNumber: string
): void {
  updateSaasDb(prev => {
    const draft = prev.draftBills.find(d => d.id === draftId);
    if (!draft || draft.status === 'FINALIZED') return prev;

    const nextStocks = { ...prev.branchStocks };
    const bMap = { ...(nextStocks[draft.branchId] || {}) };
    draft.items.forEach(it => {
      const entry = bMap[it.medicineId];
      if (entry) {
        bMap[it.medicineId] = {
          ...entry,
          quantity: Math.max(0, entry.quantity - it.quantity),
          reservedQty: Math.max(0, entry.reservedQty - it.quantity),
          updatedAt: new Date().toISOString(),
        };
      }
    });
    nextStocks[draft.branchId] = bMap;

    return {
      ...prev,
      branchStocks: nextStocks,
      reservations: prev.reservations.map(r =>
        r.reservationId === draft.reservationId ? { ...r, status: 'CONFIRMED' } : r
      ),
      draftBills: prev.draftBills.map(d =>
        d.id === draftId ? { ...d, status: 'FINALIZED', finalInvoiceNumber } : d
      ),
    };
  });
}

// -------------------- GEOLOCATION & NEARBY PHARMACY DATABASE RELATIONS --------------------

const LOCATION_COORDS_INDEX: Array<{ keywords: string[]; lat: number; lng: number }> = [
  { keywords: ['soni', 'vadaj', 'bhimjipura'], lat: 23.0631, lng: 72.5664 },
  { keywords: ['bodakdev', 'sg highway', 'titanium'], lat: 23.0373, lng: 72.5119 },
  { keywords: ['navrangpura', 'cg road', 'stadium'], lat: 23.0365, lng: 72.5611 },
  { keywords: ['satellite', 'prernatirth', 'jodhpur'], lat: 23.0232, lng: 72.5312 },
  { keywords: ['vastrapur', 'sunrise'], lat: 23.035, lng: 72.5293 },
  { keywords: ['paldi', 'mahalaxmi'], lat: 23.0125, lng: 72.5625 },
  { keywords: ['maninagar', 'rambaug'], lat: 22.9978, lng: 72.6022 },
  { keywords: ['thaltej', 'shilaj', 'drive-in'], lat: 23.051, lng: 72.502 },
  { keywords: ['bopal', 'sobo'], lat: 23.033, lng: 72.463 },
  { keywords: ['prahlad', 'vejalpur'], lat: 23.012, lng: 72.513 },
  { keywords: ['memnagar', 'gurukul'], lat: 23.047, lng: 72.538 },
  { keywords: ['gota', 'chandkheda', 'sabarmati'], lat: 23.095, lng: 72.55 },
  { keywords: ['ahmedabad', 'amdavad'], lat: 23.035, lng: 72.545 },
  { keywords: ['gandhinagar', 'infocity', 'sargasan'], lat: 23.2156, lng: 72.6369 },
  { keywords: ['surat', 'vesu', 'adajan'], lat: 21.1702, lng: 72.8311 },
  { keywords: ['vadodara', 'baroda', 'alkapuri'], lat: 22.3072, lng: 73.1812 },
  { keywords: ['rajkot', 'kalawad'], lat: 22.3039, lng: 70.8022 },
  { keywords: ['mumbai', 'andheri', 'bandra'], lat: 19.076, lng: 72.8777 },
  { keywords: ['pune', 'kothrud', 'hinjewadi'], lat: 18.5204, lng: 73.8567 },
  { keywords: ['delhi', 'new delhi', 'noida', 'gurgaon'], lat: 28.6139, lng: 77.209 },
  { keywords: ['bengaluru', 'bangalore', 'indiranagar'], lat: 12.9716, lng: 77.5946 },
  { keywords: ['hyderabad', 'gachibowli'], lat: 17.385, lng: 78.4867 },
  { keywords: ['jaipur', 'vaishali'], lat: 26.9124, lng: 75.7873 },
];

export function resolveCoordinatesFromLocation(
  addressOrLocation: string,
  cityHint = ''
): { lat: number; lng: number } {
  const combined = `${addressOrLocation} ${cityHint}`.toLowerCase().trim();
  for (const entry of LOCATION_COORDS_INDEX) {
    if (entry.keywords.some(k => combined.includes(k))) {
      // Tiny deterministic offset so multiple stores in the same city do not stack at identical coords
      const hash = combined.split('').reduce((s, c) => s + c.charCodeAt(0), 0);
      const jitterLat = ((hash % 15) - 7) * 0.0012;
      const jitterLng = (((hash * 7) % 15) - 7) * 0.0012;
      return { lat: entry.lat + jitterLat, lng: entry.lng + jitterLng };
    }
  }
  // Unrecognized city: place outside Ahmedabad radius so nearby vs explore-other works realistically
  const hash = combined.split('').reduce((s, c) => s + c.charCodeAt(0), 0) || 1;
  return {
    lat: 21.5 + (hash % 5) * 0.4,
    lng: 71.2 + ((hash * 3) % 5) * 0.4,
  };
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatDistanceMeters(meters: number): string {
  if (meters < 1000) return `${Math.max(50, Math.round(meters))} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

const DEFAULT_OFFERS = [
  'Flat 15% OFF on Wellness',
  'Free Delivery > ₹299',
  'Extra 10% OFF on Rx',
  '₹100 Cashback via UPI',
  'Jan Aushadhi MRP Savings',
  '10% Senior Citizen Discount',
  undefined,
  'Free Cold-Chain Pack',
];

export function toConsumerPharmacyCard(
  tenant: RegisteredPharmacyTenant,
  refCoords: { lat: number; lng: number },
  idx = 0
): NearbyPharmacyCardData {
  const distM = haversineDistanceMeters(
    refCoords.lat,
    refCoords.lng,
    tenant.latitude,
    tenant.longitude
  );
  const km = distM / 1000;
  const dynamicEta = Math.max(10, Math.round(8 + km * 6));
  const fullAddr = [tenant.addressLine1, tenant.locality, tenant.city, tenant.pincode]
    .filter(Boolean)
    .join(', ');
  return {
    id: tenant.branchId,
    name: tenant.pharmacyName,
    branchName: tenant.locality ? `${tenant.locality}, ${tenant.city}` : tenant.city,
    address: fullAddr,
    distanceMeters: distM,
    distanceDisplay: formatDistanceMeters(distM),
    googleRating: Number((tenant.rating || 4.7).toFixed(1)),
    googleReviewsCount: tenant.reviewCount || 410 + idx * 145,
    offerBadge: DEFAULT_OFFERS[idx % DEFAULT_OFFERS.length],
    isOpen24x7: tenant.is24x7,
    isAcceptingOrders: tenant.isActive !== false,
    deliveryEtaMins: tenant.deliveryMinMinutes || dynamicEta,
    rxUploadSupported: true,
    phone: tenant.phone,
  };
}

export function partitionPharmaciesByProximity(
  db: MedNivoSaasDbState,
  locationText: string,
  nearbyRadiusKm = 10,
  explicitCoords?: { lat: number; lng: number } | null
): {
  refCoords: { lat: number; lng: number };
  nearbyPharmacies: NearbyPharmacyCardData[];
  otherPharmacies: NearbyPharmacyCardData[];
  allPharmacies: NearbyPharmacyCardData[];
} {
  const refCoords = explicitCoords || resolveCoordinatesFromLocation(locationText);
  const maxMeters = nearbyRadiusKm * 1000;
  const activeVerified = db.tenants.filter(t => t.isVerified);
  const allPharmacies = activeVerified
    .map((t, idx) => toConsumerPharmacyCard(t, refCoords, idx))
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  return {
    refCoords,
    nearbyPharmacies: allPharmacies.filter(p => p.distanceMeters <= maxMeters),
    otherPharmacies: allPharmacies.filter(p => p.distanceMeters > maxMeters),
    allPharmacies,
  };
}

// -------------------- CUSTOMER DIRECT CHECKOUT ORDER -> DRAFT BILL -> OTP VERIFICATION -> FINAL BILL --------------------

export function placeCustomerOrderInSaasDb(params: {
  branchId: string;
  customerName: string;
  customerPhone?: string;
  deliveryAddressText: string;
  sourceSurface: 'MOBILE_APP' | 'WEBSITE';
  fulfilmentType: 'DELIVERY' | 'PICKUP';
  paymentMode: 'UPI' | 'CARD' | 'CASH';
  deliveryFee: number;
  items: Array<{
    productId: string;
    medicineName: string;
    genericComposition: string;
    strength: string;
    rxRequired: boolean;
    quantity: number;
    unitPrice: number;
    mrp: number;
    batchNumber?: string;
  }>;
}): CustomerOrderRecord {
  const otpCode = String(Math.floor(1000 + Math.random() * 9000));
  const orderNumber = `ORD-2026-${Math.floor(4000 + Math.random() * 5900)}`;
  const draftId = `draft_ord_${Date.now()}`;
  const draftNumber = `DRAFT-${Math.floor(3000 + Math.random() * 6900)}`;
  const reservationId = `RES-${Math.floor(6000 + Math.random() * 3900)}`;
  const createdAtIso = new Date().toISOString();
  let createdOrder!: CustomerOrderRecord;

  updateSaasDb(prev => {
    const tenant =
      prev.tenants.find(t => t.branchId === params.branchId) || prev.tenants[0];
    const targetBranchId = tenant.branchId;
    const nextStocks = { ...prev.branchStocks };
    const bMap = { ...(nextStocks[targetBranchId] || {}) };
    const posItems: PosCartItem[] = [];
    const newReservations: StockReservationRecord[] = [];

    params.items.forEach((it, idx) => {
      const entry = bMap[it.productId];
      const batchNo = entry?.batchNumber || it.batchNumber || `MN-${2510 + idx}`;
      if (entry) {
        bMap[it.productId] = {
          ...entry,
          reservedQty: entry.reservedQty + it.quantity,
          updatedAt: createdAtIso,
        };
      }
      posItems.push({
        medicineId: it.productId,
        batchId: `${targetBranchId}_${it.productId}`,
        batchNumber: batchNo,
        medicineName: it.medicineName,
        genericComposition: it.genericComposition,
        strength: it.strength,
        schedule: it.rxRequired ? 'SCHEDULE_H' : 'OTC',
        rxRequired: it.rxRequired,
        mrp: it.mrp,
        sellingPrice: it.unitPrice,
        gstPercent: 12,
        discountPercent: 0,
        quantity: it.quantity,
        availableQty: entry ? entry.quantity : 25,
      });

      newReservations.push({
        id: `res_ord_${Date.now()}_${idx}`,
        reservationId,
        missionId: orderNumber,
        medicineId: it.productId,
        medicineName: it.medicineName,
        batchId: `${targetBranchId}_${it.productId}`,
        batchNumber: batchNo,
        quantity: it.quantity,
        expiresInMins: 90,
        qrToken: `MN-OTP-${otpCode}`,
        status: 'ACTIVE',
      });
    });

    nextStocks[targetBranchId] = bMap;

    const subtotal = Number(
      posItems.reduce((s, it) => s + it.sellingPrice * it.quantity, 0).toFixed(2)
    );
    const gstTotal = Math.round(subtotal * 0.12);
    const grandTotal = Math.round(subtotal + gstTotal + params.deliveryFee);

    const newDraft: DraftReservationBillRecord = {
      id: draftId,
      draftNumber,
      branchId: targetBranchId,
      reservationId,
      qrToken: `OTP-${otpCode}`,
      requestId: orderNumber,
      customerAlias: params.customerName || 'MedNivo Customer',
      customerPhone: params.customerPhone || '+91 98250 11223',
      createdAt: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      items: posItems,
      subtotal,
      discountTotal: 0,
      gstTotal,
      grandTotal,
      status: 'DRAFT_RESERVED',
    };

    createdOrder = {
      id: `cord_${Date.now()}`,
      orderNumber,
      createdAt: createdAtIso,
      sourceSurface: params.sourceSurface,
      branchId: targetBranchId,
      pharmacyName: tenant.pharmacyName,
      customerName: params.customerName || 'MedNivo Customer',
      customerPhone: params.customerPhone || '+91 98250 11223',
      deliveryAddressText: params.deliveryAddressText,
      fulfilmentType: params.fulfilmentType,
      otpCode,
      otpVerified: false,
      status: 'PENDING_CONFIRMATION',
      items: posItems,
      subtotal,
      gstTotal,
      deliveryFee: params.deliveryFee,
      grandTotal,
      paymentMode: params.paymentMode,
      draftBillId: draftId,
      draftNumber,
      reservationId,
    };

    return {
      ...prev,
      branchStocks: nextStocks,
      reservations: [...newReservations, ...prev.reservations],
      draftBills: [newDraft, ...prev.draftBills],
      customerOrders: [createdOrder, ...(prev.customerOrders || [])],
    };
  });

  return createdOrder;
}

export function confirmCustomerOrderInSaasDb(orderId: string): void {
  updateSaasDb(prev => ({
    ...prev,
    customerOrders: (prev.customerOrders || []).map(o => {
      if (o.id !== orderId || o.status !== 'PENDING_CONFIRMATION') return o;
      const tenant = prev.tenants.find(t => t.branchId === o.branchId);
      return {
        ...o,
        status: 'CONFIRMED_RESERVED',
        estimatedMinutes: tenant?.deliveryMinMinutes || 25,
      };
    }),
  }));
}

export function rejectAndReplanCustomerOrderInSaasDb(
  orderId: string,
  reason = 'Out of stock at counter'
): { replannedTo?: string; cancelled?: boolean } {
  let outcome: { replannedTo?: string; cancelled?: boolean } = {};

  updateSaasDb(prev => {
    const target = (prev.customerOrders || []).find(o => o.id === orderId);
    if (!target) return prev;

    const nowIso = new Date().toISOString();
    const nextStocks = { ...prev.branchStocks };

    // 1. Release reserved stock on rejecting branch
    const oldMap = { ...(nextStocks[target.branchId] || {}) };
    target.items.forEach(it => {
      const entry = oldMap[it.medicineId];
      if (entry) {
        oldMap[it.medicineId] = {
          ...entry,
          reservedQty: Math.max(0, entry.reservedQty - it.quantity),
          updatedAt: nowIso,
        };
      }
    });
    nextStocks[target.branchId] = oldMap;

    const rejectedSet = new Set<string>([
      target.branchId,
      ...(target.rejectedHistory || []).map(h => h.branchId),
    ]);

    // 2. Find alternate branch (prefer branch_02 Micro Labs Ltd if stocked, else nearest stocked)
    const candidateTenants = [...prev.tenants]
      .filter(t => !rejectedSet.has(t.branchId) && t.isActive)
      .sort((a, b) => {
        if (a.branchId === 'branch_02') return -1;
        if (b.branchId === 'branch_02') return 1;
        return (a.distanceMeters || 9999) - (b.distanceMeters || 9999);
      });

    const altTenant = candidateTenants.find(t => {
      const bMap = nextStocks[t.branchId] || {};
      return target.items.every(it => {
        const entry = bMap[it.medicineId];
        return entry && entry.quantity - entry.reservedQty >= it.quantity;
      });
    });

    const updatedHistory = [
      ...(target.rejectedHistory || []),
      {
        branchId: target.branchId,
        pharmacyName: target.pharmacyName,
        reason,
        rejectedAt: nowIso,
      },
    ];

    // Mark old draft & reservation as CANCELLED
    const nextDrafts = prev.draftBills.map(d =>
      d.id === target.draftBillId ? { ...d, status: 'CANCELLED' as const } : d
    );
    const nextReservations = prev.reservations.map(r =>
      r.reservationId === target.reservationId ? { ...r, status: 'CANCELLED' as const } : r
    );

    if (!altTenant) {
      outcome = { cancelled: true };
      return {
        ...prev,
        branchStocks: nextStocks,
        draftBills: nextDrafts,
        reservations: nextReservations,
        customerOrders: (prev.customerOrders || []).map(o =>
          o.id === orderId
            ? {
                ...o,
                status: 'CANCELLED',
                rejectedHistory: updatedHistory,
                replannedMessage: `${target.pharmacyName} rejected this order (${reason}). No alternate pharmacy currently has live stock.`,
              }
            : o
        ),
      };
    }

    // 3. Reserve stock & create new draft bill + reservation on alternate branch (e.g. Micro Labs Ltd)
    const newDraftId = `draft_replan_${Date.now()}`;
    const newDraftNumber = `DRAFT-${Math.floor(3000 + Math.random() * 6900)}`;
    const newReservationId = `RES-${Math.floor(6000 + Math.random() * 3900)}`;
    const altMap = { ...(nextStocks[altTenant.branchId] || {}) };

    const newPosItems = target.items.map((it, idx) => {
      const entry = altMap[it.medicineId];
      if (entry) {
        altMap[it.medicineId] = {
          ...entry,
          reservedQty: entry.reservedQty + it.quantity,
          updatedAt: nowIso,
        };
      }
      return {
        ...it,
        batchId: `${altTenant.branchId}_${it.medicineId}`,
        batchNumber: entry?.batchNumber || it.batchNumber || `MN-${2610 + idx}`,
      };
    });
    nextStocks[altTenant.branchId] = altMap;

    const replannedDraft: DraftReservationBillRecord = {
      id: newDraftId,
      draftNumber: newDraftNumber,
      branchId: altTenant.branchId,
      reservationId: newReservationId,
      missionId: target.orderNumber,
      customerName: target.customerName,
      customerPhone: target.customerPhone,
      items: newPosItems,
      subtotal: target.subtotal,
      gstTotal: target.gstTotal,
      grandTotal: target.grandTotal,
      status: 'DRAFT_RESERVED',
      createdAt: nowIso,
    };

    const replannedReservations: StockReservationRecord[] = newPosItems.map((it, idx) => ({
      id: `res_replan_${Date.now()}_${idx}`,
      reservationId: newReservationId,
      missionId: target.orderNumber,
      medicineId: it.medicineId,
      medicineName: it.medicineName,
      batchId: it.batchId,
      batchNumber: it.batchNumber,
      quantity: it.quantity,
      expiresInMins: 90,
      qrToken: `MN-OTP-${target.otpCode}`,
      status: 'ACTIVE',
    }));

    const replanMsg = `${target.pharmacyName} rejected your order (${reason}) — automatically replanned & requested to ${altTenant.pharmacyName} (in stock).`;
    outcome = { replannedTo: altTenant.pharmacyName };

    return {
      ...prev,
      branchStocks: nextStocks,
      reservations: [...replannedReservations, ...nextReservations],
      draftBills: [replannedDraft, ...nextDrafts],
      customerOrders: (prev.customerOrders || []).map(o =>
        o.id === orderId
          ? {
              ...o,
              branchId: altTenant.branchId,
              pharmacyName: altTenant.pharmacyName,
              draftBillId: newDraftId,
              draftNumber: newDraftNumber,
              reservationId: newReservationId,
              items: newPosItems,
              status: 'PENDING_CONFIRMATION',
              rejectedHistory: updatedHistory,
              replannedMessage: replanMsg,
            }
          : o
      ),
    };
  });

  return outcome;
}

export function verifyOtpAndFinalizeCustomerOrderInSaasDb(
  orderId: string,
  enteredOtp: string,
  finalInvoiceNumber: string
): { ok: true; order: CustomerOrderRecord } | { ok: false; error: string } {
  const db = loadSaasDb();
  const target = (db.customerOrders || []).find(o => o.id === orderId);
  if (!target) {
    return { ok: false, error: 'Order not found in MedNivo database.' };
  }
  if (target.otpCode !== enteredOtp.trim()) {
    return {
      ok: false,
      error: `Invalid 4-digit OTP. Ask customer for exact ${target.fulfilmentType === 'DELIVERY' ? 'Delivery' : 'Pickup'} OTP.`,
    };
  }

  let updatedOrder: CustomerOrderRecord = {
    ...target,
    otpVerified: true,
    status:
      target.fulfilmentType === 'DELIVERY'
        ? 'COMPLETED_DELIVERED'
        : 'COMPLETED_PICKED_UP',
    finalInvoiceNumber,
    deliveredAt: new Date().toISOString(),
  };

  updateSaasDb(prev => {
    const draft = prev.draftBills.find(d => d.id === target.draftBillId);
    const nextStocks = { ...prev.branchStocks };
    const bMap = { ...(nextStocks[target.branchId] || {}) };
    if (!draft || draft.status !== 'FINALIZED') {
      target.items.forEach(it => {
        const entry = bMap[it.medicineId];
        if (entry) {
          bMap[it.medicineId] = {
            ...entry,
            quantity: Math.max(0, entry.quantity - it.quantity),
            reservedQty: Math.max(0, entry.reservedQty - it.quantity),
            updatedAt: new Date().toISOString(),
          };
        }
      });
    }
    nextStocks[target.branchId] = bMap;

    return {
      ...prev,
      branchStocks: nextStocks,
      reservations: prev.reservations.map(r =>
        r.reservationId === target.reservationId ? { ...r, status: 'CONFIRMED' } : r
      ),
      draftBills: prev.draftBills.map(d =>
        d.id === target.draftBillId
          ? { ...d, status: 'FINALIZED', finalInvoiceNumber }
          : d
      ),
      customerOrders: (prev.customerOrders || []).map(o =>
        o.id === orderId ? updatedOrder : o
      ),
    };
  });

  return { ok: true, order: updatedOrder };
}

/** Toggle whether a pharmacy branch is Checked In (Accepting Orders) or Checked Out (Closed) on Mobile App & Website */
export function setPharmacyAcceptingOrders(branchId: string, isAccepting: boolean): void {
  updateSaasDb(prev => ({
    ...prev,
    tenants: prev.tenants.map(t =>
      t.branchId === branchId
        ? { ...t, isActive: isAccepting, updatedAt: new Date().toISOString() }
        : t
    ),
  }));
}
