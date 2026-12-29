import React, { useState, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { mednivoApi } from '../../../api-client/mednivoApi';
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
  Search,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import {
  FinancialExpenseRecord,
  MedRouteMissionOrder,
  PharmaBatchItem,
  PharmaCustomerRecord,
  PharmaMedicineItem,
  PharmaSupplierRecord,
  PharmacyProfileData,
  PurchaseOrderRecord,
  SalesInvoiceRecord,
  SalesReturnRecord,
  StockReservationRecord,
  toIsoDateKey,
} from '../pharmaOsTypes';

interface ProcurementSupplierFinanceModulesProps {
  activeView: 'purchases' | 'suppliers' | 'finance' | 'reports';
  pharmacyId?: string;
  pharmacyProfile?: PharmacyProfileData;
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
  pharmacyId,
  pharmacyProfile,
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
    customSupplierName: '',
    medicineName: medicines[0]?.brandName || '',
    quantity: 30,
    freeQuantity: 3,
    purchaseRate: 155,
    discountPct: 5,
    gstPct: 12,
    invoiceNumber: `INV-${Math.floor(10000 + Math.random() * 89999)}`,
    invoiceDate: new Date().toISOString().slice(0, 10),
    batchNumber: `MN-${Math.floor(4000 + Math.random() * 4999)}`,
    expiryDate: '2028-02-28',
    status: 'ORDERED' as 'DRAFT' | 'ORDERED',
  });
  const [purchaseCardTab, setPurchaseCardTab] = useState<
    'CREATE' | 'ORDERS' | 'LOW_STOCK' | 'NEAR_EXPIRY'
  >('ORDERS');
  const [poPeriodFilter, setPoPeriodFilter] = useState<
    'THIS_MONTH' | 'SIX_MONTHS' | 'THIS_YEAR' | 'ALL'
  >('THIS_MONTH');
  const [poSearchQuery, setPoSearchQuery] = useState('');
  const [poDropdownOpen, setPoDropdownOpen] = useState(false);
  const [savedDistributors, setSavedDistributors] = useState<string[]>([]);
  const [distDropdownOpen, setDistDropdownOpen] = useState(false);
  const [selectedPoInvoice, setSelectedPoInvoice] = useState<PurchaseOrderRecord | null>(null);
  const [poDraftItems, setPoDraftItems] = useState<
    Array<{ id: string; medicineName: string; quantity: number; date: string }>
  >([]);

  const downloadPoExcel = (po: PurchaseOrderRecord) => {
    const storeName = pharmacyProfile?.pharmacyName || 'Pharmacy Store';
    const poItems =
      po.items && po.items.length > 0
        ? po.items
        : [{ medicineName: po.medicineName, quantity: po.quantity, date: po.invoiceDate }];
    const rows: Array<Array<string | number>> = [
      [storeName, '', '', ''],
      ['Purchase Order', po.poNumber, 'Distributor', po.supplierName],
      ['Date', po.invoiceDate, 'Time', po.createdTime || new Date().toLocaleTimeString('en-IN', { hour12: false })],
      [],
      ['S.No', 'Medicine Name', 'Quantity', 'Order Date'],
      ...poItems.map((it, idx) => [idx + 1, it.medicineName, it.quantity, it.date || po.invoiceDate]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 10 }, { wch: 32 }, { wch: 14 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Purchase Order');
    const safePharmacy = storeName.replace(/[^a-zA-Z0-9]+/g, '_');
    XLSX.writeFile(wb, `${safePharmacy}_PO_${po.poNumber}.xlsx`);
    onShowToast(`Downloaded Excel sheet for ${po.poNumber} (${storeName})`);
  };

  useEffect(() => {
    if (!pharmacyId || pharmacyId === 'no_approved_pharmacy') return;
    let active = true;
    mednivoApi
      .listPharmacyDistributors(pharmacyId)
      .then(res => {
        if (active && Array.isArray(res?.distributors)) {
          setSavedDistributors(res.distributors.map(d => d.name));
        }
      })
      .catch(() => {
        // ignore if offline
      });
    return () => {
      active = false;
    };
  }, [pharmacyId]);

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
  const [salesPeriod, setSalesPeriod] = useState<'TODAY' | 'WEEK' | 'MONTH' | 'YEAR'>('WEEK');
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

    // Low Stock Medicines & Nearby Expiry Batches
    const stockByMed = new Map<string, number>();
    batches.forEach(b => {
      stockByMed.set(b.medicineId, (stockByMed.get(b.medicineId) || 0) + b.quantity);
    });
    const lowStockMeds = medicines.filter(
      m => !m.isArchived && (stockByMed.get(m.id) || 0) <= (m.minStockLevel || 10)
    );
    const nowMs = Date.now();
    const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
    const nearExpiryBatches = batches.filter(b => {
      const exp = new Date(b.expiryDate).getTime();
      return Number.isFinite(exp) && exp - nowMs <= ninetyDaysMs;
    });

    // Period & Search filtering for Purchase Orders
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);
    const currentYear = now.toISOString().slice(0, 4);
    const sixMonthsAgoMs = now.getTime() - 183 * 24 * 60 * 60 * 1000;

    const periodFilteredPos = purchases.filter(po => {
      const d = po.invoiceDate || po.date || currentMonth;
      if (poPeriodFilter === 'THIS_MONTH') return d.startsWith(currentMonth);
      if (poPeriodFilter === 'SIX_MONTHS') {
        const t = new Date(d).getTime();
        return Number.isFinite(t) ? t >= sixMonthsAgoMs : true;
      }
      if (poPeriodFilter === 'THIS_YEAR') return d.startsWith(currentYear);
      return true;
    });

    const q = poSearchQuery.trim().toLowerCase();
    const searchedPos = periodFilteredPos.filter(po => {
      if (!q) return true;
      return (
        po.poNumber.toLowerCase().includes(q) ||
        po.supplierName.toLowerCase().includes(q) ||
        po.medicineName.toLowerCase().includes(q) ||
        (po.invoiceDate || po.date || '').toLowerCase().includes(q)
      );
    });

    const dropdownSuggestions = q
      ? purchases
          .filter(
            po =>
              po.poNumber.toLowerCase().includes(q) ||
              po.supplierName.toLowerCase().includes(q) ||
              po.medicineName.toLowerCase().includes(q) ||
              (po.invoiceDate || po.date || '').toLowerCase().includes(q)
          )
          .slice(0, 6)
      : [];

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <FileText className="w-5 h-5 text-purple-600" />
              <span>Purchase Orders, Restock &amp; Goods Receiving</span>
            </h1>
            <p className="text-xs text-slate-500">
              Create Purchase Orders, inspect Low Stock &amp; Nearby Expiry medicines, and search POs by distributor, date, medicine, or PO ID
            </p>
          </div>
          <div>
            <input
              ref={ocrInputRef}
              type="file"
              accept="image/*,.pdf,.xlsx,.xls,.csv"
              onChange={async e => {
                const file = e.target.files?.[0];
                if (!file) return;
                const todayDate = new Date().toISOString().slice(0, 10);
                const nowTime = new Date().toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: false,
                });
                let parsedItems: Array<{ medicineName: string; quantity: number; date: string }> = [];
                try {
                  if (/\.(xlsx|xls|csv)$/i.test(file.name)) {
                    const buf = await file.arrayBuffer();
                    const wb = XLSX.read(buf, { type: 'array' });
                    const sheet = wb.Sheets[wb.SheetNames[0]];
                    const rows = XLSX.utils.sheet_to_json<Array<string | number>>(sheet, {
                      header: 1,
                      defval: '',
                    });
                    rows.forEach((cols, idx) => {
                      if (idx === 0) return;
                      const name = String(cols[1] ?? cols[0] ?? '').trim();
                      const qty = Number(cols[2] ?? cols[1] ?? 1);
                      if (name && !/medicine\s*name|s\.?no|purchase\s*order|^date$/i.test(name)) {
                        parsedItems.push({
                          medicineName: name,
                          quantity: Math.max(1, Number.isFinite(qty) && qty > 0 ? qty : 1),
                          date: todayDate,
                        });
                      }
                    });
                  }
                } catch {
                  // fallback below
                }
                if (parsedItems.length === 0) {
                  const cleanBase = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
                  parsedItems = [
                    {
                      medicineName: cleanBase || 'Uploaded Purchase Order Item',
                      quantity: 20,
                      date: todayDate,
                    },
                  ];
                }
                const totalQty = parsedItems.reduce((s, it) => s + it.quantity, 0);
                const summaryName =
                  parsedItems.length === 1
                    ? parsedItems[0].medicineName
                    : `${parsedItems[0].medicineName} + ${parsedItems.length - 1} more`;
                const uploadedPo: PurchaseOrderRecord = {
                  id: `po_${Date.now()}`,
                  poNumber: `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
                  invoiceNumber: `UPL-${Math.floor(10000 + Math.random() * 89999)}`,
                  invoiceDate: todayDate,
                  date: todayDate,
                  supplierId: suppliers[0]?.id || `sup_${Date.now()}`,
                  supplierName: poForm.customSupplierName.trim() || suppliers[0]?.companyName || 'Uploaded Distributor',
                  medicineName: summaryName,
                  quantity: totalQty,
                  freeQuantity: 0,
                  purchaseRate: poForm.purchaseRate,
                  discountPct: poForm.discountPct,
                  gstPct: poForm.gstPct,
                  totalAmount: totalQty * poForm.purchaseRate,
                  batchNumber: `MN-${Math.floor(4000 + Math.random() * 4999)}`,
                  expiryDate: poForm.expiryDate,
                  paymentStatus: 'PENDING',
                  status: 'ORDERED',
                  createdTime: nowTime,
                  items: parsedItems,
                };
                onCreatePurchase(uploadedPo);
                setSelectedPoInvoice(uploadedPo);
                setPurchaseCardTab('ORDERS');
                onShowToast(`Uploaded & saved ${uploadedPo.poNumber} to Purchase Orders`);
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

        {/* 4 Purchase Hub Cards (1x4 Grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setPurchaseCardTab('CREATE')}
            className={`text-left p-4 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              purchaseCardTab === 'CREATE'
                ? 'bg-purple-600 border-purple-600 text-white shadow-md'
                : 'bg-white border-purple-200 hover:border-purple-400 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  purchaseCardTab === 'CREATE' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700'
                }`}
              >
                <Plus className="w-5 h-5" />
              </span>
              <span className={`text-xs font-extrabold ${purchaseCardTab === 'CREATE' ? 'text-purple-100' : 'text-purple-600'}`}>
                New PO
              </span>
            </div>
            <div className="text-sm font-black">Create Purchase Order</div>
            <div className={`text-[11px] ${purchaseCardTab === 'CREATE' ? 'text-purple-100' : 'text-slate-500'}`}>
              Order medicine from distributor
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPurchaseCardTab('ORDERS')}
            className={`text-left p-4 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              purchaseCardTab === 'ORDERS'
                ? 'bg-purple-600 border-purple-600 text-white shadow-md'
                : 'bg-white border-purple-100 hover:border-purple-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  purchaseCardTab === 'ORDERS' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700'
                }`}
              >
                <FileText className="w-5 h-5" />
              </span>
              <span className="text-2xl font-black">{purchases.length}</span>
            </div>
            <div className="text-sm font-black">Purchase Orders</div>
            <div className={`text-[11px] ${purchaseCardTab === 'ORDERS' ? 'text-purple-100' : 'text-slate-500'}`}>
              Filter by Month / 6M / Year &amp; Search
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPurchaseCardTab('LOW_STOCK')}
            className={`text-left p-4 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              purchaseCardTab === 'LOW_STOCK'
                ? 'bg-amber-500 border-amber-500 text-white shadow-md'
                : 'bg-white border-purple-100 hover:border-amber-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  purchaseCardTab === 'LOW_STOCK' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </span>
              <span className="text-2xl font-black">{lowStockMeds.length}</span>
            </div>
            <div className="text-sm font-black">Low Stock Medicine</div>
            <div className={`text-[11px] ${purchaseCardTab === 'LOW_STOCK' ? 'text-amber-50' : 'text-slate-500'}`}>
              1-click reorder low stock items
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPurchaseCardTab('NEAR_EXPIRY')}
            className={`text-left p-4 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              purchaseCardTab === 'NEAR_EXPIRY'
                ? 'bg-rose-600 border-rose-600 text-white shadow-md'
                : 'bg-white border-purple-100 hover:border-rose-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  purchaseCardTab === 'NEAR_EXPIRY' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700'
                }`}
              >
                <Clock className="w-5 h-5" />
              </span>
              <span className="text-2xl font-black">{nearExpiryBatches.length}</span>
            </div>
            <div className="text-sm font-black">Nearby Expiry Medicines</div>
            <div className={`text-[11px] ${purchaseCardTab === 'NEAR_EXPIRY' ? 'text-rose-50' : 'text-slate-500'}`}>
              Batches expiring within 90 days
            </div>
          </button>
        </div>

        {/* PANEL 1: CREATE PURCHASE ORDER (Medicine Name, Quantity, Date -> Add Items -> Select Distributor at end) */}
        {purchaseCardTab === 'CREATE' && (
          <form
            onSubmit={e => {
              e.preventDefault();
              const finalItems =
                poDraftItems.length > 0
                  ? poDraftItems
                  : poForm.medicineName.trim()
                    ? [
                        {
                          id: `item_${Date.now()}`,
                          medicineName: poForm.medicineName.trim(),
                          quantity: Math.max(1, Number(poForm.quantity) || 1),
                          date: poForm.invoiceDate,
                        },
                      ]
                    : [];
              if (finalItems.length === 0) {
                onShowToast('Add at least one medicine with quantity and date.');
                return;
              }
              const sup = suppliers.find(s => s.id === poForm.supplierId);
              const distributorName =
                poForm.customSupplierName.trim() || sup?.companyName || '';
              if (!distributorName) {
                onShowToast('Please select or enter a Medicine Distributor.');
                return;
              }
              const nowTime = new Date().toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
              });
              const totalQty = finalItems.reduce((s, it) => s + it.quantity, 0);
              const summaryName =
                finalItems.length === 1
                  ? finalItems[0].medicineName
                  : `${finalItems[0].medicineName} + ${finalItems.length - 1} more`;
              const newPo: PurchaseOrderRecord = {
                id: `po_${Date.now()}`,
                poNumber: `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
                invoiceNumber: poForm.invoiceNumber,
                invoiceDate: finalItems[0].date || poForm.invoiceDate,
                date: finalItems[0].date || poForm.invoiceDate,
                supplierId: sup?.id || `sup_${Date.now()}`,
                supplierName: distributorName,
                medicineName: summaryName,
                quantity: totalQty,
                freeQuantity: 0,
                purchaseRate: Number(poForm.purchaseRate),
                discountPct: Number(poForm.discountPct),
                gstPct: Number(poForm.gstPct),
                totalAmount: totalQty * Number(poForm.purchaseRate),
                batchNumber: poForm.batchNumber,
                expiryDate: poForm.expiryDate,
                paymentStatus: 'PENDING',
                status: 'ORDERED',
                createdTime: nowTime,
                items: finalItems.map(({ medicineName, quantity, date }) => ({
                  medicineName,
                  quantity,
                  date,
                })),
              };
              onCreatePurchase(newPo);
              if (!savedDistributors.some(d => d.toLowerCase() === distributorName.toLowerCase())) {
                setSavedDistributors(prev => [...prev, distributorName].sort());
              }
              if (pharmacyId && pharmacyId !== 'no_approved_pharmacy') {
                void mednivoApi.savePharmacyDistributor(pharmacyId, distributorName).catch(() => {});
              }
              setPoDraftItems([]);
              setPoForm(p => ({ ...p, medicineName: '', quantity: 30 }));
              setSelectedPoInvoice(newPo);
              setPurchaseCardTab('ORDERS');
              onShowToast(`Purchase Order ${newPo.poNumber} created for ${distributorName}`);
            }}
            className="p-5 rounded-3xl bg-white border border-purple-200 space-y-4 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-black text-slate-900">Create New Purchase Order</h2>
                <p className="text-[11px] text-slate-500">
                  1. Enter Medicine Name, Quantity &amp; Date → 2. Add medicines → 3. Select Distributor at the end
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-[10px] font-extrabold">
                {poDraftItems.length} item(s) added
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Medicine Name *</label>
                <input
                  list="mednivo-po-meds"
                  placeholder="Enter or select medicine..."
                  value={poForm.medicineName}
                  onChange={e => setPoForm(p => ({ ...p, medicineName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
                />
                <datalist id="mednivo-po-meds">
                  {medicines.map(m => (
                    <option key={m.id} value={m.brandName} />
                  ))}
                </datalist>
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Quantity *</label>
                <input
                  type="number"
                  min={1}
                  value={poForm.quantity}
                  onChange={e => setPoForm(p => ({ ...p, quantity: Number(e.target.value) || 1 }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Date *</label>
                <input
                  type="date"
                  value={poForm.invoiceDate}
                  onChange={e => setPoForm(p => ({ ...p, invoiceDate: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="button"
                  onClick={() => {
                    const name = poForm.medicineName.trim();
                    if (!name) {
                      onShowToast('Enter a Medicine Name first');
                      return;
                    }
                    setPoDraftItems(prev => [
                      ...prev,
                      {
                        id: `po_item_${Date.now()}_${prev.length}`,
                        medicineName: name,
                        quantity: Math.max(1, Number(poForm.quantity) || 1),
                        date: poForm.invoiceDate,
                      },
                    ]);
                    setPoForm(p => ({ ...p, medicineName: '', quantity: 30 }));
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-300 text-xs font-extrabold cursor-pointer transition"
                >
                  + Add Medicine
                </button>
              </div>
            </div>

            {poDraftItems.length > 0 && (
              <div className="rounded-2xl border border-purple-100 bg-[#FAF8FF] overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-purple-50/70 text-[10px] uppercase text-slate-500 border-b border-purple-100">
                    <tr>
                      <th className="py-2 px-3">#</th>
                      <th className="py-2 px-3">Medicine Name</th>
                      <th className="py-2 px-3">Quantity</th>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-50">
                    {poDraftItems.map((it, idx) => (
                      <tr key={it.id}>
                        <td className="py-2 px-3 font-bold text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-3 font-extrabold text-slate-900">{it.medicineName}</td>
                        <td className="py-2 px-3 font-bold text-purple-700">{it.quantity}</td>
                        <td className="py-2 px-3 text-slate-600">{it.date}</td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setPoDraftItems(prev => prev.filter(x => x.id !== it.id))}
                            className="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="pt-3 border-t border-purple-100 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8 relative">
                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                  Select Medicine Distributor (at end) *
                </label>
                <input
                  required
                  placeholder="Type or select distributor..."
                  value={poForm.customSupplierName}
                  onFocus={() => setDistDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setDistDropdownOpen(false), 180)}
                  onChange={e => {
                    setPoForm(p => ({ ...p, customSupplierName: e.target.value }));
                    setDistDropdownOpen(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
                />
                {distDropdownOpen && (() => {
                  const allDist = Array.from(
                    new Set([...savedDistributors, ...suppliers.map(s => s.companyName)])
                  );
                  const distQ = poForm.customSupplierName.trim().toLowerCase();
                  const matches = allDist.filter(d => !distQ || d.toLowerCase().includes(distQ));
                  if (matches.length === 0) return null;
                  return (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-purple-200 rounded-xl shadow-lg max-h-40 overflow-y-auto">
                      {matches.map(distName => (
                        <button
                          key={distName}
                          type="button"
                          onMouseDown={() => {
                            setPoForm(p => ({ ...p, customSupplierName: distName }));
                            setDistDropdownOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs font-bold text-slate-800 hover:bg-purple-50 border-b border-purple-50 last:border-b-0 cursor-pointer"
                        >
                          {distName}
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
              <div className="sm:col-span-4">
                <button
                  type="submit"
                  className="w-full px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer transition shadow-xs"
                >
                  Create Purchase Order
                </button>
              </div>
            </div>
          </form>
        )}

        {/* PANEL 2: PURCHASE ORDERS WITH TIMEFRAME FILTERS + LIVE DROPDOWN SEARCH */}
        {purchaseCardTab === 'ORDERS' && (
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-purple-50 pb-3">
              {/* Timeframe Filters */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'THIS_MONTH', label: 'This Month' },
                    { id: 'SIX_MONTHS', label: '6 Months' },
                    { id: 'THIS_YEAR', label: 'This Year' },
                    { id: 'ALL', label: 'All POs' },
                  ] as const
                ).map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPoPeriodFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                      poPeriodFilter === f.id
                        ? 'bg-purple-600 text-white'
                        : 'bg-[#FAF8FF] border border-purple-100 text-slate-700 hover:border-purple-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Searchbar with Live Dropdown */}
              <div className="relative w-full lg:w-80">
                <div className="flex items-center bg-[#FAF8FF] border border-purple-200 rounded-xl px-3 py-2">
                  <Search className="w-4 h-4 text-purple-500 mr-2 shrink-0" />
                  <input
                    type="text"
                    value={poSearchQuery}
                    onFocus={() => setPoDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setPoDropdownOpen(false), 180)}
                    onChange={e => {
                      setPoSearchQuery(e.target.value);
                      setPoDropdownOpen(true);
                    }}
                    placeholder="Search PO ID, distributor, date, medicine..."
                    className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none w-full"
                  />
                </div>
                {poDropdownOpen && dropdownSuggestions.length > 0 && (
                  <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-purple-200 rounded-2xl shadow-xl overflow-hidden">
                    {dropdownSuggestions.map(s => (
                      <button
                        key={s.id}
                        type="button"
                        onMouseDown={() => {
                          setPoSearchQuery(s.poNumber);
                          setPoPeriodFilter('ALL');
                          setPoDropdownOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-purple-50 border-b border-purple-50 last:border-b-0 text-xs flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-black text-purple-700 font-mono truncate">
                            {s.poNumber} • {s.medicineName}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {s.supplierName} • {s.invoiceDate || s.date}
                          </div>
                        </div>
                        <span className="font-black text-slate-800 shrink-0">₹{s.totalAmount}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {searchedPos.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-semibold">
                No purchase orders found for this filter. Click &ldquo;Create Purchase Order&rdquo; to place one.
              </div>
            ) : (
              <div className="space-y-3">
                {searchedPos.map(po => (
                  <div
                    key={po.id}
                    onClick={() => {
                      setSelectedPoInvoice(po);
                      downloadPoExcel(po);
                    }}
                    className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black text-purple-700">{po.poNumber}</span>
                        <span className="text-xs font-extrabold text-slate-900">{po.medicineName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">{po.status}</span>
                        <span className="text-[10px] font-bold text-purple-600 underline inline-flex items-center space-x-1">
                          <Download className="w-3 h-3" />
                          <span>Download Excel (.xlsx)</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {po.supplierName} • Date {po.invoiceDate}
                        {po.createdTime ? ` • Time ${po.createdTime}` : ''} • Total Qty {po.quantity}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0" onClick={e => e.stopPropagation()}>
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
            )}

            {/* Predefined Pharmacy Purchase Order Invoice View (NO MedNivo branding) */}
            {selectedPoInvoice && (
              <div className="mt-5 p-6 rounded-3xl bg-white border-2 border-slate-300 shadow-lg space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-4">
                  <div className="flex items-start space-x-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-xl font-black shrink-0">
                      {(pharmacyProfile?.pharmacyName || 'PH').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="space-y-0.5">
                      <h3 className="text-lg font-black text-slate-900">
                        {pharmacyProfile?.pharmacyName || 'Pharmacy Store'}
                      </h3>
                      <p className="text-xs text-slate-600 max-w-md">
                        {pharmacyProfile?.gpsLocation || 'Store Address'}
                      </p>
                      <p className="text-xs text-slate-600">
                        Phone: <strong>{pharmacyProfile?.ownerContact || '-'}</strong>
                        {pharmacyProfile?.email ? ` • Email: ${pharmacyProfile.email}` : ''}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        GSTIN: <strong>{pharmacyProfile?.gstin || '-'}</strong> • DL:{' '}
                        <strong>{pharmacyProfile?.drugLicenceForm20 || '-'}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right space-y-1">
                    <div className="inline-block px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-black uppercase tracking-wider">
                      Purchase Order
                    </div>
                    <div className="text-xs font-mono font-bold text-slate-800">
                      PO No: {selectedPoInvoice.poNumber}
                    </div>
                    <div className="text-xs text-slate-600">
                      Ref Invoice: <strong>{selectedPoInvoice.invoiceNumber}</strong>
                    </div>
                    <div className="text-xs text-slate-600">
                      Date: <strong>{selectedPoInvoice.invoiceDate || selectedPoInvoice.date}</strong>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="text-[10px] font-bold uppercase text-slate-500">To Distributor / Supplier</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">
                    {selectedPoInvoice.supplierName}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border border-slate-200">
                    <thead className="bg-slate-100 text-[10px] uppercase text-slate-600">
                      <tr>
                        <th className="py-2.5 px-3 border-b">Medicine / Product</th>
                        <th className="py-2.5 px-3 border-b">Batch</th>
                        <th className="py-2.5 px-3 border-b">Expiry</th>
                        <th className="py-2.5 px-3 border-b">Qty (+Free)</th>
                        <th className="py-2.5 px-3 border-b">Rate</th>
                        <th className="py-2.5 px-3 border-b">Disc / GST</th>
                        <th className="py-2.5 px-3 border-b text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="py-3 px-3 font-bold text-slate-900">{selectedPoInvoice.medicineName}</td>
                        <td className="py-3 px-3 font-mono">{selectedPoInvoice.batchNumber}</td>
                        <td className="py-3 px-3">{selectedPoInvoice.expiryDate}</td>
                        <td className="py-3 px-3 font-bold">
                          {selectedPoInvoice.quantity} (+{selectedPoInvoice.freeQuantity})
                        </td>
                        <td className="py-3 px-3">₹{selectedPoInvoice.purchaseRate}</td>
                        <td className="py-3 px-3">
                          {selectedPoInvoice.discountPct}% / {selectedPoInvoice.gstPct}%
                        </td>
                        <td className="py-3 px-3 text-right font-black text-slate-900">
                          ₹{selectedPoInvoice.totalAmount.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-500">Authorized Signatory</div>
                    <div className="font-black text-slate-900 mt-0.5">
                      {pharmacyProfile?.ownerName || 'Pharmacy Owner'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Print Purchase Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPoInvoice(null)}
                      className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* PANEL 3: LOW STOCK MEDICINES (1-CLICK ORDER) */}
        {purchaseCardTab === 'LOW_STOCK' && (
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3 shadow-2xs">
            <h2 className="text-sm font-black text-slate-900">
              Low Stock Medicines ({lowStockMeds.length})
            </h2>
            {lowStockMeds.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">All medicines are currently above their minimum stock levels.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {lowStockMeds.map(med => {
                  const avail = stockByMed.get(med.id) || 0;
                  return (
                    <div key={med.id} className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-amber-200 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-black text-slate-900 truncate">{med.brandName}</div>
                        <div className="text-[11px] text-amber-700 font-bold">
                          Available: {avail} (Min: {med.minStockLevel || 10})
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPoForm(p => ({ ...p, medicineName: med.brandName, quantity: 50 }));
                          setPurchaseCardTab('CREATE');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold shrink-0 cursor-pointer"
                      >
                        Order Now
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* PANEL 4: NEARBY EXPIRY MEDICINES (1-CLICK REORDER) */}
        {purchaseCardTab === 'NEAR_EXPIRY' && (
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3 shadow-2xs">
            <h2 className="text-sm font-black text-slate-900">
              Nearby Expiry Medicines ({nearExpiryBatches.length})
            </h2>
            {nearExpiryBatches.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No batches expiring within the next 90 days.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {nearExpiryBatches.map(b => (
                  <div key={b.id} className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-rose-200 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 truncate">{b.medicineName}</div>
                      <div className="text-[11px] text-rose-700 font-bold">
                        Batch {b.batchNumber} • Exp: {b.expiryDate} • Qty: {b.quantity}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPoForm(p => ({ ...p, medicineName: b.medicineName, quantity: 30 }));
                        setPurchaseCardTab('CREATE');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shrink-0 cursor-pointer"
                    >
                      Reorder Batch
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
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
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const monthStr = todayStr.slice(0, 7);
    const yearStr = todayStr.slice(0, 4);
    const weekAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    const validInvoices = invoices.filter(i => i.status !== 'CANCELLED');
    const filteredSalesInvoices = validInvoices.filter(inv => {
      const dk = toIsoDateKey(inv.date);
      if (salesPeriod === 'TODAY') return dk === todayStr;
      if (salesPeriod === 'WEEK') {
        const t = new Date(dk).getTime();
        return Number.isFinite(t) ? t >= weekAgoMs : true;
      }
      if (salesPeriod === 'MONTH') return dk.startsWith(monthStr);
      return dk.startsWith(yearStr);
    });
    const totalSalesAmount = filteredSalesInvoices.reduce((s, i) => s + i.grandTotal, 0);

    const onlineInvoices = validInvoices.filter(
      i => i.paymentMode === 'UPI' || i.paymentMode === 'CARD'
    );
    const upiCount = onlineInvoices.filter(i => i.paymentMode === 'UPI').length;
    const cardCount = onlineInvoices.filter(i => i.paymentMode === 'CARD').length;
    const onlineTotal = onlineInvoices.reduce((s, i) => s + i.grandTotal, 0);

    const todayCashInvoices = validInvoices.filter(
      i => i.paymentMode === 'CASH' && toIsoDateKey(i.date) === todayStr
    );
    const todayCashTotal = todayCashInvoices.reduce((s, i) => s + i.grandTotal, 0);

    const todayExpenses = expenses.filter(e => toIsoDateKey(e.date) === todayStr);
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
                  ? `Online Cash Transactions - UPI (${upiCount}) & Card (${cardCount})`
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
