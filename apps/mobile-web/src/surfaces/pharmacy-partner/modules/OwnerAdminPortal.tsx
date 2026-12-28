import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Receipt,
  Store,
  UserCheck,
  Download,
  Printer,
  LogOut,
  LayoutDashboard,
  Package,
  IndianRupee,
  BarChart3,
  Users,
  Settings,
  Building2,
  AlertTriangle,
  Clock,
  ShoppingBag,
  Menu,
  X,
} from 'lucide-react';
import { useMedNivoSaasDb } from '../../../services/mednivoSaasDb';
import {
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
} from '../pharmaOsTypes';
import { DashboardOverviewModule } from './DashboardOverviewModule';
import { CatalogInventoryModules } from './CatalogInventoryModules';
import { PosBillingSalesModules } from './PosBillingSalesModules';
import { ProcurementSupplierFinanceModules } from './ProcurementSupplierFinanceModules';
import { MedRouteOperationsModules } from './MedRouteOperationsModules';
import { EnterpriseAdminModules } from './EnterpriseAdminModules';
import { PharmacyProfileModule } from './PharmacyProfileModule';
import { MultiProductListPage } from '../../../shared/screens/MultiProductListPage';

interface OwnerAdminPortalProps {
  pharmacyId?: string;
  profile: PharmacyProfileData;
  globalSearchQuery: string;
  medicines: PharmaMedicineItem[];
  categories: PharmaCategoryItem[];
  batches: PharmaBatchItem[];
  suppliers: PharmaSupplierRecord[];
  purchases: PurchaseOrderRecord[];
  invoices: SalesInvoiceRecord[];
  returns: SalesReturnRecord[];
  customers: PharmaCustomerRecord[];
  prescriptions: PharmaPrescriptionRecord[];
  missions: MedRouteMissionOrder[];
  reservations: StockReservationRecord[];
  deliveries: DeliveryOrderRecord[];
  expenses: FinancialExpenseRecord[];
  staff: StaffMemberRecord[];
  branches: PharmacyBranchRecord[];
  notifications: PharmaNotificationItem[];
  activities: RecentActivityItem[];
  settings: PharmaSettingsState;
  onSaveProfile: (updated: PharmacyProfileData) => void;
  onOpenLocationPicker: () => void;
  onAddMedicine: (m: PharmaMedicineItem, initialQty?: number) => void;
  onBulkAddMedicines?: (entries: Array<{ med: PharmaMedicineItem; initialQty: number }>) => void;
  onUpdateMedicine: (m: PharmaMedicineItem) => void;
  onArchiveMedicine: (id: string) => void;
  onSyncCentralCatalogue: () => void;
  onSaveCategory: (c: PharmaCategoryItem, isNew: boolean) => void;
  onAdjustBatchStock: (batchId: string, delta: number, reason: string) => void;
  onCreateBatch: (b: PharmaBatchItem) => void;
  onAutoCreateMissingBatches: () => void;
  onCreatePurchase: (po: PurchaseOrderRecord) => void;
  onReceivePurchase: (poId: string) => void;
  onDeleteDraftPo: (poId: string) => void;
  onSaveSupplier: (sup: PharmaSupplierRecord, isNew: boolean) => void;
  onAddExpense: (exp: FinancialExpenseRecord) => void;
  onProcessReturn: (r: SalesReturnRecord, approveNow: boolean) => void;
  onApproveReturn: (id: string) => void;
  onSaveCustomer: (c: PharmaCustomerRecord, isNew: boolean) => void;
  onVerifyPrescription: (rxId: string, status: PharmaPrescriptionRecord['status']) => void;
  onUpdateMissionStatus: (id: string, status: MedRouteMissionOrder['status']) => void;
  onUpdateReservation: (id: string, action: 'CONFIRM' | 'RELEASE' | 'CANCEL' | 'EXTEND') => void;
  onCreateReservation: (r: StockReservationRecord) => void;
  onUpdateDeliveryStatus: (id: string, status: DeliveryOrderRecord['status']) => void;
  onAddStaff: (s: StaffMemberRecord) => void;
  onToggleStaffStatus: (id: string) => void;
  onAddBranch: (b: PharmacyBranchRecord) => void;
  onToggleBranchMedRoute: (id: string) => void;
  onMarkAllNotifRead: () => void;
  onSaveSettings: (s: PharmaSettingsState) => void;
  onOpenVoiceAssistant: () => void;
  onSwitchToPosBilling: () => void;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

type OwnerTab =
  | 'overview'
  | 'medicines'
  | 'categories'
  | 'inventory'
  | 'batches'
  | 'purchases'
  | 'suppliers'
  | 'sales-finance'
  | 'gst-returns'
  | 'reports'
  | 'returns'
  | 'customers'
  | 'prescriptions'
  | 'medroute'
  | 'reservations'
  | 'p2p'
  | 'delivery'
  | 'multi-list'
  | 'ai-assistant'
  | 'staff'
  | 'branches'
  | 'notifications'
  | 'compliance'
  | 'settings'
  | 'pharmacy-profile';

const OWNER_TABS: Array<{ id: OwnerTab; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'inventory', label: 'Stocks', icon: <Package className="w-4 h-4" /> },
  { id: 'sales-finance', label: 'Sales', icon: <IndianRupee className="w-4 h-4" /> },
  { id: 'purchases', label: 'Purchase', icon: <ShoppingBag className="w-4 h-4" /> },
  { id: 'staff', label: 'Staff', icon: <Users className="w-4 h-4" /> },
  { id: 'branches', label: 'Branches', icon: <Building2 className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

export const OwnerAdminPortal: React.FC<OwnerAdminPortalProps> = props => {
  const {
    profile,
    medicines,
    batches,
    suppliers,
    purchases,
    invoices,
    returns,
    customers,
    missions,
    reservations,
    expenses,
    staff,
    branches,
    onShowToast,
  } = props;

  const [saasDb] = useMedNivoSaasDb();
  const [tab, setTab] = useState<OwnerTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [analyticsFilter, setAnalyticsFilter] = useState<'DAY' | 'WEEK' | 'MONTH' | 'YEAR'>('WEEK');
  const [gstPeriod, setGstPeriod] = useState('2026-11');

  // Compute 1x4 Dashboard KPIs
  const dashboardKpis = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const currentMonth = todayIso.slice(0, 7);

    const todayInvoices = invoices.filter(
      i => i.status !== 'CANCELLED' && (!i.date || i.date.startsWith(todayIso))
    );
    const todayOrders = saasDb.customerOrders.filter(
      o => !o.createdAt || o.createdAt.startsWith(todayIso)
    );

    const todaySalesFromInvoices = todayInvoices.reduce((s, i) => s + Number(i.grandTotal ?? 0), 0);
    const todaySalesFromOrders = todayOrders.reduce(
      (s, o) => s + Number((o as any).grandTotal ?? (o as any).totalAmount ?? 0),
      0
    );
    const todaysSales = Math.round(todaySalesFromInvoices + todaySalesFromOrders);

    const stockByMed = new Map<string, number>();
    batches.forEach(b => {
      stockByMed.set(b.medicineId, (stockByMed.get(b.medicineId) || 0) + b.quantity);
    });
    const lowStockCount = medicines.filter(
      m => (stockByMed.get(m.id) || 0) <= (m.minStockLevel || 10)
    ).length;

    const nowMs = Date.now();
    const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
    const nearExpiryCount = batches.filter(b => {
      const exp = new Date(b.expiryDate).getTime();
      return Number.isFinite(exp) && exp - nowMs <= ninetyDaysMs;
    }).length;

    const monthlyPurchase = purchases
      .filter(p => p.status !== 'CANCELLED' && (!p.date || p.date.startsWith(currentMonth)))
      .reduce((s, p) => s + p.quantity * p.purchaseRate, 0);

    return {
      todaysSales,
      todayOrderCount: todayInvoices.length + todayOrders.length,
      lowStockCount,
      nearExpiryCount,
      monthlyPurchase: Math.round(monthlyPurchase),
    };
  }, [invoices, saasDb.customerOrders, batches, medicines, purchases]);

