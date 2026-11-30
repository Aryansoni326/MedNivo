import { MEDICINE_CATALOGUE, SEEDED_BRANCHES } from '@mednivo/types';
import { ALL_CATALOG_PRODUCTS } from '../../data/wellnessCatalog';
import {
  ALL_PHARMA_CATEGORIES,
  AuditLogEntry,
  DeliveryOrderRecord,
  FinancialExpenseRecord,
  MedRouteMissionOrder,
  PharmaBatchItem,
  PharmaCategoryItem,
  PharmaCustomerRecord,
  PharmaMedicineItem,
  PharmaNotificationItem,
  PharmaPrescriptionRecord,
  PharmaSettingsState,
  PharmaSupplierRecord,
  PharmacyBranchRecord,
  PharmacyProfileData,
  PurchaseOrderRecord,
  RecentActivityItem,
  SalesInvoiceRecord,
  SalesReturnRecord,
  StaffMemberRecord,
  StaffRoleId,
  StockReservationRecord,
  SupportTicketItem,
} from './pharmaOsTypes';

export const SHARED_DB_STORAGE_KEY = 'mednivo_shared_pharma_db_v1';

export const INITIAL_PROFILE: PharmacyProfileData = {
  pharmacyName: 'Apollo Pharmacy - Navrangpura Desk',
  ownerName: 'Dr. Rajeshbhai Patel',
  ownerQualification: 'B.Pharm, M.Pharm (Reg. Pharmacist)',
  ownerContact: '+91 98250 41120',
  email: 'navrangpura.desk@apollopharmacy.in',
  gstin: '24AABCA9281K1Z5',
  drugLicenceForm20: 'GJ-AHM-20-48291 (Retail)',
  drugLicenceForm21: 'GJ-AHM-21-48292 (Schedule H/H1)',
  pharmacistRegNo: 'GSPC-2016-09482',
  gpsLocation: 'Navrangpura Cross Road, Ahmedabad, Gujarat 380009',
  gpsCoords: { lat: 23.0372, lng: 72.5518 },
  openingTime: '08:00',
  closingTime: '23:00',
  weeklyHolidays: ['Sunday (Half Day 2PM-6PM)'],
  pickupAvailable: true,
  deliveryAvailable: true,
  deliveryRadiusKm: 5,
  documentReminders: [
    {
      id: 'doc-1',
      docName: 'Drug Licence Form 20 & 21',
      docNumber: 'GJ-AHM-20/21-48291',
      expiryDate: '2027-03-31',
      daysRemaining: 122,
      status: 'VALID',
    },
    {
      id: 'doc-2',
      docName: 'State Pharmacy Council Reg.',
      docNumber: 'GSPC-2016-09482',
      expiryDate: '2026-12-28',
      daysRemaining: 29,
      status: 'EXPIRING_SOON',
    },
    {
      id: 'doc-3',
      docName: 'Narcotics / Schedule X Permit',
      docNumber: 'GJ-FDCA-SX-102',
      expiryDate: '2026-11-15',
      daysRemaining: -14,
      status: 'EXPIRED',
    },
  ],
};

export const INITIAL_BRANCHES: PharmacyBranchRecord[] = SEEDED_BRANCHES.slice(0, 4).map(
  (b, idx) => ({
    id: b.id,
    name: idx === 0 ? 'Apollo Pharmacy - Navrangpura (Main)' : `${b.branchName} - ${b.locality}`,
    address: `${b.addressLine1}, ${b.city} - ${b.pincode}`,
    gps: `${b.latitude.toFixed(4)}, ${b.longitude.toFixed(4)}`,
    phone: b.contactPhoneMasked,
    manager: ['Rajesh Patel', 'Sneha Shah', 'Vikram Joshi', 'Neha Desai'][idx] || 'Store Manager',
    staffCount: 4 + idx,
    stockCount: 320 + idx * 45,
    todaySales: 24850 - idx * 3200,
    monthlySales: 612000 - idx * 75000,
    medRouteEnabled: true,
    isActive: true,
  })
);

