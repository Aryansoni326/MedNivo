import { MedicineProduct, DrugSchedule, DosageForm, SupportedLanguage } from '@mednivo/types';

export type PharmaModuleId =
  | 'dashboard'
  | 'profile'
  | 'medicines'
  | 'categories'
  | 'inventory'
  | 'batches'
  | 'pos'
  | 'returns'
  | 'customers'
  | 'purchases'
  | 'suppliers'
  | 'prescriptions'
  | 'medroute'
  | 'reservations'
  | 'p2p'
  | 'delivery'
  | 'ai-assistant'
  | 'finance'
  | 'reports'
  | 'staff'
  | 'branches'
  | 'notifications'
  | 'settings'
  | 'compliance'
  | 'integrations'
  | 'security'
  | 'subscription'
  | 'support'
  | 'super-admin'
  | 'access-matrix';

export type StaffRoleId =
  | 'SUPER_ADMIN'
  | 'PHARMACY_OWNER'
  | 'PHARMACY_MANAGER'
  | 'REGISTERED_PHARMACIST'
  | 'BILLING_STAFF'
  | 'INVENTORY_STAFF'
  | 'PURCHASE_STAFF'
  | 'DELIVERY_STAFF';

export interface DocumentExpiryReminder {
  id: string;
  docName: string;
  docNumber: string;
  expiryDate: string;
  daysRemaining: number;
  status: 'VALID' | 'EXPIRING_SOON' | 'EXPIRED';
}

export interface PharmacyBranchRecord {
  id: string;
  type?: 'BRANCH' | 'FRANCHISE';
  name: string;
  address: string;
  district?: string;
  state?: string;
  pincode?: string;
  gps: string;
  phone: string;
  email?: string;
  manager: string;
  staffCount: number;
  stockCount: number;
  todaySales: number;
  monthlySales: number;
  medRouteEnabled: boolean;
  isActive: boolean;
}

export interface FranchiseRequestItem {
  id: string;
  applicantName: string;
  phone: string;
  email: string;
  city: string;
  district: string;
  state: string;
  experienceNote: string;
  investmentBudget: string;
  createdAt: string;
}

export interface PharmacyProfileData {
  pharmacyName: string;
  ownerName: string;
  ownerQualification: string;
  ownerContact: string;
  email: string;
  gstin: string;
  drugLicenceForm20: string;
  drugLicenceForm21: string;
  pharmacistRegNo: string;
  gpsLocation: string;
  gpsCoords: { lat: number; lng: number };
  openingTime: string;
  closingTime: string;
  weeklyHolidays: string[];
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
  deliveryRadiusKm: number;
  documentReminders: DocumentExpiryReminder[];
}

export interface PharmaCategoryItem {
  id: string;
  name: string;
  description: string;
  productCount: number;
  isActive: boolean;
}

export interface PharmaMedicineItem extends MedicineProduct {
  categoryName: string;
  hsnCode: string;
  sellingPrice: number;
  imageUrl?: string;
  isArchived?: boolean;
  minStockLevel: number;
  maxStockLevel: number;
}

export interface PharmaBatchItem {
  id: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  mfgDate: string;
  expiryDate: string;
  quantity: number;
  reservedQty: number;
  purchasePrice: number;
  mrp: number;
  sellingPrice: number;
  supplierName: string;
  rack: string;
  salesCount: number;
  returnCount: number;
}

export interface PosCartItem {
  medicineId: string;
  batchId: string;
  batchNumber: string;
  medicineName: string;
  genericComposition: string;
  strength: string;
  schedule: DrugSchedule;
  rxRequired: boolean;
  mrp: number;
  sellingPrice: number;
  gstPercent: number;
  discountPercent: number;
  quantity: number;
  availableQty: number;
  purchaseMode?: 'STRIP' | 'LOOSE';
  tabletsPerStrip?: number;
  stripPrice?: number;
}

