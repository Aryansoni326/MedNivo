/**
 * MedNivo Medicine Scanner & Prescription Flow Domain Models
 * Modules 3 & 4: Computer Vision, OCR, Quality Checks, Confidence Tiers,
 * Responsible-AI Field Extraction & Practical Fulfilment Comparison.
 */

import type { MedicineProduct } from './medicine.ts';
import type { PharmacyBranch } from './pharmacy.ts';

export type ConfidenceTier = 'HIGH' | 'MEDIUM' | 'LOW' | 'UNCERTAIN';

export interface BoundingBox {
  x: number; // Percentage 0 - 100
  y: number; // Percentage 0 - 100
  width: number; // Percentage 0 - 100
  height: number; // Percentage 0 - 100
  label?: string;
}

export interface FieldExtraction<T = string> {
  value: T;
  confidence: number; // 0.00 to 1.00
  isUncertain: boolean;
  tier: ConfidenceTier;
  detectedText?: string;
  normalizedValue?: T;
  boundingBox?: BoundingBox;
  uncertaintyReason?: string;
}

export interface ImageQualityMetrics {
  isAcceptable: boolean;
  overallScore: number; // 0 - 100
  blurScore: number; // 0 (blurry) - 100 (crisp)
  glareScore: number; // 0 (severe glare) - 100 (no glare)
  lightingScore: number; // 0 (underexposed/overexposed) - 100 (optimal)
  alignmentScore: number; // 0 - 100
  hints: string[];
}

export type ScanMode = 'PACKAGE_STRIP' | 'BARCODE_ONLY';

export interface ScannedTextDetection {
  id: string;
  text: string;
  confidence: number;
  boundingBox: BoundingBox;
  category: 'BRAND' | 'GENERIC' | 'DOSAGE' | 'MANUFACTURER' | 'EXPIRY' | 'BARCODE' | 'OTHER';
}

export interface MedicineScanResult {
  scanId: string;
  timestamp: string;
  mode: ScanMode;
  imageUrl?: string;
  quality: ImageQualityMetrics;
  detectedDetections: ScannedTextDetection[];
  barcode?: FieldExtraction<string>;
  brandName?: FieldExtraction<string>;
  genericComposition?: FieldExtraction<string>;
  strength?: FieldExtraction<string>;
  dosageForm?: FieldExtraction<string>;
  manufacturer?: FieldExtraction<string>;
  batchNumber?: FieldExtraction<string>;
  expiryDate?: FieldExtraction<string>;
  overallConfidence: number;
  overallTier: ConfidenceTier;
  matchedProduct?: MedicineProduct;
  matchedScore?: number;
  suggestedAlternatives?: MedicineProduct[];
  userVerified: boolean;
}

export interface ScanHistoryItem {
  id: string;
  timestamp: string;
  medicineName: string;
  genericComposition: string;
  dosageForm: string;
  strength: string;
  thumbnailUrl: string;
  confidenceTier: ConfidenceTier;
  overallConfidence: number;
  matchedProductId?: string;
  verifiedByUser: boolean;
}

/**
 * Module 4: Prescription Flow Types
 */

export interface PrescriptionAccessLog {
  id: string;
  timestamp: string;
  actorType: 'USER' | 'PHARMACY' | 'SYSTEM_AUDIT';
  actorName: string;
  pharmacyId?: string;
  pharmacyName?: string;
  purpose: 'UPLOAD' | 'OCR_PARSE' | 'USER_REVIEW' | 'RESERVATION_VERIFICATION' | 'DISPENSE_CHECK';
  ipAddressMasked?: string;
}

export interface PrescriptionPage {
  pageNumber: number;
  imageUrl: string;
  thumbnailUrl?: string;
  fileSizeBytes: number;
  mimeType: string;
  dimensions?: { width: number; height: number };
}

