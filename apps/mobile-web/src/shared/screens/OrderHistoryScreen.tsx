import React, { useState, useEffect } from 'react';
import {
  Receipt,
  ArrowLeft,
  Store,
  Download,
  RotateCcw,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  Clock,
  ShoppingBag,
  Heart,
  ShoppingCart,
} from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { OrderHistoryItem } from '@mednivo/types';
import { supportService } from '../../../../api/src/support.service';
import {
  MobileHistoryScreen,
  MobileMedicineRequest,
} from '../../surfaces/patient-mobile/screens/MobileHistoryScreen';
import {
  WishlistView,
  CartView,
  CartItemEntry,
} from '../../surfaces/patient-mobile/screens/WishlistAndCartViews';
import { WellnessProduct } from '../../data/wellnessCatalog';
import { CustomerOrderRecord, resolveCoordinatesFromLocation, useMedNivoSaasDb } from '../../services/mednivoSaasDb';
import { LiveTrackingMapTimeline } from '../../components/orders/LiveTrackingMapTimeline';

interface OrderHistoryScreenProps {
  onBack: () => void;
  isDesktopSurface?: boolean;
  onReReserve?: (medicineName: string) => void;
  requests?: MobileMedicineRequest[];
  onCreateNewRequest?: () => void;
  initialTab?: 'orders' | 'history' | 'wishlist' | 'cart';
  langCode?: string;
  wishlistIds?: string[];
  cartItems?: CartItemEntry[];
  fulfillmentMode?: 'delivery' | 'pickup';
  onChangeFulfillmentMode?: (mode: 'delivery' | 'pickup') => void;
  onToggleWishlist?: (product: WellnessProduct) => void;
  onAddToCart?: (product: WellnessProduct, quantity?: number, purchaseMode?: 'pack' | 'unit') => void;
  onBuyNow?: (product: WellnessProduct, quantity?: number, purchaseMode?: 'pack' | 'unit') => void;
  onUpdateCartQuantity?: (productId: string, delta: number) => void;
  onChangePurchaseMode?: (productId: string, mode: 'pack' | 'unit') => void;
  onRemoveCartItem?: (productId: string) => void;
  onProceedToCheckout?: () => void;
  t: TranslationKeys;
}