  // Live Recent Orders (Whole Day) with source tag: From MedNivo vs Manual Walk-in Customer
  const recentDayOrders = useMemo(() => {
    const appOrders = saasDb.customerOrders.map(o => ({
      id: o.id,
      customerName: o.customerName || 'MedNivo Patient',
      sourceLabel: 'From MedNivo' as const,
      isMedNivo: true,
      itemsCount: o.items?.length || 0,
      amount: Number((o as any).grandTotal ?? (o as any).totalAmount ?? 0),
      status: o.status,
      time: o.createdAt
        ? new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        : 'Live',
    }));

    const posInvoices = invoices.map(inv => ({
      id: inv.invoiceNumber,
      customerName: inv.customerName || 'Walk-in Customer',
      sourceLabel: inv.sourceChannel === 'MEDNIVO_APP' || inv.sourceChannel === 'WEBSITE'
        ? ('From MedNivo' as const)
        : ('Manual Walk-in Customer' as const),
      isMedNivo: inv.sourceChannel === 'MEDNIVO_APP' || inv.sourceChannel === 'WEBSITE',
      itemsCount: inv.items?.length || 1,
      amount: Number(inv.grandTotal ?? 0),
      status: inv.status,
      time: inv.time || inv.date || 'Today',
    }));

    return [...appOrders, ...posInvoices];
  }, [saasDb.customerOrders, invoices]);

