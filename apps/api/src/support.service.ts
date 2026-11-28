import type {
  NotificationItem,
  NotificationPreferences,
  OrderHistoryItem,
  SupportTicket,
  IssueReport,
  UserFeedback,
  DataExportPayload
} from '@mednivo/types';

/**
 * In-memory state store for MVP runtime
 */
let NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    category: 'RESERVATION_UPDATE',
    title: 'Reservation Ready for Pickup',
    body: 'Apollo Pharmacy (Navrangpura) has verified and prepared your reserve order for Augmentin 625 Duo. Present your secure QR code at the counter before 07:30 PM.',
    lockScreenText: 'MedNivo: Your reserved medicine package is verified and ready for pickup at Apollo Pharmacy.',
    sourceVerification: 'TeroMed POS Sync #8821 • Pharmacist Signed (Reg #GPC-44912)',
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    read: false,
    actionUrl: '/reservation?id=RES-78921',
    metadata: {
      reservationId: 'RES-78921',
      pharmacyId: 'apollo-navrangpura',
      stockState: 'READY_FOR_PICKUP'
    }
  },
  {
    id: 'notif-2',
    category: 'STOCK_ALERT',
    title: 'Monitored Medicine Back in Stock',
    body: 'Jan Aushadhi Kendra (Vastrapur) has received 40 fresh units of Metformin 500mg SR at ₹18.00/strip.',
    lockScreenText: 'MedNivo: A medicine you monitored is now available at a verified pharmacy nearby.',
    sourceVerification: 'Jan Aushadhi LiveStock API • Batch #JA-2026-X9',
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    read: false,
    actionUrl: '/search?q=Metformin',
    metadata: {
      medicineId: 'med-metformin-500',
      pharmacyId: 'jan-aushadhi-vastrapur',
      stockState: 'LIVE_SYNCED'
    }
  },
  {
    id: 'notif-3',
    category: 'REFILL_REMINDER',
    title: 'Prescription Refill Window Approaching',
    body: 'Your 30-day course of Telmisartan 40mg reaches day 26. Pre-reserve 3 days in advance to avoid neighborhood stockouts.',
    lockScreenText: 'MedNivo: Scheduled health reminder: upcoming refill window in 4 days.',
    sourceVerification: 'MedNivo Smart Schedule • Caregiver Mode Enabled',
    createdAt: new Date(Date.now() - 22 * 3600 * 1000).toISOString(),
    read: true,
    actionUrl: '/search?q=Telmisartan',
    metadata: {
      medicineId: 'med-telmisartan-40'
    }
  },
  {
    id: 'notif-4',
    category: 'SYSTEM_ADVISORY',
    title: 'CDSCO Quality Bulletin Update',
    body: 'CDSCO Gujarat has verified all Schedule H1 compliance guidelines across Ahmedabad partner pharmacies. Counter verification required for restricted categories.',
    lockScreenText: 'MedNivo: CDSCO public health and compliance bulletin update.',
    sourceVerification: 'CDSCO Gujarat State Drugs Control Administration • Bulletin 2026/04',
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    read: true
  }
];

let NOTIFICATION_PREFERENCES: Record<string, NotificationPreferences> = {
  default: {
    stockAlerts: true,
    reservationUpdates: true,
    refillReminders: true,
    systemAnnouncements: true,
    lockScreenPrivacyMasking: true, // DPDP Act: Default ON!
    soundEnabled: false,
    language: 'gu'
  }
};

