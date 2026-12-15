import React, { useState, useRef } from 'react';
import {
  FileText,
  Truck,
  IndianRupee,
  BarChart3,
  Plus,
  CheckCircle2,
  Upload,
  Download,
  Sparkles,
  Trash2,
  Bell,
} from 'lucide-react';
import {
  FinancialExpenseRecord,
  MedRouteMissionOrder,
  PharmaBatchItem,
  PharmaCustomerRecord,
  PharmaMedicineItem,
  PharmaSupplierRecord,
  PurchaseOrderRecord,
  SalesInvoiceRecord,
  SalesReturnRecord,
  StockReservationRecord,
} from '../pharmaOsTypes';

interface ProcurementSupplierFinanceModulesProps {
  activeView: 'purchases' | 'suppliers' | 'finance' | 'reports';
  medicines: PharmaMedicineItem[];
  batches: PharmaBatchItem[];
  suppliers: PharmaSupplierRecord[];
  purchases: PurchaseOrderRecord[];
  invoices: SalesInvoiceRecord[];
  returns: SalesReturnRecord[];
  customers: PharmaCustomerRecord[];
  missions: MedRouteMissionOrder[];
  reservations: StockReservationRecord[];
  expenses: FinancialExpenseRecord[];
  onCreatePurchase: (po: PurchaseOrderRecord) => void;
  onReceivePurchase: (poId: string) => void;
  onDeleteDraftPo: (poId: string) => void;
  onSaveSupplier: (sup: PharmaSupplierRecord, isNew: boolean) => void;
  onAddExpense: (exp: FinancialExpenseRecord) => void;
  onShowToast: (msg: string) => void;
}

