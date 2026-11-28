import type {
  Pharmacy,
  PharmacyBranch,
  LiveStockSignal,
  EvaluatedPharmacyStock,
  AvailabilityStatus,
  FreshnessConfig,
  PharmacyFilterOptions,
  PharmacySortOption,
  PharmacyComparisonData,
  TeroMedConfirmationResponse,
} from '@mednivo/types';
import { SEEDED_PHARMACIES, SEEDED_BRANCHES, generateInitialInventorySignals } from '@mednivo/types';
import type { ITeroMedAdapter } from './teromed-adapter.ts';

export const DEFAULT_FRESHNESS_CONFIG: FreshnessConfig = {
  liveSyncMaxAgeMinutes: 30,          // POS sync <= 30 mins
  recentConfirmationMaxAgeMinutes: 120, // Manual verification <= 2 hours
  staleThresholdHours: 24,            // Anything older than 24 hours is UNKNOWN
};

export class PharmacyService {
  private pharmacies: Map<string, Pharmacy>;
  private branches: Map<string, PharmacyBranch>;
  private signals: Map<string, LiveStockSignal>; // key: `${branchId}_${productId}`
  private favourites: Set<string>; // Set of branchId
  private config: FreshnessConfig;
  private teromedAdapter: ITeroMedAdapter;

  constructor(
    teromedAdapter: ITeroMedAdapter,
    config: FreshnessConfig = DEFAULT_FRESHNESS_CONFIG,
    initialSignals?: LiveStockSignal[]
  ) {
    this.teromedAdapter = teromedAdapter;
    this.config = config;
    this.pharmacies = new Map();
    this.branches = new Map();
    this.signals = new Map();
    this.favourites = new Set();

    for (const p of SEEDED_PHARMACIES) {
      this.pharmacies.set(p.id, p);
    }
    for (const b of SEEDED_BRANCHES) {
      this.branches.set(b.id, b);
    }

    const defaultSignals = initialSignals || generateInitialInventorySignals();
    for (const s of defaultSignals) {
      this.signals.set(`${s.branchId}_${s.productId}`, s);
    }
  }

  /**
   * PostGIS WGS-84 Haversine spherical distance calculation
   */
  calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  /**
   * Convenience lookup for UI components (maps to evaluated stock list)
   */
  findNearby(options: { userLat: number; userLng: number; radiusKm?: number; city?: string }) {
    const list = this.searchNearbyPharmacies(options.userLat, options.userLng, {
      city: options.city,
      maxDistanceKm: options.radiusKm,
    });
    return list.map(item => ({
      id: item.branch.id,
      branchId: item.branch.id,
      name: `${item.pharmacy.name} - ${item.branch.branchName}`,
      address: item.branch.address,
      distanceKm: item.distanceKm,
      pharmacy: item.pharmacy,
      branch: item.branch,
      evaluatedStock: item,
    }));
  }

  /**
   * Determine whether the pharmacy branch is currently open
   */
  checkIsOpenNow(branch: PharmacyBranch, currentTime: Date = new Date()): boolean {
    if (branch.is24x7) return true;

    const currentMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
    const [openH, openM] = branch.openingTime.split(':').map(Number);
    const [closeH, closeM] = branch.closingTime.split(':').map(Number);
    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    if (closeMinutes >= openMinutes) {
      return currentMinutes >= openMinutes && currentMinutes <= closeMinutes;
    } else {
      // Overnight opening hours
      return currentMinutes >= openMinutes || currentMinutes <= closeMinutes;
    }
  }

