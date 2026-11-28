/**
 * MedNivo Smart Reserve & Cryptographic QR Token Domain Models
 */

export type ReservationStatus = 
  | 'DRAFT'
  | 'REQUESTED'            // "Awaiting pharmacy" (Never show confirmed early!)
  | 'PENDING_PHARMACY'
  | 'CONFIRMED'            // Stock locked, hold timer active
  | 'PARTIALLY_ACCEPTED'   // Pharmacy has partial stock, user review required
  | 'READY_FOR_PICKUP'     // Packaged, single-use QR active
  | 'DISPENSED'            // Scanned & completed at counter
  | 'CANCELLED'            // Cancelled by patient, stock released
  | 'REJECTED'             // Declined / out of stock, empathetic retry
  | 'EXPIRED';             // Hold window elapsed, stock auto-released

export interface ReservationItem {
  productId: string;
  medicineName: string;
  genericComposition: string;
  strength: string;
  dosageForm: string;
  packSize: string;
  requestedQuantity: number;
  acceptedQuantity: number;
  unitPriceInr: number;
  mrpInr: number;
}

export interface SignedQrToken {
  jti: string;             // Unique Token UUID (single-use replay guard)
  reservationId: string;
  reservationCode: string;
  branchId: string;
  patientAlias: string;
  issuedAt: number;        // Epoch timestamp ms
  expiresAt: number;       // Epoch timestamp ms (e.g. 60m hold deadline)
  signature: string;       // Cryptographic HMAC token
  tokenPayload: string;    // Base64 encoded payload for offline QR scanning
  isRedeemed: boolean;
  redeemedAt: string | null;
}

export interface SmartReservation {
  id: string;
  reservationCode: string; // e.g. "MN-8841-AH"
  userId: string;
  patientAlias: string;    // Privacy-preserving alias (e.g. "Dev / Parent Care")
  branchId: string;
  pharmacyName: string;
  pharmacyAddress: string;
  pharmacyPhoneMasked: string;
  items: ReservationItem[];
  status: ReservationStatus;
  statusMessage: string;
  totalPriceInr: number;
  totalMrpInr: number;
  savingsInr: number;
  createdAt: string;       // ISO
  requestedAt: string;
  confirmedAt: string | null;
  holdExpiresAt: string | null; // ISO (60-min deadline)
  extensionCount: number;
  rejectionReason: string | null;
  qrToken: SignedQrToken | null;
}

export interface QrRedeemResult {
  success: boolean;
  code: 
    | 'REDEEMED_SUCCESS' 
    | 'ALREADY_REDEEMED' 
    | 'TOKEN_EXPIRED' 
    | 'INVALID_SIGNATURE' 
    | 'BRANCH_MISMATCH' 
    | 'RESERVATION_NOT_READY';
  message: string;
  reservation?: SmartReservation;
  redeemedAt?: string;
}

export interface CreateReservationDto {
  userId: string;
  patientAlias: string;
  branchId: string;
  pharmacyName: string;
  pharmacyAddress: string;
  pharmacyPhoneMasked: string;
  items: {
    productId: string;
    medicineName: string;
    genericComposition: string;
    strength: string;
    dosageForm: string;
    packSize: string;
    quantity: number;
    unitPriceInr: number;
    mrpInr: number;
  }[];
}
