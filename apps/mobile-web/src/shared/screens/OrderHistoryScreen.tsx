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
import { CustomerOrderRecord, useMedNivoSaasDb } from '../../services/mednivoSaasDb';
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
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);
  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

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

  if (trackingOrder) {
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
              {liveOrders.map(lo => (
                <div
                  key={`hist_${lo.id}`}
                  className="p-3.5 rounded-2xl bg-white border border-purple-200 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-black text-slate-900 truncate">{lo.pharmacyName}</div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {lo.orderNumber} • {lo.fulfilmentType === 'DELIVERY' ? 'Delivery' : 'Pickup'} • OTP {lo.otpCode}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-black text-purple-700">₹{lo.grandTotal}</div>
                    <div className="text-[10px] font-extrabold text-emerald-700">
                      {lo.otpVerified ? lo.finalInvoiceNumber : lo.draftNumber}
                    </div>
                  </div>
                </div>
              ))}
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
            {liveOrders.map(lo => (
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
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                      {lo.fulfilmentType === 'DELIVERY' ? 'Home Delivery' : 'Store Pickup'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        lo.otpVerified
                          ? 'bg-emerald-100 text-emerald-700'
                          : lo.status === 'CONFIRMED_RESERVED'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {lo.otpVerified
                        ? `Completed (${lo.finalInvoiceNumber})`
                        : lo.status === 'CONFIRMED_RESERVED'
                          ? `Order Confirmed • Arriving in ~${lo.estimatedMinutes || 25} mins`
                          : 'Awaiting Confirmation'}
                    </span>
                  </div>
                </div>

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

                <div className="flex justify-end pt-1">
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
            ))}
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
    </div>
  );
};