export interface SalesInvoiceRecord {
  id: string;
  invoiceNumber: string;
  date: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  items: PosCartItem[];
  subtotal: number;
  discountTotal: number;
  gstTotal: number;
  grandTotal: number;
  paymentMode: 'CASH' | 'UPI' | 'CARD' | 'SPLIT' | 'CREDIT';
  splitBreakdown?: { cash: number; upi: number; card: number };
  pharmacistVerified: boolean;
  status: 'COMPLETED' | 'CANCELLED' | 'PARTIAL_RETURN' | 'FULL_RETURN';
}

export interface SalesReturnRecord {
  id: string;
  originalInvoiceNumber: string;
  date: string;
  customerName: string;
  medicineName: string;
  batchNumber: string;
  returnType: 'PARTIAL' | 'FULL' | 'EXCHANGE' | 'DAMAGED';
  quantity: number;
  reason: string;
  refundAmount: number;
  refundMode: 'CASH' | 'UPI';
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
}

export interface PharmaCustomerRecord {
  id: string;
  name: string;
  mobile: string;
  email: string;
  addresses: string[];
  totalSpent: number;
  ordersCount: number;
  outstandingBalance: number;
  commPreference: 'WHATSAPP' | 'SMS' | 'EMAIL';
  lastVisit: string;
  feedbackNote?: string;
  complaintNote?: string;
}

export interface PharmaSupplierRecord {
  id: string;
  companyName: string;
  contactNumber: string;
  email: string;
  address: string;
  gstin: string;
  drugLicence: string;
  catalogueCount: number;
  totalPurchases: number;
  outstandingPayable: number;
  onTimeScore: number;
  avgDiscountPct: number;
  lastInvoiceDate: string;
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  invoiceNumber: string;
  invoiceDate: string;
  supplierId: string;
  supplierName: string;
  medicineName: string;
  quantity: number;
  freeQuantity: number;
  purchaseRate: number;
  discountPct: number;
  gstPct: number;
  totalAmount: number;
  batchNumber: string;
  expiryDate: string;
  paymentStatus: 'PAID' | 'PENDING' | 'PARTIAL';
  status: 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';
  creditNoteAmount?: number;
  createdTime?: string;
  items?: Array<{ medicineName: string; quantity: number; date: string }>;
}

export function toIsoDateKey(raw?: string): string {
  const now = new Date();
  const fallback = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (!raw || !raw.trim()) return fallback;
  const datePart = raw.split('•')[0].trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(datePart)) {
    return datePart.slice(0, 10);
  }
  const slashMatch = datePart.match(/^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})$/);
  if (slashMatch) {
    const [, dd, mm, yyyy] = slashMatch;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  const parsed = new Date(datePart);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  }
  return fallback;
}

export interface PharmaPrescriptionRecord {
  id: string;
  patientAlias: string;
  doctorName: string;
  rxDate: string;
  fileType: 'IMAGE' | 'PDF';
  ocrConfidence: number;
  extractedLines: Array<{
    medicineName: string;
    strength: string;
    dosage: string;
    quantity: number;
    schedule: DrugSchedule;
    matchedId?: string;
  }>;
  assignedPharmacist: string;
  status: 'PENDING_REVIEW' | 'VERIFIED' | 'CLARIFICATION_REQUESTED' | 'REJECTED';
  accessLogCount: number;
}

export interface MedRouteMissionOrder {
  id: string;
  missionId: string;
  customerOrderId: string;
  patientAlias: string;
  distanceDisplay: string;
  items: Array<{
    medicineId: string;
    medicineName: string;
    strength: string;
    requestedQty: number;
    availableQty: number;
    mrp: number;
    quotedPrice: number;
  }>;
  hasPrescription: boolean;
  patientInstructions: string;
  fulfilmentType: 'PICKUP' | 'DELIVERY';
  fulfilmentEta: string;
  receivedAgo: string;
  status:
    | 'NEW'
    | 'ACCEPTED_FULL'
    | 'ACCEPTED_PARTIAL'
    | 'PACKING'
    | 'READY_PICKUP'
    | 'OUT_FOR_DELIVERY'
    | 'COMPLETED'
    | 'REJECTED'
    | 'CANCELLED';
}

