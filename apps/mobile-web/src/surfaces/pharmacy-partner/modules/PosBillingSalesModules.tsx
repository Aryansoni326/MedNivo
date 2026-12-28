import React, { useState, useMemo } from 'react';
import {
  ShoppingCart,
  Printer,
  Barcode,
  Plus,
  Minus,
  Trash2,
  ShieldCheck,
  RotateCcw,
  Users,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Receipt,
  IndianRupee,
  Clock,
  FileText,
  Radio,
  Sparkles,
  Store,
  Package,
  Layers,
  ArrowLeft,
  KeyRound,
  UserPlus,
  Phone,
  MapPin,
  Smartphone,
  Globe,
  LayoutDashboard,
  Headphones,
  Building2,
  Power,
  Banknote,
  CreditCard,
} from 'lucide-react';
import {
  PharmaBatchItem,
  PharmaCustomerRecord,
  PharmaMedicineItem,
  PharmacyProfileData,
  PosCartItem,
  SalesInvoiceRecord,
  SalesReturnRecord,
} from '../pharmaOsTypes';
import {
  approveCustomerRequestHitl,
  confirmCustomerOrderInSaasDb,
  CustomerOrderRecord,
  declineCustomerRequestHitl,
  DraftReservationBillRecord,
  evaluateRequestStockForBranch,
  finalizeDraftBillInSaasDb,
  getConsumerProductsForBranch,
  rejectAndReplanCustomerOrderInSaasDb,
  RequestEvaluatedLine,
  useMedNivoSaasDb,
  verifyOtpAndFinalizeCustomerOrderInSaasDb,
} from '../../../services/mednivoSaasDb';

interface PosBillingSalesModulesProps {
  activeView: 'pos' | 'returns' | 'customers';
  branchId?: string;
  pharmacyProfile?: PharmacyProfileData;
  activeStaffLabel?: string;
  onOpenPharmacyProfile?: () => void;
  isAcceptingOrders?: boolean;
  onToggleAcceptingOrders?: (accepting: boolean) => void;
  isOwnerViewingPos?: boolean;
  onBackToOwnerAdmin?: () => void;
  medicines: PharmaMedicineItem[];
  batches: PharmaBatchItem[];
  customers: PharmaCustomerRecord[];
  invoices: SalesInvoiceRecord[];
  returns: SalesReturnRecord[];
  onCompleteSale: (invoice: SalesInvoiceRecord) => void;
  onQuickRestock?: (medicineId: string, addQty: number) => void;
  onCancelInvoice: (invoiceId: string) => void;
  onProcessReturn: (ret: SalesReturnRecord, approveNow: boolean) => void;
  onApproveReturn: (retId: string) => void;
  onSaveCustomer: (cust: PharmaCustomerRecord, isNew: boolean) => void;
  onShowToast: (msg: string) => void;
}

