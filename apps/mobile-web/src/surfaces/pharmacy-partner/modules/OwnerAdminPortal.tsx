import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Receipt,
  Store,
  UserCheck,
  Download,
  Printer,
  ShoppingCart,
  LogOut,
  LayoutDashboard,
  Pill,
  Layers,
  Package,
  Calendar,
  FileText,
  Truck,
  IndianRupee,
  BarChart3,
  Radio,
  QrCode,
  Share2,
  RotateCcw,
  Users,
  Bot,
  Bell,
  Settings,
  Building2,
} from 'lucide-react';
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
  onAddMedicine: (m: PharmaMedicineItem) => void;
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
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
  { id: 'medicines', label: 'Medicines', icon: <Pill className="w-3.5 h-3.5" /> },
  { id: 'categories', label: 'Categories', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'inventory', label: 'Stock Control', icon: <Package className="w-3.5 h-3.5" /> },
  { id: 'batches', label: 'Batches & Expiry', icon: <Calendar className="w-3.5 h-3.5" /> },
  { id: 'medroute', label: 'MedRoute Orders', icon: <Radio className="w-3.5 h-3.5" /> },
  { id: 'reservations', label: 'Reservations', icon: <QrCode className="w-3.5 h-3.5" /> },
  { id: 'prescriptions', label: 'Rx OCR Review', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'multi-list', label: 'Multi-Item List', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'p2p', label: 'P2P Network', icon: <Share2 className="w-3.5 h-3.5" /> },
  { id: 'delivery', label: 'Delivery & Pickup', icon: <Truck className="w-3.5 h-3.5" /> },
  { id: 'purchases', label: 'Purchases', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'suppliers', label: 'Suppliers', icon: <Truck className="w-3.5 h-3.5" /> },
  { id: 'sales-finance', label: 'Sales & Finance', icon: <IndianRupee className="w-3.5 h-3.5" /> },
  { id: 'gst-returns', label: 'GST Return Docs', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  { id: 'reports', label: 'Business Reports', icon: <BarChart3 className="w-3.5 h-3.5" /> },
  { id: 'returns', label: 'Returns', icon: <RotateCcw className="w-3.5 h-3.5" /> },
  { id: 'customers', label: 'Customers', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'staff', label: 'Manage Staff', icon: <Users className="w-3.5 h-3.5" /> },
  { id: 'branches', label: 'My Branches', icon: <Building2 className="w-3.5 h-3.5" /> },
  { id: 'ai-assistant', label: 'AI Assistant', icon: <Bot className="w-3.5 h-3.5" /> },
  { id: 'notifications', label: 'Alerts', icon: <Bell className="w-3.5 h-3.5" /> },
  { id: 'compliance', label: 'Compliance', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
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

  const [tab, setTab] = useState<OwnerTab>('overview');
  const [gstPeriod, setGstPeriod] = useState('2026-11');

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
    <div className="space-y-5">
      {/* Owner Admin Top Navbar (Logo + Title + Pharmacy Profile + Open POS + Logout) */}
      <header className="p-4 sm:px-6 rounded-3xl bg-white border border-purple-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <img src="/mednivo-logo.png" alt="MedNivo" className="h-10 w-auto object-contain" />
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black uppercase">
              Pharmacy Owner Admin • {profile.ownerName}
            </span>
            <h1 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
              {profile.pharmacyName} - Complete Pharmacy &amp; Business Console
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Clickable Pharmacy Profile Section in Navbar */}
          <button
            type="button"
            onClick={() => setTab('pharmacy-profile')}
            title="View & Edit Pharmacy Profile"
            className={`flex items-center space-x-2.5 pl-2.5 pr-3.5 py-2 rounded-2xl border transition cursor-pointer ${
              tab === 'pharmacy-profile'
                ? 'bg-purple-600 border-purple-600 text-white shadow-sm'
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
            <div className="text-left min-w-0">
              <div className="text-xs font-black truncate max-w-[165px] leading-tight">
                {profile.pharmacyName}
              </div>
              <div
                className={`text-[10px] font-bold leading-tight mt-0.5 ${
                  tab === 'pharmacy-profile' ? 'text-purple-100' : 'text-emerald-600'
                }`}
              >
                DL: {profile.drugLicenceForm20.split(' ')[0]} • Profile
              </div>
            </div>
            <UserCheck className={`w-4 h-4 shrink-0 ${tab === 'pharmacy-profile' ? 'text-white' : 'text-purple-600'}`} />
          </button>

          <button
            type="button"
            onClick={props.onSwitchToPosBilling}
            className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>POS Billing Software</span>
          </button>

          <button
            type="button"
            onClick={props.onLogout}
            title="Logout Owner Admin"
            className="px-3.5 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Filters / Navigation Strip Placed Cleanly Below the Navbar */}
      <div className="flex flex-wrap items-center gap-1.5 px-1">
        {OWNER_TABS.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 rounded-2xl text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer transition ${
              tab === t.id
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-white border border-purple-200 text-slate-700 hover:border-purple-400 hover:text-purple-700'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Active Owner Module Content */}
      {tab === 'pharmacy-profile' && (
        <PharmacyProfileModule
          profile={profile}
          branches={branches}
          onSaveProfile={props.onSaveProfile}
          onOpenLocationPicker={props.onOpenLocationPicker}
          onOpenBranches={() => setTab('branches')}
        />
      )}

      {tab === 'overview' && (
        <DashboardOverviewModule
          medicines={medicines}
          batches={batches}
          invoices={invoices}
          purchases={purchases}
          missions={missions}
          reservations={reservations}
          branches={branches}
          notifications={props.notifications}
          activities={props.activities}
          onNavigate={mod => {
            if (mod === 'pos') props.onSwitchToPosBilling();
            else setTab((OWNER_TABS.some(t => t.id === mod) ? mod : 'overview') as OwnerTab);
          }}
          onOpenVoiceAssistant={props.onOpenVoiceAssistant}
        />
      )}

      {(tab === 'medicines' || tab === 'categories' || tab === 'inventory' || tab === 'batches') && (
        <CatalogInventoryModules
          activeView={tab}
          globalSearchQuery={props.globalSearchQuery}
          medicines={medicines}
          categories={props.categories}
          batches={batches}
          onAddMedicine={props.onAddMedicine}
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
  );
};