  /**
   * Freshness State Machine Evaluator
   * Strict adherence to MEDNIVO_SPEC: Never present stale stock as live.
   */
  evaluateFreshness(
    signal: LiveStockSignal | undefined,
    currentTime: Date = new Date()
  ): {
    status: AvailabilityStatus;
    availableQuantity: number;
    freshnessLabel: string;
    freshnessSubtext: string;
    sourceOfConfirmation: string;
    lastUpdatedDisplay: string;
    canRequestConfirmation: boolean;
  } {
    if (!signal) {
      return {
        status: 'UNKNOWN',
        availableQuantity: 0,
        freshnessLabel: 'Stock Status Unverified',
        freshnessSubtext: 'No inventory signal recorded for this store',
        sourceOfConfirmation: 'Not Reported',
        lastUpdatedDisplay: 'No record',
        canRequestConfirmation: false,
      };
    }

    const availableQuantity = Math.max(0, signal.totalStockQuantity - signal.allocatedQuantity);
    const nowMs = currentTime.getTime();
    const syncMs = new Date(signal.lastSyncedAt).getTime();
    const syncAgeMinutes = (nowMs - syncMs) / (1000 * 60);

    const confMs = signal.lastConfirmedAt ? new Date(signal.lastConfirmedAt).getTime() : 0;
    const confirmationAgeMinutes = signal.lastConfirmedAt ? (nowMs - confMs) / (1000 * 60) : Infinity;

    // 1. Out of Stock check
    if (availableQuantity <= 0) {
      return {
        status: 'OUT_OF_STOCK',
        availableQuantity: 0,
        freshnessLabel: 'Out of Stock',
        freshnessSubtext: '0 units currently available on pharmacy shelf',
        sourceOfConfirmation: signal.syncSource === 'TEROMED_POS' ? 'TeroMed POS Sync' : 'Pharmacist Reported',
        lastUpdatedDisplay: this.formatRelativeTime(syncAgeMinutes),
        canRequestConfirmation: false,
      };
    }

    // 2. Live Synced Tier (POS sync <= 30 minutes)
    if (syncAgeMinutes <= this.config.liveSyncMaxAgeMinutes) {
      const mins = Math.max(1, Math.round(syncAgeMinutes));
      return {
        status: 'LIVE_SYNCED',
        availableQuantity,
        freshnessLabel: 'Live Synced',
        freshnessSubtext: `Updated directly from pharmacy billing POS ${mins}m ago`,
        sourceOfConfirmation: 'TeroMed Live POS Sync',
        lastUpdatedDisplay: `${mins}m ago`,
        canRequestConfirmation: false,
      };
    }

    // 3. Recently Confirmed Tier (Manual confirmation <= 2 hours)
    if (confirmationAgeMinutes <= this.config.recentConfirmationMaxAgeMinutes) {
      const mins = Math.max(1, Math.round(confirmationAgeMinutes));
      return {
        status: 'RECENTLY_CONFIRMED',
        availableQuantity,
        freshnessLabel: 'Recently Confirmed',
        freshnessSubtext: `Pharmacist on duty verified shelf stock ${mins}m ago`,
        sourceOfConfirmation: 'Pharmacist Counter Check',
        lastUpdatedDisplay: `${mins}m ago`,
        canRequestConfirmation: false,
      };
    }

    // 4. Confirmation Required Tier (Sync 30m - 24 hours old)
    if (syncAgeMinutes <= this.config.staleThresholdHours * 60) {
      const hours = Math.round(syncAgeMinutes / 60 * 10) / 10;
      return {
        status: 'CONFIRMATION_REQUIRED',
        availableQuantity,
        freshnessLabel: 'Confirmation Required',
        freshnessSubtext: `Stock sync is ${hours}h old. Tap 'Ask pharmacy to confirm' before travel`,
        sourceOfConfirmation: 'Prior POS Sync (Pending Check)',
        lastUpdatedDisplay: `${hours}h ago`,
        canRequestConfirmation: true,
      };
    }

    // 5. Unknown / Stale Fallback (> 24 hours)
    const days = Math.round(syncAgeMinutes / (60 * 24));
    return {
      status: 'UNKNOWN',
      availableQuantity,
      freshnessLabel: 'Stock Status Unverified',
      freshnessSubtext: `No stock update in over ${days > 1 ? `${days} days` : '24 hours'}. Cannot guarantee availability.`,
      sourceOfConfirmation: 'Stale Record (>24h)',
      lastUpdatedDisplay: `Over ${days > 1 ? `${days}d` : '24h'} ago`,
      canRequestConfirmation: false,
    };
  }