export const PosBillingSalesModules: React.FC<PosBillingSalesModulesProps> = ({
  activeView,
  branchId = 'branch_01',
  pharmacyProfile,
  activeStaffLabel,
  onOpenPharmacyProfile,
  isAcceptingOrders = true,
  onToggleAcceptingOrders,
  isOwnerViewingPos = false,
  onBackToOwnerAdmin,
  medicines,
  batches,
  customers,
  invoices,
  returns,
  onCompleteSale,
  onQuickRestock,
  onCancelInvoice,
  onProcessReturn,
  onApproveReturn,
  onSaveCustomer,
  onShowToast,
}) => {
  const [saasDb] = useMedNivoSaasDb();

  // Professional POS Sub-Views (Default open: Dashboard 'COUNTER')
  const [posSubTab, setPosSubTab] = useState<
    'COUNTER' | 'CATEGORIES' | 'LIVE_CATALOG' | 'TODAY_BILLS' | 'RETURNS' | 'SUPPORT'
  >('COUNTER');
  const [counterBox, setCounterBox] = useState<'BILLING' | 'ORDERS' | 'REQUESTS' | 'TODAY_COUNTER' | null>(null);
  const [activeOtpOrderId, setActiveOtpOrderId] = useState<string | null>(null);
  const [orderFulfilmentFilter, setOrderFulfilmentFilter] = useState<'ALL' | 'DELIVERY' | 'PICKUP'>('ALL');
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpErrors, setOtpErrors] = useState<Record<string, string>>({});
  const [liveCatalogSearch, setLiveCatalogSearch] = useState('');
  const [liveCatalogCat, setLiveCatalogCat] = useState<string>('ALL');
  const [liveCatalogViewMode, setLiveCatalogViewMode] = useState<'INVENTORY' | 'ECOMMERCE'>('INVENTORY');
  const [liveStockFilter, setLiveStockFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_OUT'>('ALL');

  // POS Counter State (Supports both App/Web Customer Orders & Walk-In Manual Bills)
  const [posSearch, setPosSearch] = useState('');
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [billingCustomerMode, setBillingCustomerMode] = useState<'SAVED_OR_APP' | 'WALKIN_MANUAL'>('WALKIN_MANUAL');
  const [selectedCustomerId, setSelectedCustomerId] = useState(customers[0]?.id || '');
  const [manualCustomerName, setManualCustomerName] = useState('');
  const [manualCustomerPhone, setManualCustomerPhone] = useState('');
  const [manualCustomerAge, setManualCustomerAge] = useState('');
  const [manualDoctorRef, setManualDoctorRef] = useState('');
  const [generatedBillModal, setGeneratedBillModal] = useState<{
    invoice: SalesInvoiceRecord;
    customerAge?: string;
  } | null>(null);
  const [saveWalkinCustomer, setSaveWalkinCustomer] = useState(false);
  const [counterDiscountPct, setCounterDiscountPct] = useState<number>(5);
  const [showManualItemForm, setShowManualItemForm] = useState(false);
  const [manualItemForm, setManualItemForm] = useState({
    name: '',
    batch: 'MAN-01',
    qty: 1,
    rate: '',
    gstPct: 12,
  });
  const [pharmacistApproved, setPharmacistApproved] = useState(true);
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'CARD' | 'SPLIT' | 'CREDIT'>('UPI');
  const [printMode, setPrintMode] = useState<'THERMAL' | 'A4'>('A4');
  const [activeInvoicePreview, setActiveInvoicePreview] = useState<SalesInvoiceRecord | null>(invoices[0] || null);
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');

  // Editable HITL Approval quantities state per request
  const [hitlQtyEdits, setHitlQtyEdits] = useState<Record<string, Record<string, number>>>({});

  // Return Form State
  const [retForm, setRetForm] = useState({
    invoiceNumber: invoices[0]?.invoiceNumber || 'INV-2026-4901',
    medicineName: 'Augmentin 625 Duo Tablet',
    batchNumber: 'MN-2500A',
    returnType: 'PARTIAL' as 'PARTIAL' | 'FULL' | 'EXCHANGE' | 'DAMAGED',
    quantity: 1,
    reason: 'Doctor changed medicine',
    refundAmount: 201,
    refundMode: 'UPI' as 'CASH' | 'UPI',
  });

  // Customer Form State
  const [custSearch, setCustSearch] = useState('');
  const [custForm, setCustForm] = useState({
    id: '',
    name: '',
    mobile: '',
    email: '',
    address: '',
    commPreference: 'WHATSAPP' as 'WHATSAPP' | 'SMS' | 'EMAIL',
  });

  const parsePackCount = (packSize?: string): number => {
    const match = (packSize || '').match(/(\d+)/);
    const n = match ? Number(match[1]) : 10;
    return n > 1 ? n : 10;
  };

  const posMatches = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    if (!q) return [];
    return medicines
      .filter(
        m =>
          m.brandName.toLowerCase().includes(q) ||
          m.genericComposition.toLowerCase().includes(q) ||
          m.barcode.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const stockA = batches
          .filter(bt => bt.medicineId === a.id)
          .reduce((s, bt) => s + Math.max(0, bt.quantity - bt.reservedQty), 0);
        const stockB = batches
          .filter(bt => bt.medicineId === b.id)
          .reduce((s, bt) => s + Math.max(0, bt.quantity - bt.reservedQty), 0);
        return (stockB > 0 ? 1 : 0) - (stockA > 0 ? 1 : 0);
      })
      .slice(0, 8);
  }, [medicines, batches, posSearch]);

  const addMedicineToCart = (
    med: PharmaMedicineItem,
    mode: 'STRIP' | 'LOOSE' = 'STRIP',
    forceStockQty?: number
  ) => {
    const availableBatches = batches
      .filter(b => b.medicineId === med.id && b.quantity - b.reservedQty > 0)
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
    const fallbackBatch = batches.find(b => b.medicineId === med.id);
    const batch = availableBatches[0] || (forceStockQty ? fallbackBatch : undefined);
    if (!batch) {
      onShowToast(`${med.brandName} has 0 available stock!`);
      return;
    }

    const tabletsPerStrip = parsePackCount(med.packSize);
    const stripSellPrice = batch.sellingPrice;
    const stripMrp = batch.mrp;
    const unitSellPrice = Math.max(1, Number((stripSellPrice / tabletsPerStrip).toFixed(2)));
    const unitMrp = Math.max(1, Number((stripMrp / tabletsPerStrip).toFixed(2)));

    const freeQty = forceStockQty
      ? forceStockQty
      : Math.max(0, batch.quantity - batch.reservedQty);
    const maxAllowed = mode === 'LOOSE' ? freeQty * tabletsPerStrip : freeQty;
    const activeSellPrice = mode === 'LOOSE' ? unitSellPrice : stripSellPrice;
    const activeMrp = mode === 'LOOSE' ? unitMrp : stripMrp;

    setCart(prev => {
      const existing = prev.find(
        i => i.medicineId === med.id && i.batchId === batch.id && (i.purchaseMode || 'STRIP') === mode
      );
      if (existing) {
        return prev.map(i =>
          i.medicineId === med.id && i.batchId === batch.id && (i.purchaseMode || 'STRIP') === mode
            ? { ...i, quantity: Math.min(maxAllowed, i.quantity + 1) }
            : i
        );
      }
      return [
        ...prev,
        {
          medicineId: med.id,
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          medicineName: med.brandName,
          genericComposition: med.genericComposition,
          strength: med.strength,
          schedule: med.schedule,
          rxRequired: med.rxRequired,
          mrp: activeMrp,
          sellingPrice: activeSellPrice,
          gstPercent: 12,
          discountPercent: counterDiscountPct,
          quantity: 1,
          availableQty: maxAllowed,
          purchaseMode: mode,
          tabletsPerStrip,
          stripPrice: stripSellPrice,
        },
      ];
    });
  };

  const handleAddManualItemToCart = () => {
    const cleanName = manualItemForm.name.trim();
    const rateNum = Number(manualItemForm.rate);
    const qtyNum = Math.max(1, Number(manualItemForm.qty) || 1);
    if (!cleanName || Number.isNaN(rateNum) || rateNum <= 0) {
      onShowToast('Enter item name and valid price ₹ to add manual item');
      return;
    }
    const idSlug = `manual_${Date.now()}`;
    setCart(prev => [
      ...prev,
      {
        medicineId: idSlug,
        batchId: idSlug,
        batchNumber: manualItemForm.batch.trim() || 'MAN-01',
        medicineName: cleanName,
        genericComposition: 'Manual Counter Entry',
        strength: '1 Unit',
        schedule: 'OTC',
        rxRequired: false,
        mrp: rateNum,
        sellingPrice: rateNum,
        gstPercent: Number(manualItemForm.gstPct) || 12,
        discountPercent: counterDiscountPct,
        quantity: qtyNum,
        availableQty: 999,
      },
    ]);
    setManualItemForm({ name: '', batch: 'MAN-01', qty: 1, rate: '', gstPct: 12 });
    setShowManualItemForm(false);
    onShowToast(`Added manual item "${cleanName}" to counter bill`);
  };

  const billTotals = useMemo(() => {
    let subtotal = 0;
    let discountTotal = 0;
    let gstTotal = 0;
    cart.forEach(item => {
      const lineBase = item.sellingPrice * item.quantity;
      const effDisc = Math.max(0, Math.min(30, counterDiscountPct));
      const disc = (lineBase * effDisc) / 100;
      const taxable = lineBase - disc;
      const gst = (taxable * item.gstPercent) / 100;
      subtotal += lineBase;
      discountTotal += disc;
      gstTotal += gst;
    });
    const grandTotal = Math.round(subtotal - discountTotal + gstTotal);
    return {
      subtotal: Math.round(subtotal),
      discountTotal: Math.round(discountTotal),
      gstTotal: Math.round(gstTotal),
      grandTotal,
    };
  }, [cart, counterDiscountPct]);

  const hasRxItems = cart.some(c => c.rxRequired);

  // Professional Pharmacy-Branded Bill PDF Generator (Zero MedNivo branding)
  const handlePrintProfessionalBillPdf = (inv: SalesInvoiceRecord, customerAge?: string) => {
    const storeName = pharmacyProfile?.pharmacyName || 'Pharmacy Store';
    const storeAddress = pharmacyProfile?.gpsLocation || 'Bodakdev, Ahmedabad, Gujarat';
    const storePhone = pharmacyProfile?.ownerContact || '+91 98250 41120';
    const storeGstin = pharmacyProfile?.gstin || '24AAACA1234F1Z8';
    const storeDl = `${pharmacyProfile?.drugLicenceForm20 || 'GJ-AH1-20-449102'} | ${pharmacyProfile?.drugLicenceForm21 || 'GJ-AH1-21-449103'}`;
    const pharmacistName = pharmacyProfile?.ownerName || 'Registered Pharmacist';
    const cleanBillNo = inv.invoiceNumber.replace(/^MN-/, '');
    const [rawDatePart, rawTimePart] = inv.date.split(' • ');
    const billDate = rawDatePart || inv.date;
    const nowFallback = new Date();
    const billTime =
      rawTimePart ||
      `${String(nowFallback.getHours() % 12 || 12).padStart(2, '0')}:${String(nowFallback.getMinutes()).padStart(2, '0')}:${String(nowFallback.getSeconds()).padStart(2, '0')}`;
    const cgst = (inv.gstTotal / 2).toFixed(2);
    const sgst = (inv.gstTotal - inv.gstTotal / 2).toFixed(2);

    const rowsHtml =
      inv.items.length > 0
        ? inv.items
            .map(
              (item, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${item.medicineName}</strong><br/><small>${item.genericComposition} (${item.strength})</small></td>
            <td>${item.batchNumber}</td>
            <td>${item.quantity}</td>
            <td>₹${item.mrp.toFixed(2)}</td>
            <td>₹${item.sellingPrice.toFixed(2)}</td>
            <td>${item.discountPercent}%</td>
            <td>${item.gstPercent}%</td>
            <td style="text-align:right;font-weight:700;">₹${(item.sellingPrice * item.quantity * (1 - item.discountPercent / 100)).toFixed(2)}</td>
          </tr>`
            )
            .join('')
        : `<tr>
            <td>1</td>
            <td><strong>Prescribed / Counter Medicines</strong><br/><small>Dispensed against Invoice ${cleanBillNo}</small></td>
            <td>STD-BATCH</td>
            <td>1</td>
            <td>₹${inv.subtotal.toFixed(2)}</td>
            <td>₹${inv.subtotal.toFixed(2)}</td>
            <td>0%</td>
            <td>12%</td>
            <td style="text-align:right;font-weight:700;">₹${(inv.subtotal - inv.discountTotal).toFixed(2)}</td>
          </tr>`;

    const win = window.open('', '_blank', 'width=860,height=920');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`<!doctype html>
<html>
<head>
  <title>Tax Invoice ${cleanBillNo} - ${storeName}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 28px; }
    .sheet { max-width: ${printMode === 'THERMAL' ? '380px' : '780px'}; margin: 0 auto; border: 1px solid #cbd5e1; padding: 20px; border-radius: 8px; }
    .hdr { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .title { font-size: 18px; font-weight: 800; margin: 0; }
    .sub { font-size: 11px; color: #475569; margin: 3px 0; }
    .badge { font-size: 11px; font-weight: 800; border: 1px solid #0f172a; padding: 4px 8px; border-radius: 4px; text-transform: uppercase; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 12px; margin-bottom: 14px; background: #f8fafc; padding: 10px; border-radius: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px; }
    th { background: #f1f5f9; text-align: left; padding: 7px 6px; border-bottom: 1px solid #cbd5e1; font-size: 10px; text-transform: uppercase; }
    td { padding: 7px 6px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .totals { width: 260px; margin-left: auto; font-size: 12px; }
    .totals div { display: flex; justify-content: space-between; padding: 3px 0; }
    .grand { border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; font-size: 14px; font-weight: 800; padding: 6px 0 !important; margin-top: 4px; }
    .ftr { margin-top: 24px; padding-top: 12px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 11px; color: #475569; }
    @media print { body { margin: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="hdr">
      <div>
        <h1 class="title">${storeName}</h1>
        <p class="sub">${storeAddress}</p>
        <p class="sub">Phone: ${storePhone} | GSTIN: <strong>${storeGstin}</strong></p>
        <p class="sub">Drug Licence: ${storeDl}</p>
      </div>
      <div class="badge">GST TAX INVOICE</div>
    </div>
    <div class="meta">
      <div>
        <div><strong>Purchaser:</strong> ${inv.customerName}${customerAge ? ` (Age: ${customerAge})` : ''}</div>
        <div><strong>Contact:</strong> ${inv.customerPhone}</div>
        <div><strong>Payment Mode:</strong> ${inv.paymentMode === 'UPI' ? 'Online' : inv.paymentMode === 'CASH' ? 'Cash' : inv.paymentMode === 'CARD' ? 'Card' : 'Other'}</div>
      </div>
      <div style="text-align:right;">
        <div><strong>Bill No:</strong> ${cleanBillNo}</div>
        <div><strong>Date:</strong> ${billDate}</div>
        <div><strong>Time:</strong> ${billTime}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>#</th><th>Medicine &amp; Composition</th><th>Batch</th><th>Qty</th><th>MRP</th><th>Rate</th><th>Disc</th><th>GST</th><th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="totals">
      <div><span>Subtotal</span><span>₹${inv.subtotal.toFixed(2)}</span></div>
      <div><span>Discount</span><span>-₹${inv.discountTotal.toFixed(2)}</span></div>
      <div><span>CGST (6%)</span><span>₹${cgst}</span></div>
      <div><span>SGST (6%)</span><span>₹${sgst}</span></div>
      <div class="grand"><span>Grand Total</span><span>₹${inv.grandTotal.toFixed(2)}</span></div>
    </div>
    <div class="ftr">
      <div>Checked by: <strong>${pharmacistName}</strong><br/>Please check expiry &amp; batch before leaving counter.</div>
      <div style="text-align:right;">For <strong>${storeName}</strong><br/><br/>Authorized Signatory</div>
    </div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  const handleCheckoutAndPrint = (autoPrint = true) => {
    if (cart.length === 0) {
      onShowToast('Add at least one medicine or manual item to generate bill');
      return;
    }
    if (hasRxItems && !pharmacistApproved) {
      onShowToast('Registered Pharmacist approval required for Rx items');
      return;
    }

    let resolvedCustomerId = 'walkin';
    let resolvedCustomerName = manualCustomerName.trim() || 'Walk-in Customer';
    let resolvedCustomerPhone = manualCustomerPhone.trim() || '+91 Walk-in Counter';

    if (billingCustomerMode === 'SAVED_OR_APP') {
      const cust = customers.find(c => c.id === selectedCustomerId) || customers[0];
      resolvedCustomerId = cust?.id || 'walkin';
      resolvedCustomerName = cust?.name || 'Walk-in Customer';
      resolvedCustomerPhone = cust?.mobile || '+91 90000 00000';
    } else if (manualCustomerName.trim()) {
      const newCustId = `walkin_${Date.now()}`;
      resolvedCustomerId = newCustId;
      onSaveCustomer(
        {
          id: newCustId,
          name: resolvedCustomerName,
          mobile: resolvedCustomerPhone,
          email: 'walkin@mednivo.in',
          addresses: ['Counter Walk-in'],
          totalSpent: billTotals.grandTotal,
          ordersCount: 1,
          outstandingBalance: paymentMode === 'CREDIT' ? billTotals.grandTotal : 0,
          commPreference: 'WHATSAPP',
          lastVisit: new Date().toISOString().slice(0, 10),
          feedbackNote: manualCustomerAge.trim() ? `Age: ${manualCustomerAge.trim()} yrs` : 'Walk-in Counter Bill',
        },
        true
      );
    }

    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')} / ${String(now.getMonth() + 1).padStart(2, '0')} / ${now.getFullYear()}`;
    const timeStr = `${String(now.getHours() % 12 || 12).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const newInv: SalesInvoiceRecord = {
      id: `inv_${Date.now()}`,
      invoiceNumber: `INV-2026-${Math.floor(4903 + Math.random() * 900)}`,
      date: `${dateStr} • ${timeStr}`,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      items: cart.map(it => ({ ...it, discountPercent: counterDiscountPct })),
      subtotal: billTotals.subtotal,
      discountTotal: billTotals.discountTotal,
      gstTotal: billTotals.gstTotal,
      grandTotal: billTotals.grandTotal,
      paymentMode,
      pharmacistVerified: pharmacistApproved,
      status: 'COMPLETED',
    };
    const savedAge = billingCustomerMode === 'WALKIN_MANUAL' ? manualCustomerAge.trim() : '';
    onCompleteSale(newInv);
    setActiveInvoicePreview(newInv);
    setGeneratedBillModal({ invoice: newInv, customerAge: savedAge || undefined });
    setCart([]);
    if (billingCustomerMode === 'WALKIN_MANUAL') {
      setManualCustomerName('');
      setManualCustomerPhone('');
      setManualCustomerAge('');
      setManualDoctorRef('');
    }
    if (!autoPrint) return;
  };

  const handleLoadOrderIntoPosCounter = (ord: CustomerOrderRecord) => {
    const matchedCust = customers.find(
      c =>
        c.name.trim().toLowerCase() === ord.customerName.trim().toLowerCase() ||
        c.mobile.replace(/\s+/g, '') === ord.customerPhone.replace(/\s+/g, '')
    );
    if (matchedCust) {
      setBillingCustomerMode('SAVED_OR_APP');
      setSelectedCustomerId(matchedCust.id);
    } else {
      setBillingCustomerMode('WALKIN_MANUAL');
      setManualCustomerName(ord.customerName);
      setManualCustomerPhone(ord.customerPhone);
      setManualDoctorRef(`${ord.sourceSurface === 'WEBSITE' ? 'Website' : 'Mobile App'} ${ord.orderNumber}`);
    }
    setCounterDiscountPct(0);
    setCart(ord.items.map(it => ({ ...it })));
    setPaymentMode(ord.paymentMode);
    setPosSubTab('COUNTER');
    onShowToast(`Loaded ${ord.customerName}'s ${ord.sourceSurface === 'WEBSITE' ? 'Website' : 'Mobile App'} order into POS Counter`);
  };

  // Finalize a Draft Reservation Bill -> Completed Invoice + Print Bill PDF + Deduct Reserved Stock
  const handleFinalizeDraftAndPrint = (draft: DraftReservationBillRecord) => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    const finalInvNo = `INV-2026-${Math.floor(5000 + Math.random() * 4900)}`;

    const newInv: SalesInvoiceRecord = {
      id: `inv_${Date.now()}`,
      invoiceNumber: finalInvNo,
      date: `${dateStr} ${timeStr}`,
      customerId: draft.reservationId,
      customerName: draft.customerAlias,
      customerPhone: draft.customerPhone,
      items: draft.items,
      subtotal: draft.subtotal,
      discountTotal: draft.discountTotal,
      gstTotal: draft.gstTotal,
      grandTotal: draft.grandTotal,
      paymentMode: 'UPI',
      pharmacistVerified: true,
      status: 'COMPLETED',
    };

    finalizeDraftBillInSaasDb(draft.id, finalInvNo);
    onCompleteSale(newInv);
    setActiveInvoicePreview(newInv);
    onShowToast(`Draft ${draft.draftNumber} converted to ${finalInvNo} & printing PDF!`);
    handlePrintProfessionalBillPdf(newInv);
  };

  // Live Today KPIs & Branch Drafts/Requests
  const activeInvoices = invoices.filter(i => i.status !== 'CANCELLED');
  const todayBillsCount = activeInvoices.length;
  const todaySalesTotal = activeInvoices.reduce((s, i) => s + i.grandTotal, 0);

  const branchDraftBills = saasDb.draftBills.filter(
    d => d.branchId === branchId && d.status === 'DRAFT_RESERVED'
  );

  const branchCustomerOrders = (saasDb.customerOrders || []).filter(
    o => o.branchId === branchId
  );
  const liveAppWebProducts = useMemo(
    () => getConsumerProductsForBranch(saasDb, branchId),
    [saasDb, branchId]
  );
  const MEDICINE_CATEGORIES = new Set([
    'Tablet',
    'Capsule',
    'Syrup',
    'Injection',
    'Drops',
    'Ointment',
    'Inhaler',
  ]);
  const liveMedicineCount = medicines.filter(m => MEDICINE_CATEGORIES.has(m.categoryName)).length;
  const liveCategoryProductCount = medicines.length - liveMedicineCount;
  const totalBranchUnits = batches.reduce((s, b) => s + Math.max(0, b.quantity - b.reservedQty), 0);
  const lowStockCount = medicines.filter(m => {
    const avail = batches
      .filter(b => b.medicineId === m.id)
      .reduce((s, b) => s + Math.max(0, b.quantity - b.reservedQty), 0);
    return avail <= m.minStockLevel;
  }).length;
  const liveCatalogCategories = Array.from(new Set(medicines.map(m => m.categoryName)));
  const selectedCounterCustomer = useMemo(
    () => customers.find(c => c.id === selectedCustomerId) || customers[0],
    [customers, selectedCustomerId]
  );
  const selectedCustomerLatestOrder = useMemo(() => {
    if (!selectedCounterCustomer) return undefined;
    return branchCustomerOrders.find(
      o =>
        o.customerName.trim().toLowerCase() === selectedCounterCustomer.name.trim().toLowerCase() ||
        o.customerPhone.replace(/\s+/g, '') === selectedCounterCustomer.mobile.replace(/\s+/g, '')
    );
  }, [branchCustomerOrders, selectedCounterCustomer]);
  const pendingOrdersCount = branchCustomerOrders.filter(
    o => o.status === 'CONFIRMED_RESERVED'
  ).length;
  const deliveryOrdersCount = branchCustomerOrders.filter(o => o.fulfilmentType === 'DELIVERY').length;
  const pickupOrdersCount = branchCustomerOrders.filter(o => o.fulfilmentType === 'PICKUP').length;

  const filteredBranchOrders = branchCustomerOrders.filter(
    o =>
      o.status !== 'PENDING_CONFIRMATION' &&
      (orderFulfilmentFilter === 'ALL' || o.fulfilmentType === orderFulfilmentFilter)
  );

  const handleVerifyOrderOtpAndFinalize = (order: CustomerOrderRecord) => {
    const code = (otpInputs[order.id] || '').trim();
    if (code.length !== 4) {
      setOtpErrors(prev => ({ ...prev, [order.id]: 'Enter exact 4-digit customer OTP.' }));
      return;
    }
    const finalInvNo = `INV-2026-${Math.floor(5000 + Math.random() * 4900)}`;
    const res = verifyOtpAndFinalizeCustomerOrderInSaasDb(order.id, code, finalInvNo);
    if (!res.ok) {
      setOtpErrors(prev => ({ ...prev, [order.id]: res.error }));
      return;
    }
    setOtpErrors(prev => {
      const next = { ...prev };
      delete next[order.id];
      return next;
    });

    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    const finalInv: SalesInvoiceRecord = {
      id: `inv_${Date.now()}`,
      invoiceNumber: finalInvNo,
      date: `${dateStr} ${timeStr}`,
      customerId: order.reservationId,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      items: order.items,
      subtotal: order.subtotal,
      discountTotal: 0,
      gstTotal: order.gstTotal,
      grandTotal: order.grandTotal,
      paymentMode: order.paymentMode,
      pharmacistVerified: true,
      status: 'COMPLETED',
    };
    onCompleteSale(finalInv);
    setActiveInvoicePreview(finalInv);
    onShowToast(
      `OTP Verified! Final Bill ${finalInvNo} generated (${order.fulfilmentType === 'DELIVERY' ? 'Home Delivery' : 'Store Pickup'})`
    );
    handlePrintProfessionalBillPdf(finalInv);
  };

  const evaluatedRequests = useMemo(
    () =>
      saasDb.customerRequests.map(req => ({
        req,
        evalData: evaluateRequestStockForBranch(req, branchId, saasDb),
      })),
    [saasDb, branchId]
  );

  const pendingHitlCount = evaluatedRequests.filter(r => r.evalData.status === 'PENDING_HITL').length;

  const filteredInvoices = invoices.filter(inv => {
    const q = invoiceSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q) ||
      inv.customerPhone.toLowerCase().includes(q)
    );
  });

  const filteredCustomers = customers.filter(
    c =>
      !custSearch.trim() ||
      c.name.toLowerCase().includes(custSearch.toLowerCase()) ||
      c.mobile.includes(custSearch)
  );

  const renderReturnsSection = () => (
    <div className="space-y-5">
      <div className="p-5 rounded-2xl bg-white border border-purple-200/80 shadow-2xs">
        <h2 className="text-base font-black text-slate-900 flex items-center space-x-2">
          <RotateCcw className="w-5 h-5 text-purple-600" />
          <span>Sales History &amp; Return / Refund Management</span>
        </h2>
        <p className="text-xs text-slate-500">
          Partial/full returns, batch verification, Cash/UPI refunds, damaged goods handling &amp; auto-stock restock upon approval
        </p>
      </div>

      <form
        onSubmit={e => {
          e.preventDefault();
          onProcessReturn(
            {
              id: `ret_${Date.now()}`,
              originalInvoiceNumber: retForm.invoiceNumber,
              date: new Date().toISOString().slice(0, 10),
              customerName: customers[0]?.name || 'Walk-in Customer',
              medicineName: retForm.medicineName,
              batchNumber: retForm.batchNumber,
              returnType: retForm.returnType,
              quantity: Number(retForm.quantity) || 1,
              reason: retForm.reason,
              refundAmount: Number(retForm.refundAmount) || 100,
              refundMode: retForm.refundMode,
              status: 'PENDING_APPROVAL',
            },
            false
          );
        }}
        className="p-5 rounded-2xl bg-white border border-purple-200/80 grid grid-cols-1 sm:grid-cols-4 gap-3 shadow-2xs"
      >
        <input placeholder="Original Invoice No" value={retForm.invoiceNumber} onChange={e => setRetForm(p => ({ ...p, invoiceNumber: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
        <input placeholder="Medicine Name" value={retForm.medicineName} onChange={e => setRetForm(p => ({ ...p, medicineName: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <input placeholder="Batch Number" value={retForm.batchNumber} onChange={e => setRetForm(p => ({ ...p, batchNumber: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
        <select value={retForm.returnType} onChange={e => setRetForm(p => ({ ...p, returnType: e.target.value as any }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
          <option value="PARTIAL">Partial Return</option>
          <option value="FULL">Full Return</option>
          <option value="EXCHANGE">Exchange</option>
          <option value="DAMAGED">Damaged Return</option>
        </select>
        <input type="number" placeholder="Qty" value={retForm.quantity} onChange={e => setRetForm(p => ({ ...p, quantity: Number(e.target.value) }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <input placeholder="Return Reason" value={retForm.reason} onChange={e => setRetForm(p => ({ ...p, reason: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <select value={retForm.refundMode} onChange={e => setRetForm(p => ({ ...p, refundMode: e.target.value as 'CASH' | 'UPI' }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
          <option value="UPI">UPI Refund</option>
          <option value="CASH">Cash Refund</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
          + Log Return Request
        </button>
      </form>

      <div className="bg-white border border-purple-200/80 rounded-2xl p-5 shadow-2xs space-y-3">
        {returns.map(r => (
          <div key={r.id} className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-extrabold text-purple-700">{r.originalInvoiceNumber}</span>
                <span className="text-xs font-black text-slate-900">{r.medicineName}</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">{r.returnType}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Batch {r.batchNumber} • Qty {r.quantity} • Reason: {r.reason} • Refund: ₹{r.refundAmount} ({r.refundMode})
              </p>
            </div>
            {r.status === 'PENDING_APPROVAL' ? (
              <button
                type="button"
                onClick={() => onApproveReturn(r.id)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer shrink-0"
              >
                Approve Return &amp; Restock
              </button>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-700 text-xs font-extrabold inline-flex items-center space-x-1 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{r.status}</span>
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderCustomersSection = () => (
    <div className="space-y-5">
      <div className="p-5 rounded-2xl bg-white border border-purple-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center space-x-2">
            <Users className="w-5 h-5 text-purple-600" />
            <span>Customer Directory, Online Orders &amp; Credit Ledger</span>
          </h2>
          <p className="text-xs text-slate-500">
            Includes customers auto-fetched from Mobile App &amp; Website orders plus walk-in customers saved at counter billing
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-purple-500 absolute left-3 top-2.5" />
          <input
            value={custSearch}
            onChange={e => setCustSearch(e.target.value)}
            placeholder="Search customer or mobile..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
          />
        </div>
      </div>

      <form
        onSubmit={e => {
          e.preventDefault();
          if (!custForm.name.trim()) return;
          onSaveCustomer(
            {
              id: custForm.id || `cust_${Date.now()}`,
              name: custForm.name.trim(),
              mobile: custForm.mobile.trim() || '+91 98000 00000',
              email: custForm.email.trim() || 'patient@mednivo.in',
              addresses: [custForm.address.trim() || 'Ahmedabad'],
              totalSpent: 0,
              ordersCount: 0,
              outstandingBalance: 0,
              commPreference: custForm.commPreference,
              lastVisit: new Date().toISOString().slice(0, 10),
            },
            !custForm.id
          );
          setCustForm({ id: '', name: '', mobile: '', email: '', address: '', commPreference: 'WHATSAPP' });
        }}
        className="p-4 rounded-2xl bg-white border border-purple-200/80 grid grid-cols-1 sm:grid-cols-6 gap-2.5 shadow-2xs"
      >
        <input required placeholder="Customer Name" value={custForm.name} onChange={e => setCustForm(p => ({ ...p, name: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <input required placeholder="Mobile Number" value={custForm.mobile} onChange={e => setCustForm(p => ({ ...p, mobile: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <input placeholder="Email" value={custForm.email} onChange={e => setCustForm(p => ({ ...p, email: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <input placeholder="Delivery Address" value={custForm.address} onChange={e => setCustForm(p => ({ ...p, address: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
        <select value={custForm.commPreference} onChange={e => setCustForm(p => ({ ...p, commPreference: e.target.value as any }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
          <option value="WHATSAPP">WhatsApp</option>
          <option value="SMS">SMS</option>
          <option value="EMAIL">Email</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
          {custForm.id ? 'Update Customer' : '+ Add Customer'}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCustomers.map(c => (
          <div key={c.id} className="p-5 rounded-2xl bg-white border border-purple-200/80 space-y-2.5 shadow-2xs">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">{c.name}</h3>
                <p className="text-[11px] font-mono text-slate-500">{c.mobile} • {c.email}</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                {c.commPreference}
              </span>
            </div>
            <p className="text-[11px] text-slate-600">Addresses: {c.addresses.join(' | ')}</p>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-purple-50 text-center text-[11px]">
              <div><span className="text-slate-400 block">Spent</span><strong>₹{c.totalSpent}</strong></div>
              <div><span className="text-slate-400 block">Orders</span><strong>{c.ordersCount}</strong></div>
              <div><span className="text-slate-400 block">Due</span><strong className={c.outstandingBalance > 0 ? 'text-rose-600' : 'text-emerald-600'}>₹{c.outstandingBalance}</strong></div>
            </div>
            {(c.feedbackNote || c.complaintNote) && (
              <div className="p-2 rounded-xl bg-[#FAF8FF] text-[10px] text-slate-600 flex items-center space-x-1.5">
                {c.complaintNote ? <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                <span>{c.complaintNote || c.feedbackNote}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // ---------------- VIEW 1: PROFESSIONAL SMART POS BILLING SOFTWARE ----------------
  if (activeView === 'pos') {
    const activeOtpOrder = activeOtpOrderId
      ? branchCustomerOrders.find(o => o.id === activeOtpOrderId) || null
      : null;

    const renderOrdersCard = () => (
      <div className="bg-white border border-purple-200/80 rounded-2xl p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-100 pb-3">
          <div>
            <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-purple-600" />
              <span>
                Orders &amp; Reservations ({pendingOrdersCount} Active / {branchCustomerOrders.length} Total)
              </span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Mobile App &amp; Website orders auto-fetch Customer Name, Phone &amp; Address. Confirm, Load in Counter, or click Deliver for OTP Verification.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ALL', label: `All (${branchCustomerOrders.length})` },
                { id: 'DELIVERY', label: `Delivery (${deliveryOrdersCount})` },
                { id: 'PICKUP', label: `Pickup (${pickupOrdersCount})` },
              ] as const
            ).map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOrderFulfilmentFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer transition ${
                  orderFulfilmentFilter === f.id
                    ? 'bg-purple-600 text-white'
                    : 'bg-[#FAF8FF] border border-purple-200 text-slate-700 hover:bg-purple-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredBranchOrders.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#FAF8FF] border border-purple-100 text-center text-xs font-semibold text-slate-500">
            No active orders or reservations for this store yet. When a customer places an order from Mobile App or Website, it will appear here with auto-fetched customer details.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBranchOrders.map(ord => (
              <div
                key={ord.id}
                className={`p-4 rounded-2xl border space-y-3 ${
                  ord.otpVerified
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-[#FAF8FF] border-purple-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black text-purple-700">
                      {ord.orderNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center space-x-1 ${
                        ord.sourceSurface === 'WEBSITE'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}
                    >
                      {ord.sourceSurface === 'WEBSITE' ? (
                        <Globe className="w-3 h-3" />
                      ) : (
                        <Smartphone className="w-3 h-3" />
                      )}
                      <span>{ord.sourceSurface === 'WEBSITE' ? 'WEBSITE' : 'MOBILE APP'}</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        ord.fulfilmentType === 'DELIVERY'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {ord.fulfilmentType === 'DELIVERY' ? 'HOME DELIVERY' : 'STORE PICKUP'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono text-[10px] font-black">
                      DRAFT: {ord.draftNumber}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                      ord.otpVerified
                        ? 'bg-emerald-600 text-white'
                        : ord.status === 'CONFIRMED_RESERVED'
                          ? 'bg-blue-600 text-white'
                          : 'bg-amber-500 text-white'
                    }`}
                  >
                    {ord.otpVerified
                      ? `COMPLETED • ${ord.finalInvoiceNumber}`
                      : ord.status === 'CONFIRMED_RESERVED'
                        ? 'CONFIRMED'
                        : 'PENDING'}
                  </span>
                </div>

                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-black text-slate-900 text-sm">{ord.customerName}</span>
                      <span className="inline-flex items-center space-x-1 text-[11px] font-bold text-purple-700 bg-white px-2 py-0.5 rounded-lg border border-purple-200">
                        <Phone className="w-3 h-3" />
                        <span>{ord.customerPhone}</span>
                      </span>
                      <span className="font-black text-slate-900">
                        ₹{ord.grandTotal} ({ord.paymentMode})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 flex items-center space-x-1">
                      <MapPin className="w-3 h-3 text-purple-500 shrink-0" />
                      <span>{ord.deliveryAddressText}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-700">
                      Items: {ord.items.map(it => `${it.medicineName} × ${it.quantity} (Batch ${it.batchNumber})`).join(', ')}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {ord.status === 'PENDING_CONFIRMATION' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            confirmCustomerOrderInSaasDb(ord.id);
                            onShowToast(`Confirmed ${ord.orderNumber}! Customer notified.`);
                          }}
                          className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Confirm Order
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = rejectAndReplanCustomerOrderInSaasDb(
                              ord.id,
                              'Out of stock at counter'
                            );
                            if (res.replannedTo) {
                              onShowToast(
                                `Rejected ${ord.orderNumber} — replanned & sent to ${res.replannedTo}!`
                              );
                            } else {
                              onShowToast(`Rejected ${ord.orderNumber}.`);
                            }
                          }}
                          className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Reject &amp; Replan
                        </button>
                      </>
                    )}
                    {!ord.otpVerified && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleLoadOrderIntoPosCounter(ord)}
                          className="px-3 py-2 rounded-xl bg-white hover:bg-purple-50 border border-purple-200 text-purple-700 text-xs font-extrabold cursor-pointer"
                        >
                          Load in Counter
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOtpInputs(prev => ({ ...prev, [ord.id]: '' }));
                            setOtpErrors(prev => {
                              const next = { ...prev };
                              delete next[ord.id];
                              return next;
                            });
                            setActiveOtpOrderId(ord.id);
                          }}
                          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Deliver</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );

    const handleOpenGstTaxInvoice = () => {
      if (cart.length > 0) {
        const cust = customers.find(c => c.id === selectedCustomerId) || customers[0];
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
        handlePrintProfessionalBillPdf({
          id: `gst_preview_${Date.now()}`,
          invoiceNumber: `INV-2026-COUNTER`,
          date: `${dateStr} ${timeStr}`,
          customerId: billingCustomerMode === 'WALKIN_MANUAL' ? 'walkin' : cust?.id || 'walkin',
          customerName:
            billingCustomerMode === 'WALKIN_MANUAL'
              ? manualCustomerName.trim() || 'Walk-in Customer'
              : cust?.name || 'Walk-in Customer',
          customerPhone:
            billingCustomerMode === 'WALKIN_MANUAL'
              ? manualCustomerPhone.trim() || '+91 Walk-in'
              : cust?.mobile || '+91 90000 00000',
          items: cart.map(it => ({ ...it, discountPercent: counterDiscountPct })),
          subtotal: billTotals.subtotal,
          discountTotal: billTotals.discountTotal,
          gstTotal: billTotals.gstTotal,
          grandTotal: billTotals.grandTotal,
          paymentMode,
          pharmacistVerified: pharmacistApproved,
          status: 'COMPLETED',
        });
        return;
      }
      const targetInv = activeInvoicePreview || activeInvoices[0];
      if (targetInv) {
        handlePrintProfessionalBillPdf(targetInv);
        onShowToast(`Opening GST Tax Invoice ${targetInv.invoiceNumber.replace(/^MN-/, '')}`);
        return;
      }
      onShowToast('Add items to counter cart or generate a bill first to print GST Tax Invoice');
    };

    return (
      <div className="flex flex-col md:flex-row min-h-screen w-full">
        {/* LEFT STATIC DESKTOP SOFTWARE SIDEBAR (Fixed from top-0 to bottom-0, does not move or scroll) */}
        <aside className="w-full md:w-64 lg:w-72 shrink-0 bg-white text-slate-900 p-4 border-r border-purple-200/80 md:fixed md:top-0 md:left-0 md:bottom-0 md:z-30 flex flex-col justify-between shadow-2xs overflow-y-auto">
          <div className="space-y-4">
            {/* Static MedNivo Logo & Pharmacy Brand Header */}
            <div className="pb-3 border-b border-purple-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <img
                  src="/mednivo-logo.png"
                  alt="MedNivo"
                  className="h-8 w-auto object-contain"
                />
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black tracking-wider">
                  PHARMAOS
                </span>
              </div>
              <div className="px-1">
                <div className="text-xs font-black text-slate-900 truncate">
                  {pharmacyProfile?.pharmacyName || 'MedNivo Pharmacy'}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 truncate">
                  Pharmacy Billing &amp; Counter Software
                </div>
              </div>
            </div>

            {/* Sidebar Navigation Menu */}
            <div className="space-y-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-1.5 pb-1">
                Pharmacy Software
              </div>

              {(
                [
                  {
                    id: 'COUNTER' as const,
                    label: 'Dashboard',
                    icon: LayoutDashboard,
                    badge: cart.length > 0 ? `${cart.length} in cart` : undefined,
                  },
                  {
                    id: 'CATEGORIES' as const,
                    label: 'Medicine Categories',
                    icon: Layers,
                    badge: `${liveCatalogCategories.length}`,
                  },
                  {
                    id: 'LIVE_CATALOG' as const,
                    label: 'Medicine Inventory',
                    icon: Store,
                    badge: `${medicines.length}`,
                  },
                  {
                    id: 'TODAY_BILLS' as const,
                    label: 'Bills',
                    icon: Receipt,
                    badge: `${todayBillsCount}`,
                  },
                  {
                    id: 'RETURNS' as const,
                    label: 'Returns & Refunds',
                    icon: RotateCcw,
                    badge: `${returns.length}`,
                  },
                  {
                    id: 'SUPPORT' as const,
                    label: 'Customer Support',
                    icon: Headphones,
                    badge: `${customers.length}`,
                  },
                ]
              ).map(item => {
                const Icon = item.icon;
                const isActive = posSubTab === item.id && !activeOtpOrder;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveOtpOrderId(null);
                      if (item.id === 'LIVE_CATALOG') setLiveStockFilter('ALL');
                      setPosSubTab(item.id);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-between cursor-pointer transition ${
                      isActive
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-[#FAF8FF] hover:text-purple-700'
                    }`}
                  >
                    <span className="flex items-center space-x-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-purple-600'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-purple-100 text-purple-700'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Staff / Owner Profile */}
          <div className="pt-3 mt-3 border-t border-purple-100 shrink-0 space-y-2">
            {isOwnerViewingPos && onBackToOwnerAdmin && (
              <button
                type="button"
                onClick={onBackToOwnerAdmin}
                className="w-full px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center justify-center space-x-1.5 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Owner Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenPharmacyProfile?.()}
              className="w-full p-2.5 rounded-2xl bg-[#FAF8FF] hover:bg-purple-50 border border-purple-200/80 flex items-center space-x-2.5 text-left transition cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black text-slate-900 truncate">
                  {activeStaffLabel || pharmacyProfile?.ownerName || 'Staff / Owner'}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 truncate">
                  {pharmacyProfile?.pharmacyName || 'MedNivo PharmaOS'} - Profile &amp; Logout
                </div>
              </div>
            </button>
          </div>
        </aside>

        {/* MAIN RIGHT WORKSPACE */}
        <div className="flex-1 min-w-0 w-full md:ml-64 lg:ml-72 p-4 sm:p-5 space-y-4">
          {/* Greetings Header for Employee / Owner */}
          {!activeOtpOrder && (
            <div className="px-5 py-4 rounded-2xl bg-white border border-purple-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-purple-600">
                  {pharmacyProfile?.pharmacyName || 'MedNivo PharmaOS'} -{' '}
                  {new Date().toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </div>
                <h1 className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">
                  {new Date().getHours() < 12
                    ? 'Good Morning'
                    : new Date().getHours() < 17
                      ? 'Good Afternoon'
                      : 'Good Evening'}
                  , {activeStaffLabel || pharmacyProfile?.ownerName || 'Team'}
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl p-1">
                  <button
                    type="button"
                    onClick={() => onToggleAcceptingOrders?.(true)}
                    disabled={isAcceptingOrders}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                      isAcceptingOrders
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                    }`}
                  >
                    Start Service
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleAcceptingOrders?.(false)}
                    disabled={!isAcceptingOrders}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                      !isAcceptingOrders
                        ? 'bg-rose-50 text-rose-700 border border-rose-200 cursor-default'
                        : 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                    }`}
                  >
                    End Service
                  </button>
                </div>
                {isOwnerViewingPos && onBackToOwnerAdmin && (
                  <button
                    type="button"
                    onClick={onBackToOwnerAdmin}
                    className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center space-x-1.5 shadow-xs cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Owner Admin</span>
                  </button>
                )}
              </div>
            </div>
          )}
          {/* DEDICATED OTP VERIFICATION PAGE WHEN STAFF CLICKS "DELIVER" ON AN ORDER OR RESERVATION */}
          {activeOtpOrder ? (
            <div className="bg-white border border-purple-200 rounded-3xl p-6 space-y-5 shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-purple-50 pb-4">
                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => setActiveOtpOrderId(null)}
                    className="w-9 h-9 rounded-2xl bg-[#FAF8FF] border border-purple-200 flex items-center justify-center text-purple-700 hover:bg-purple-50 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black uppercase">
                      {activeOtpOrder.fulfilmentType === 'DELIVERY'
                        ? 'Delivery OTP Verification Page'
                        : 'Pickup OTP Verification Page'}
                    </span>
                    <h2 className="text-base font-black text-slate-900 mt-0.5">
                      Verify Customer 4-Digit OTP &amp; Complete Order {activeOtpOrder.orderNumber}
                    </h2>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-mono text-xs font-black">
                  DRAFT: {activeOtpOrder.draftNumber}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase text-purple-600">
                    Customer &amp; Fulfilment Details
                  </div>
                  <div className="text-sm font-black text-slate-900">
                    {activeOtpOrder.customerName} ({activeOtpOrder.customerPhone})
                  </div>
                  <div className="text-slate-600">
                    Mode:{' '}
                    <strong>
                      {activeOtpOrder.fulfilmentType === 'DELIVERY' ? 'Home Delivery' : 'Store Pickup'}
                    </strong>
                  </div>
                  <div className="text-slate-600">
                    Destination: <strong>{activeOtpOrder.deliveryAddressText}</strong>
                  </div>
                  <div className="text-slate-600">
                    Source: <strong>{activeOtpOrder.sourceSurface.replace('_', ' ')}</strong> •{' '}
                    Payment: <strong>{activeOtpOrder.paymentMode}</strong>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-2">
                  <div className="text-[10px] font-extrabold uppercase text-purple-600">
                    Reserved Items &amp; Batch Allocation
                  </div>
                  {activeOtpOrder.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between font-bold">
                      <span>
                        {it.medicineName} × {it.quantity}{' '}
                        <span className="font-mono text-purple-700">(Batch {it.batchNumber})</span>
                      </span>
                      <span>₹{(it.sellingPrice * it.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-purple-200 flex justify-between text-sm font-black text-purple-700">
                    <span>Grand Total (incl. GST)</span>
                    <span>₹{activeOtpOrder.grandTotal}</span>
                  </div>
                </div>
              </div>

              {activeOtpOrder.otpVerified ? (
                <div className="p-6 rounded-3xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h3 className="text-base font-black text-emerald-900">
                    OTP Verified! Order Successfully Delivered &amp; Completed
                  </h3>
                  <p className="text-xs font-bold text-emerald-800">
                    Final GST Invoice <strong>{activeOtpOrder.finalInvoiceNumber}</strong> issued, stock deducted, and Sales / Daily Reports updated.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveOtpOrderId(null)}
                    className="px-6 py-2.5 rounded-2xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Back to POS Billing Terminal
                  </button>
                </div>
              ) : (
                <div className="p-6 rounded-3xl bg-[#FAF8FF] border-2 border-purple-200 max-w-md mx-auto text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center mx-auto">
                    <KeyRound className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Enter 4-Digit Customer OTP
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Ask {activeOtpOrder.customerName} for the 4-digit code shown on their Mobile App / Website order screen.
                    </p>
                  </div>

                  <input
                    type="text"
                    maxLength={4}
                    autoFocus
                    inputMode="numeric"
                    value={otpInputs[activeOtpOrder.id] || ''}
                    onChange={e =>
                      setOtpInputs(prev => ({
                        ...prev,
                        [activeOtpOrder.id]: e.target.value.replace(/\D/g, '').slice(0, 4),
                      }))
                    }
                    placeholder="• • • •"
                    className="w-48 mx-auto px-4 py-3 rounded-2xl bg-white border-2 border-purple-300 font-mono text-2xl font-black tracking-[0.4em] text-center focus:outline-none focus:border-purple-600 block"
                  />

                  {otpErrors[activeOtpOrder.id] && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                      {otpErrors[activeOtpOrder.id]}
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveOtpOrderId(null)}
                      className="px-4 py-2.5 rounded-xl bg-white border border-purple-200 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyOrderOtpAndFinalize(activeOtpOrder)}
                      className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-2 shadow-sm cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Verify OTP &amp; Complete Delivery</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* SUB-TAB 1: PHARMACY SOFTWARE DASHBOARD */}
              {posSubTab === 'COUNTER' && (
                <div className="space-y-4">
                  {/* 4 MODERN PROFESSIONAL DASHBOARD CARDS (1 x 4 GRID) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => setCounterBox(prev => (prev === 'BILLING' ? null : 'BILLING'))}
                      className={`p-5 rounded-2xl text-left bg-white border transition cursor-pointer flex flex-col justify-between space-y-4 ${
                        counterBox === 'BILLING'
                          ? 'border-purple-500 ring-2 ring-purple-200 shadow-md'
                          : 'border-slate-200/90 hover:border-purple-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
                          <ShoppingCart className="w-5 h-5 text-purple-600" />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[11px] font-extrabold border border-purple-100">
                          {cart.length} items
                        </span>
                      </div>
                      <div>
                        <div className="text-base font-black text-slate-900">Create Bill</div>
                        <div className="text-xs text-slate-500 font-medium mt-1">
                          Walk-in &amp; Counter Billing
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCounterBox(prev => (prev === 'ORDERS' ? null : 'ORDERS'))}
                      className={`p-5 rounded-2xl text-left bg-white border transition cursor-pointer flex flex-col justify-between space-y-4 ${
                        counterBox === 'ORDERS'
                          ? 'border-blue-500 ring-2 ring-blue-200 shadow-md'
                          : 'border-slate-200/90 hover:border-blue-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                          <KeyRound className="w-5 h-5 text-blue-600" />
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                            pendingOrdersCount > 0
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-blue-50 text-blue-700 border-blue-100'
                          }`}
                        >
                          {pendingOrdersCount} Active
                        </span>
                      </div>
                      <div>
                        <div className="text-base font-black text-slate-900">Confirm Orders</div>
                        <div className="text-xs text-slate-500 font-medium mt-1">
                          App / Web &amp; OTP Pickup
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCounterBox(prev => (prev === 'REQUESTS' ? null : 'REQUESTS'))}
                      className={`p-5 rounded-2xl text-left bg-white border transition cursor-pointer flex flex-col justify-between space-y-4 ${
                        counterBox === 'REQUESTS'
                          ? 'border-emerald-500 ring-2 ring-emerald-200 shadow-md'
                          : 'border-slate-200/90 hover:border-emerald-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                          <Radio className="w-5 h-5 text-emerald-600" />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-extrabold border border-emerald-100">
                          {pendingHitlCount + branchCustomerOrders.filter(o => o.status === 'PENDING_CONFIRMATION').length} Pending
                        </span>
                      </div>
                      <div>
                        <div className="text-base font-black text-slate-900">Request Orders</div>
                        <div className="text-xs text-slate-500 font-medium mt-1">
                          Staff HITL Verification
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCounterBox(prev => (prev === 'TODAY_COUNTER' ? null : 'TODAY_COUNTER'))}
                      className={`p-5 rounded-2xl text-left bg-white border transition cursor-pointer flex flex-col justify-between space-y-4 ${
                        counterBox === 'TODAY_COUNTER'
                          ? 'border-amber-500 ring-2 ring-amber-200 shadow-md'
                          : 'border-slate-200/90 hover:border-amber-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                          <Receipt className="w-5 h-5 text-amber-600" />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-extrabold border border-amber-100">
                          {todayBillsCount} Bills
                        </span>
                      </div>
                      <div>
                        <div className="text-base font-black text-slate-900">Today&apos;s Counter</div>
                        <div className="text-xs text-slate-500 font-medium mt-1">
                          All Today&apos;s Bills
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* ACTIVE BOX 2: ORDERS & RESERVATIONS (NO SCROLL NEEDED) */}
                  {counterBox === 'ORDERS' && renderOrdersCard()}

                  {/* ACTIVE BOX 3: MEDICINE REQUESTS HITL (NO SCROLL NEEDED) */}
                  {counterBox === 'REQUESTS' && (
                    <div className="bg-white border border-purple-200/80 rounded-2xl p-5 space-y-3 shadow-2xs">
                      <div className="border-b border-purple-100 pb-2.5 flex items-center justify-between">
                        <div>
                          <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                            <Radio className="w-4 h-4 text-purple-600" />
                            <span>Medicine Requests (HITL Staff Stock Verification)</span>
                          </h2>
                          <p className="text-[11px] text-slate-500">
                            Verify physical shelf stock and approve or decline incoming patient requests
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black">
                          {pendingHitlCount + branchCustomerOrders.filter(o => o.status === 'PENDING_CONFIRMATION').length} Pending
                        </span>
                      </div>
                      {evaluatedRequests.length === 0 && branchCustomerOrders.filter(o => o.status === 'PENDING_CONFIRMATION').length === 0 ? (
                        <div className="p-6 rounded-2xl bg-[#FAF8FF] text-center text-xs font-semibold text-slate-500">
                          No medicine requests right now.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {branchCustomerOrders
                            .filter(o => o.status === 'PENDING_CONFIRMATION')
                            .map(ord => (
                              <div key={`hitl_ord_${ord.id}`} className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 space-y-2 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono font-black text-purple-700">
                                    {ord.orderNumber} • {ord.customerName}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-extrabold">
                                    PENDING CONFIRMATION
                                  </span>
                                </div>
                                <div className="text-[11px] font-bold text-slate-800">
                                  {ord.items.map(it => `${it.medicineName} (Qty ${it.quantity})`).join(', ')}
                                </div>
                                <div className="flex items-center justify-end gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = rejectAndReplanCustomerOrderInSaasDb(ord.id, 'Out of stock at counter');
                                      if (res.replannedTo) {
                                        onShowToast(`Rejected ${ord.orderNumber} — replanned & sent to ${res.replannedTo}!`);
                                      } else {
                                        onShowToast(`Rejected ${ord.orderNumber}.`);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold cursor-pointer"
                                  >
                                    Reject &amp; Replan
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      confirmCustomerOrderInSaasDb(ord.id);
                                      onShowToast(`Approved ${ord.orderNumber}! Moved to Customer Orders.`);
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-extrabold cursor-pointer"
                                  >
                                    Approve Order
                                  </button>
                                </div>
                              </div>
                            ))}
                          {evaluatedRequests.map(({ req, evalData }) => {
                            const customEdits = hitlQtyEdits[req.id] || {};
                            const linesWithEdits: RequestEvaluatedLine[] = evalData.items.map(line => ({
                              ...line,
                              approvedQty:
                                customEdits[line.productId] !== undefined
                                  ? customEdits[line.productId]
                                  : line.approvedQty,
                            }));
                            return (
                              <div key={`term_${req.id}`} className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-2 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono font-black text-purple-700">
                                    {req.id} • {req.patientAlias}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-extrabold">
                                    {evalData.status}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-700">
                                  {linesWithEdits.map(l => `${l.brandName} (Req ${l.requestedQty} / Stock ${l.availableQty})`).join(', ')}
                                </div>
                                {evalData.status === 'PENDING_HITL' && (
                                  <div className="flex justify-end gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => declineCustomerRequestHitl(req.id, branchId)}
                                      className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-bold cursor-pointer"
                                    >
                                      Decline
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        approveCustomerRequestHitl(req.id, branchId, linesWithEdits);
                                        onShowToast(`Approved ${req.id}!`);
                                      }}
                                      className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold cursor-pointer"
                                    >
                                      Approve Stock
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ACTIVE BOX 4: TODAY'S COUNTER (ALL TODAY'S BILLS) */}
                  {counterBox === 'TODAY_COUNTER' && (
                    <div className="bg-white border border-purple-200/80 rounded-2xl p-5 space-y-3 shadow-2xs">
                      <div className="border-b border-purple-100 pb-2.5 flex items-center justify-between">
                        <div>
                          <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                            <Receipt className="w-4 h-4 text-amber-600" />
                            <span>Today&apos;s Counter - All Bills Generated Today</span>
                          </h2>
                          <p className="text-[11px] text-slate-500">
                            Live counter log of all invoices generated today across walk-in and MedNivo orders
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                          {todayBillsCount} Bills Today
                        </span>
                      </div>
                      {filteredInvoices.length === 0 ? (
                        <div className="p-6 rounded-2xl bg-[#FAF8FF] text-center text-xs font-semibold text-slate-500">
                          No bills generated today yet. Create a bill from Create Bill to see it here.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-purple-50">
                                <th className="py-2 pr-3">Invoice No</th>
                                <th className="py-2 px-3">Time</th>
                                <th className="py-2 px-3">Customer</th>
                                <th className="py-2 px-3">Payment</th>
                                <th className="py-2 px-3">Amount</th>
                                <th className="py-2 pl-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-purple-50">
                              {filteredInvoices.map(inv => (
                                <tr key={`today_cnt_${inv.id}`} className="hover:bg-purple-50/40">
                                  <td className="py-2.5 pr-3 font-mono font-black text-purple-700">
                                    {inv.invoiceNumber.replace(/^MN-/, '')}
                                  </td>
                                  <td className="py-2.5 px-3 text-slate-600">{inv.date}</td>
                                  <td className="py-2.5 px-3 font-bold text-slate-900">{inv.customerName}</td>
                                  <td className="py-2.5 px-3 text-slate-600">{inv.paymentMode}</td>
                                  <td className="py-2.5 px-3 font-black text-slate-900">₹{inv.grandTotal}</td>
                                  <td className="py-2.5 pl-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => handlePrintInvoice(inv)}
                                      className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-extrabold text-[11px] cursor-pointer"
                                    >
                                      View / Print
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ACTIVE BOX 1: MODERN WHITE-LABEL POS BILLING DESK */}
                  {counterBox === 'BILLING' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    {/* Left 7 Cols: Customer Details + Medicine Search & Cart */}
                    <div className="lg:col-span-7 flex flex-col gap-4">
                      {/* 1. Customer Details Card */}
                      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <h2 className="text-sm font-black text-slate-900">Customer Details</h2>
                            <p className="text-[11px] text-slate-500">Enter patient information for the pharmacy invoice</p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[10px] font-extrabold border border-purple-100">
                            {pharmacyProfile?.pharmacyName || 'Counter Bill'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-5">
                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                              Customer Name
                            </label>
                            <input
                              type="text"
                              value={manualCustomerName}
                              onChange={e => setManualCustomerName(e.target.value)}
                              placeholder="e.g. Rajesh Patel"
                              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-purple-500 transition"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                              Mobile Number
                            </label>
                            <input
                              type="tel"
                              value={manualCustomerPhone}
                              onChange={e => setManualCustomerPhone(e.target.value)}
                              placeholder="e.g. 9876543210"
                              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-purple-500 transition"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                              Age
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={120}
                              value={manualCustomerAge}
                              onChange={e => setManualCustomerAge(e.target.value)}
                              placeholder="Years"
                              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-purple-500 transition"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 2. Medicine Search & Selected Items */}
                      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex-1 flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h2 className="text-sm font-black text-slate-900">Medicine Search</h2>
                            <p className="text-[11px] text-slate-500">Search stocked medicines by name, salt, or barcode</p>
                          </div>
                          {cart.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setCart([])}
                              className="text-[11px] font-extrabold text-rose-600 hover:underline cursor-pointer"
                            >
                              Clear ({cart.length})
                            </button>
                          )}
                        </div>

                        <div className="relative">
                          <Search className="w-4 h-4 text-purple-600 absolute left-3.5 top-2.5" />
                          <input
                            type="text"
                            value={posSearch}
                            onChange={e => setPosSearch(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' && posSearch.trim() && posMatches[0]) {
                                e.preventDefault();
                                addMedicineToCart(posMatches[0]);
                                setPosSearch('');
                              }
                            }}
                            placeholder="Search medicine name or scan barcode..."
                            className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-purple-500 transition"
                          />
                        </div>

                        {posSearch.trim().length > 0 && (
                          <div className="border border-purple-200 rounded-xl overflow-hidden max-h-44 overflow-y-auto bg-white">
                            {posMatches.length === 0 ? (
                              <div className="p-3 text-xs text-slate-500 font-semibold text-center bg-slate-50">
                                No stocked medicine matched &ldquo;{posSearch}&rdquo;.
                              </div>
                            ) : (
                              <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 border-b border-slate-200">
                                  <tr>
                                    <th className="py-2 px-3">Medicine</th>
                                    <th className="py-2 px-2">Batch</th>
                                    <th className="py-2 px-2">Stock</th>
                                    <th className="py-2 px-3 text-right">Add</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {posMatches.map(m => {
                                    const medBatches = batches.filter(b => b.medicineId === m.id);
                                    const freeStock = medBatches.reduce(
                                      (s, b) => s + Math.max(0, b.quantity - b.reservedQty),
                                      0
                                    );
                                    const topBatch = medBatches[0];
                                    const stripTabs = parsePackCount(m.packSize);
                                    const unitPrice = Math.max(1, Number((m.sellingPrice / stripTabs).toFixed(2)));
                                    return (
                                      <tr key={m.id} className="hover:bg-purple-50/40">
                                        <td className="py-2 px-3">
                                          <div className="font-extrabold text-slate-900">{m.brandName}</div>
                                          <div className="text-[10px] text-slate-500">
                                            {m.genericComposition} • {stripTabs} units/strip
                                          </div>
                                        </td>
                                        <td className="py-2 px-2 font-mono text-[11px] text-slate-600">
                                          {topBatch?.batchNumber || '-'}
                                        </td>
                                        <td className={`py-2 px-2 font-bold ${freeStock > 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                          {freeStock > 0 ? `${freeStock} strips` : '0'}
                                        </td>
                                        <td className="py-2 px-3 text-right">
                                          {freeStock > 0 ? (
                                            <div className="inline-flex items-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  addMedicineToCart(m, 'STRIP');
                                                  setPosSearch('');
                                                }}
                                                className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                                              >
                                                + Strip (₹{m.sellingPrice})
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  addMedicineToCart(m, 'LOOSE');
                                                  setPosSearch('');
                                                }}
                                                className="px-2.5 py-1 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-200 text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                                              >
                                                + Unit (₹{unitPrice})
                                              </button>
                                            </div>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                onQuickRestock?.(m.id, 10);
                                                addMedicineToCart(m, 'STRIP', 10);
                                                setPosSearch('');
                                              }}
                                              className="px-2.5 py-1 rounded-lg bg-purple-500 hover:bg-purple-600 text-white text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                                            >
                                              +10 Stock &amp; Add
                                            </button>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            )}
                          </div>
                        )}

                        {cart.length === 0 ? (
                          <div className="flex-1 min-h-[110px] p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center text-center text-xs font-semibold text-slate-400">
                            Search and add medicines above to build the customer bill
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                            {cart.map(item => {
                              const mode = item.purchaseMode || 'STRIP';
                              const stripTabs = item.tabletsPerStrip || 10;
                              const baseStripPrice = item.stripPrice || item.sellingPrice;
                              return (
                              <div
                                key={`${item.medicineId}_${item.batchId}_${mode}`}
                                className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-2"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-black text-slate-900 truncate">
                                      {item.medicineName}
                                    </span>
                                    <div className="inline-flex rounded-lg bg-white border border-purple-200 p-0.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCart(prev =>
                                            prev.map(c =>
                                              c.medicineId === item.medicineId && (c.purchaseMode || 'STRIP') === mode
                                                ? {
                                                    ...c,
                                                    purchaseMode: 'STRIP',
                                                    sellingPrice: baseStripPrice,
                                                  }
                                                : c
                                            )
                                          )
                                        }
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer ${
                                          mode === 'STRIP'
                                            ? 'bg-purple-600 text-white'
                                            : 'text-slate-600 hover:text-purple-700'
                                        }`}
                                      >
                                        Entire Strip
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const unitP = Math.max(1, Number((baseStripPrice / stripTabs).toFixed(2)));
                                          setCart(prev =>
                                            prev.map(c =>
                                              c.medicineId === item.medicineId && (c.purchaseMode || 'STRIP') === mode
                                                ? {
                                                    ...c,
                                                    purchaseMode: 'LOOSE',
                                                    sellingPrice: unitP,
                                                  }
                                                : c
                                            )
                                          );
                                        }}
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer ${
                                          mode === 'LOOSE'
                                            ? 'bg-purple-600 text-white'
                                            : 'text-slate-600 hover:text-purple-700'
                                        }`}
                                      >
                                        Particular ({stripTabs}/strip)
                                      </button>
                                    </div>
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    Batch <span className="font-mono font-bold text-slate-700">{item.batchNumber}</span> • ₹{item.sellingPrice} × {item.quantity} {mode === 'LOOSE' ? 'units' : 'strips'} = <strong className="text-slate-900">₹{(item.sellingPrice * item.quantity).toFixed(2)}</strong>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCart(prev =>
                                        prev.map(c =>
                                          c.medicineId === item.medicineId && (c.purchaseMode || 'STRIP') === mode
                                            ? { ...c, quantity: Math.max(1, c.quantity - 1) }
                                            : c
                                        )
                                      )
                                    }
                                    className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="text-xs font-black w-5 text-center">{item.quantity}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCart(prev =>
                                        prev.map(c =>
                                          c.medicineId === item.medicineId && (c.purchaseMode || 'STRIP') === mode
                                            ? { ...c, quantity: Math.min(c.availableQty, c.quantity + 1) }
                                            : c
                                        )
                                      )
                                    }
                                    className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCart(prev =>
                                        prev.filter(
                                          c => !(c.medicineId === item.medicineId && (c.purchaseMode || 'STRIP') === mode)
                                        )
                                      )
                                    }
                                    className="p-1 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right 5 Cols: Payment Options & White-Label Generate Bill */}
                    <div className="lg:col-span-5">
                      <div className="bg-slate-900 text-white rounded-2xl p-5 h-full flex flex-col justify-between gap-5 shadow-lg border border-purple-500/20">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <div>
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                                {pharmacyProfile?.pharmacyName || 'Pharmacy Counter'}
                              </div>
                              <h3 className="text-base font-black text-white">Payment &amp; Bill Summary</h3>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-400/30 text-purple-200 text-[10px] font-bold">
                              {cart.length} {cart.length === 1 ? 'item' : 'items'}
                            </span>
                          </div>

                          <div>
                            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-purple-200/80 mb-2">
                              Select Payment Option
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                              {(
                                [
                                  { label: 'Online', sub: 'UPI / QR', value: 'UPI', icon: Smartphone },
                                  { label: 'Cash', sub: 'Counter Cash', value: 'CASH', icon: Banknote },
                                  { label: 'Card', sub: 'Debit / Credit', value: 'CARD', icon: CreditCard },
                                  { label: 'Other', sub: 'Split / Wallet', value: 'SPLIT', icon: Receipt },
                                ] as const
                              ).map(opt => {
                                const Icon = opt.icon;
                                const active = paymentMode === opt.value;
                                return (
                                  <button
                                    key={opt.label}
                                    type="button"
                                    onClick={() => setPaymentMode(opt.value)}
                                    className={`p-3 rounded-xl text-left border transition cursor-pointer flex items-center space-x-2.5 ${
                                      active
                                        ? 'bg-purple-500 border-purple-300 text-white shadow-md'
                                        : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-purple-400/50'
                                    }`}
                                  >
                                    <div
                                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                        active ? 'bg-white/20 text-white' : 'bg-slate-900 text-purple-300'
                                      }`}
                                    >
                                      <Icon className="w-4 h-4" />
                                    </div>
                                    <div>
                                      <div className="text-xs font-black leading-tight">{opt.label}</div>
                                      <div className={`text-[10px] ${active ? 'text-purple-100' : 'text-slate-400'}`}>
                                        {opt.sub}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="p-4 rounded-xl bg-slate-800/70 border border-purple-500/20 space-y-2 text-xs">
                            <div className="flex justify-between text-slate-300">
                              <span>Subtotal</span>
                              <span className="font-bold">₹{billTotals.subtotal}</span>
                            </div>
                            <div className="flex justify-between text-slate-300">
                              <span>GST (12%)</span>
                              <span className="font-bold">₹{billTotals.gstTotal}</span>
                            </div>
                            <div className="flex justify-between items-baseline pt-2 border-t border-slate-700">
                              <span className="text-sm font-black text-white">Total Payable</span>
                              <span className="text-2xl font-black text-purple-300">
                                ₹{billTotals.grandTotal}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCheckoutAndPrint(true)}
                            className="w-full py-3.5 rounded-xl bg-purple-400 hover:bg-purple-300 text-slate-950 text-sm font-black flex items-center justify-center space-x-2 shadow-lg cursor-pointer transition"
                          >
                            <Printer className="w-4 h-4" />
                            <span>Generate Bill</span>
                          </button>

                          {activeInvoicePreview && (
                            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                              <span className="truncate">
                                Last: <strong className="text-white">{activeInvoicePreview.invoiceNumber}</strong> (₹{activeInvoicePreview.grandTotal})
                              </span>
                              <button
                                type="button"
                                onClick={() => handlePrintProfessionalBillPdf(activeInvoicePreview)}
                                className="text-purple-300 hover:text-purple-200 font-bold underline cursor-pointer shrink-0"
                              >
                                Print Last
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  )}
            </div>
          )}

        {/* SUB-TAB: MEDICINE CATEGORIES */}
        {posSubTab === 'CATEGORIES' && (
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-purple-50 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900">Medicine Categories</h2>
                <p className="text-[11px] text-slate-500">
                  Live categories synced with your pharmacy inventory
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPosSubTab('LIVE_CATALOG')}
                className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-extrabold cursor-pointer"
              >
                Open Medicine Inventory
              </button>
            </div>
            {medicines.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#FAF8FF] text-center text-xs font-semibold text-slate-500">
                No medicines in inventory yet. Add stock in Owner Admin or Medicine Inventory to auto-populate categories.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Array.from(
                  medicines.reduce((acc, m) => {
                    const cat = m.categoryName || 'General';
                    const medAvail = batches
                      .filter(b => b.medicineId === m.id)
                      .reduce((s, b) => s + Math.max(0, b.quantity - b.reservedQty), 0);
                    const existing = acc.get(cat) || { count: 0, stock: 0 };
                    acc.set(cat, { count: existing.count + 1, stock: existing.stock + medAvail });
                    return acc;
                  }, new Map<string, { count: number; stock: number }>())
                ).map(([cat, stats]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setLiveStockFilter('ALL');
                      setPosSubTab('LIVE_CATALOG');
                    }}
                    className="p-4 rounded-2xl bg-[#FAF8FF] hover:bg-purple-50 border border-purple-200/80 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-slate-900">{cat}</span>
                      <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black">
                        {stats.count} SKUs
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 mt-1">
                      Total Units in Stock: {stats.stock}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 2: TODAY'S BILLS & INVOICE SEARCH */}
        {posSubTab === 'TODAY_BILLS' && (
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-50 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900">
                  Today&apos;s Bill History &amp; Invoice Search
                </h2>
                <p className="text-[11px] text-slate-500">
                  Search any bill by invoice number or purchaser and view/print individual pharmacy PDF invoices
                </p>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-purple-600 absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={invoiceSearchQuery}
                  onChange={e => setInvoiceSearchQuery(e.target.value)}
                  placeholder="Search by Invoice No (e.g. 4901) or Customer..."
                  className="w-full pl-10 pr-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-purple-50">
                    <th className="py-2 pr-3">Invoice Number</th>
                    <th className="py-2 px-3">Date &amp; Time</th>
                    <th className="py-2 px-3">Purchaser</th>
                    <th className="py-2 px-3">Payment</th>
                    <th className="py-2 px-3">Amount</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 pl-3 text-right">PDF / Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-50">
                  {filteredInvoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-purple-50/40">
                      <td className="py-3 pr-3 font-mono font-black text-purple-700">
                        {inv.invoiceNumber.replace(/^MN-/, '')}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{inv.date}</td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{inv.customerName}</div>
                        <div className="text-[10px] text-slate-400">{inv.customerPhone}</div>
                      </td>
                      <td className="py-3 px-3 font-bold">{inv.paymentMode}</td>
                      <td className="py-3 px-3 font-black text-slate-900">₹{inv.grandTotal}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            inv.status === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handlePrintProfessionalBillPdf(inv)}
                          className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-extrabold inline-flex items-center space-x-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>View PDF</span>
                        </button>
                        {inv.status === 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={() => onCancelInvoice(inv.id)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SUB-TAB 2C: LIVE STORE CATALOG (OWNER-ADDED PRODUCTS SYNCED ON MOBILE APP & WEBSITE) */}
        {posSubTab === 'LIVE_CATALOG' && (
          <div className="space-y-5">
            {/* Total Inventory Breakdown KPIs (Category & Medicine Wise) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-3xl bg-white border border-purple-100 shadow-2xs">
                <span className="text-[10px] font-extrabold uppercase text-slate-400">
                  Live on Mobile App &amp; Website
                </span>
                <div className="text-2xl font-black text-purple-700 mt-0.5">
                  {liveAppWebProducts.length}
                </div>
                <span className="text-[11px] font-bold text-emerald-600">
                  Owner-added in-stock SKUs
                </span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-purple-100 shadow-2xs">
                <span className="text-[10px] font-extrabold uppercase text-slate-400">
                  Medicine SKUs Wise
                </span>
                <div className="text-2xl font-black text-slate-900 mt-0.5">{liveMedicineCount}</div>
                <span className="text-[11px] font-bold text-slate-500">
                  Tablets, Capsules, Syrups, Rx
                </span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-purple-100 shadow-2xs">
                <span className="text-[10px] font-extrabold uppercase text-slate-400">
                  Category Products Wise
                </span>
                <div className="text-2xl font-black text-slate-900 mt-0.5">
                  {liveCategoryProductCount}
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  Healthcare, Nutrition, Devices
                </span>
              </div>
              <div className="p-4 rounded-3xl bg-white border border-purple-100 shadow-2xs">
                <span className="text-[10px] font-extrabold uppercase text-slate-400">
                  Total Available Units
                </span>
                <div className="text-2xl font-black text-emerald-700 mt-0.5">
                  {totalBranchUnits.toLocaleString('en-IN')}
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  Live across {liveCatalogCategories.length} categories
                </span>
              </div>
            </div>

            <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-purple-50 pb-3">
                <div>
                  <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                    <Store className="w-4 h-4 text-purple-600" />
                    <span>Owner-Added Products Showing on Mobile App &amp; Website</span>
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Only products added &amp; stocked by your Owner Admin appear here and in customer Mobile App &amp; Website.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex items-center bg-[#FAF8FF] border border-purple-200 rounded-xl px-2.5 py-1.5">
                    <Search className="w-3.5 h-3.5 text-purple-500 mr-1.5 shrink-0" />
                    <input
                      type="text"
                      value={liveCatalogSearch}
                      onChange={e => setLiveCatalogSearch(e.target.value)}
                      placeholder="Search product or category..."
                      className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none w-44"
                    />
                  </div>
                  <div className="p-1 rounded-xl bg-[#FAF8FF] border border-purple-100 flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => setLiveCatalogViewMode('INVENTORY')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${
                        liveCatalogViewMode === 'INVENTORY'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Inventory &amp; Category Wise
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveCatalogViewMode('ECOMMERCE')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${
                        liveCatalogViewMode === 'ECOMMERCE'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      E-Commerce Store View
                    </button>
                  </div>
                </div>
              </div>

              {/* Category, Medicine & Live Stock Filter Chips */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {['ALL', 'MEDICINES_ONLY', 'CATEGORY_PRODUCTS_ONLY', ...liveCatalogCategories].map(
                    catKey => (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setLiveCatalogCat(catKey)}
                        className={`px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer transition ${
                          liveCatalogCat === catKey
                            ? 'bg-purple-600 text-white'
                            : 'bg-[#FAF8FF] border border-purple-200 text-slate-700 hover:bg-purple-50'
                        }`}
                      >
                        {catKey === 'ALL'
                          ? `All (${medicines.length})`
                          : catKey === 'MEDICINES_ONLY'
                            ? `Medicines (${liveMedicineCount})`
                            : catKey === 'CATEGORY_PRODUCTS_ONLY'
                              ? `Category Products (${liveCategoryProductCount})`
                              : catKey}
                      </button>
                    )
                  )}
                </div>
                <div className="flex items-center space-x-1 bg-[#FAF8FF] border border-purple-200 rounded-xl p-0.5">
                  {(
                    [
                      { id: 'ALL', label: 'All Stock' },
                      { id: 'IN_STOCK', label: 'In Stock' },
                      { id: 'LOW_OUT', label: `Low / Out (${lowStockCount})` },
                    ] as const
                  ).map(sf => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => setLiveStockFilter(sf.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                        liveStockFilter === sf.id
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-600 hover:text-purple-700'
                      }`}
                    >
                      {sf.label}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const q = liveCatalogSearch.trim().toLowerCase();
                const matchedMeds = medicines.filter(m => {
                  const mAvail = batches
                    .filter(b => b.medicineId === m.id)
                    .reduce((s, b) => s + Math.max(0, b.quantity - b.reservedQty), 0);
                  if (liveStockFilter === 'IN_STOCK' && mAvail <= 0) return false;
                  if (liveStockFilter === 'LOW_OUT' && mAvail > m.minStockLevel) return false;
                  if (liveCatalogCat === 'MEDICINES_ONLY' && !MEDICINE_CATEGORIES.has(m.categoryName)) {
                    return false;
                  }
                  if (
                    liveCatalogCat === 'CATEGORY_PRODUCTS_ONLY' &&
                    MEDICINE_CATEGORIES.has(m.categoryName)
                  ) {
                    return false;
                  }
                  if (
                    liveCatalogCat !== 'ALL' &&
                    liveCatalogCat !== 'MEDICINES_ONLY' &&
                    liveCatalogCat !== 'CATEGORY_PRODUCTS_ONLY' &&
                    m.categoryName !== liveCatalogCat
                  ) {
                    return false;
                  }
                  if (!q) return true;
                  return (
                    m.brandName.toLowerCase().includes(q) ||
                    m.genericComposition.toLowerCase().includes(q) ||
                    m.categoryName.toLowerCase().includes(q) ||
                    m.manufacturer.toLowerCase().includes(q)
                  );
                });

                if (matchedMeds.length === 0) {
                  return (
                    <div className="p-8 rounded-2xl bg-[#FAF8FF] text-center space-y-1.5">
                      <Package className="w-8 h-8 text-purple-400 mx-auto" />
                      <div className="text-sm font-black text-slate-700">
                        No matching products found
                      </div>
                      <p className="text-xs text-slate-500">
                        Adjust your stock/category filter, or add products from Owner Admin &rarr; Medicine &amp; Category Catalogue.
                      </p>
                    </div>
                  );
                }

                if (liveCatalogViewMode === 'ECOMMERCE') {
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                      {matchedMeds.map(med => {
                        const batch = batches.find(b => b.medicineId === med.id);
                        const avail = Math.max(0, (batch?.quantity ?? 0) - (batch?.reservedQty ?? 0));
                        const discPct =
                          med.mrp > med.sellingPrice
                            ? Math.round(((med.mrp - med.sellingPrice) / med.mrp) * 100)
                            : 0;
                        return (
                          <div
                            key={med.id}
                            className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-200 hover:border-purple-500 flex flex-col justify-between space-y-2 transition"
                          >
                            <div className="space-y-2">
                              <div className="relative aspect-square rounded-xl bg-white border border-purple-100 overflow-hidden flex items-center justify-center">
                                <img
                                  src={
                                    med.imageUrl ||
                                    'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80'
                                  }
                                  alt={med.brandName}
                                  className="w-full h-full object-cover"
                                />
                                {discPct > 0 && (
                                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[9px] font-black text-emerald-700">
                                    {discPct}% OFF
                                  </span>
                                )}
                                {med.rxRequired && (
                                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-[9px] font-black text-rose-600">
                                    Rx
                                  </span>
                                )}
                              </div>
                              <div>
                                <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-extrabold">
                                  {med.categoryName}
                                </span>
                                <h4 className="text-xs font-black text-slate-900 line-clamp-2 mt-1">
                                  {med.brandName}
                                </h4>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {med.packSize} • Stock: {avail}
                                </p>
                              </div>
                            </div>
                            <div className="space-y-1.5 pt-1">
                              <div className="flex items-center space-x-1.5 text-xs font-black">
                                <span className="text-purple-700">₹{med.sellingPrice}</span>
                                <span className="text-[10px] text-slate-400 line-through">
                                  ₹{med.mrp}
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={avail <= 0}
                                onClick={() => {
                                  addMedicineToCart(med);
                                  setPosSubTab('COUNTER');
                                }}
                                className="w-full py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white text-[11px] font-extrabold cursor-pointer"
                              >
                                {avail > 0 ? '+ Add to POS Bill' : 'Out of Stock'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                }

                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-[10px] uppercase text-slate-400 border-b border-purple-50">
                          <th className="py-2 pr-3">Product / Medicine</th>
                          <th className="py-2 px-3">Type &amp; Category</th>
                          <th className="py-2 px-3">Batch &amp; Rack</th>
                          <th className="py-2 px-3">Available Stock</th>
                          <th className="py-2 px-3">MRP / Selling</th>
                          <th className="py-2 px-3">App &amp; Web Status</th>
                          <th className="py-2 pl-3 text-right">POS Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-50">
                        {matchedMeds.map(med => {
                          const batch = batches.find(b => b.medicineId === med.id);
                          const avail = Math.max(0, (batch?.quantity ?? 0) - (batch?.reservedQty ?? 0));
                          const isMed = MEDICINE_CATEGORIES.has(med.categoryName);
                          return (
                            <tr
                              key={med.id}
                              className={
                                avail <= 0
                                  ? 'bg-yellow-50/90 hover:bg-yellow-100/70'
                                  : 'hover:bg-purple-50/40'
                              }
                            >
                              <td className="py-2.5 pr-3">
                                <div className="font-black text-slate-900">{med.brandName}</div>
                                <div className="text-[10px] text-slate-500">
                                  {med.genericComposition} ({med.strength})
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                    isMed
                                      ? 'bg-purple-100 text-purple-700'
                                      : 'bg-cyan-100 text-cyan-800'
                                  }`}
                                >
                                  {isMed ? 'Medicine' : 'Category Product'} • {med.categoryName}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[11px]">
                                {batch?.batchNumber || 'MN-01'} ({batch?.rack || 'A-01'})
                              </td>
                              <td className="py-2.5 px-3 font-black">
                                <span className={avail > 0 ? 'text-emerald-700' : 'text-rose-600'}>
                                  {avail} units
                                </span>
                                {(batch?.reservedQty ?? 0) > 0 && (
                                  <span className="ml-1 text-[10px] text-amber-700">
                                    ({batch?.reservedQty} res)
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 font-bold">
                                ₹{med.mrp} / <span className="text-purple-700">₹{med.sellingPrice}</span>
                              </td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                    avail > 0
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {avail > 0 ? 'Live on App & Web' : 'Hidden (0 Stock)'}
                                </span>
                              </td>
                              <td className="py-2.5 pl-3 text-right">
                                <button
                                  type="button"
                                  disabled={avail <= 0}
                                  onClick={() => {
                                    addMedicineToCart(med);
                                    setPosSubTab('COUNTER');
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white text-[11px] font-extrabold cursor-pointer"
                                >
                                  + Add to Bill
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {posSubTab === 'RETURNS' && renderReturnsSection()}
        {posSubTab === 'SUPPORT' && renderCustomersSection()}

            </>
          )}

          {/* White-Label Pharmacy Invoice Modal (Zero MedNivo branding) */}
          {generatedBillModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h3 className="text-lg font-black text-slate-900">
                      {pharmacyProfile?.pharmacyName || 'Pharmacy Store'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {pharmacyProfile?.gpsLocation || ''}
                      {pharmacyProfile?.ownerContact ? ` • Ph: ${pharmacyProfile.ownerContact}` : ''}
                    </p>
                    {pharmacyProfile?.gstin && (
                      <p className="text-[10px] font-bold text-slate-600 mt-0.5">
                        GSTIN: {pharmacyProfile.gstin}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-black uppercase">
                      Tax Invoice
                    </span>
                    <div className="text-xs font-mono font-black text-slate-900 mt-1.5">
                      {generatedBillModal.invoice.invoiceNumber}
                    </div>
                    <div className="text-[10px] text-slate-600 font-semibold mt-0.5">
                      Date: {generatedBillModal.invoice.date.split(' • ')[0]}
                    </div>
                    {generatedBillModal.invoice.date.split(' • ')[1] && (
                      <div className="text-[10px] text-slate-500 font-mono">
                        Time: {generatedBillModal.invoice.date.split(' • ')[1]}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500">Customer:</span>{' '}
                    <strong className="text-slate-900">{generatedBillModal.invoice.customerName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Mobile:</span>{' '}
                    <strong className="text-slate-900">{generatedBillModal.invoice.customerPhone}</strong>
                  </div>
                  {generatedBillModal.customerAge && (
                    <div>
                      <span className="text-slate-500">Age:</span>{' '}
                      <strong className="text-slate-900">{generatedBillModal.customerAge} yrs</strong>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-500">Payment:</span>{' '}
                    <strong className="text-emerald-700">
                      {generatedBillModal.invoice.paymentMode === 'UPI'
                        ? 'Online'
                        : generatedBillModal.invoice.paymentMode === 'CASH'
                          ? 'Cash'
                          : generatedBillModal.invoice.paymentMode === 'CARD'
                            ? 'Card'
                            : 'Other'}
                    </strong>
                  </div>
                </div>

                <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Medicine</th>
                        <th className="py-2 px-2 text-center">Qty</th>
                        <th className="py-2 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {generatedBillModal.invoice.items.map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3">
                            <div className="font-bold text-slate-900">{it.medicineName}</div>
                            <div className="text-[10px] text-slate-500">Batch: {it.batchNumber}</div>
                          </td>
                          <td className="py-2 px-2 text-center font-bold">{it.quantity}</td>
                          <td className="py-2 px-3 text-right font-black text-slate-900">
                            ₹{(it.sellingPrice * it.quantity).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between text-sm font-black text-slate-900 pt-1">
                  <span>Grand Total (incl. GST)</span>
                  <span className="text-lg text-purple-700">
                    ₹{generatedBillModal.invoice.grandTotal.toFixed(2)}
                  </span>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      handlePrintProfessionalBillPdf(
                        generatedBillModal.invoice,
                        generatedBillModal.customerAge
                      )
                    }
                    className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print / Save PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedBillModal(null);
                      setPosSubTab('TODAY_BILLS');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    View in Bills
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGeneratedBillModal(null);
                      setCounterBox('TODAY_COUNTER');
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-extrabold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 2: SALES & RETURN MANAGEMENT ----------------
  if (activeView === 'returns') {
    return renderReturnsSection();
  }

  // ---------------- VIEW 3: CUSTOMER MANAGEMENT ----------------
  return renderCustomersSection();
};