export const OrderHistoryScreen: React.FC<OrderHistoryScreenProps> = ({
  onBack,
  isDesktopSurface = false,
  onReReserve,
  requests = [],
  onCreateNewRequest,
  initialTab = 'orders',
  langCode = 'en',
  wishlistIds = [],
  cartItems = [],
  fulfillmentMode = 'delivery',
  onChangeFulfillmentMode,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onUpdateCartQuantity,
  onChangePurchaseMode,
  onRemoveCartItem,
  onProceedToCheckout,
  t: _t,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const liveOrders = (saasDb.customerOrders || []).filter(
    lo => lo.status !== 'PENDING_CONFIRMATION' && lo.status !== 'CANCELLED'
  );
  const [activeSubTab, setActiveSubTab] = useState<'orders' | 'history' | 'wishlist' | 'cart'>(initialTab);
  const [orders] = useState<OrderHistoryItem[]>([]);
  const totalOrdersCount = liveOrders.length + orders.length;
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [trackingOrder, setTrackingOrder] = useState<CustomerOrderRecord | null>(null);
  const [invoicePreviewOrder, setInvoicePreviewOrder] = useState<CustomerOrderRecord | null>(null);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const formatOrderDateTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getDeliveredTimestamp = (lo: CustomerOrderRecord) => {
    if (lo.deliveredAt) return lo.deliveredAt;
    const branchInvoices = saasDb.invoicesByBranch?.[lo.branchId] || [];
    const matched = lo.finalInvoiceNumber
      ? branchInvoices.find(inv => inv.invoiceNumber === lo.finalInvoiceNumber)
      : undefined;
    return matched?.createdAt || lo.createdAt;
  };

  useEffect(() => {
    setActiveSubTab(initialTab);
  }, [initialTab]);

  const toggleExpand = (id: string) => {
    setExpandedOrderId(prev => (prev === id ? null : id));
  };

  const handleDownloadInvoice = (order: OrderHistoryItem) => {
    setDownloadNotice(`Downloading Official GST Tax Invoice (${order.invoiceNumber})...`);
    setTimeout(() => {
      setDownloadNotice(null);
    }, 3000);
  };

  const handleDownloadLiveInvoice = (lo: CustomerOrderRecord) => {
    const invoiceId = lo.finalInvoiceNumber || lo.orderNumber;
    const rowsHtml = lo.items
      .map(
        it =>
          `<tr>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;">${it.medicineName} (${it.strength || ''})<br/><small style="color:#64748b;">Batch: ${it.batchNumber || 'N/A'}</small></td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">${it.quantity}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">₹${it.sellingPrice.toFixed(2)}</td>
            <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:right;">₹${(it.sellingPrice * it.quantity).toFixed(2)}</td>
          </tr>`
      )
      .join('');
    const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/><title>Invoice ${invoiceId}</title></head>
<body style="font-family:Arial,sans-serif;max-width:680px;margin:24px auto;color:#0f172a;">
  <div style="border:1px solid #cbd5e1;border-radius:12px;padding:24px;">
    <h2 style="margin:0 0 4px;color:#059669;">${lo.pharmacyName}</h2>
    <p style="margin:0 0 16px;font-size:12px;color:#475569;">Official GST Tax Invoice • ${invoiceId}</p>
    <p style="font-size:13px;"><strong>Order No:</strong> ${lo.orderNumber}<br/><strong>Customer:</strong> ${lo.customerName}<br/><strong>Mode:</strong> ${lo.fulfilmentType}<br/><strong>Payment:</strong> ${lo.paymentMode}<br/><strong>Date:</strong> ${new Date(lo.createdAt).toLocaleString()}</p>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:12px;">
      <thead><tr style="background:#f8fafc;"><th style="padding:8px;text-align:left;">Medicine</th><th style="padding:8px;text-align:center;">Qty</th><th style="padding:8px;text-align:right;">Rate</th><th style="padding:8px;text-align:right;">Amount</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="text-align:right;margin-top:16px;font-size:15px;"><strong>Grand Total: ₹${lo.grandTotal.toFixed(2)}</strong></div>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MedNivo_Invoice_${invoiceId}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadNotice(`Downloaded Official GST Tax Invoice (${invoiceId})`);
    setTimeout(() => {
      setDownloadNotice(null);
    }, 3500);
  };

  if (trackingOrder) {
    const pharmacyTenant = saasDb.tenants.find(t => t.branchId === trackingOrder.branchId);
    const customerLoc = resolveCoordinatesFromLocation(trackingOrder.deliveryAddressText || 'Ahmedabad');
    const pharmacyCoords = pharmacyTenant
      ? { lat: pharmacyTenant.latitude, lng: pharmacyTenant.longitude }
      : { lat: customerLoc.lat - 0.012, lng: customerLoc.lng - 0.01 };
    const mappedDeliveryStatus =
      trackingOrder.otpVerified ||
      trackingOrder.status === 'COMPLETED_DELIVERED' ||
      trackingOrder.status === 'COMPLETED_PICKED_UP'
        ? 'DELIVERED'
        : trackingOrder.status === 'CONFIRMED_RESERVED'
          ? 'OUT_FOR_DELIVERY'
          : 'ORDER_PLACED';

    const mappedOrder: any = {
      id: trackingOrder.id,
      orderCode: trackingOrder.orderNumber,
      patientAlias: trackingOrder.customerName,
      pharmacyName: trackingOrder.pharmacyName,
      deliveryStatus: mappedDeliveryStatus,
      riderLocation: {
        lat: 23.0365,
        lng: 72.5611,
        etaMinutes: trackingOrder.estimatedMinutes || 25,
        distanceRemainingKm: 2.4,
      },
      proofOfDelivery: {
        deliveryOtp: trackingOrder.otpCode,
        riderName: 'MedNivo Express Partner',
        riderVehicleNumber: 'GJ-01-EV-4821',
        riderPhoneMasked: '+91 98XXX XX410',
      },
      timeline: [],
      items: [],
      priceBreakdown: {
        itemsTotalMrp: trackingOrder.grandTotal,
        itemsDiscount: 0,
        itemsSubtotal: trackingOrder.grandTotal,
        deliveryFee: trackingOrder.deliveryFee || 0,
        coldChainPackagingFee: 0,
        gstTaxes: 0,
        totalPayable: trackingOrder.grandTotal,
        savingsTotal: 0,
      },
      paymentMethod: trackingOrder.paymentMode,
      hasRxRequiredMedicines: false,
      rxVerifiedByPharmacist: true,
      canAcceptPayment: true,
    };

    return (
      <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setTrackingOrder(null)}
              className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-base font-black text-slate-900">Track Your Order</h1>
              <p className="text-[11px] font-semibold text-purple-600">
                {trackingOrder.orderNumber} • {trackingOrder.pharmacyName}
              </p>
            </div>
          </div>
        </div>
        <LiveTrackingMapTimeline
          order={mappedOrder}
          fulfillmentMode={trackingOrder.fulfilmentType === 'PICKUP' ? 'pickup' : 'delivery'}
          isPharmacyApproved={trackingOrder.status !== 'PENDING_CONFIRMATION'}
          pharmacyCoords={pharmacyCoords}
          customerCoords={customerLoc}
          onVerifyOtp={() => true}
          onCancelOrder={() => setTrackingOrder(null)}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#FAF8FF] text-slate-900 overflow-y-auto">
      {/* Top Header */}
      <div className="sticky top-0 z-20 px-4 py-3 bg-white/95 backdrop-blur-md border-b border-purple-100 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-9 h-9 rounded-2xl flex items-center justify-center bg-purple-50 border border-purple-200 text-purple-600 hover:bg-purple-100 transition shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <span>Orders &amp; History</span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-100 text-purple-700">
                {totalOrdersCount} ORDERS
              </span>
            </h1>
            <p className="text-[10px] text-slate-500">
              Verified orders, invoices &amp; medicine request history
            </p>
          </div>
        </div>
      </div>

      {/* Sub-Tabs Inside Orders: Separate [Wishlist | Cart] row on top + [Orders | History] row below */}
      <div className="px-4 pt-3 space-y-2.5">
        {/* Top Bar: Wishlist | Cart */}
        <div className="p-1 rounded-2xl bg-white border border-purple-100 grid grid-cols-2 gap-1.5 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveSubTab('wishlist')}
            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
              activeSubTab === 'wishlist'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-purple-50'
            }`}
          >
            <Heart className="w-3.5 h-3.5 shrink-0" />
            <span>Wishlist ({wishlistIds.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('cart')}
            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
              activeSubTab === 'cart'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-purple-50'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
            <span>Cart ({totalCartCount})</span>
          </button>
        </div>

        {/* Bottom Bar: Orders | History */}
        <div className="p-1 rounded-2xl bg-white border border-purple-100 grid grid-cols-2 gap-1.5 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveSubTab('orders')}
            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
              activeSubTab === 'orders'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-purple-50'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Orders ({totalOrdersCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('history')}
            className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
              activeSubTab === 'history'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-purple-50'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>History ({liveOrders.length + requests.length})</span>
          </button>
        </div>
      </div>

      {activeSubTab === 'history' ? (
        <div className="space-y-4">
          {liveOrders.length > 0 && (
            <div className="px-4 pt-3 space-y-2.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-purple-700">
                Placed Orders History ({liveOrders.length})
              </div>
              {liveOrders.map(lo => {
                const isCompleted =
                  lo.otpVerified ||
                  lo.status === 'COMPLETED_DELIVERED' ||
                  lo.status === 'COMPLETED_PICKED_UP';
                return (
                  <div
                    key={`hist_${lo.id}`}
                    className="p-3.5 rounded-2xl bg-white border border-purple-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-black text-slate-900 truncate">{lo.pharmacyName}</div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {lo.orderNumber} • {lo.fulfilmentType === 'DELIVERY' ? 'Delivery' : 'Pickup'} • OTP {lo.otpCode}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {isCompleted
                          ? `${lo.fulfilmentType === 'DELIVERY' ? 'Delivered' : 'Picked Up'}: ${formatOrderDateTime(getDeliveredTimestamp(lo))}`
                          : `Ordered: ${formatOrderDateTime(lo.createdAt)}`}
                      </div>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <div className="font-black text-purple-700">₹{lo.grandTotal}</div>
                      {isCompleted ? (
                        <button
                          type="button"
                          onClick={() => setInvoicePreviewOrder(lo)}
                          className="text-[10px] font-extrabold text-emerald-700 underline hover:text-emerald-800 cursor-pointer"
                        >
                          {lo.finalInvoiceNumber || lo.draftNumber}
                        </button>
                      ) : (
                        <div className="text-[10px] font-extrabold text-amber-700">
                          {lo.draftNumber}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <MobileHistoryScreen
            requests={requests}
            onCreateNewRequest={onCreateNewRequest || onBack}
            embedded
          />
        </div>
      ) : activeSubTab === 'wishlist' ? (
        <WishlistView
          langCode={langCode}
          isDesktopSurface={isDesktopSurface}
          wishlistIds={wishlistIds}
          cartCount={totalCartCount}
          onBack={onBack}
          onOpenCart={() => setActiveSubTab('cart')}
          onToggleWishlist={onToggleWishlist || (() => {})}
          onAddToCart={onAddToCart || (() => {})}
          onBuyNow={onBuyNow || (() => setActiveSubTab('cart'))}
          embedded
        />
      ) : activeSubTab === 'cart' ? (
        <CartView
          langCode={langCode}
          cartItems={cartItems}
          fulfillmentMode={fulfillmentMode}
          onChangeFulfillmentMode={onChangeFulfillmentMode}
          onBack={onBack}
          onOpenWishlist={() => setActiveSubTab('wishlist')}
          onUpdateQuantity={onUpdateCartQuantity || (() => {})}
          onChangePurchaseMode={onChangePurchaseMode}
          onRemoveItem={onRemoveCartItem || (() => {})}
          onProceedToCheckout={onProceedToCheckout || (() => {})}
          embedded
        />
      ) : (
        <>
      {/* Download Alert Notification */}
      {downloadNotice && (
        <div className="mx-4 mt-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{downloadNotice}</span>
        </div>
      )}

      {/* Orders List */}
      <div className="p-4 space-y-3 flex-1">
        {/* Live Orders & Reservations with 4-Digit Delivery / Pickup OTP */}
        {liveOrders.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-[11px] font-black uppercase tracking-wider text-purple-700">
              Live Orders &amp; Reservations ({liveOrders.length})
            </div>
            {liveOrders.map(lo => {
              const isCompleted =
                lo.otpVerified ||
                lo.status === 'COMPLETED_DELIVERED' ||
                lo.status === 'COMPLETED_PICKED_UP';
              const deliveredTimeText = isCompleted
                ? formatOrderDateTime(getDeliveredTimestamp(lo))
                : null;
              return (
              <div
                key={lo.id}
                className="p-4 rounded-3xl bg-white border border-purple-200 shadow-xs space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-slate-900">{lo.pharmacyName}</div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {lo.orderNumber} • Draft {lo.draftNumber}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 flex items-center space-x-1 mt-0.5">
                      <Clock className="w-3 h-3 text-purple-500" />
                      <span>Ordered: {formatOrderDateTime(lo.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                      {lo.fulfilmentType === 'DELIVERY' ? 'Home Delivery' : 'Store Pickup'}
                    </span>
                    {isCompleted ? (
                      <button
                        type="button"
                        onClick={() => setInvoicePreviewOrder(lo)}
                        className="px-2.5 py-0.5 rounded-full bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[10px] font-extrabold inline-flex items-center space-x-1 cursor-pointer transition underline decoration-emerald-500/60"
                        title="Click to view or download invoice"
                      >
                        <Receipt className="w-3 h-3" />
                        <span>Completed ({lo.finalInvoiceNumber || lo.orderNumber})</span>
                      </button>
                    ) : (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          lo.status === 'CONFIRMED_RESERVED'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {lo.status === 'CONFIRMED_RESERVED'
                          ? `Order Confirmed • Arriving in ~${lo.estimatedMinutes || 25} mins`
                          : 'Awaiting Confirmation'}
                      </span>
                    )}
                  </div>
                </div>

                {isCompleted && deliveredTimeText && (
                  <div className="px-3 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-emerald-900 inline-flex items-center space-x-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        {lo.fulfilmentType === 'DELIVERY' ? 'Order Delivered' : 'Order Picked Up'} on {deliveredTimeText}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setInvoicePreviewOrder(lo)}
                      className="font-extrabold text-purple-700 hover:text-purple-900 underline cursor-pointer"
                    >
                      View Invoice ({lo.finalInvoiceNumber || lo.orderNumber})
                    </button>
                  </div>
                )}

                <div className="text-[11px] text-slate-700 space-y-1">
                  {lo.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {it.medicineName} × {it.quantity} (Batch {it.batchNumber})
                      </span>
                      <span className="font-bold">₹{(it.sellingPrice * it.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-2xl bg-slate-900 text-white flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-400">
                      {lo.fulfilmentType === 'DELIVERY' ? 'Delivery Verification OTP' : 'Store Pickup Verification OTP'}
                    </div>
                    <div className="text-[10px] text-slate-300">
                      {lo.otpVerified
                        ? 'OTP Verified & Final Bill Generated'
                        : 'Share this 4-digit code to receive medicines & final bill'}
                    </div>
                  </div>
                  <div className="text-2xl font-mono font-black tracking-widest text-white">
                    {lo.otpCode}
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {isCompleted && (
                    <button
                      type="button"
                      onClick={() => handleDownloadLiveInvoice(lo)}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center space-x-1.5 shadow-xs cursor-pointer transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Invoice</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTrackingOrder(lo)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center space-x-1.5 shadow-xs cursor-pointer transition"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Track Order</span>
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}

        {orders.length === 0 && liveOrders.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
            <Receipt className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-40" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              No Past Purchase Invoices
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Your counter pickups and verified orders will be logged here.
            </p>
          </div>
        ) : (
          orders.map(order => {
            const isExpanded = expandedOrderId === order.id;

            return (
              <div
                key={order.id}
                className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden transition-all"
              >
                {/* Header Bar */}
                <div
                  onClick={() => toggleExpand(order.id)}
                  className="p-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition flex items-start justify-between"
                >
                  <div className="flex items-start space-x-3">
                    <div className="p-2.5 rounded-2xl bg-brand/10 text-brand shrink-0">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                          {order.pharmacyName}
                        </h3>
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                          {order.status}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        <span className="font-mono">{order.orderNumber}</span>
                        <span>•</span>
                        <span>{new Date(order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs font-black text-slate-900 dark:text-white">
                      ₹{order.totalAmount.toFixed(2)}
                    </span>
                    <div className="flex items-center justify-end text-slate-400 text-xs mt-1">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
                    {/* Location & GST */}
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 text-[10px] space-y-1 text-slate-600 dark:text-slate-400">
                      <div className="flex items-center space-x-1.5 text-slate-700 dark:text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
                        <span>{order.pharmacyAddress}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span>GSTIN: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">{order.gstNumber}</span></span>
                        <span>Invoice: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">{order.invoiceNumber}</span></span>
                      </div>
                    </div>

                    {/* Items Breakdown */}
                    <div className="space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Dispensed Medicines ({order.items.length})
                      </span>

                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-2xl bg-white dark:bg-[#0E1526] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between"
                        >
                          <div>
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                              {item.medicineName}
                            </h4>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {item.strength} • {item.formulation}
                            </p>
                            <span className="text-[10px] font-semibold text-brand dark:text-emerald-400 mt-0.5 block">
                              Qty: {item.quantity} × ₹{item.unitPrice.toFixed(2)}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="text-xs font-bold text-slate-900 dark:text-white">
                              ₹{(item.quantity * item.unitPrice).toFixed(2)}
                            </span>
                            {onReReserve && (
                              <button
                                onClick={() => onReReserve(item.medicineName)}
                                className="mt-1 block text-[10px] font-bold text-brand dark:text-emerald-400 hover:underline"
                              >
                                Re-Reserve
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-2 flex items-center space-x-2">
                      <button
                        onClick={() => handleDownloadInvoice(order)}
                        className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center space-x-1.5 hover:border-brand/40 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tax Invoice (PDF)</span>
                      </button>

                      {onReReserve && order.items[0] && (
                        <button
                          onClick={() => onReReserve(order.items[0].medicineName)}
                          className="flex-1 py-2.5 rounded-xl bg-brand text-white text-xs font-bold flex items-center justify-center space-x-1.5 hover:bg-brand/90 transition shadow-xs"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Re-Order Prescription</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
        </>
      )}

      {/* Clickable Invoice Preview & Download Modal */}
      {invoicePreviewOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-purple-200 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  Official GST Tax Invoice
                </div>
                <h3 className="text-base font-black text-slate-900">
                  {invoicePreviewOrder.finalInvoiceNumber || invoicePreviewOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {invoicePreviewOrder.pharmacyName} • {invoicePreviewOrder.orderNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInvoicePreviewOrder(null)}
                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="text-xs space-y-1 text-slate-600 bg-slate-50 p-3 rounded-2xl">
              <div className="flex justify-between">
                <span>Ordered On:</span>
                <span className="font-bold text-slate-900">
                  {formatOrderDateTime(invoicePreviewOrder.createdAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>
                  {invoicePreviewOrder.fulfilmentType === 'DELIVERY' ? 'Delivered On:' : 'Picked Up On:'}
                </span>
                <span className="font-bold text-emerald-700">
                  {formatOrderDateTime(getDeliveredTimestamp(invoicePreviewOrder))}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Payment Mode:</span>
                <span className="font-bold text-slate-900">{invoicePreviewOrder.paymentMode}</span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs border-t border-b border-slate-100 py-3">
              {invoicePreviewOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <div>
                    <div className="font-bold text-slate-900">
                      {it.medicineName} × {it.quantity}
                    </div>
                    <div className="text-[10px] text-slate-500">Batch: {it.batchNumber || 'N/A'}</div>
                  </div>
                  <span className="font-bold text-slate-900">
                    ₹{(it.sellingPrice * it.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-sm font-black text-slate-900">
              <span>Grand Total</span>
              <span className="text-purple-700">₹{invoicePreviewOrder.grandTotal.toFixed(2)}</span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleDownloadLiveInvoice(invoicePreviewOrder)}
                className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center justify-center space-x-1.5 cursor-pointer transition"
              >
                <Download className="w-4 h-4" />
                <span>Download Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-extrabold cursor-pointer transition"
              >
                Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