  private formatRelativeTime(minutes: number): string {
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${Math.round(minutes)}m ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    return `${days}d ago`;
  }

  /**
   * Search nearby pharmacies with multi-faceted filtering and sorting
   */
  searchNearbyPharmacies(
    userLat: number,
    userLon: number,
    filters: PharmacyFilterOptions = {},
    sortOption: PharmacySortOption = 'CLOSEST',
    currentTime: Date = new Date()
  ): EvaluatedPharmacyStock[] {
    const targetMedicineId = filters.searchMedicineId || 'med_001';
    const results: EvaluatedPharmacyStock[] = [];

    for (const branch of this.branches.values()) {
      if (!branch.isActive) continue;

      const pharmacy = this.pharmacies.get(branch.pharmacyId);
      if (!pharmacy) continue;

      // City filter
      if (filters.city && branch.city.toLowerCase() !== filters.city.toLowerCase()) {
        continue;
      }

      // Favourites filter
      if (filters.onlyFavourites && !this.favourites.has(branch.id)) {
        continue;
      }

      // Distance calculation
      const distanceKm = this.calculateDistanceKm(userLat, userLon, branch.latitude, branch.longitude);
      if (filters.maxDistanceKm && distanceKm > filters.maxDistanceKm) {
        continue;
      }

      // Open now filter
      const isOpenNow = this.checkIsOpenNow(branch, currentTime);
      if (filters.openNow && !isOpenNow) {
        continue;
      }

      // Pickup filter
      if (filters.hasPickup && !branch.hasPickup) {
        continue;
      }

      // Delivery filter
      if (filters.hasDelivery && !branch.hasDelivery) {
        continue;
      }

      // Verified filter
      if (filters.verifiedOnly && !pharmacy.isVerified) {
        continue;
      }

      // Cold chain filter
      if (filters.coldChainOnly && !branch.hasColdChain) {
        continue;
      }

      // Query text filter (pharmacy name, locality, street)
      if (filters.query && filters.query.trim().length > 0) {
        const q = filters.query.toLowerCase().trim();
        const matchesName = pharmacy.tradeName.toLowerCase().includes(q) ||
          (pharmacy.tradeNameGu && pharmacy.tradeNameGu.includes(q)) ||
          (pharmacy.tradeNameHi && pharmacy.tradeNameHi.includes(q));
        const matchesLocality = branch.locality.toLowerCase().includes(q) ||
          branch.addressLine1.toLowerCase().includes(q) ||
          branch.city.toLowerCase().includes(q);
        if (!matchesName && !matchesLocality) {
          continue;
        }
      }

      // Signal & Freshness Evaluation
      const signalKey = `${branch.id}_${targetMedicineId}`;
      const signal = this.signals.get(signalKey);
      const freshness = this.evaluateFreshness(signal, currentTime);

      // Availability tier filter
      if (filters.availabilityTier && filters.availabilityTier !== 'ALL') {
        if (freshness.status !== filters.availabilityTier) {
          continue;
        }
      }

      // Pricing & MRP calculation
      const mrp = 201.20; // Default reference MRP for med_001
      const sellingPrice = signal ? signal.sellingPriceInr : mrp;
      const discountPercent = mrp > 0 ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

      const operatingHoursDisplay = branch.is24x7 
        ? 'Open 24 Hours' 
        : `Open ${branch.openingTime} - ${branch.closingTime}`;

      results.push({
        pharmacy,
        branch,
        signal: signal || {
          id: `virtual_${branch.id}`,
          branchId: branch.id,
          productId: targetMedicineId,
          batchNumber: 'N/A',
          expiryDate: 'N/A',
          totalStockQuantity: 0,
          allocatedQuantity: 0,
          sellingPriceInr: mrp,
          lastSyncedAt: new Date(0).toISOString(),
          lastConfirmedAt: null,
          confidenceTier: 'UNKNOWN',
          syncSource: 'TEROMED_POS',
        },
        medicineId: targetMedicineId,
        sellingPrice,
        mrp,
        discountPercent: Math.max(0, discountPercent),
        availabilityStatus: freshness.status,
        availableQuantity: freshness.availableQuantity,
        freshnessLabel: freshness.freshnessLabel,
        freshnessSubtext: freshness.freshnessSubtext,
        distanceKm,
        isOpenNow,
        operatingHoursDisplay,
        sourceOfConfirmation: freshness.sourceOfConfirmation,
        lastUpdatedDisplay: freshness.lastUpdatedDisplay,
        canRequestConfirmation: freshness.canRequestConfirmation,
      });
    }

    // Apply Sorting
    return this.sortResults(results, sortOption);
  }