let ORDER_HISTORY: OrderHistoryItem[] = [
  {
    id: 'ord-101',
    orderNumber: 'MN-ORD-2026-0442',
    pharmacyId: 'apollo-navrangpura',
    pharmacyName: 'Apollo Pharmacy - Navrangpura',
    pharmacyAddress: 'Shop 4, Ground Floor, Shivalik Plaza, IIM Road, Ahmedabad',
    pharmacyPhone: '+91 79 2630 1122',
    items: [
      {
        medicineName: 'Augmentin 625 Duo Tablet',
        strength: 'Amoxicillin 500mg + Clavulanic Acid 125mg',
        formulation: 'Tablet (Strip of 10)',
        quantity: 2,
        unitPrice: 204.50
      },
      {
        medicineName: 'Pan 40 Tablet',
        strength: 'Pantoprazole 40mg',
        formulation: 'Tablet (Strip of 15)',
        quantity: 1,
        unitPrice: 155.00
      }
    ],
    totalAmount: 564.00,
    status: 'COMPLETED',
    date: '2026-11-20T14:30:00Z',
    pickupType: 'COUNTER_PICKUP',
    invoiceNumber: 'INV-APL-2026-9812',
    gstNumber: '24AAACA1234F1Z5'
  },
  {
    id: 'ord-102',
    orderNumber: 'MN-ORD-2026-0389',
    pharmacyId: 'wellness-forever-bodakdev',
    pharmacyName: 'Wellness Forever - Bodakdev',
    pharmacyAddress: 'GF 2-3, Sindhu Bhavan Road, Bodakdev, Ahmedabad',
    pharmacyPhone: '+91 79 4005 8899',
    items: [
      {
        medicineName: 'Azithral 500 Tablet',
        strength: 'Azithromycin 500mg',
        formulation: 'Tablet (Strip of 5)',
        quantity: 1,
        unitPrice: 119.50
      }
    ],
    totalAmount: 119.50,
    status: 'COMPLETED',
    date: '2026-11-12T18:15:00Z',
    pickupType: 'COUNTER_PICKUP',
    invoiceNumber: 'INV-WF-2026-4410',
    gstNumber: '24AABCS5543D1ZT'
  }
];

let SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: 'TKT-2026-081',
    category: 'STOCK_MISMATCH',
    subject: 'Reported stock was 10 strips but counter only had 2',
    description: 'Visited Lifeline Pharmacy after app indicated Live Synced stock. Counter pharmacist stated bulk batch was allocated to inpatient clinic.',
    status: 'RESOLVED',
    createdAt: '2026-11-18T10:20:00Z',
    updatedAt: '2026-11-18T12:00:00Z',
    pharmacyId: 'lifeline-paldi',
    pharmacyName: 'Lifeline Chemist - Paldi',
    response: 'Pharmacy inventory sync calibrated. Audit flag added to Lifeline Chemist to prevent inpatient inventory overlap. Added 50 MedNivo Trust points to user account.',
    resolvedAt: '2026-11-18T12:00:00Z'
  }
];

let ISSUE_REPORTS: IssueReport[] = [];
let USER_FEEDBACK: UserFeedback[] = [];

export class SupportService {
  /**
   * Get notifications for user with privacy masking enforcement
   */
  getNotifications(userId: string = 'default'): {
    notifications: NotificationItem[];
    unreadCount: number;
    privacyMaskingActive: boolean;
  } {
    const prefs = this.getPreferences(userId);
    const unreadCount = NOTIFICATIONS.filter(n => !n.read).length;

    // Filter by preferences
    const filtered = NOTIFICATIONS.filter(n => {
      if (n.category === 'STOCK_ALERT' && !prefs.stockAlerts) return false;
      if (n.category === 'RESERVATION_UPDATE' && !prefs.reservationUpdates) return false;
      if (n.category === 'REFILL_REMINDER' && !prefs.refillReminders) return false;
      if (n.category === 'SYSTEM_ADVISORY' && !prefs.systemAnnouncements) return false;
      return true;
    });

    return {
      notifications: filtered,
      unreadCount,
      privacyMaskingActive: prefs.lockScreenPrivacyMasking
    };
  }

  markRead(id: string): boolean {
    const item = NOTIFICATIONS.find(n => n.id === id);
    if (item) {
      item.read = true;
      return true;
    }
    return false;
  }

  markAllRead(): void {
    NOTIFICATIONS.forEach(n => { n.read = true; });
  }

  getPreferences(userId: string = 'default'): NotificationPreferences {
    return NOTIFICATION_PREFERENCES[userId] || NOTIFICATION_PREFERENCES.default;
  }

  updatePreferences(userId: string = 'default', update: Partial<NotificationPreferences>): NotificationPreferences {
    const current = this.getPreferences(userId);
    NOTIFICATION_PREFERENCES[userId] = {
      ...current,
      ...update
    };
    return NOTIFICATION_PREFERENCES[userId];
  }

  getOrderHistory(userId: string = 'default'): OrderHistoryItem[] {
    return [...ORDER_HISTORY];
  }