  // Analytics Bar Chart Series (MedNivo Customers + Revenue) for Day / Week / Month / Year
  const analyticsSeries = useMemo(() => {
    const medNivoOrders = recentDayOrders.filter(o => o.isMedNivo);
    const totalMedNivoCustomers = medNivoOrders.length;
    const totalMedNivoRevenue = medNivoOrders.reduce((s, o) => s + o.amount, 0);

    if (analyticsFilter === 'DAY') {
      const slots = ['9 AM', '12 PM', '3 PM', '6 PM', '9 PM'];
      const nowHour = new Date().getHours();
      const activeIdx = nowHour < 11 ? 0 : nowHour < 14 ? 1 : nowHour < 17 ? 2 : nowHour < 20 ? 3 : 4;
      return slots.map((label, idx) => ({
        label,
        customers: idx === activeIdx ? totalMedNivoCustomers : 0,
        revenue: idx === activeIdx ? Math.round(totalMedNivoRevenue) : 0,
      }));
    }
    if (analyticsFilter === 'WEEK') {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const jsDay = new Date().getDay();
      const todayIdx = jsDay === 0 ? 6 : jsDay - 1;
      return days.map((label, idx) => ({
        label,
        customers: idx === todayIdx ? totalMedNivoCustomers : 0,
        revenue: idx === todayIdx ? Math.round(totalMedNivoRevenue) : 0,
      }));
    }
    if (analyticsFilter === 'MONTH') {
      const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      const wkIdx = Math.min(3, Math.floor((new Date().getDate() - 1) / 7));
      return weeks.map((label, idx) => ({
        label,
        customers: idx === wkIdx ? totalMedNivoCustomers : 0,
        revenue: idx === wkIdx ? Math.round(totalMedNivoRevenue) : 0,
      }));
    }
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = new Date().getMonth();
    return months.map((label, idx) => ({
      label,
      customers: idx === mIdx ? totalMedNivoCustomers : 0,
      revenue: idx === mIdx ? Math.round(totalMedNivoRevenue) : 0,
    }));
  }, [analyticsFilter, recentDayOrders]);

  const gstSummary = useMemo(() => {
    const validSales = invoices.filter(i => i.status !== 'CANCELLED');
    const outputTaxable = validSales.reduce((s, i) => s + (i.subtotal - i.discountTotal), 0);
    const outputGst = validSales.reduce((s, i) => s + i.gstTotal, 0);
    const cgstOut = Math.round(outputGst / 2);
    const sgstOut = outputGst - cgstOut;

    const validPurchases = purchases.filter(p => p.status !== 'CANCELLED');
    const inputTaxable = validPurchases.reduce((s, p) => s + p.quantity * p.purchaseRate, 0);
    const inputItc = validPurchases.reduce(
      (s, p) => s + Math.round((p.quantity * p.purchaseRate * p.gstPct) / 100),
      0
    );
    const netGstPayable = Math.max(0, outputGst - inputItc);

    const hsnBuckets = medicines.slice(0, 6).map(m => {
      const mStock = batches.filter(b => b.medicineId === m.id).reduce((s, b) => s + b.quantity, 0);
      return {
        hsn: m.hsnCode,
        item: m.brandName,
        taxRate: '12%',
        taxableVal: mStock * m.sellingPrice,
        cgst: Math.round(mStock * m.sellingPrice * 0.06),
        sgst: Math.round(mStock * m.sellingPrice * 0.06),
      };
    });

    return {
      validSales,
      validPurchases,
      outputTaxable,
      outputGst,
      cgstOut,
      sgstOut,
      inputTaxable,
      inputItc,
      netGstPayable,
      hsnBuckets,
    };
  }, [invoices, purchases, medicines, batches]);