export interface ExtractedPrescriptionLine {
  id: string;
  lineNumber: number;
  pageNumber: number;
  rawOcrText: string;
  boundingBox: BoundingBox;
  medicineName: FieldExtraction<string>;
  strength: FieldExtraction<string>;
  dosageForm: FieldExtraction<string>;
  dosageFrequency: FieldExtraction<string>; // e.g. "1-0-1", "OD", or "uncertain"
  duration: FieldExtraction<string>; // e.g. "5 days", "10 days", or "uncertain"
  instructions: FieldExtraction<string>; // e.g. "After food", "Before meals"
  quantityToDispense: FieldExtraction<number>;
  matchedCatalogueProduct?: MedicineProduct;
  catalogueMatchScore?: number;
  isConfirmedByUser: boolean;
  userEdited: boolean;
  notes?: string;
}

export interface PrescriptionDoctorDetails {
  doctorName?: FieldExtraction<string>;
  regNumber?: FieldExtraction<string>;
  clinicOrHospital?: FieldExtraction<string>;
  date?: FieldExtraction<string>;
  patientName?: FieldExtraction<string>;
  patientAge?: FieldExtraction<string>;
}

export type PrescriptionStatus = 
  | 'DRAFT'
  | 'PROCESSING'
  | 'NEEDS_USER_REVIEW'
  | 'CONFIRMED'
  | 'FULFILLED'
  | 'ARCHIVED';

export interface PrescriptionRecord {
  id: string;
  prescriptionCode: string; // e.g. "RX-2026-9041"
  userId: string;
  patientAlias: string;
  createdAt: string;
  updatedAt: string;
  status: PrescriptionStatus;
  pages: PrescriptionPage[];
  isEncrypted: boolean;
  encryptionAlgorithm: 'AES-GCM-256';
  doctorDetails: PrescriptionDoctorDetails;
  lines: ExtractedPrescriptionLine[];
  accessLogs: PrescriptionAccessLog[];
  confirmedAt?: string;
  overallLegibilityScore: number; // 0 - 100
  uncertainFieldsCount: number;
  requiresReviewBeforeSearch: boolean; // Always TRUE until user explicitly approves
}

/**
 * Multi-Medicine Availability & Fulfilment Comparison
 */

export interface PharmacyMedicineStockItem {
  productId: string;
  medicineName: string;
  inStock: boolean;
  availableQuantity: number;
  unitPrice: number;
  mrp: number;
  tier: 'TIER_1_VERIFIED' | 'TIER_2_RECENT_UPDATE' | 'TIER_3_PHONE_CONFIRM';
}

export interface SinglePharmacyFulfilmentOption {
  type: 'SINGLE_PHARMACY';
  pharmacy: PharmacyBranch;
  fulfilledItemsCount: number;
  totalItemsCount: number;
  isComplete: boolean;
  items: PharmacyMedicineStockItem[];
  subtotalInr: number;
  mrpInr: number;
  savingsInr: number;
  distanceKm: number;
  travelTimeMins: number;
  practicalRank: number; // 1 = best practical
  practicalReason: string; // e.g. "Nearest single-stop with 100% medicines in stock"
}

export interface SplitPharmacyStop {
  pharmacy: PharmacyBranch;
  itemsFulfilled: PharmacyMedicineStockItem[];
  subtotalInr: number;
  distanceKm: number;
}

export interface MultiPharmacyFulfilmentOption {
  type: 'MULTI_PHARMACY';
  id: string;
  title: string;
  stops: SplitPharmacyStop[];
  totalStops: number;
  fulfilledItemsCount: number;
  totalItemsCount: number;
  isComplete: boolean;
  combinedSubtotalInr: number;
  combinedMrpInr: number;
  potentialSavingsVsSingle: number;
  totalDistanceKm: number;
  totalTravelTimeMins: number;
  tradeOffWarning: string; // e.g. "Saves ₹24, but requires 2 separate stops and +3.4 km travel."
}

export interface FulfilmentComparisonResult {
  prescriptionId: string;
  requestedMedicines: {
    productId: string;
    medicineName: string;
    dosageForm: string;
    strength: string;
    quantity: number;
  }[];
  practicalRecommendation: SinglePharmacyFulfilmentOption | MultiPharmacyFulfilmentOption;
  singlePharmacyOptions: SinglePharmacyFulfilmentOption[];
  multiPharmacyOptions: MultiPharmacyFulfilmentOption[];
  explanationNote: string;
}