function mapDosageToCategory(dosage: string): string {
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

export function buildSharedMedicinesFromCatalogue(): PharmaMedicineItem[] {
  const fromBackend: PharmaMedicineItem[] = MEDICINE_CATALOGUE.map((m, i) => ({
    ...m,
    categoryName: mapDosageToCategory(m.dosageForm),
    hsnCode: m.rxRequired ? '30049099' : '30049011',
    sellingPrice: m.discountedPrice ?? Math.round(m.mrp * 0.92),
    minStockLevel: 10,
    maxStockLevel: 120,
    isArchived: false,
    imageUrl: ALL_CATALOG_PRODUCTS[i % ALL_CATALOG_PRODUCTS.length]?.images?.[0],
  }));

  const extraWellness: PharmaMedicineItem[] = ALL_CATALOG_PRODUCTS.slice(0, 8).map((wp, idx) => ({
    id: `wp_med_${wp.id}`,
    brandName: wp.name,
    genericComposition: wp.categoryName,
    strength: wp.packSize,
    dosageForm: 'OINTMENT',
    packSize: wp.packSize,
    unitsPerPack: 1,
    mrp: wp.mrp || wp.price,
    discountedPrice: wp.price,
    sellingPrice: wp.price,
    manufacturer: wp.brand,
    barcode: `8901234500${100 + idx}`,
    rxRequired: wp.rxRequired,
    schedule: wp.rxRequired ? 'SCHEDULE_H' : 'OTC',
    isDpcoCapped: false,
    storageConditions: 'Store in a cool dry place',
    therapeuticCategory: wp.categoryName,
    description: wp.description,
    categoryName:
      wp.categoryName.toLowerCase().includes('nutrition')
        ? 'Nutrition Products'
        : wp.categoryName.toLowerCase().includes('device')
          ? 'Medical Device'
          : 'Healthcare Products',
    hsnCode: '33049990',
    minStockLevel: 6,
    maxStockLevel: 60,
    isArchived: false,
    imageUrl: wp.images?.[0],
  }));

  return [...fromBackend, ...extraWellness];
}

export function buildInitialCategories(medicines: PharmaMedicineItem[]): PharmaCategoryItem[] {
  return ALL_PHARMA_CATEGORIES.map((name, idx) => ({
    id: `cat_${idx + 1}`,
    name,
    description: `MedNivo standard category for ${name}`,
    productCount: medicines.filter(m => m.categoryName === name).length,
    isActive: true,
  }));
}

export function buildInitialBatches(medicines: PharmaMedicineItem[]): PharmaBatchItem[] {
  const suppliers = ['MedPlus Distributors Pvt Ltd', 'Gujarat Pharma Depot', 'Zydus C&F Ahmedabad'];
  const racks = ['A-04', 'B-12', 'C-02', 'A-19', 'D-07', 'E-01'];
  const expList = ['2027-08-30', '2026-12-20', '2027-03-15', '2026-10-10', '2028-01-31', '2026-12-30'];

  return medicines.map((m, idx) => {
    const qty = idx === 2 ? 6 : idx === 5 ? 0 : idx === 8 ? 14 : 22 + ((idx * 9) % 55);
    const reserved = idx < 3 ? 2 : 0;
    return {
      id: `batch_${idx + 1}`,
      medicineId: m.id,
      medicineName: m.brandName,
      batchNumber: `MN-${2500 + idx}${String.fromCharCode(65 + (idx % 6))}`,
      mfgDate: '2025-04-01',
      expiryDate: expList[idx % expList.length],
      quantity: qty,
      reservedQty: reserved,
      purchasePrice: Math.round(m.mrp * 0.72),
      mrp: m.mrp,
      sellingPrice: m.sellingPrice,
      supplierName: suppliers[idx % suppliers.length],
      rack: racks[idx % racks.length],
      salesCount: 12 + (idx % 19),
      returnCount: idx % 5 === 0 ? 1 : 0,
    };
  });
}

export const INITIAL_SUPPLIERS: PharmaSupplierRecord[] = [
  {
    id: 'sup_1',
    companyName: 'MedPlus Distributors Pvt Ltd',
    contactNumber: '+91 98250 11223',
    email: 'orders@medplusdist.in',
    address: 'Aslali Pharma Park, Plot 14, Ahmedabad',
    gstin: '24AABCM8812N1Z2',
    drugLicence: 'GJ-AHM-20B-77120',
    catalogueCount: 1450,
    totalPurchases: 485000,
    outstandingPayable: 42600,
    onTimeScore: 98,
    avgDiscountPct: 18,
    lastInvoiceDate: '2026-11-27',
  },
  {
    id: 'sup_2',
    companyName: 'Gujarat Pharma Depot',
    contactNumber: '+91 98795 33445',
    email: 'billing@gujpharmadepot.com',
    address: 'Relief Road, Gheekanta, Ahmedabad',
    gstin: '24AADCG4410M1Z9',
    drugLicence: 'GJ-AHM-21B-65410',
    catalogueCount: 980,
    totalPurchases: 312000,
    outstandingPayable: 18900,
    onTimeScore: 94,
    avgDiscountPct: 16.5,
    lastInvoiceDate: '2026-11-25',
  },
  {
    id: 'sup_3',
    companyName: 'Zydus C&F Ahmedabad',
    contactNumber: '+91 99099 77881',
    email: 'cf.ahmedabad@zyduslife.com',
    address: 'Sarkhej-Bavla Highway, Changodar',
    gstin: '24AAACZ1190P1Z1',
    drugLicence: 'GJ-AHM-20B-90012',
    catalogueCount: 620,
    totalPurchases: 274000,
    outstandingPayable: 0,
    onTimeScore: 99,
    avgDiscountPct: 21,
    lastInvoiceDate: '2026-11-28',
  },
];

export const INITIAL_CUSTOMERS: PharmaCustomerRecord[] = [
  {
    id: 'cust_1',
    name: 'Aarav Mehta',
    mobile: '+91 98765 43210',
    email: 'aarav.mehta@gmail.com',
    addresses: ['B-402, Shivalik Residency, Navrangpura, Ahmedabad', '12, Gulbai Tekra, Ahmedabad'],
    totalSpent: 14820,
    ordersCount: 18,
    outstandingBalance: 0,
    commPreference: 'WHATSAPP',
    lastVisit: '2026-11-29',
    feedbackNote: 'Fast 15-min pickup confirmation!',
  },
  {
    id: 'cust_2',
    name: 'Priya Shah',
    mobile: '+91 98240 55112',
    email: 'priya.shah@yahoo.in',
    addresses: ['14, Goyal Intercity, Drive-In Road, Ahmedabad'],
    totalSpent: 9450,
    ordersCount: 11,
    outstandingBalance: 450,
    commPreference: 'SMS',
    lastVisit: '2026-11-28',
  },
  {
    id: 'cust_3',
    name: 'Kiran Patel',
    mobile: '+91 97251 88990',
    email: 'kiran.patel@outlook.com',
    addresses: ['22, Mithakhali Six Roads, Navrangpura'],
    totalSpent: 6120,
    ordersCount: 7,
    outstandingBalance: 0,
    commPreference: 'WHATSAPP',
    lastVisit: '2026-11-26',
    complaintNote: 'Requested cold-chain gel pack for insulin order',
  },
];

export const INITIAL_PURCHASES: PurchaseOrderRecord[] = [
  {
    id: 'po_1',
    poNumber: 'PO-2026-1142',
    invoiceNumber: 'MPD-88412',
    invoiceDate: '2026-11-28',
    supplierId: 'sup_1',
    supplierName: 'MedPlus Distributors Pvt Ltd',
    medicineName: 'Augmentin 625 Duo Tablet',
    quantity: 50,
    freeQuantity: 5,
    purchaseRate: 158,
    discountPct: 5,
    gstPct: 12,
    totalAmount: 8405,
    batchNumber: 'MN-2500A',
    expiryDate: '2027-08-30',
    paymentStatus: 'PENDING',
    status: 'RECEIVED',
  },
  {
    id: 'po_2',
    poNumber: 'PO-2026-1143',
    invoiceNumber: 'GPD-44901',
    invoiceDate: '2026-11-29',
    supplierId: 'sup_2',
    supplierName: 'Gujarat Pharma Depot',
    medicineName: 'Dolo 650 mg Tablet',
    quantity: 100,
    freeQuantity: 10,
    purchaseRate: 24,
    discountPct: 4,
    gstPct: 12,
    totalAmount: 2580,
    batchNumber: 'MN-2502C',
    expiryDate: '2027-03-15',
    paymentStatus: 'PAID',
    status: 'ORDERED',
  },
];

export const INITIAL_INVOICES: SalesInvoiceRecord[] = [];

export const INITIAL_RETURNS: SalesReturnRecord[] = [];

export const INITIAL_PRESCRIPTIONS: PharmaPrescriptionRecord[] = [
  {
    id: 'rx_901',
    patientAlias: 'Aarav M.',
    doctorName: 'Dr. H. K. Desai (MD Medicine)',
    rxDate: '2026-11-29',
    fileType: 'IMAGE',
    ocrConfidence: 97,
    extractedLines: [
      {
        medicineName: 'Augmentin 625 Duo Tablet',
        strength: '500mg + 125mg',
        dosage: '1-0-1 after meals x 5 days',
        quantity: 2,
        schedule: 'SCHEDULE_H',
        matchedId: 'med_001',
      },
      {
        medicineName: 'Pan 40 Tablet',
        strength: '40mg',
        dosage: '1-0-0 before breakfast',
        quantity: 1,
        schedule: 'SCHEDULE_H',
        matchedId: 'med_003',
      },
    ],
    assignedPharmacist: 'Dr. Rajeshbhai Patel',
    status: 'PENDING_REVIEW',
    accessLogCount: 2,
  },
];

export const INITIAL_MEDROUTE_MISSIONS: MedRouteMissionOrder[] = [
  {
    id: 'mr_1',
    missionId: 'MSN-7801',
    customerOrderId: 'ORD-9041',
    patientAlias: 'Aarav M.',
    distanceDisplay: '450 m away',
    items: [
      {
        medicineId: 'med_001',
        medicineName: 'Augmentin 625 Duo Tablet',
        strength: '500mg + 125mg',
        requestedQty: 2,
        availableQty: 22,
        mrp: 223,
        quotedPrice: 201,
      },
    ],
    hasPrescription: true,
    patientInstructions: 'Need sealed strip with batch > 6 months expiry',
    fulfilmentType: 'PICKUP',
    fulfilmentEta: '15 mins',
    receivedAgo: '18s ago',
    status: 'NEW',
  },
  {
    id: 'mr_2',
    missionId: 'MSN-7802',
    customerOrderId: 'ORD-9042',
    patientAlias: 'Priya S.',
    distanceDisplay: '850 m away',
    items: [
      {
        medicineId: 'med_002',
        medicineName: 'Telma 40 Tablet',
        strength: '40mg Telmisartan',
        requestedQty: 3,
        availableQty: 31,
        mrp: 120,
        quotedPrice: 108,
      },
    ],
    hasPrescription: true,
    patientInstructions: 'Call on arrival at gate if delivery enabled',
    fulfilmentType: 'DELIVERY',
    fulfilmentEta: '35 mins',
    receivedAgo: '1m ago',
    status: 'NEW',
  },
  {
    id: 'mr_3',
    missionId: 'MSN-7798',
    customerOrderId: 'ORD-9038',
    patientAlias: 'Kiran P.',
    distanceDisplay: '1.2 km away',
    items: [
      {
        medicineId: 'med_003',
        medicineName: 'Dolo 650 mg Tablet',
        strength: '650mg',
        requestedQty: 1,
        availableQty: 6,
        mrp: 34,
        quotedPrice: 31,
      },
    ],
    hasPrescription: false,
    patientInstructions: 'Counter pickup under reservation hold',
    fulfilmentType: 'PICKUP',
    fulfilmentEta: 'Ready now',
    receivedAgo: '8m ago',
    status: 'READY_PICKUP',
  },
];

export const INITIAL_RESERVATIONS: StockReservationRecord[] = [
  {
    id: 'res_1',
    reservationId: 'RES-4092-TK',
    missionId: 'MSN-7798',
    medicineId: 'med_003',
    medicineName: 'Dolo 650 mg Tablet',
    batchId: 'batch_3',
    batchNumber: 'MN-2502C',
    quantity: 1,
    expiresInMins: 44,
    qrToken: 'MN-QR-8821-VALID',
    status: 'ACTIVE',
  },
  {
    id: 'res_2',
    reservationId: 'RES-4095-TK',
    missionId: 'MSN-7801',
    medicineId: 'med_001',
    medicineName: 'Augmentin 625 Duo Tablet',
    batchId: 'batch_1',
    batchNumber: 'MN-2500A',
    quantity: 2,
    expiresInMins: 58,
    qrToken: 'MN-QR-9041-VALID',
    status: 'ACTIVE',
  },
];

export const INITIAL_DELIVERIES: DeliveryOrderRecord[] = [
  {
    id: 'del_1',
    orderId: 'ORD-9039',
    type: 'HOME_DELIVERY',
    patientAlias: 'Mehta Caregiver',
    address: 'B-402, Shivalik Residency, Navrangpura',
    instructions: 'Verify OTP at handover',
    partnerName: 'Ramesh Solanki (MedNivo Rider)',
    partnerPhone: '+91 98980 22334',
    deliveryFee: 25,
    otp: '4829',
    status: 'DISPATCHED',
  },
  {
    id: 'del_2',
    orderId: 'ORD-9038',
    type: 'PICKUP',
    patientAlias: 'Kiran P.',
    address: 'Counter Desk Pickup • Apollo Navrangpura',
    instructions: 'Show QR token MN-QR-8821-VALID',
    partnerName: 'Self Counter Pickup',
    partnerPhone: '-',
    deliveryFee: 0,
    otp: '8821',
    status: 'ASSIGNED',
  },
];

export const INITIAL_STAFF: StaffMemberRecord[] = [
  {
    id: 'st_1',
    name: 'Dr. Rajeshbhai Patel',
    mobile: '+91 98250 41120',
    role: 'PHARMACY_OWNER',
    pharmacistRegNo: 'GSPC-2016-09482',
    isActive: true,
    attendanceToday: 'PRESENT',
    lastLogin: 'Today 08:05 AM',
    salesHandledToday: 14200,
  },
  {
    id: 'st_2',
    name: 'Sneha Shah',
    mobile: '+91 98790 12340',
    role: 'REGISTERED_PHARMACIST',
    pharmacistRegNo: 'GSPC-2019-14205',
    isActive: true,
    attendanceToday: 'PRESENT',
    lastLogin: 'Today 09:00 AM',
    salesHandledToday: 8400,
  },
  {
    id: 'st_3',
    name: 'Harshil Dave',
    mobile: '+91 97120 44556',
    role: 'BILLING_STAFF',
    isActive: true,
    attendanceToday: 'PRESENT',
    lastLogin: 'Today 09:15 AM',
    salesHandledToday: 6250,
  },
  {
    id: 'st_4',
    name: 'Ramesh Solanki',
    mobile: '+91 98980 22334',
    role: 'DELIVERY_STAFF',
    isActive: true,
    attendanceToday: 'PRESENT',
    lastLogin: 'Today 10:00 AM',
    salesHandledToday: 0,
  },
];

export const INITIAL_EXPENSES: FinancialExpenseRecord[] = [
  { id: 'exp_1', title: 'Cold Chain Electricity & UPS', category: 'UTILITY', amount: 1850, date: '2026-11-29', mode: 'UPI' },
  { id: 'exp_2', title: 'Local Rider Fuel Allowance', category: 'LOGISTICS', amount: 650, date: '2026-11-29', mode: 'CASH' },
];

export const INITIAL_NOTIFICATIONS: PharmaNotificationItem[] = [
  {
    id: 'notif_1',
    category: 'NEW_MISSION',
    title: 'New MedRoute Mission MSN-7801',
    detail: 'Aarav M. (450 m) requested Augmentin 625 Duo (2 Strips)',
    time: '18s ago',
    channel: 'IN_APP',
    read: false,
    targetModule: 'medroute',
  },
  {
    id: 'notif_2',
    category: 'LOW_STOCK',
    title: 'Low Stock Alert: Dolo 650 mg',
    detail: 'Only 6 packs remaining in Batch MN-2502C (Min level: 10)',
    time: '4m ago',
    channel: 'WHATSAPP',
    read: false,
    targetModule: 'inventory',
  },
  {
    id: 'notif_3',
    category: 'EXPIRY',
    title: 'Near Expiry Batch (<30 days)',
    detail: 'Batch MN-2501B expires 2026-12-20 • FEFO prioritized in POS',
    time: '18m ago',
    channel: 'IN_APP',
    read: false,
    targetModule: 'batches',
  },
  {
    id: 'notif_4',
    category: 'RX_REVIEW',
    title: 'Prescription RX-901 Awaiting Verification',
    detail: 'Dr. H. K. Desai Rx (97% OCR confidence) needs pharmacist check',
    time: '22m ago',
    channel: 'IN_APP',
    read: false,
    targetModule: 'prescriptions',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud_1',
    timestamp: '2026-11-29 18:10',
    actor: 'Sneha Shah (Reg. Pharmacist)',
    module: 'Prescriptions',
    action: 'RX_VIEW',
    detail: 'Reviewed Schedule H Rx #RX-901 with original image side-by-side',
  },
  {
    id: 'aud_2',
    timestamp: '2026-11-29 17:45',
    actor: 'System Lock Engine',
    module: 'Reservations',
    action: 'ATOMIC_HOLD',
    detail: 'Locked 2 packs of Augmentin 625 Duo for RES-4095-TK (60m)',
  },
];

export const INITIAL_SUPPORT_TICKETS: SupportTicketItem[] = [
  {
    id: 'TKT-204',
    subject: 'Marg ERP CSV Auto-Sync Webhook Setup',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    createdAt: '2026-11-28',
  },
];

export const INITIAL_ACTIVITIES: RecentActivityItem[] = [
  { id: 'act_1', time: '1m ago', type: 'MEDROUTE', title: 'Received MedRoute mission MSN-7801 (Augmentin 625)', actor: 'MedRoute Hub' },
  { id: 'act_2', time: '12m ago', type: 'SALE', title: 'Generated POS Invoice MN-INV-2026-4902 (₹1,276)', actor: 'Harshil Dave' },
  { id: 'act_3', time: '35m ago', type: 'RESERVATION', title: 'Locked batch MN-2500A for reservation RES-4095-TK', actor: 'Atomic Lock' },
  { id: 'act_4', time: '1h ago', type: 'PURCHASE', title: 'Received PO-2026-1142 from MedPlus Distributors', actor: 'Rajesh Patel' },
];

export const INITIAL_SETTINGS: PharmaSettingsState = {
  invoicePrefix: 'MN-INV-2026-',
  defaultGstPct: 12,
  defaultDiscountPct: 8,
  thermalPrinterWidth: '80mm',
  barcodeFormat: 'EAN-13',
  expiryAlertDays: 60,
  reservationHoldMinutes: 60,
  autoBackupEnabled: true,
  language: 'en',
  apiWebhookUrl: 'https://api.mednivo.in/v1/webhooks/pharmacy-sync',
};

export const ROLE_MATRIX: Array<{
  role: StaffRoleId;
  title: string;
  responsibilities: string;
  allowedModules: string;
}> = [
  { role: 'SUPER_ADMIN', title: 'Super Admin (MedRoute Platform)', responsibilities: 'Platform verification, branches, commissions, API & audit', allowedModules: 'All + Super Admin Console' },
  { role: 'PHARMACY_OWNER', title: 'Pharmacy Owner', responsibilities: 'Entire pharmacy business, finances, branches, staff & compliance', allowedModules: 'All Pharmacy Modules' },
  { role: 'PHARMACY_MANAGER', title: 'Pharmacy Manager', responsibilities: 'Daily store operations, MedRoute missions, stock & reports', allowedModules: 'Ops, Inventory, POS, Reports' },
  { role: 'REGISTERED_PHARMACIST', title: 'Registered Pharmacist', responsibilities: 'Prescription OCR review, Schedule H/H1/X & dispensing approval', allowedModules: 'Rx Review, POS, MedRoute, Compliance' },
  { role: 'BILLING_STAFF', title: 'Billing Staff', responsibilities: 'Fast POS billing, barcode scan, payments & invoice reprints', allowedModules: 'POS Billing, Returns, Customers' },
  { role: 'INVENTORY_STAFF', title: 'Inventory Staff', responsibilities: 'Stock adjustments, batch & expiry tracking, FEFO, reservations', allowedModules: 'Medicines, Categories, Stock, Batches' },
  { role: 'PURCHASE_STAFF', title: 'Purchase Staff', responsibilities: 'Suppliers, PO creation, invoice OCR & goods receiving', allowedModules: 'Purchases, Suppliers, Ledger' },
  { role: 'DELIVERY_STAFF', title: 'Delivery Staff', responsibilities: 'Assigned home deliveries, OTP verification & handover proof', allowedModules: 'Delivery & Pickup Queue' },
];