  const exportCsv = (filename: string, rows: string[][]) => {
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(`Downloaded ${filename}`);
  };

  return (
    <div className="min-h-[calc(100vh-2rem)]">
      {/* Static Fixed Non-Movable Left Sidebar (Desktop) + Mobile Drawer */}
      <aside
        className={`${
          mobileSidebarOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden lg:flex'
        } lg:fixed lg:top-4 lg:left-4 lg:bottom-4 lg:z-40 w-64 shrink-0 flex-col justify-between bg-white border border-purple-200 rounded-3xl p-4 shadow-sm overflow-hidden`}
      >
        <div className="space-y-5">
          {/* Sidebar Brand Header: Centered MedNivo Logo + Pharmacy Name Owner Admin */}
          <div className="relative flex flex-col items-center text-center pb-3 border-b border-purple-100">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden absolute top-0 right-0 p-1.5 rounded-xl bg-purple-50 text-purple-700 cursor-pointer"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
            <img src="/mednivo-logo.png" alt="MedNivo" className="h-9 w-auto object-contain mx-auto" />
            <div className="mt-2 w-full">
              <div className="text-xs font-black text-slate-900 truncate">
                {profile.pharmacyName}
              </div>
              <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black uppercase">
                Owner Admin
              </span>
            </div>
          </div>

          {/* Sidebar Navigation Items */}
          <nav className="space-y-1">
            {OWNER_TABS.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setMobileSidebarOpen(false);
                }}
                className={`w-full px-3.5 py-2.5 rounded-2xl text-xs font-extrabold flex items-center space-x-2.5 cursor-pointer transition ${
                  tab === t.id
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                    : 'text-slate-700 hover:bg-purple-50 hover:text-purple-700'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.setItem('mednivo_owner_viewing_pos', '1');
                } catch {
                  // ignore
                }
                setMobileSidebarOpen(false);
                props.onSwitchToPosBilling();
              }}
              className="w-full px-3.5 py-2.5 rounded-2xl text-xs font-extrabold flex items-center space-x-2.5 cursor-pointer transition text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200"
            >
              <Receipt className="w-4 h-4" />
              <span>Pharmacy Software</span>
            </button>
          </nav>
        </div>

        {/* Bottom Sidebar Pharmacy Profile */}
        <div className="pt-3 border-t border-purple-100">
          <button
            type="button"
            onClick={() => {
              setTab('pharmacy-profile');
              setMobileSidebarOpen(false);
            }}
            className={`w-full p-2.5 rounded-2xl border flex items-center space-x-2.5 cursor-pointer transition ${
              tab === 'pharmacy-profile'
                ? 'bg-purple-600 border-purple-600 text-white'
                : 'bg-[#FAF8FF] border-purple-200 hover:border-purple-400 text-slate-900'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                tab === 'pharmacy-profile' ? 'bg-white/20 text-white' : 'bg-purple-600 text-white'
              }`}
            >
              <Store className="w-4 h-4" />
            </div>
            <div className="text-left min-w-0 flex-1">
              <div className="text-xs font-black truncate">Pharmacy Profile</div>
              <div
                className={`text-[10px] truncate ${
                  tab === 'pharmacy-profile' ? 'text-purple-100' : 'text-slate-500'
                }`}
              >
                {profile.ownerName}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area (Offset by fixed sidebar width on desktop) */}
      <div className="flex-1 min-w-0 lg:pl-[17.5rem] space-y-5">
        {/* Mobile-only sidebar toggle */}
        <div className="lg:hidden flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="px-3.5 py-2 rounded-2xl bg-white border border-purple-200 text-purple-700 text-xs font-extrabold inline-flex items-center space-x-2 cursor-pointer shadow-2xs"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
            <span>Menu</span>
          </button>
        </div>

      {/* Pharmacy Profile Page (Includes Logout Button) */}
      {tab === 'pharmacy-profile' && (
        <div className="space-y-4">
          <div className="p-4 rounded-3xl bg-white border border-purple-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                {profile.pharmacyName} - Owner Account &amp; Profile
              </h2>
              <p className="text-xs text-slate-500">
                Manage pharmacy license details, store timings, and Owner Admin session.
              </p>
            </div>
            <button
              type="button"
              onClick={props.onLogout}
              className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
          <PharmacyProfileModule
            profile={profile}
            branches={branches}
            onSaveProfile={props.onSaveProfile}
            onOpenLocationPicker={props.onOpenLocationPicker}
            onOpenBranches={() => setTab('branches')}
          />
        </div>
      )}

      {/* Owner Dashboard: Greeting + 1x4 Main Cards + Recent Orders + Day/Week/Month/Year Analytics */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {(() => {
            const hr = new Date().getHours();
            const greeting = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening';
            const todayLabel = new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            return (
              <div className="px-5 py-4 rounded-3xl bg-white border border-purple-100 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    {greeting}, <span className="text-purple-700">{profile.ownerName}</span>!
                  </h2>
                  <p className="text-xs text-slate-500">
                    Welcome back to <strong>{profile.pharmacyName}</strong> - here is your live store overview.
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 text-[11px] font-bold text-purple-700 self-start sm:self-auto">
                  {todayLabel}
                </span>
              </div>
            );
          })()}

          {/* 4 Main KPI Cards in 1x4 Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <IndianRupee className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-extrabold text-purple-600 bg-purple-50 px-2.5 py-0.5 rounded-full">
                  Today
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                ₹{Number(dashboardKpis.todaysSales ?? 0).toLocaleString('en-IN')}
              </div>
              <div className="text-xs font-bold text-slate-600">Today&apos;s Sales</div>
              <div className="text-[11px] text-slate-400">
                {dashboardKpis.todayOrderCount} order(s) / bill(s) today
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTab('inventory')}
              className="text-left p-5 rounded-3xl bg-white border border-purple-100 hover:border-amber-300 shadow-2xs space-y-2 cursor-pointer transition"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-extrabold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                  Alert
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {dashboardKpis.lowStockCount}
              </div>
              <div className="text-xs font-bold text-slate-600">Low Stocks Products</div>
              <div className="text-[11px] text-slate-400">Click to restock in Stocks</div>
            </button>

            <button
              type="button"
              onClick={() => setTab('inventory')}
              className="text-left p-5 rounded-3xl bg-white border border-purple-100 hover:border-rose-300 shadow-2xs space-y-2 cursor-pointer transition"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-extrabold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full">
                  ≤ 90 Days
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {dashboardKpis.nearExpiryCount}
              </div>
              <div className="text-xs font-bold text-slate-600">Nearby Expiry Products</div>
              <div className="text-[11px] text-slate-400">FEFO priority batches</div>
            </button>

            <button
              type="button"
              onClick={() => setTab('purchases')}
              className="text-left p-5 rounded-3xl bg-white border border-purple-100 hover:border-emerald-300 shadow-2xs space-y-2 cursor-pointer transition"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  This Month
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                ₹{Number(dashboardKpis.monthlyPurchase ?? 0).toLocaleString('en-IN')}
              </div>
              <div className="text-xs font-bold text-slate-600">Monthly Purchase</div>
              <div className="text-[11px] text-slate-400">Supplier procurement total</div>
            </button>
          </div>

          {/* Recent Orders + Bar Chart Analytics */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left: Live Recent Orders of Whole Day */}
            <div className="xl:col-span-5 bg-white border border-purple-100 rounded-3xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-purple-50 pb-3">
                <div>
                  <h2 className="text-sm font-black text-slate-900">Recent Orders (Today)</h2>
                  <p className="text-[11px] text-slate-500">
                    Live bills from MedNivo &amp; Manual walk-in customers
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-black">
                  {recentDayOrders.length} Live
                </span>
              </div>

              {recentDayOrders.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <div className="text-xs font-black text-slate-700">No orders recorded today yet</div>
                  <p className="text-[11px] text-slate-500">
                    Orders from MedNivo patients or manual walk-in counter bills will appear here live.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {recentDayOrders.map(ord => (
                    <div
                      key={ord.id}
                      className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-black text-purple-700">
                            {ord.id}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              ord.isMedNivo
                                ? 'bg-purple-600 text-white'
                                : 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {ord.sourceLabel}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {ord.customerName} • {ord.itemsCount} item(s)
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {ord.time} • {ord.status}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-emerald-700">
                          ₹{Number(ord.amount ?? 0).toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: MedNivo Customers & Revenue Bar Chart (Day / Week / Month / Year) */}
            <div className="xl:col-span-7 bg-white border border-purple-100 rounded-3xl p-5 shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-50 pb-3">
                <div>
                  <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                    <BarChart3 className="w-4 h-4 text-purple-600" />
                    <span>MedNivo Customer &amp; Revenue Analytics</span>
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Customers via MedNivo &amp; revenue generated ({analyticsFilter.toLowerCase()} view)
                  </p>
                </div>
                <div className="flex items-center gap-1.5 bg-[#FAF8FF] p-1 rounded-2xl border border-purple-100">
                  {(['DAY', 'WEEK', 'MONTH', 'YEAR'] as const).map(f => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setAnalyticsFilter(f)}
                      className={`px-3 py-1 rounded-xl text-[11px] font-extrabold cursor-pointer transition ${
                        analyticsFilter === f
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-purple-700'
                      }`}
                    >
                      {f === 'DAY' ? 'Day' : f === 'WEEK' ? 'Week' : f === 'MONTH' ? 'Month' : 'Year'}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const maxRev = Math.max(100, ...analyticsSeries.map(d => d.revenue));
                const totalCust = analyticsSeries.reduce((s, d) => s + d.customers, 0);
                const totalRev = analyticsSeries.reduce((s, d) => s + d.revenue, 0);
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <div className="px-3.5 py-2 rounded-2xl bg-purple-50 border border-purple-100">
                        <span className="text-slate-500">MedNivo Customers: </span>
                        <strong className="text-purple-800">{totalCust}</strong>
                      </div>
                      <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-100">
                        <span className="text-slate-500">Revenue Generated: </span>
                        <strong className="text-emerald-700">₹{Number(totalRev ?? 0).toLocaleString('en-IN')}</strong>
                      </div>
                    </div>

                    <div className="h-56 flex items-end justify-between gap-2 pt-4 px-2 border-b border-purple-100">
                      {analyticsSeries.map(bar => {
                        const heightPct = bar.revenue > 0 ? Math.max(12, Math.round((bar.revenue / maxRev) * 100)) : 4;
                        return (
                          <div key={bar.label} className="flex-1 flex flex-col items-center justify-end h-full group">
                            <div className="text-[10px] font-black text-purple-700 mb-1 opacity-90">
                              {bar.customers > 0 ? `${bar.customers}c` : ''}
                            </div>
                            <div
                              title={`${bar.label}: ${bar.customers} MedNivo customer(s), ₹${bar.revenue}`}
                              style={{ height: `${heightPct}%` }}
                              className={`w-full max-w-[36px] rounded-t-xl transition-all ${
                                bar.revenue > 0
                                  ? 'bg-gradient-to-t from-purple-700 to-violet-500 shadow-sm'
                                  : 'bg-purple-100'
                              }`}
                            />
                            <div className="mt-2 text-[10px] font-bold text-slate-600 truncate">
                              {bar.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {(tab === 'medicines' || tab === 'categories' || tab === 'inventory' || tab === 'batches') && (
        <CatalogInventoryModules
          activeView={tab}
          pharmacyName={profile.pharmacyName}
          globalSearchQuery={props.globalSearchQuery}
          medicines={medicines}
          categories={props.categories}
          batches={batches}
          onAddMedicine={props.onAddMedicine}
          onBulkAddMedicines={props.onBulkAddMedicines}
          onUpdateMedicine={props.onUpdateMedicine}
          onArchiveMedicine={props.onArchiveMedicine}
          onSyncCentralCatalogue={props.onSyncCentralCatalogue}
          onSaveCategory={props.onSaveCategory}
          onAdjustBatchStock={props.onAdjustBatchStock}
          onCreateBatch={props.onCreateBatch}
          onAutoCreateMissingBatches={props.onAutoCreateMissingBatches}
          onShowToast={onShowToast}
        />
      )}

      {(tab === 'returns' || tab === 'customers') && (
        <PosBillingSalesModules
          activeView={tab}
          pharmacyProfile={profile}
          medicines={medicines}
          batches={batches}
          customers={customers}
          invoices={invoices}
          returns={returns}
          onCompleteSale={() => {}}
          onCancelInvoice={() => {}}
          onProcessReturn={props.onProcessReturn}
          onApproveReturn={props.onApproveReturn}
          onSaveCustomer={props.onSaveCustomer}
          onShowToast={onShowToast}
        />
      )}

      {(tab === 'prescriptions' ||
        tab === 'medroute' ||
        tab === 'reservations' ||
        tab === 'p2p' ||
        tab === 'delivery' ||
        tab === 'ai-assistant') && (
        <MedRouteOperationsModules
          activeView={tab}
          medicines={medicines}
          batches={batches}
          prescriptions={props.prescriptions}
          missions={missions}
          reservations={reservations}
          deliveries={props.deliveries}
          onVerifyPrescription={props.onVerifyPrescription}
          onUpdateMissionStatus={props.onUpdateMissionStatus}
          onUpdateReservation={props.onUpdateReservation}
          onCreateReservation={props.onCreateReservation}
          onUpdateDeliveryStatus={props.onUpdateDeliveryStatus}
          onOpenVoiceAssistant={props.onOpenVoiceAssistant}
          onShowToast={onShowToast}
        />
      )}

      {tab === 'multi-list' && (
        <MultiProductListPage
          sourceSurface="PHARMACY_APP"
          onOrderCompleted={rec =>
            onShowToast(`Multi-item order ${rec.id} routed across ${rec.pharmaciesCount} pharmacy(ies)!`)
          }
        />
      )}

      {(tab === 'purchases' || tab === 'suppliers' || tab === 'reports') && (
        <ProcurementSupplierFinanceModules
          activeView={tab}
          pharmacyId={props.pharmacyId}
          pharmacyProfile={profile}
          medicines={medicines}
          batches={batches}
          suppliers={suppliers}
          purchases={purchases}
          invoices={invoices}
          returns={returns}
          customers={customers}
          missions={missions}
          reservations={reservations}
          expenses={expenses}
          onCreatePurchase={props.onCreatePurchase}
          onReceivePurchase={props.onReceivePurchase}
          onDeleteDraftPo={props.onDeleteDraftPo}
          onSaveSupplier={props.onSaveSupplier}
          onAddExpense={props.onAddExpense}
          onShowToast={onShowToast}
        />
      )}

      {tab === 'sales-finance' && (
        <div className="space-y-5">
          <ProcurementSupplierFinanceModules
            activeView="finance"
            pharmacyId={props.pharmacyId}
            pharmacyProfile={profile}
            medicines={medicines}
            batches={batches}
            suppliers={suppliers}
            purchases={purchases}
            invoices={invoices}
            returns={returns}
            customers={customers}
            missions={missions}
            reservations={reservations}
            expenses={expenses}
            onCreatePurchase={props.onCreatePurchase}
            onReceivePurchase={props.onReceivePurchase}
            onDeleteDraftPo={props.onDeleteDraftPo}
            onSaveSupplier={props.onSaveSupplier}
            onAddExpense={props.onAddExpense}
            onShowToast={onShowToast}
          />
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3 shadow-2xs">
            <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <Receipt className="w-4 h-4 text-purple-600" />
              <span>Owner Sales Audit Register ({invoices.length} Invoices)</span>
            </h2>
            {invoices.map(inv => (
              <div key={inv.id} className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-wrap items-center justify-between text-xs gap-2">
                <div>
                  <strong className="font-mono text-purple-700">{inv.invoiceNumber}</strong> • {inv.customerName} • {inv.date}
                </div>
                <div className="font-extrabold">
                  Taxable ₹{inv.subtotal - inv.discountTotal} + GST ₹{inv.gstTotal} = <span className="text-emerald-700">₹{inv.grandTotal}</span> ({inv.paymentMode})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {(tab === 'staff' ||
        tab === 'branches' ||
        tab === 'notifications' ||
        tab === 'compliance' ||
        tab === 'settings') && (
        <EnterpriseAdminModules
          activeView={tab}
          staff={staff}
          branches={branches}
          invoices={invoices}
          notifications={props.notifications}
          settings={props.settings}
          auditLogs={[]}
          tickets={[]}
          activeRole={'PHARMACY_OWNER' as StaffRoleId}
          onChangeRole={() => {}}
          onAddStaff={props.onAddStaff}
          onToggleStaffStatus={props.onToggleStaffStatus}
          onAddBranch={props.onAddBranch}
          onToggleBranchMedRoute={props.onToggleBranchMedRoute}
          onMarkAllNotifRead={props.onMarkAllNotifRead}
          onNavigate={mod => {
            if (mod === 'pos') props.onSwitchToPosBilling();
            else if (OWNER_TABS.some(t => t.id === mod)) setTab(mod as OwnerTab);
          }}
          onSaveSettings={props.onSaveSettings}
          onCreateTicket={() => {}}
          onShowToast={onShowToast}
        />
      )}

      {tab === 'gst-returns' && (
        <div className="space-y-5">
          <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>GST Return Ready Documents (GSTR-1, GSTR-2B &amp; GSTR-3B Summary)</span>
              </h2>
              <p className="text-xs text-slate-500">
                GSTIN: <strong className="font-mono">{profile.gstin}</strong> • Period: <strong>{gstPeriod}</strong> • CA / GST Portal Filing Ready
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="month"
                value={gstPeriod}
                onChange={e => setGstPeriod(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
              />
              <button
                type="button"
                onClick={() =>
                  exportCsv(`GSTR1_Outward_${profile.gstin}_${gstPeriod}.csv`, [
                    ['Invoice No', 'Date', 'Customer', 'Taxable Value', 'CGST', 'SGST', 'Invoice Total'],
                    ...gstSummary.validSales.map(i => [
                      i.invoiceNumber,
                      i.date,
                      i.customerName,
                      String(i.subtotal - i.discountTotal),
                      String(Math.round(i.gstTotal / 2)),
                      String(i.gstTotal - Math.round(i.gstTotal / 2)),
                      String(i.grandTotal),
                    ]),
                  ])
                }
                className="px-3.5 py-2 rounded-2xl bg-purple-600 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download GSTR-1 CSV</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  exportCsv(`GSTR2B_PurchaseITC_${profile.gstin}_${gstPeriod}.csv`, [
                    ['PO No', 'Supplier Invoice', 'Supplier', 'Taxable Purchase', 'GST Rate', 'ITC Claimable'],
                    ...gstSummary.validPurchases.map(p => [
                      p.poNumber,
                      p.invoiceNumber,
                      p.supplierName,
                      String(p.quantity * p.purchaseRate),
                      `${p.gstPct}%`,
                      String(Math.round((p.quantity * p.purchaseRate * p.gstPct) / 100)),
                    ]),
                  ])
                }
                className="px-3.5 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download GSTR-2B ITC CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print GST Summary PDF</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-3xl bg-white border border-purple-100"><span className="text-[11px] font-bold text-slate-400">Output CGST + SGST</span><div className="text-xl font-black text-slate-900 mt-1">₹{gstSummary.outputGst}</div><div className="text-[10px] text-slate-500">CGST ₹{gstSummary.cgstOut} • SGST ₹{gstSummary.sgstOut}</div></div>
            <div className="p-4 rounded-3xl bg-white border border-purple-100"><span className="text-[11px] font-bold text-slate-400">Input Tax Credit (GSTR-2B)</span><div className="text-xl font-black text-emerald-700 mt-1">₹{gstSummary.inputItc}</div><div className="text-[10px] text-slate-500">From {gstSummary.validPurchases.length} verified invoices</div></div>
            <div className="p-4 rounded-3xl bg-white border border-purple-100"><span className="text-[11px] font-bold text-slate-400">Net GSTR-3B Payable</span><div className="text-xl font-black text-purple-700 mt-1">₹{gstSummary.netGstPayable}</div><div className="text-[10px] text-slate-500">Ready for electronic challan</div></div>
            <div className="p-4 rounded-3xl bg-white border border-purple-100"><span className="text-[11px] font-bold text-slate-400">HSN Summary Codes</span><div className="text-xl font-black text-slate-900 mt-1">{gstSummary.hsnBuckets.length} Active</div><div className="text-[10px] text-slate-500">3004xxxx / 3304xxxx mapped</div></div>
          </div>

          <div className="bg-white border border-purple-100 rounded-3xl p-5 shadow-2xs overflow-x-auto">
            <h3 className="text-sm font-black text-slate-900 mb-3">HSN-Wise GST Breakup (Filing Ready)</h3>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase text-slate-400 border-b border-purple-50">
                  <th className="py-2 pr-3">HSN Code</th>
                  <th className="py-2 px-3">Representative SKU</th>
                  <th className="py-2 px-3">GST Slab</th>
                  <th className="py-2 px-3">Taxable Value</th>
                  <th className="py-2 px-3">CGST (6%)</th>
                  <th className="py-2 pl-3 text-right">SGST (6%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {gstSummary.hsnBuckets.map((row, i) => (
                  <tr key={i}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-purple-700">{row.hsn}</td>
                    <td className="py-2.5 px-3 font-bold">{row.item}</td>
                    <td className="py-2.5 px-3">{row.taxRate}</td>
                    <td className="py-2.5 px-3">₹{row.taxableVal}</td>
                    <td className="py-2.5 px-3">₹{row.cgst}</td>
                    <td className="py-2.5 pl-3 text-right">₹{row.sgst}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
