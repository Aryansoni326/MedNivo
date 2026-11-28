/**
 * MedNivo Delivery, Orders, Payments, Tracking & Refunds Domain Models
 * Modules 6 & 11: Idempotent Payments, UPI/Card Sandbox, Delivery Selection,
 * Live Order Tracking, Proof of Delivery OTP & Deterministic Refund State Machine.
 */

import type { UserAddress } from './index.ts';

export type DeliverySpeed = 
  | 'EXPRESS_45MIN'
  | 'STANDARD_TODAY'
  | 'SCHEDULED_SLOT';

export type DeliveryStatus = 
  | 'ORDER_PLACED'
  | 'PHARMACY_VERIFYING_RX' // Mandatory step for prescription-required orders!
  | 'PHARMACIST_PACKAGING'
  | 'RIDER_ASSIGNED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'EXCEPTION_DELAYED';

export type PaymentMethod = 
  | 'UPI_INTENT'
  | 'UPI_QR'
  | 'CREDIT_DEBIT_CARD'
  | 'NET_BANKING'
  | 'CASH_ON_DELIVERY';

export type PaymentGatewayStatus = 
  | 'CREATED'
  | 'PENDING'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'FAILED'
  | 'USER_DROPPED';

export type RefundStatus = 
  | 'NOT_APPLICABLE'
  | 'REQUESTED'
  | 'INITIATED'
  | 'GATEWAY_PROCESSING'
  | 'CREDITED_TO_SOURCE'
  | 'FAILED';

export interface OrderItem {
  productId: string;
  medicineName: string;
  genericComposition: string;
  strength: string;
  dosageForm: string;
  packSize: string;
  quantity: number;
  unitPrice: number;
  mrp: number;
  rxRequired: boolean; // If true, triggers pharmacist verification lock
  batchNumber?: string;
  expiryDate?: string;
}

export interface PriceBreakdown {
  itemsTotalMrp: number;
  itemsDiscount: number;
  itemsSubtotal: number;
  deliveryFee: number;
  coldChainPackagingFee: number;
  gstTaxes: number;
  totalPayable: number;
  savingsTotal: number;
}

export interface ProofOfDelivery {
  deliveryOtp: string; // 4-digit code e.g. "8841"
  isOtpVerified: boolean;
  digitalSealCode: string; // Tamper-evident packaging barcode e.g. "SEAL-AH-9021"
  deliveredAt?: string;
  riderName: string;
  riderPhoneMasked: string;
  riderVehicleNumber: string;
  deliveryNotes?: string;
}

export interface RefundDetails {
  status: RefundStatus;
  refundId?: string;
  amount: number;
  reason: string;
  initiatedAt?: string;
  creditedAt?: string;
  bankReferenceNumber?: string;
  gatewayFailureCode?: string;
}

export interface DeliveryRiderLocation {
  latitude: number;
  longitude: number;
  heading: number;
  speedKmH: number;
  distanceRemainingKm: number;
  etaMinutes: number;
}

export interface DeliveryOrder {
  id: string;
  orderCode: string; // e.g. "MN-DEL-8841"
  userId: string;
  patientAlias: string;
  branchId: string;
  pharmacyName: string;
  pharmacyAddress: string;
  pharmacyDrugLicense: string; // Form 20B/21B e.g. "GJ-AH1-28192"
  items: OrderItem[];
  hasRxRequiredMedicines: boolean;
  // STRICT RULE: Prescription-required orders cannot be paid before pharmacy approval
  rxVerifiedByPharmacist: boolean;
  pharmacistVerificationNotes?: string;
  canAcceptPayment: boolean;
  
  // Payment Gateway Details (PCI-DSS compliant: ZERO card/UPI data stored by us)
  paymentStatus: PaymentGatewayStatus;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
  gatewayTransactionId?: string;
  gatewaySignature?: string;
  paidAt?: string;

  // Delivery & Fulfillment
  deliverySpeed: DeliverySpeed;
  deliveryAddress: UserAddress;
  deliveryInstructions?: string;
  deliveryStatus: DeliveryStatus;
  riderLocation?: DeliveryRiderLocation;
  proofOfDelivery: ProofOfDelivery;

  priceBreakdown: PriceBreakdown;
  refundDetails: RefundDetails;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentWebhookPayload {
  event: 'payment.authorized' | 'payment.captured' | 'payment.failed' | 'refund.processed';
  orderId: string;
  gatewayTransactionId: string;
  amountInr: number;
  idempotencyKey: string;
  timestamp: string;
  signature: string; // HMAC-SHA256
}