export interface StockReservationRecord {
  id: string;
  reservationId: string;
  missionId: string;
  medicineId: string;
  medicineName: string;
  batchId: string;
  batchNumber: string;
  quantity: number;
  expiresInMins: number;
  qrToken: string;
  status: 'ACTIVE' | 'CONFIRMED' | 'RELEASED' | 'CANCELLED' | 'EXPIRED';
}

export interface DeliveryOrderRecord {
  id: string;
  orderId: string;
  type: 'PICKUP' | 'HOME_DELIVERY';
  patientAlias: string;
  address: string;
  instructions: string;
  partnerName: string;
  partnerPhone: string;
  deliveryFee: number;
  otp: string;
  status: 'ASSIGNED' | 'DISPATCHED' | 'HANDOVER_DONE' | 'FAILED_RETURNED';
}

export interface StaffLoginLogEntry {
  id: string;
  action: 'LOGIN' | 'LOGOUT';
  timestamp: string;
  portal: string;
}

export interface StaffMemberRecord {
  id: string;
  employeeId?: string;
  name: string;
  mobile: string;
  email?: string;
  billingPassword?: string;
  role: StaffRoleId;
  branchId?: string;
  branchName?: string;
  photoUrl?: string;
  pharmacistRegNo?: string;
  isActive: boolean;
  attendanceToday: 'PRESENT' | 'LEAVE' | 'OFF';
  lastLogin: string;
  salesHandledToday: number;
  loginLogs?: StaffLoginLogEntry[];
}

export interface FinancialExpenseRecord {
  id: string;
  title: string;
  category: 'RENT' | 'UTILITY' | 'SALARY' | 'LOGISTICS' | 'MISC';
  amount: number;
  date: string;
  time?: string;
  staffName?: string;
  mode: 'CASH' | 'UPI' | 'BANK';
}

export interface PharmaNotificationItem {
  id: string;
  category:
    | 'NEW_ORDER'
    | 'NEW_MISSION'
    | 'RESERVATION'
    | 'LOW_STOCK'
    | 'EXPIRY'
    | 'PURCHASE'
    | 'SUPPLIER_PAY'
    | 'RX_REVIEW'
    | 'PAYMENT'
    | 'DELIVERY'
    | 'STAFF';
  title: string;
  detail: string;
  time: string;
  channel: 'IN_APP' | 'WHATSAPP' | 'SMS' | 'EMAIL';
  read: boolean;
  targetModule: PharmaModuleId;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  module: string;
  action: string;
  detail: string;
}

export interface SupportTicketItem {
  id: string;
  subject: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: string;
}

export interface PharmaSettingsState {
  invoicePrefix: string;
  defaultGstPct: number;
  defaultDiscountPct: number;
  thermalPrinterWidth: '58mm' | '80mm' | 'A4';
  barcodeFormat: 'EAN-13' | 'CODE-128';
  expiryAlertDays: number;
  reservationHoldMinutes: number;
  autoBackupEnabled: boolean;
  language: SupportedLanguage;
  apiWebhookUrl: string;
}

export interface RecentActivityItem {
  id: string;
  time: string;
  type: 'SALE' | 'PURCHASE' | 'RETURN' | 'STOCK' | 'MEDROUTE' | 'RESERVATION';
  title: string;
  actor: string;
}

export const ALL_PHARMA_CATEGORIES = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Injection',
  'Drops',
  'Cream',
  'Ointment',
  'Gel',
  'Powder',
  'Lotion',
  'Spray',
  'Eye Drops',
  'Ear Drops',
  'Surgical Products',
  'Inhaler',
  'Medical Device',
  'Other Products',
  'Healthcare Products',
  'Nutrition Products',
  'Sexual Products',
];

export const DOSAGE_FORMS: DosageForm[] = [
  'TABLET',
  'CAPSULE',
  'SYRUP',
  'INJECTION',
  'OINTMENT',
  'INHALER',
  'DROPS',
  'RESPULES',
];
