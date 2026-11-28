/**
 * MedNivo Retention, Trust, Notifications, and Support Types
 * In strict compliance with DPDP Act 2023 & MedNivo Privacy Directives
 */

export type NotificationCategory = 
  | 'STOCK_ALERT'
  | 'RESERVATION_UPDATE'
  | 'REFILL_REMINDER'
  | 'SYSTEM_ADVISORY';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  /** Full authenticated text visible inside the app */
  body: string;
  /**
   * Strictly privacy-masked text for lock screens / push alerts.
   * NEVER reveals medicine names or health details unless the user explicitly opts in.
   */
  lockScreenText: string;
  /** Source attribution: e.g. "TeroMed POS Synced #8821" or "Pharmacist Verified" */
  sourceVerification: string;
  createdAt: string;
  read: boolean;
  actionUrl?: string;
  metadata?: {
    reservationId?: string;
    pharmacyId?: string;
    medicineId?: string;
    stockState?: string;
  };
}

export interface NotificationPreferences {
  stockAlerts: boolean;
  reservationUpdates: boolean;
  refillReminders: boolean;
  systemAnnouncements: boolean;
  /**
   * Lock screen privacy masking:
   * When true (default), push notifications mask all medicine names and health terms
   * e.g. "Your pharmacy reservation is ready for pickup" instead of "Augmentin 625 Duo is ready"
   */
  lockScreenPrivacyMasking: boolean;
  soundEnabled: boolean;
  language: 'en' | 'hi' | 'gu';
}

export interface OrderHistoryItem {
  id: string;
  orderNumber: string;
  pharmacyId: string;
  pharmacyName: string;
  pharmacyAddress: string;
  pharmacyPhone: string;
  items: Array<{
    medicineName: string;
    strength: string;
    formulation: string;
    quantity: number;
    unitPrice: number;
  }>;
  totalAmount: number;
  status: 'COMPLETED' | 'CANCELLED' | 'REFUNDED';
  date: string;
  pickupType: 'COUNTER_PICKUP' | 'VERIFIED_DELIVERY';
  invoiceNumber: string;
  gstNumber: string;
}

export type SupportTicketCategory = 
  | 'STOCK_MISMATCH'
  | 'PHARMACY_CLOSED'
  | 'BILLING_ISSUE'
  | 'APP_BUG'
  | 'OTHER';

export interface SupportTicket {
  id: string;
  category: SupportTicketCategory;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  createdAt: string;
  updatedAt: string;
  pharmacyId?: string;
  pharmacyName?: string;
  reservationId?: string;
  response?: string;
  resolvedAt?: string;
}

export type IssueReportType = 
  | 'WRONG_STOCK'
  | 'WRONG_PRICE'
  | 'WRONG_STRENGTH'
  | 'STORE_CLOSED'
  | 'UNVERIFIED_STORE';

export interface IssueReport {
  id: string;
  pharmacyId: string;
  pharmacyName: string;
  medicineId?: string;
  medicineName?: string;
  reportedPrice?: number;
  expectedPrice?: number;
  issueType: IssueReportType;
  details: string;
  createdAt: string;
  status: 'SUBMITTED' | 'INVESTIGATING' | 'RECTIFIED';
  actionTaken?: string;
}

export interface UserFeedback {
  id: string;
  rating: number; // 1 to 5
  category: 'OVERALL_EXPERIENCE' | 'STOCK_ACCURACY' | 'SPEED' | 'SUGGESTION';
  comment: string;
  createdAt: string;
  userAlias?: string;
}

export interface PrivacyCenterData {
  consents: {
    essentialServices: boolean;
    proximitySearch: boolean;
    prescriptionOcr: boolean;
    aggregatedDemandIntelligence: boolean;
    lastUpdated: string;
  };
  dataDownloadRequestedAt?: string;
  accountDeletionStatus?: 'NONE' | 'PENDING' | 'SCHEDULED';
  deletionEffectiveDate?: string;
}

export interface DataExportPayload {
  exportId: string;
  exportedAt: string;
  dataSubject: {
    aliasName: string;
    phoneMasked: string;
    role: string;
  };
  consents: Record<string, boolean>;
  activeReservationsCount: number;
  historicalOrdersCount: number;
  privacyComplianceNotice: string;
  legalJurisdiction: string;
}