  private sortResults(results: EvaluatedPharmacyStock[], sortOption: PharmacySortOption): EvaluatedPharmacyStock[] {
    const tierRanks: Record<AvailabilityStatus, number> = {
      LIVE_SYNCED: 5,
      RECENTLY_CONFIRMED: 4,
      CONFIRMATION_REQUIRED: 3,
      UNKNOWN: 2,
      OUT_OF_STOCK: 1,
    };

    return results.sort((a, b) => {
      if (sortOption === 'CLOSEST') {
        return a.distanceKm - b.distanceKm;
      }

      if (sortOption === 'AVAILABILITY') {
        const rankDiff = tierRanks[b.availabilityStatus] - tierRanks[a.availabilityStatus];
        if (rankDiff !== 0) return rankDiff;
        return a.distanceKm - b.distanceKm;
      }

      if (sortOption === 'PRICE_ASC') {
        const priceDiff = a.sellingPrice - b.sellingPrice;
        if (Math.abs(priceDiff) > 0.1) return priceDiff;
        return a.distanceKm - b.distanceKm;
      }

      if (sortOption === 'CONVENIENCE') {
        // Convenience score: high openNow bonus, low delivery time, low distance
        const scoreA = (a.isOpenNow ? 50 : 0) + (a.branch.hasDelivery ? 30 : 0) - (a.distanceKm * 5);
        const scoreB = (b.isOpenNow ? 50 : 0) + (b.branch.hasDelivery ? 30 : 0) - (b.distanceKm * 5);
        return scoreB - scoreA;
      }

      return 0;
    });
  }

  /**
   * Action: "Ask pharmacy to confirm"
   * Triggers mock TeroMed POS adapter, transitions status to RECENTLY_CONFIRMED
   */
  async requestPharmacistConfirmation(
    branchId: string, 
    productId: string
  ): Promise<TeroMedConfirmationResponse> {
    const response = await this.teromedAdapter.requestPharmacistConfirmation(branchId, productId);

    if (response.success) {
      const signalKey = `${branchId}_${productId}`;
      let signal = this.signals.get(signalKey);
      if (signal) {
        signal.lastConfirmedAt = response.confirmedAt;
        signal.totalStockQuantity = response.confirmedQuantity;
        signal.confidenceTier = 'RECENTLY_CONFIRMED';
        signal.syncSource = 'PHARMACIST_MANUAL';
      } else {
        signal = {
          id: `sig_${Date.now()}`,
          branchId,
          productId,
          batchNumber: 'BT-CONF-001',
          expiryDate: '2026-12',
          totalStockQuantity: response.confirmedQuantity,
          allocatedQuantity: 0,
          sellingPriceInr: 201.20,
          lastSyncedAt: response.confirmedAt,
          lastConfirmedAt: response.confirmedAt,
          confidenceTier: 'RECENTLY_CONFIRMED',
          syncSource: 'PHARMACIST_MANUAL',
        };
        this.signals.set(signalKey, signal);
      }
    }

    return response;
  }