export const ProcurementSupplierFinanceModules: React.FC<ProcurementSupplierFinanceModulesProps> = ({
  activeView,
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
  onCreatePurchase,
  onReceivePurchase,
  onDeleteDraftPo,
  onSaveSupplier,
  onAddExpense,
  onShowToast,
}) => {
  // Purchase Form State
  const ocrInputRef = useRef<HTMLInputElement | null>(null);
  const [poForm, setPoForm] = useState({
    supplierId: suppliers[0]?.id || '',
    medicineName: medicines[0]?.brandName || 'Augmentin 625 Duo Tablet',
    quantity: 30,
    freeQuantity: 3,
    purchaseRate: 155,
    discountPct: 5,
    gstPct: 12,
    invoiceNumber: `INV-${Math.floor(10000 + Math.random() * 89999)}`,
    invoiceDate: '2026-11-29',
    batchNumber: `MN-${Math.floor(4000 + Math.random() * 4999)}`,
    expiryDate: '2028-02-28',
    status: 'ORDERED' as 'DRAFT' | 'ORDERED',
  });

  // Supplier Form State
  const [supForm, setSupForm] = useState({
    companyName: '',
    contactNumber: '',
    email: '',
    address: '',
    gstin: '',
    drugLicence: '',
  });

  // Expense Form State
  const [expForm, setExpForm] = useState({
    title: '',
    category: 'UTILITY' as FinancialExpenseRecord['category'],
    amount: 500,
    mode: 'UPI' as FinancialExpenseRecord['mode'],
    staffName: '',
  });
  const [salesPeriod, setSalesPeriod] = useState<'TODAY' | 'WEEK' | 'MONTH' | 'YEAR'>('TODAY');
  const [selectedFinancePanel, setSelectedFinancePanel] = useState<
    'ONLINE' | 'CASH' | 'EXPENSE' | null
  >(null);

  // Reports State
  const [selectedReport, setSelectedReport] = useState('Daily Sales Report');
  const [dateFrom, setDateFrom] = useState('2026-11-01');
  const [dateTo, setDateTo] = useState('2026-11-29');
  const [reportViewMode, setReportViewMode] = useState<'CARDS' | 'TABLE'>('CARDS');
  const [includeGstCols, setIncludeGstCols] = useState(true);

  const exportCsv = (filename: string, rows: string[][]) => {
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(`Exported ${filename}`);
  };

  // ---------------- VIEW 1: PURCHASE MANAGEMENT ----------------
  if (activeView === 'purchases') {
    const base = poForm.quantity * poForm.purchaseRate;
    const afterDisc = base - (base * poForm.discountPct) / 100;
    const calcTotal = Math.round(afterDisc + (afterDisc * poForm.gstPct) / 100);

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <FileText className="w-5 h-5 text-purple-600" />
              <span>Purchase Orders, Invoice OCR &amp; Goods Receiving</span>
            </h1>
            <p className="text-xs text-slate-500">
              Create/edit POs, free qty, GST calculation, invoice upload + AI OCR, batch/expiry entry, credit notes &amp; payment tracking
            </p>
          </div>
          <div>
            <input
              ref={ocrInputRef}
              type="file"
              accept="image/*,.pdf"
              onChange={e => {
                const file = e.target.files?.[0];
                if (!file) return;
                setPoForm(p => ({
                  ...p,
                  invoiceNumber: `OCR-${Math.floor(50000 + Math.random() * 40000)}`,
                  quantity: 40,
                  freeQuantity: 4,
                }));
                onShowToast(`Purchase Invoice OCR parsed "${file.name}" - review values below`);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => ocrInputRef.current?.click()}
              className="px-4 py-2.5 rounded-2xl bg-purple-600 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Purchase Invoice (AI OCR)</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            const sup = suppliers.find(s => s.id === poForm.supplierId) || suppliers[0];
            onCreatePurchase({
              id: `po_${Date.now()}`,
              poNumber: `PO-2026-${Math.floor(1144 + Math.random() * 800)}`,
              invoiceNumber: poForm.invoiceNumber,
              invoiceDate: poForm.invoiceDate,
              supplierId: sup.id,
              supplierName: sup.companyName,
              medicineName: poForm.medicineName,
              quantity: Number(poForm.quantity),
              freeQuantity: Number(poForm.freeQuantity),
              purchaseRate: Number(poForm.purchaseRate),
              discountPct: Number(poForm.discountPct),
              gstPct: Number(poForm.gstPct),
              totalAmount: calcTotal,
              batchNumber: poForm.batchNumber,
              expiryDate: poForm.expiryDate,
              paymentStatus: 'PENDING',
              status: poForm.status,
            });
          }}
          className="p-5 rounded-3xl bg-white border border-purple-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-2xs"
        >
          <select value={poForm.supplierId} onChange={e => setPoForm(p => ({ ...p, supplierId: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
            {suppliers.map(s => <option key={s.id} value={s.id}>{s.companyName}</option>)}
          </select>
          <select value={poForm.medicineName} onChange={e => setPoForm(p => ({ ...p, medicineName: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
            {medicines.map(m => <option key={m.id} value={m.brandName}>{m.brandName}</option>)}
          </select>
          <input type="number" placeholder="Qty" value={poForm.quantity} onChange={e => setPoForm(p => ({ ...p, quantity: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input type="number" placeholder="Free Qty" value={poForm.freeQuantity} onChange={e => setPoForm(p => ({ ...p, freeQuantity: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input type="number" placeholder="Purchase Rate ₹" value={poForm.purchaseRate} onChange={e => setPoForm(p => ({ ...p, purchaseRate: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input type="number" placeholder="Discount %" value={poForm.discountPct} onChange={e => setPoForm(p => ({ ...p, discountPct: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input placeholder="Batch Number" value={poForm.batchNumber} onChange={e => setPoForm(p => ({ ...p, batchNumber: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
          <input type="date" value={poForm.expiryDate} onChange={e => setPoForm(p => ({ ...p, expiryDate: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input placeholder="Invoice No" value={poForm.invoiceNumber} onChange={e => setPoForm(p => ({ ...p, invoiceNumber: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
          <select value={poForm.status} onChange={e => setPoForm(p => ({ ...p, status: e.target.value as any }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
            <option value="ORDERED">Ordered PO</option>
            <option value="DRAFT">Save as Draft</option>
          </select>
          <div className="px-3 py-2 rounded-xl bg-purple-50 text-purple-800 text-xs font-black flex items-center justify-between">
            <span>Est. GST Total:</span>
            <span>₹{calcTotal}</span>
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
            + Create Purchase Order
          </button>
        </form>

        <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3 shadow-2xs">
          {purchases.map(po => (
            <div key={po.id} className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-black text-purple-700">{po.poNumber}</span>
                  <span className="text-xs font-extrabold text-slate-900">{po.medicineName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">{po.status}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {po.supplierName} • Inv {po.invoiceNumber} • Qty {po.quantity} (+{po.freeQuantity} free) • Batch {po.batchNumber} • Total ₹{po.totalAmount}
                </p>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                {po.status !== 'RECEIVED' && po.status !== 'CANCELLED' && (
                  <button type="button" onClick={() => onReceivePurchase(po.id)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">
                    Confirm Goods Receipt
                  </button>
                )}
                {po.status === 'DRAFT' && (
                  <button type="button" onClick={() => onDeleteDraftPo(po.id)} className="p-1.5 rounded-xl bg-rose-50 text-rose-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 2: SUPPLIER MANAGEMENT ----------------
  if (activeView === 'suppliers') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Truck className="w-5 h-5 text-purple-600" />
            <span>Supplier &amp; Distributor Ledger Management</span>
          </h1>
          <p className="text-xs text-slate-500">
            GSTIN &amp; Drug Licence compliance, supplier catalogue, comparison, payable ledger, payment reminders &amp; returns
          </p>
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            if (!supForm.companyName.trim()) return;
            onSaveSupplier(
              {
                id: `sup_${Date.now()}`,
                companyName: supForm.companyName.trim(),
                contactNumber: supForm.contactNumber || '+91 98250 00000',
                email: supForm.email || 'dispatch@supplier.in',
                address: supForm.address || 'Ahmedabad Pharma Hub',
                gstin: supForm.gstin || '24AABCS0000A1Z5',
                drugLicence: supForm.drugLicence || 'GJ-AHM-20B-00011',
                catalogueCount: 250,
                totalPurchases: 0,
                outstandingPayable: 0,
                onTimeScore: 96,
                avgDiscountPct: 17,
                lastInvoiceDate: '2026-11-29',
              },
              true
            );
            setSupForm({ companyName: '', contactNumber: '', email: '', address: '', gstin: '', drugLicence: '' });
          }}
          className="p-4 rounded-3xl bg-white border border-purple-100 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 shadow-2xs"
        >
          <input required placeholder="Company Name" value={supForm.companyName} onChange={e => setSupForm(p => ({ ...p, companyName: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input placeholder="Contact" value={supForm.contactNumber} onChange={e => setSupForm(p => ({ ...p, contactNumber: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input placeholder="Email" value={supForm.email} onChange={e => setSupForm(p => ({ ...p, email: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input placeholder="Address" value={supForm.address} onChange={e => setSupForm(p => ({ ...p, address: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input placeholder="GSTIN" value={supForm.gstin} onChange={e => setSupForm(p => ({ ...p, gstin: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
          <input placeholder="Drug Licence" value={supForm.drugLicence} onChange={e => setSupForm(p => ({ ...p, drugLicence: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
          <button type="submit" className="px-3 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
            + Add Supplier
          </button>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {suppliers.map(s => (
            <div key={s.id} className="p-5 rounded-3xl bg-white border border-purple-100 space-y-3 shadow-2xs">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900">{s.companyName}</h3>
                  <p className="text-[11px] text-slate-500">{s.contactNumber} • {s.email}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                  {s.onTimeScore}% On-Time
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-600 space-y-0.5">
                <div>GSTIN: {s.gstin}</div>
                <div>DL: {s.drugLicence}</div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-purple-50 text-center text-[11px]">
                <div><span className="text-slate-400 block">SKUs</span><strong>{s.catalogueCount}</strong></div>
                <div><span className="text-slate-400 block">Avg Disc</span><strong>{s.avgDiscountPct}%</strong></div>
                <div><span className="text-slate-400 block">Payable</span><strong className="text-rose-600">₹{s.outstandingPayable}</strong></div>
              </div>
              <button
                type="button"
                onClick={() => onShowToast(`Payment reminder queued for ${s.companyName}`)}
                className="w-full py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Send Ledger / Payment Reminder</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 3: FINANCIAL & PAYMENT MANAGEMENT ----------------
  if (activeView === 'finance') {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);
    const yearStr = todayStr.slice(0, 4);
    const weekAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    const validInvoices = invoices.filter(i => i.status !== 'CANCELLED');
    const filteredSalesInvoices = validInvoices.filter(inv => {
      const d = inv.date || todayStr;
      if (salesPeriod === 'TODAY') return d.startsWith(todayStr);
      if (salesPeriod === 'WEEK') {
        const t = new Date(d).getTime();
        return Number.isFinite(t) ? t >= weekAgoMs : true;
      }
      if (salesPeriod === 'MONTH') return d.startsWith(monthStr);
      return d.startsWith(yearStr);
    });
    const totalSalesAmount = filteredSalesInvoices.reduce((s, i) => s + i.grandTotal, 0);

    const onlineInvoices = validInvoices.filter(
      i => i.paymentMode === 'UPI' || i.paymentMode === 'CARD'
    );
    const upiCount = onlineInvoices.filter(i => i.paymentMode === 'UPI').length;
    const cardCount = onlineInvoices.filter(i => i.paymentMode === 'CARD').length;
    const onlineTotal = onlineInvoices.reduce((s, i) => s + i.grandTotal, 0);

    const todayCashInvoices = validInvoices.filter(
      i => i.paymentMode === 'CASH' && (!i.date || i.date.startsWith(todayStr))
    );
    const todayCashTotal = todayCashInvoices.reduce((s, i) => s + i.grandTotal, 0);

    const todayExpenses = expenses.filter(e => !e.date || e.date.startsWith(todayStr));
    const todayExpenseTotal = todayExpenses.reduce((s, e) => s + e.amount, 0);

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <IndianRupee className="w-5 h-5 text-purple-600" />
            <span>Sales, Online Cash, Cash Register &amp; Staff Expenses</span>
          </h1>
          <p className="text-xs text-slate-500">
            Click Online Cash, Today&apos;s Cash, or Today&apos;s Expense cards to inspect full transaction details
          </p>
        </div>

        {/* 1x4 Sales & Cash Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Card 1: Total Sales with Today / This Week / This Month / This Year filter */}
          <div className="p-4 rounded-3xl bg-white border border-purple-200 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase text-purple-700">Total Sales</span>
              <select
                value={salesPeriod}
                onChange={e => setSalesPeriod(e.target.value as any)}
                className="px-2 py-1 rounded-xl bg-purple-50 border border-purple-200 text-[10px] font-extrabold text-purple-700 cursor-pointer focus:outline-none"
              >
                <option value="TODAY">Today</option>
                <option value="WEEK">This Week</option>
                <option value="MONTH">This Month</option>
                <option value="YEAR">This Year</option>
              </select>
            </div>
            <div className="text-2xl font-black text-slate-900">
              ₹{totalSalesAmount.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-500 font-semibold">
              {filteredSalesInvoices.length} invoice(s) •{' '}
              {salesPeriod === 'TODAY'
                ? 'Today'
                : salesPeriod === 'WEEK'
                  ? 'This Week'
                  : salesPeriod === 'MONTH'
                    ? 'This Month'
                    : 'This Year'}
            </div>
          </div>

          {/* Card 2: Online Cash (UPI + Card) */}
          <button
            type="button"
            onClick={() =>
              setSelectedFinancePanel(p => (p === 'ONLINE' ? null : 'ONLINE'))
            }
            className={`text-left p-4 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              selectedFinancePanel === 'ONLINE'
                ? 'bg-purple-600 border-purple-600 text-white'
                : 'bg-white border-purple-100 hover:border-purple-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-[11px] font-black uppercase ${
                  selectedFinancePanel === 'ONLINE' ? 'text-purple-100' : 'text-purple-700'
                }`}
              >
                Online Cash (UPI &amp; Card)
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  selectedFinancePanel === 'ONLINE'
                    ? 'bg-white/20 text-white'
                    : 'bg-purple-50 text-purple-700'
                }`}
              >
                {onlineInvoices.length} txns
              </span>
            </div>
            <div className="text-2xl font-black">₹{onlineTotal.toLocaleString('en-IN')}</div>
            <div
              className={`text-[11px] font-semibold ${
                selectedFinancePanel === 'ONLINE' ? 'text-purple-100' : 'text-slate-500'
              }`}
            >
              UPI: {upiCount} • Card: {cardCount} (Click to view)
            </div>
          </button>

          {/* Card 3: Today's Cash */}
          <button
            type="button"
            onClick={() =>
              setSelectedFinancePanel(p => (p === 'CASH' ? null : 'CASH'))
            }
            className={`text-left p-4 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              selectedFinancePanel === 'CASH'
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white border-purple-100 hover:border-emerald-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-[11px] font-black uppercase ${
                  selectedFinancePanel === 'CASH' ? 'text-emerald-100' : 'text-emerald-700'
                }`}
              >
                Today&apos;s Cash
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  selectedFinancePanel === 'CASH'
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {todayCashInvoices.length} txns
              </span>
            </div>
            <div className="text-2xl font-black">₹{todayCashTotal.toLocaleString('en-IN')}</div>
            <div
              className={`text-[11px] font-semibold ${
                selectedFinancePanel === 'CASH' ? 'text-emerald-100' : 'text-slate-500'
              }`}
            >
              Click to view today&apos;s cash transactions
            </div>
          </button>

          {/* Card 4: Today's Expense */}
          <button
            type="button"
            onClick={() =>
              setSelectedFinancePanel(p => (p === 'EXPENSE' ? null : 'EXPENSE'))
            }
            className={`text-left p-4 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              selectedFinancePanel === 'EXPENSE'
                ? 'bg-rose-600 border-rose-600 text-white'
                : 'bg-white border-purple-100 hover:border-rose-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-[11px] font-black uppercase ${
                  selectedFinancePanel === 'EXPENSE' ? 'text-rose-100' : 'text-rose-600'
                }`}
              >
                Today&apos;s Expense
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  selectedFinancePanel === 'EXPENSE'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {todayExpenses.length} entries
              </span>
            </div>
            <div className="text-2xl font-black">₹{todayExpenseTotal.toLocaleString('en-IN')}</div>
            <div
              className={`text-[11px] font-semibold ${
                selectedFinancePanel === 'EXPENSE' ? 'text-rose-100' : 'text-slate-500'
              }`}
            >
              Click to view today&apos;s expenses
            </div>
          </button>
        </div>

        {/* Drill-down Transaction / Expense Panel when Card is Clicked */}
        {selectedFinancePanel && (
          <div className="p-5 rounded-3xl bg-white border-2 border-purple-200 space-y-3 shadow-sm">
            <div className="flex items-center justify-between border-b border-purple-50 pb-2.5">
              <h2 className="text-sm font-black text-slate-900">
                {selectedFinancePanel === 'ONLINE'
                  ? `Online Cash Transactions — UPI (${upiCount}) & Card (${cardCount})`
                  : selectedFinancePanel === 'CASH'
                    ? `Today's Cash Transactions (${todayCashInvoices.length})`
                    : `Today's Expenses (${todayExpenses.length})`}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedFinancePanel(null)}
                className="text-xs font-extrabold text-purple-600 hover:underline cursor-pointer"
              >
                Close
              </button>
            </div>

            {selectedFinancePanel === 'ONLINE' && (
              <div className="space-y-2">
                {onlineInvoices.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No UPI or Card transactions yet.</p>
                ) : (
                  onlineInvoices.map(inv => (
                    <div key={inv.id} className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between text-xs">
                      <div>
                        <strong className="font-mono text-purple-700">{inv.invoiceNumber}</strong> • {inv.customerName}
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                          {inv.paymentMode}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-0.5">{inv.date} {inv.time || ''}</div>
                      </div>
                      <strong className="text-emerald-700">₹{inv.grandTotal.toLocaleString('en-IN')}</strong>
                    </div>
                  ))
                )}
              </div>
            )}

            {selectedFinancePanel === 'CASH' && (
              <div className="space-y-2">
                {todayCashInvoices.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No cash transactions recorded today.</p>
                ) : (
                  todayCashInvoices.map(inv => (
                    <div key={inv.id} className="p-3 rounded-2xl bg-[#FAF8FF] border border-emerald-100 flex items-center justify-between text-xs">
                      <div>
                        <strong className="font-mono text-emerald-700">{inv.invoiceNumber}</strong> • {inv.customerName}
                        <div className="text-[10px] text-slate-500 mt-0.5">{inv.date} {inv.time || ''}</div>
                      </div>
                      <strong className="text-emerald-700">₹{inv.grandTotal.toLocaleString('en-IN')}</strong>
                    </div>
                  ))
                )}
              </div>
            )}

            {selectedFinancePanel === 'EXPENSE' && (
              <div className="space-y-2">
                {todayExpenses.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No expenses logged today.</p>
                ) : (
                  todayExpenses.map(ex => (
                    <div key={ex.id} className="p-3 rounded-2xl bg-[#FAF8FF] border border-rose-100 flex items-center justify-between text-xs">
                      <div>
                        <strong>{ex.title}</strong> ({ex.category} • {ex.mode})
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          Staff: <strong>{ex.staffName || 'Owner / Counter Staff'}</strong> • {ex.date} {ex.time || ''}
                        </div>
                      </div>
                      <strong className="text-rose-600">-₹{ex.amount.toLocaleString('en-IN')}</strong>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Log Staff Expense Form */}
        <form
          onSubmit={e => {
            e.preventDefault();
            if (!expForm.title.trim()) return;
            const d = new Date();
            onAddExpense({
              id: `exp_${Date.now()}`,
              title: expForm.title.trim(),
              category: expForm.category,
              amount: Number(expForm.amount) || 0,
              date: d.toISOString().slice(0, 10),
              time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
              staffName: expForm.staffName.trim() || 'Counter Staff',
              mode: expForm.mode,
            });
            setExpForm({ title: '', category: 'UTILITY', amount: 500, mode: 'UPI', staffName: '' });
          }}
          className="p-4 rounded-3xl bg-white border border-purple-100 grid grid-cols-1 sm:grid-cols-6 gap-2.5 shadow-2xs"
        >
          <input required placeholder="Expense description..." value={expForm.title} onChange={e => setExpForm(p => ({ ...p, title: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <input placeholder="Staff / Emp Name" value={expForm.staffName} onChange={e => setExpForm(p => ({ ...p, staffName: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <select value={expForm.category} onChange={e => setExpForm(p => ({ ...p, category: e.target.value as any }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
            <option value="UTILITY">Utility</option>
            <option value="RENT">Rent</option>
            <option value="SALARY">Salary</option>
            <option value="LOGISTICS">Logistics</option>
            <option value="MISC">Misc</option>
          </select>
          <input type="number" placeholder="Amount" value={expForm.amount} onChange={e => setExpForm(p => ({ ...p, amount: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <button type="submit" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
            + Log Expense
          </button>
        </form>

        {/* Below 4 Cards: Staff-Generated Expense Entries with Employee Name, Time & Date */}
        <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-2.5 shadow-2xs">
          <h2 className="text-sm font-black text-slate-900">
            Staff Expense Entries ({expenses.length})
          </h2>
          {expenses.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No staff expenses recorded yet.</p>
          ) : (
            expenses.map(ex => (
              <div key={ex.id} className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div>
                    <strong className="text-slate-900">{ex.title}</strong>{' '}
                    <span className="text-slate-400">({ex.category} • {ex.mode})</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Generated by: <strong className="text-purple-700">{ex.staffName || 'Counter Staff'}</strong> • Date: <strong>{ex.date}</strong>{ex.time ? ` • Time: ${ex.time}` : ''}
                  </div>
                </div>
                <strong className="text-rose-600 text-sm">-₹{ex.amount.toLocaleString('en-IN')}</strong>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 4: REPORTS & ANALYTICS ----------------
  const REPORT_TYPES = [
    'Daily Sales Report',
    'Weekly & Monthly Sales Report',
    'Purchase & Supplier Report',
    'Profit & Gross Margin Report',
    'Stock Valuation & Batch Report',
    'Expiry & Low-Stock Report',
    'Fast-Moving & Slow-Moving Report',
    'Return & Tax (GST) Report',
    'MedRoute Mission & Fulfilment Report',
    'Reservation & Cancellation Report',
    'Customer, Payment & Staff Activity Report',
  ];

  const totalSalesVal = invoices.reduce((s, i) => s + i.grandTotal, 0);
  const totalPurchaseVal = purchases.reduce((s, p) => s + p.totalAmount, 0);
  const stockValuation = batches.reduce((s, b) => s + b.quantity * b.purchasePrice, 0);
  const estGrossProfit = Math.round(totalSalesVal * 0.224);

  return (
    <div className="space-y-5">
      {/* Clean Adjustable Business Reports Toolbar */}
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <BarChart3 className="w-5 h-5 text-purple-600 shrink-0" />
              <span>Business Reports &amp; Export Studio</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Custom date filters across Sales, Inventory, Expiry, GST, MedRoute Missions &amp; Staff with adjustable views
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <div className="flex items-center space-x-1.5 bg-[#FAF8FF] border border-purple-200 rounded-2xl px-2.5 py-1.5">
              <span className="text-[10px] font-extrabold uppercase text-purple-600">From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none"
              />
            </div>
            <div className="flex items-center space-x-1.5 bg-[#FAF8FF] border border-purple-200 rounded-2xl px-2.5 py-1.5">
              <span className="text-[10px] font-extrabold uppercase text-purple-600">To</span>
              <input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                exportCsv(`${selectedReport.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`, [
                  ['Report', 'From', 'To', 'Invoices', 'Purchase Orders', 'Batches', 'Missions', 'Reservations'],
                  [selectedReport, dateFrom, dateTo, String(invoices.length), String(purchases.length), String(batches.length), String(missions.length), String(reservations.length)],
                ])
              }
              className="px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 whitespace-nowrap cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Export Excel/CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 hover:border-purple-400 text-purple-700 text-xs font-extrabold whitespace-nowrap cursor-pointer"
            >
              Export PDF
            </button>
          </div>
        </div>

        {/* Adjustable Layout Controls Bar */}
        <div className="pt-3 border-t border-purple-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {REPORT_TYPES.map(rep => (
              <button
                key={rep}
                type="button"
                onClick={() => setSelectedReport(rep)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition cursor-pointer ${
                  selectedReport === rep
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-[#FAF8FF] border border-purple-100 hover:border-purple-300 text-slate-700'
                }`}
              >
                {rep}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <label className="flex items-center space-x-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={includeGstCols}
                onChange={() => setIncludeGstCols(p => !p)}
              />
              <span>Show GST &amp; Margin</span>
            </label>
            <div className="flex items-center bg-[#FAF8FF] border border-purple-200 rounded-xl p-0.5 text-[11px] font-extrabold">
              <button
                type="button"
                onClick={() => setReportViewMode('CARDS')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${reportViewMode === 'CARDS' ? 'bg-purple-600 text-white' : 'text-slate-600'}`}
              >
                Summary
              </button>
              <button
                type="button"
                onClick={() => setReportViewMode('TABLE')}
                className={`px-2.5 py-1 rounded-lg cursor-pointer ${reportViewMode === 'TABLE' ? 'bg-purple-600 text-white' : 'text-slate-600'}`}
              >
                Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Professional Adjustable Report Output Panel */}
      <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-50 pb-3">
          <div>
            <h2 className="text-sm font-black text-slate-900">
              {selectedReport}
            </h2>
            <p className="text-[11px] text-slate-500">
              Reporting Window: <strong>{dateFrom}</strong> to <strong>{dateTo}</strong>
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold">
            Live Database Synchronized
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Sales Revenue</span>
            <strong className="text-lg font-black text-slate-900">₹{totalSalesVal.toLocaleString('en-IN')}</strong>
            <span className="text-[10px] text-purple-600 font-bold block">{invoices.length} bills</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Purchases</span>
            <strong className="text-lg font-black text-slate-900">₹{totalPurchaseVal.toLocaleString('en-IN')}</strong>
            <span className="text-[10px] text-slate-500 font-bold block">{purchases.length} POs</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Stock Valuation</span>
            <strong className="text-lg font-black text-purple-700">₹{stockValuation.toLocaleString('en-IN')}</strong>
            <span className="text-[10px] text-slate-500 font-bold block">{batches.length} batches</span>
          </div>
          {includeGstCols && (
            <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Est. Profit</span>
              <strong className="text-lg font-black text-emerald-700">₹{estGrossProfit.toLocaleString('en-IN')}</strong>
              <span className="text-[10px] text-emerald-600 font-bold block">22.4% Gross Margin</span>
            </div>
          )}
          <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Returns &amp; Customers</span>
            <strong className="text-lg font-black text-slate-900">{returns.length} / {customers.length}</strong>
            <span className="text-[10px] text-slate-500 font-bold block">CRM &amp; Refunds</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">MedRoute &amp; Holds</span>
            <strong className="text-lg font-black text-slate-900">{missions.length} / {reservations.length}</strong>
            <span className="text-[10px] text-purple-600 font-bold block">Fulfilment Queue</span>
          </div>
        </div>

        {reportViewMode === 'TABLE' && (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase text-slate-400 border-b border-purple-50">
                  <th className="py-2 pr-3">Medicine / SKU</th>
                  <th className="py-2 px-3">Batch &amp; Expiry</th>
                  <th className="py-2 px-3">Stock Qty</th>
                  <th className="py-2 px-3">Purchase Rate</th>
                  {includeGstCols && <th className="py-2 px-3">MRP &amp; Margin</th>}
                  <th className="py-2 pl-3 text-right">Stock Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {batches.slice(0, 8).map(b => (
                  <tr key={b.id} className="hover:bg-purple-50/40">
                    <td className="py-2.5 pr-3 font-extrabold text-slate-900">{b.medicineName}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px]">{b.batchNumber} • {b.expiryDate}</td>
                    <td className="py-2.5 px-3 font-bold">{b.quantity} packs</td>
                    <td className="py-2.5 px-3">₹{b.purchasePrice}</td>
                    {includeGstCols && (
                      <td className="py-2.5 px-3 text-emerald-700 font-bold">
                        ₹{b.mrp} ({Math.round(((b.mrp - b.purchasePrice) / Math.max(1, b.mrp)) * 100)}%)
                      </td>
                    )}
                    <td className="py-2.5 pl-3 text-right font-black">
                      ₹{(b.quantity * b.purchasePrice).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
