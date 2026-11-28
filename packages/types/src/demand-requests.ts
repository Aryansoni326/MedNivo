/**
 * MedNivo Module 7: Demand Capture, Unavailable Medicine & Privacy-Preserving Aggregation Types
 */

export type RequestUrgency = 'IMMEDIATE_24H' | 'WITHIN_3_DAYS' | 'REFILL_NEXT_WEEK';

export type DemandRequestStatus = 
  | 'SUBMITTED' 
  | 'SEARCHING_RADAR' 
  | 'STOCK_LOCATED' 
  | 'RESTOCKED' 
  | 'EXPIRED' 
  | 'CANCELLED';

export interface PharmacyStockConfirmation {
  pharmacyId: string;
  pharmacyName: string;
  branchArea: string;
  distanceKm: number;
  unitsAvailable: number;
  contactMasked: string;
  confirmedAt: string;
}

export interface MedicineDemandRequest {
  id: string;
  userId: string;
  patientAlias: string; // Patient friendly alias (strictly private to user session)
  medicineId: string;
  medicineName: string;
  genericName: string;
  strength: string;
  dosageForm: string;
  quantityNeeded: number;
  urgency: RequestUrgency;
  userPincode: string;
  areaCluster: string; // e.g. "Ahmedabad West (Vastrapur / Bodakdev)"
  searchRadiusKm: number; // 5km, 15km, 30km
  status: DemandRequestStatus;
  pharmacyConfirmations: PharmacyStockConfirmation[];
  notificationChannel: 'WHATSAPP' | 'SMS' | 'IN_APP';
  backInStockNotified: boolean;
  notifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Privacy-Preserving Aggregated Demand Export
 * Enforces k-anonymity (k >= threshold).
 * Contains STRICTLY NO patient identity, phone numbers, individual search logs, or prescription files.
 */
export interface AggregatedDemandCohort {
  cohortId: string;
  areaCluster: string;
  pincodePrefix: string; // 3800xx
  medicineId: string;
  medicineName: string;
  genericComposition: string;
  totalDemandCount: number; // Must be >= k threshold to prevent re-identification
  totalUnitsRequested: number;
  urgencyDistribution: Record<RequestUrgency, number>;
  kAnonymityMet: boolean;
  cohortGeneratedAt: string;
}

export interface CreateDemandRequestInput {
  userId: string;
  patientAlias: string;
  medicineId: string;
  medicineName: string;
  genericName?: string;
  strength?: string;
  dosageForm?: string;
  quantityNeeded: number;
  urgency: RequestUrgency;
  userPincode: string;
  areaCluster?: string;
  searchRadiusKm?: number;
  notificationChannel?: 'WHATSAPP' | 'SMS' | 'IN_APP';
}