  /**
   * Favourites Management
   */
  toggleFavourite(branchId: string): boolean {
    if (this.favourites.has(branchId)) {
      this.favourites.delete(branchId);
      return false;
    } else {
      this.favourites.add(branchId);
      return true;
    }
  }

  isFavourite(branchId: string): boolean {
    return this.favourites.has(branchId);
  }

  /**
   * Side-by-side Pharmacy Comparison Analyzer
   */
  comparePharmacies(
    branchIds: string[], 
    medicineId: string, 
    userLat: number = 23.0338, 
    userLon: number = 72.5850,
    currentTime: Date = new Date()
  ): PharmacyComparisonData {
    const list: EvaluatedPharmacyStock[] = [];

    for (const bId of branchIds) {
      const branch = this.branches.get(bId);
      if (!branch) continue;
      const pharmacy = this.pharmacies.get(branch.pharmacyId);
      if (!pharmacy) continue;

      const signalKey = `${bId}_${medicineId}`;
      const signal = this.signals.get(signalKey);
      const freshness = this.evaluateFreshness(signal, currentTime);
      const distanceKm = this.calculateDistanceKm(userLat, userLon, branch.latitude, branch.longitude);

      const mrp = 201.20;
      const sellingPrice = signal ? signal.sellingPriceInr : mrp;
      const discountPercent = mrp > 0 ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

      list.push({
        pharmacy,
        branch,
        signal: signal || {
          id: `comp_${bId}`,
          branchId: bId,
          productId: medicineId,
          batchNumber: 'N/A',
          expiryDate: 'N/A',
          totalStockQuantity: 0,
          allocatedQuantity: 0,
          sellingPriceInr: mrp,
          lastSyncedAt: new Date(0).toISOString(),
          lastConfirmedAt: null,
          confidenceTier: 'UNKNOWN',
          syncSource: 'TEROMED_POS',
        },
        medicineId,
        sellingPrice,
        mrp,
        discountPercent,
        availabilityStatus: freshness.status,
        availableQuantity: freshness.availableQuantity,
        freshnessLabel: freshness.freshnessLabel,
        freshnessSubtext: freshness.freshnessSubtext,
        distanceKm,
        isOpenNow: this.checkIsOpenNow(branch, currentTime),
        operatingHoursDisplay: branch.is24x7 ? 'Open 24 Hours' : `${branch.openingTime} - ${branch.closingTime}`,
        sourceOfConfirmation: freshness.sourceOfConfirmation,
        lastUpdatedDisplay: freshness.lastUpdatedDisplay,
        canRequestConfirmation: freshness.canRequestConfirmation,
      });
    }

    let cheapestBranchId: string | undefined;
    let lowestPrice = Infinity;
    let closestBranchId: string | undefined;
    let lowestDist = Infinity;
    let fastestDeliveryBranchId: string | undefined;
    let fastestDeliveryMins = Infinity;

    for (const item of list) {
      if (item.sellingPrice < lowestPrice) {
        lowestPrice = item.sellingPrice;
        cheapestBranchId = item.branch.id;
      }
      if (item.distanceKm < lowestDist) {
        lowestDist = item.distanceKm;
        closestBranchId = item.branch.id;
      }
      if (item.branch.hasDelivery && item.branch.deliveryMinMinutes < fastestDeliveryMins) {
        fastestDeliveryMins = item.branch.deliveryMinMinutes;
        fastestDeliveryBranchId = item.branch.id;
      }
    }

    return {
      evaluatedStock: list,
      cheapestBranchId,
      closestBranchId,
      fastestDeliveryBranchId,
    };
  }
}

export const pharmacyService = new PharmacyService();