  getOrderDetail(orderId: string): OrderHistoryItem | undefined {
    return ORDER_HISTORY.find(o => o.id === orderId || o.orderNumber === orderId);
  }

  createSupportTicket(dto: {
    category: SupportTicket['category'];
    subject: string;
    description: string;
    pharmacyId?: string;
    pharmacyName?: string;
    reservationId?: string;
  }): SupportTicket {
    const ticket: SupportTicket = {
      id: `TKT-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      category: dto.category,
      subject: dto.subject,
      description: dto.description,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      pharmacyId: dto.pharmacyId,
      pharmacyName: dto.pharmacyName,
      reservationId: dto.reservationId
    };
    SUPPORT_TICKETS.unshift(ticket);
    return ticket;
  }

  getSupportTickets(userId: string = 'default'): SupportTicket[] {
    return [...SUPPORT_TICKETS];
  }

  reportIssue(dto: {
    pharmacyId: string;
    pharmacyName: string;
    medicineId?: string;
    medicineName?: string;
    reportedPrice?: number;
    expectedPrice?: number;
    issueType: IssueReport['issueType'];
    details: string;
  }): IssueReport {
    const report: IssueReport = {
      id: `ISSUE-${Date.now().toString(36).toUpperCase()}`,
      pharmacyId: dto.pharmacyId,
      pharmacyName: dto.pharmacyName,
      medicineId: dto.medicineId,
      medicineName: dto.medicineName,
      reportedPrice: dto.reportedPrice,
      expectedPrice: dto.expectedPrice,
      issueType: dto.issueType,
      details: dto.details,
      createdAt: new Date().toISOString(),
      status: 'SUBMITTED',
      actionTaken: 'Flagged to MedNivo Network Operations & Pharmacy Verification Desk'
    };
    ISSUE_REPORTS.unshift(report);
    return report;
  }

  getIssueReports(): IssueReport[] {
    return [...ISSUE_REPORTS];
  }

  submitFeedback(dto: {
    rating: number;
    category: UserFeedback['category'];
    comment: string;
    userAlias?: string;
  }): UserFeedback {
    const feedback: UserFeedback = {
      id: `FBK-${Date.now().toString(36).toUpperCase()}`,
      rating: Math.min(5, Math.max(1, dto.rating)),
      category: dto.category,
      comment: dto.comment,
      createdAt: new Date().toISOString(),
      userAlias: dto.userAlias || 'Patient'
    };
    USER_FEEDBACK.unshift(feedback);
    return feedback;
  }

  exportData(userId: string = 'default'): DataExportPayload {
    return {
      exportId: `DPDP-EXP-${Date.now().toString(36).toUpperCase()}`,
      exportedAt: new Date().toISOString(),
      dataSubject: {
        aliasName: 'Mehta Family Caregiver',
        phoneMasked: '+91 ******3210',
        role: 'CAREGIVER'
      },
      consents: {
        essentialServices: true,
        proximitySearch: true,
        prescriptionOcr: true,
        demandPoolingIntelligence: false
      },
      activeReservationsCount: 1,
      historicalOrdersCount: ORDER_HISTORY.length,
      privacyComplianceNotice: 'This export is provided under Section 11 of the Digital Personal Data Protection Act (DPDP Act) 2023. MedNivo maintains strict zero-knowledge architecture: patient identity is never mapped to pharmacy POS records without explicit physical counter authorization.',
      legalJurisdiction: 'Republic of India / High Court of Gujarat'
    };
  }

  requestAccountErasure(userId: string = 'default'): {
    requestId: string;
    status: 'SCHEDULED';
    coolingOffDays: number;
    erasureEffectiveDate: string;
    notice: string;
  } {
    const effective = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    return {
      requestId: `ERASURE-${Date.now().toString(36).toUpperCase()}`,
      status: 'SCHEDULED',
      coolingOffDays: 30,
      erasureEffectiveDate: effective,
      notice: 'Under DPDP Act 2023 statutory guidelines, an account erasure request initiates an immediate freeze on data processing. Statutory pharmaceutical billing audit records (Drugs and Cosmetics Rules) are retained in anonymised form as legally required.'
    };
  }
}

export const supportService = new SupportService();
