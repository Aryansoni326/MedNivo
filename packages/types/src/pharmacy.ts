/**
 * MedNivo Pharmacy & Geospatial Inventory Domain Models
 */

export type AvailabilityStatus = 
  | 'LIVE_SYNCED'
  | 'RECENTLY_CONFIRMED'
  | 'CONFIRMATION_REQUIRED'
  | 'OUT_OF_STOCK'
  | 'UNKNOWN';

export interface FreshnessConfig {
  liveSyncMaxAgeMinutes: number;          // Default: 30 minutes
  recentConfirmationMaxAgeMinutes: number; // Default: 120 minutes (2 hours)
  staleThresholdHours: number;            // Default: 24 hours
}

export interface Pharmacy {
  id: string;
  legalName: string;
  tradeName: string;
  tradeNameHi?: string;
  tradeNameGu?: string;
  gstin: string;
  drugLicenseNoForm20: string; // Retail Sale of Allopathic Drugs
  drugLicenseNoForm21: string; // Retail Sale of Specified Schedule C/C(1) Drugs
  isVerified: boolean;
  verifiedAt: string;
  registeredPharmacistName: string;
  rating: number;              // e.g. 4.8
  reviewCount: number;         // e.g. 210
}

export interface PharmacyBranch {
  id: string;
  pharmacyId: string;
  branchName: string;
  branchNameHi?: string;
  branchNameGu?: string;
  latitude: number;
  longitude: number;
  addressLine1: string;
  locality: string;
  city: 'Ahmedabad' | 'Surat' | 'Vadodara' | 'Rajkot';
  pincode: string;
  state: 'Gujarat';
  contactPhoneMasked: string;
  openingTime: string;         // '08:00' (24-hr format)
  closingTime: string;         // '23:00'
  is24x7: boolean;
  hasColdChain: boolean;       // Dedicated 2°C - 8°C storage with power backup
  hasDelivery: boolean;
  deliveryMinMinutes: number;
  deliveryMaxMinutes: number;
  deliveryFeeInr: number;
  hasPickup: boolean;
  isActive: boolean;
  posAdapterType: 'TEROMED_SYNC' | 'MANUAL_PORTAL' | 'TEROMED_IOT';
}

export interface LiveStockSignal {
  id: string;
  branchId: string;
  productId: string;
  batchNumber: string;
  expiryDate: string;          // YYYY-MM
  totalStockQuantity: number;
  allocatedQuantity: number;
  sellingPriceInr: number;
  lastSyncedAt: string;        // ISO Timestamp
  lastConfirmedAt: string | null; // ISO Timestamp
  confidenceTier: AvailabilityStatus;
  syncSource: 'TEROMED_POS' | 'PHARMACIST_MANUAL' | 'TEROMED_IOT';
}

export interface EvaluatedPharmacyStock {
  pharmacy: Pharmacy;
  branch: PharmacyBranch;
  signal: LiveStockSignal;
  medicineId: string;
  sellingPrice: number;
  mrp: number;
  discountPercent: number;
  availabilityStatus: AvailabilityStatus;
  availableQuantity: number;
  freshnessLabel: string;
  freshnessSubtext: string;
  distanceKm: number;
  isOpenNow: boolean;
  operatingHoursDisplay: string;
  sourceOfConfirmation: string;
  lastUpdatedDisplay: string;
  canRequestConfirmation: boolean;
}

export interface PharmacyFilterOptions {
  openNow?: boolean;
  hasPickup?: boolean;
  hasDelivery?: boolean;
  verifiedOnly?: boolean;
  coldChainOnly?: boolean;
  availabilityTier?: 'ALL' | AvailabilityStatus;
  searchMedicineId?: string;
  maxDistanceKm?: number;
  city?: string;
  query?: string;
  onlyFavourites?: boolean;
}

export type PharmacySortOption = 
  | 'CLOSEST' 
  | 'AVAILABILITY' 
  | 'PRICE_ASC' 
  | 'CONVENIENCE';

export interface TeroMedConfirmationResponse {
  success: boolean;
  branchId: string;
  productId: string;
  confirmedQuantity: number;
  pharmacistName: string;
  confirmedAt: string;
  freshnessStatus: AvailabilityStatus;
  message: string;
}

export interface PharmacyComparisonData {
  evaluatedStock: EvaluatedPharmacyStock[];
  cheapestBranchId?: string;
  closestBranchId?: string;
  fastestDeliveryBranchId?: string;
}
