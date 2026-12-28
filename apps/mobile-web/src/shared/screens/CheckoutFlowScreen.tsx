import React, { useState } from 'react';
import { 
  ArrowLeft, 
  ShieldCheck, 
  Truck, 
  MapPin, 
  CreditCard, 
  Receipt, 
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import type { 
  DeliveryOrder, 
  DeliverySpeed, 
  PaymentMethod, 
  UserAddress,
  OrderItem,
  DeliveryStatus
} from '@mednivo/types';
import { DeliverySelector } from '../../components/orders/DeliverySelector';
import { CheckoutPriceBreakdown } from '../../components/orders/CheckoutPriceBreakdown';
import { PaymentMethodSelector } from '../../components/orders/PaymentMethodSelector';
import { PaymentSuccessScreen, PaymentFailureScreen } from '../../components/orders/PaymentResultScreens';
import { LiveTrackingMapTimeline } from '../../components/orders/LiveTrackingMapTimeline';
import { TaxInvoiceModal } from '../../components/orders/TaxInvoiceModal';
import { orderPaymentService } from '../../../../api/src/order-payment.service.ts';
import { getEffectiveUnitPricing } from '../../data/wellnessCatalog';
import type { CartItemEntry } from '../../surfaces/patient-mobile/screens/WishlistAndCartViews';
import {
  CustomerOrderRecord,
  placeCustomerOrderInSaasDb,
  useMedNivoSaasDb,
} from '../../services/mednivoSaasDb';

interface CheckoutFlowScreenProps {
  onBackToHome?: () => void;
  initialOrderId?: string;
  cartItems?: CartItemEntry[];
  initialFulfillmentMode?: 'delivery' | 'pickup';
  selectedBranchId?: string;
  customerName?: string;
  customerPhone?: string;
  locationText?: string;
  sourceSurface?: 'MOBILE_APP' | 'WEBSITE';
  onOrderCompleted?: (order: CustomerOrderRecord) => void;
  onViewOrders?: () => void;
}

export const CheckoutFlowScreen: React.FC<CheckoutFlowScreenProps> = ({
  onBackToHome,
  initialOrderId,
  cartItems,
  initialFulfillmentMode = 'delivery',
  selectedBranchId,
  customerName = 'Aarav Mehta',
  customerPhone = '+91 98765 43210',
  locationText = 'Vastrapur, Ahmedabad - 380015',
  sourceSurface = 'MOBILE_APP',
  onOrderCompleted,
  onViewOrders,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const initialBranchId =
    cartItems?.[0]?.product?.providerPharmacyId &&
    saasDb.tenants.some(t => t.branchId === cartItems[0].product.providerPharmacyId)
      ? cartItems[0].product.providerPharmacyId
      : selectedBranchId && saasDb.tenants.some(t => t.branchId === selectedBranchId)
        ? selectedBranchId
        : saasDb.tenants[0]?.branchId || 'branch_01';

  const [chosenBranchId, setChosenBranchId] = useState<string>(initialBranchId);
  const resolvedBranchId = chosenBranchId || initialBranchId;
  const [checkoutCustomerName, setCheckoutCustomerName] = useState<string>(customerName);
  const [checkoutCustomerPhone, setCheckoutCustomerPhone] = useState<string>(customerPhone);

  const targetTenant =
    saasDb.tenants.find(t => t.branchId === resolvedBranchId) || saasDb.tenants[0];

  const [fulfillmentMode, setFulfillmentMode] = useState<'delivery' | 'pickup'>(initialFulfillmentMode);
  const [useCareCoins, setUseCareCoins] = useState<boolean>(false);
  const [careCoinsBalance, setCareCoinsBalance] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('mednivo_care_coins');
      return saved !== null ? Math.max(0, Number(saved) || 0) : 20;
    } catch {
      return 20;
    }
  });
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
  const liveSaasOrder: CustomerOrderRecord | undefined = placedOrderId
    ? saasDb.customerOrders.find(o => o.id === placedOrderId)
    : undefined;
  // Current active view: 'CHECKOUT' | 'SUCCESS' | 'FAILURE' | 'LIVE_TRACKING'
  const [activeTab, setActiveTab] = useState<'CHECKOUT' | 'SUCCESS' | 'FAILURE' | 'LIVE_TRACKING'>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('tab');
      if (p === 'tracking' || p === 'track') return 'LIVE_TRACKING';
      if (p === 'success') return 'SUCCESS';
    }
    return initialOrderId ? 'LIVE_TRACKING' : 'CHECKOUT';
  });

  // Default delivery address
  const [address, setAddress] = useState<UserAddress>({
    id: 'addr_mehta_01',
    type: 'HOME',
    label: 'Home Residence',
    recipientName: customerName || 'Aarav Mehta',
    flatBuilding: 'B-402, Shivalik Platinum',
    streetArea: locationText || 'Navrangpura, Ahmedabad',
    landmark: 'Main Road',
    city: 'Ahmedabad',
    pincode: '380009',
    state: 'Gujarat',
    isDefault: true,
    coordinates: { latitude: 23.0372, longitude: 72.5258 }
  });

  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>('EXPRESS_45MIN');
  const [deliveryInstructions, setDeliveryInstructions] = useState<string>(
    'Ring bell twice for senior citizen. Hand over directly to Bauji or Aarav.'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI_INTENT');
  const [isProcessingPayment, setIsProcessingPayment] = useState<boolean>(false);
  const [paymentErrorMessage, setPaymentErrorMessage] = useState<string>('');
  const [isInvoiceOpen, setIsInvoiceOpen] = useState<boolean>(false);

  // Build Checkout Items from live mobile cart (including loose tablet/unit quantities) when available
  const [checkoutItems] = useState<OrderItem[]>(() => {
    if (cartItems && cartItems.length > 0) {
      return cartItems.map(ci => {
        const eff = getEffectiveUnitPricing(ci.product, ci.purchaseMode || 'pack');
        return {
          productId: ci.product.id,
          medicineName: ci.product.name,
          genericComposition: ci.product.brand,
          strength: ci.product.packSize,
          dosageForm: (ci.product.dosageForm as any) || 'TABLET',
          packSize:
            ci.purchaseMode === 'unit'
              ? `Loose (${ci.quantity} ${eff.label}${ci.quantity > 1 ? 's' : ''})`
              : ci.product.packSize,
          quantity: ci.quantity,
          unitPrice: eff.price,
          mrp: eff.mrp,
          rxRequired: Boolean(ci.product.rxRequired),
          batchNumber: 'MN-2026',
          expiryDate: '12/2028',
        };
      });
    }
    return [
      {
        productId: 'med_015',
        medicineName: 'Telma 40',
        genericComposition: 'Telmisartan (40mg)',
        strength: '40mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 15 Tablets',
        quantity: 2,
        unitPrice: 128.50,
        mrp: 145.00,
        rxRequired: true,
        batchNumber: 'TL-9941',
        expiryDate: '10/2028',
      },
      {
        productId: 'med_009',
        medicineName: 'Dolo 650',
        genericComposition: 'Paracetamol (650mg)',
        strength: '650mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 15 Tablets',
        quantity: 1,
        unitPrice: 30.00,
        mrp: 34.00,
        rxRequired: false,
        batchNumber: 'DL-8821',
        expiryDate: '11/2028',
      },
    ];
  });

  // Current active order state (either loaded seed order or newly created order)
  const [currentOrder, setCurrentOrder] = useState<DeliveryOrder>(() => {
    if (!cartItems || cartItems.length === 0) {
      const seed = orderPaymentService.getOrder('ord_seed_001');
      if (seed) return seed;
    }

    return orderPaymentService.createOrder({
      userId: 'user_aarav_01',
      patientAlias: 'Aarav Mehta',
      branchId: 'pharma_vastrapur_01',
      items: checkoutItems,
      deliverySpeed: 'EXPRESS_45MIN',
      deliveryAddress: address,
      deliveryInstructions,
      paymentMethod: 'UPI_INTENT',
      idempotencyKey: `idem_ui_${Date.now()}`,
    });
  });

  // Calculate live breakdown using >= Rs 99 free delivery / Rs 0 free pickup rule
  const priceBreakdown = orderPaymentService.calculatePriceBreakdown(
    checkoutItems,
    deliverySpeed,
    fulfillmentMode
  );

  // Handler: Simulate Pharmacist Prescription Approval
  const handleSimulatePharmacistApproval = () => {
    const updated = orderPaymentService.approvePharmacistPrescription(
      currentOrder.id,
      'Dharmendra Patel',
      'Prescription verified by Reg Pharmacist Dharmendra Patel (Reg #55910). Dispensing approved.'
    );
    setCurrentOrder({ ...updated });
  };

  // Handler: Confirm & Process Payment -> Place Order + 4-Digit OTP + Draft Bill in Pharmacy SaaS DB
  const handleConfirmPayment = async () => {
    setIsProcessingPayment(true);
    setPaymentErrorMessage('');

    try {
      const idempotencyKey = `pay_btn_${currentOrder.id}_${Date.now()}`;
      const result = await orderPaymentService.processPayment(
        currentOrder.id,
        idempotencyKey,
        paymentMethod
      );

      if (result.success) {
        const payMode: 'UPI' | 'CARD' | 'CASH' =
          paymentMethod === 'CASH_ON_DELIVERY'
            ? 'CASH'
            : paymentMethod === 'CARD'
              ? 'CARD'
              : 'UPI';
        const saasOrd = placeCustomerOrderInSaasDb({
          branchId: targetTenant.branchId,
          customerName: checkoutCustomerName.trim() || customerName,
          customerPhone: checkoutCustomerPhone.trim() || customerPhone,
          deliveryAddressText:
            fulfillmentMode === 'pickup'
              ? `Counter Pickup - ${targetTenant.pharmacyName}`
              : `${address.flatBuilding}, ${address.streetArea}, ${locationText}`,
          sourceSurface,
          fulfilmentType: fulfillmentMode === 'pickup' ? 'PICKUP' : 'DELIVERY',
          paymentMode: payMode,
          deliveryFee: priceBreakdown.deliveryFee,
          items: checkoutItems.map(it => ({
            productId: it.productId,
            medicineName: it.medicineName,
            genericComposition: it.genericComposition,
            strength: it.strength,
            rxRequired: it.rxRequired,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            mrp: it.mrp,
            batchNumber: it.batchNumber,
          })),
        });
        setPlacedOrderId(saasOrd.id);
        const coinsSpent = useCareCoins
          ? Math.min(careCoinsBalance, Math.floor(priceBreakdown.totalPayable))
          : 0;
        const coinsEarned = Math.max(1, Math.round(priceBreakdown.itemsSubtotal * 0.02));
        const nextCoins = Math.max(0, careCoinsBalance - coinsSpent) + coinsEarned;
        setCareCoinsBalance(nextCoins);
        try {
          localStorage.setItem('mednivo_care_coins', String(nextCoins));
        } catch {
          // ignore
        }
        onOrderCompleted?.(saasOrd);
        setIsProcessingPayment(false);
        setCurrentOrder({
          ...result.order,
          orderCode: saasOrd.orderNumber,
          pharmacyName: targetTenant.pharmacyName,
          proofOfDelivery: {
            ...result.order.proofOfDelivery,
            deliveryOtp: saasOrd.otpCode,
          },
        });
        setActiveTab('SUCCESS');
      } else {
        setIsProcessingPayment(false);
        setPaymentErrorMessage(result.errorMessage || 'Transaction authorization failed.');
        setActiveTab('FAILURE');
      }
    } catch (err: any) {
      setIsProcessingPayment(false);
      setPaymentErrorMessage(err.message || 'Payment processing failed');
      setActiveTab('FAILURE');
    }
  };

  // Handler: Advance Delivery Step
  const handleAdvanceDeliveryState = (nextStatus: DeliveryStatus) => {
    const updated = orderPaymentService.advanceDeliveryState(currentOrder.id, nextStatus);
    setCurrentOrder({ ...updated });
  };

  // Handler: Verify 4-Digit Proof of Delivery OTP
  const handleVerifyOtp = (otp: string): boolean => {
    const success = orderPaymentService.verifyProofOfDelivery(currentOrder.id, otp);
    if (success) {
      const refreshed = orderPaymentService.getOrder(currentOrder.id);
      if (refreshed) setCurrentOrder({ ...refreshed });
    }
    return success;
  };

  // Handler: Cancel Order and Refund
  const handleCancelOrder = async (reason: string) => {
    const cancelled = await orderPaymentService.cancelOrderAndInitiateRefund(currentOrder.id, reason);
    setCurrentOrder({ ...cancelled });
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white pb-6">
      {/* Spacious Mobile Header */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#0D0B14]/95 backdrop-blur-md border-b border-purple-100 dark:border-[#27203D] px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                aria-label="Back to home"
                className="w-9 h-9 rounded-2xl bg-purple-50 dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] flex items-center justify-center text-purple-600 dark:text-purple-300 shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="text-sm font-black text-slate-900 dark:text-white truncate">
                {activeTab === 'LIVE_TRACKING' ? 'Live Order Tracking' : 'Medicine Checkout'}
              </h1>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {currentOrder.orderCode} • Cold-Chain (2°C-8°C)
              </p>
            </div>
          </div>

          <span className="text-[10px] font-extrabold bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 px-2.5 py-1 rounded-full border border-purple-200 dark:border-purple-500/30 shrink-0 max-w-[160px] truncate">
            {targetTenant.pharmacyName}
          </span>
        </div>

        {/* Compact Tab Switcher */}
        <div className="inline-flex items-center gap-1.5 bg-purple-50 dark:bg-[#120F1D] p-1 rounded-2xl border border-purple-100 dark:border-[#27203D]">
          <button
            type="button"
            onClick={() => setActiveTab('CHECKOUT')}
            className={`py-2 px-5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              activeTab === 'CHECKOUT'
                ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-purple-700'
            }`}
          >
            Checkout
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('LIVE_TRACKING')}
            className={`py-2 px-5 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'LIVE_TRACKING'
                ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-purple-700'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Live Track</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="px-4 pt-4 max-w-4xl mx-auto">
        {/* VIEW 1: CHECKOUT SCREEN */}
        {activeTab === 'CHECKOUT' && (
          <div className="space-y-4">
            {/* Fulfilling Registered Pharmacy Indicator / Selector */}
            <div className="p-3.5 rounded-3xl bg-white border border-purple-200 shadow-2xs space-y-1.5">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
                Fulfilling Pharmacy (Receives Order, Draft Bill &amp; 4-Digit OTP)
              </label>
              <select
                value={targetTenant.branchId}
                onChange={e => setChosenBranchId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-extrabold text-slate-900 focus:outline-none focus:border-purple-500"
              >
                {saasDb.tenants
                  .filter(t => t.isActive && t.isVerified)
                  .map(t => (
                    <option key={t.branchId} value={t.branchId}>
                      {t.pharmacyName} ({t.locality}, {t.city})
                    </option>
                  ))}
              </select>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    Customer Name (Auto-sent to Pharmacy)
                  </label>
                  <input
                    type="text"
                    value={checkoutCustomerName}
                    onChange={e => setCheckoutCustomerName(e.target.value)}
                    placeholder="Customer Full Name"
                    className="w-full px-2.5 py-1.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                    Mobile Number (For OTP &amp; Bill)
                  </label>
                  <input
                    type="text"
                    value={checkoutCustomerPhone}
                    onChange={e => setCheckoutCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-2.5 py-1.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            </div>

            {/* Order Product Details (Visible on both Mobile App & Website Checkout) */}
            <div className="p-3.5 rounded-3xl bg-white border border-purple-200 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-purple-50 pb-2">
                <div>
                  <h2 className="text-xs font-black text-slate-900">
                    Order Product Details ({checkoutItems.length}{' '}
                    {checkoutItems.length === 1 ? 'Item' : 'Items'})
                  </h2>
                  <p className="text-[10px] text-slate-500">
                    Dispensing from {targetTenant.pharmacyName}
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black shrink-0">
                  Total {checkoutItems.reduce((sum, it) => sum + it.quantity, 0)} Units
                </span>
              </div>

              <div className="space-y-2">
                {checkoutItems.map((it, idx) => {
                  const lineTotal = (it.unitPrice * it.quantity).toFixed(2);
                  return (
                    <div
                      key={`${it.productId}_${idx}`}
                      className="p-2.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-black text-slate-900 break-words">
                            {it.medicineName}
                          </span>
                          {it.rxRequired && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-black shrink-0">
                              Rx
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-medium text-slate-600 truncate">
                          {it.genericComposition}
                          {it.strength && !it.genericComposition.includes(it.strength)
                            ? ` (${it.strength})`
                            : ''}
                        </div>
                        <div className="text-[10px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{it.packSize}</span>
                          <span>• Qty: <strong className="text-slate-800">{it.quantity}</strong></span>
                          <span>• Unit ₹{it.unitPrice.toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-black text-purple-700">₹{lineTotal}</div>
                        {it.mrp > it.unitPrice && (
                          <div className="text-[10px] text-slate-400 line-through">
                            ₹{(it.mrp * it.quantity).toFixed(2)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Compact Delivery vs Free Store Pickup Toggle */}
            <div className="inline-flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white border border-purple-200 shadow-2xs">
              <button
                type="button"
                onClick={() => setFulfillmentMode('delivery')}
                className={`px-4 py-2 rounded-xl border text-left transition cursor-pointer ${
                  fulfillmentMode === 'delivery'
                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                    : 'bg-[#FAF8FF] text-slate-700 border-purple-100 hover:border-purple-300'
                }`}
              >
                <div className="text-xs font-black whitespace-nowrap">Home Delivery</div>
                <div className={`text-[10px] mt-0.5 whitespace-nowrap ${fulfillmentMode === 'delivery' ? 'text-purple-100' : 'text-slate-500'}`}>
                  Free ≥ ₹99 (small order ₹15–₹22)
                </div>
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentMode('pickup')}
                className={`px-4 py-2 rounded-xl border text-left transition cursor-pointer ${
                  fulfillmentMode === 'pickup'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-[#FAF8FF] text-slate-700 border-purple-100 hover:border-purple-300'
                }`}
              >
                <div className="text-xs font-black whitespace-nowrap">Store Pickup</div>
                <div className={`text-[10px] mt-0.5 whitespace-nowrap ${fulfillmentMode === 'pickup' ? 'text-emerald-100' : 'text-emerald-700 font-bold'}`}>
                  ₹0 FREE (Any order amount)
                </div>
              </button>
            </div>

            {/* Delivery Speed and Address Selection */}
            {fulfillmentMode === 'delivery' && (
              <DeliverySelector
                selectedSpeed={deliverySpeed}
                onSelectSpeed={setDeliverySpeed}
                selectedAddress={address}
                deliveryInstructions={deliveryInstructions}
                onChangeInstructions={setDeliveryInstructions}
                pharmacyName={currentOrder.pharmacyName}
              />
            )}

            {/* Bill Summary with Zero Dark Patterns */}
            <CheckoutPriceBreakdown
              priceBreakdown={priceBreakdown}
              itemCount={checkoutItems.length}
              careCoinsApplied={
                useCareCoins
                  ? Math.min(careCoinsBalance, Math.floor(priceBreakdown.totalPayable))
                  : 0
              }
            />

            {/* Payment Method Selector & Gateway Action */}
            <PaymentMethodSelector
              selectedMethod={paymentMethod}
              onSelectMethod={setPaymentMethod}
              totalPayable={priceBreakdown.totalPayable}
              careCoinsBalance={careCoinsBalance}
              useCareCoins={useCareCoins}
              onToggleCareCoins={setUseCareCoins}
              hasRxRequiredMedicines={currentOrder.hasRxRequiredMedicines}
              rxVerifiedByPharmacist={currentOrder.rxVerifiedByPharmacist}
              canAcceptPayment={currentOrder.canAcceptPayment}
              onSimulatePharmacistApproval={handleSimulatePharmacistApproval}
              onConfirmPayment={handleConfirmPayment}
              isProcessing={isProcessingPayment}
            />
          </div>
        )}

        {/* VIEW 2: PAYMENT SUCCESS */}
        {activeTab === 'SUCCESS' && (
          <PaymentSuccessScreen
            order={currentOrder}
            fulfillmentMode={fulfillmentMode}
            saasOrderOtp={liveSaasOrder?.otpCode}
            draftNumber={liveSaasOrder?.draftNumber}
            orderStatusLabel={
              liveSaasOrder?.status === 'CONFIRMED_RESERVED'
                ? 'Confirmed & Reserved by Pharmacy'
                : liveSaasOrder?.status === 'COMPLETED_DELIVERED' ||
                    liveSaasOrder?.status === 'COMPLETED_PICKED_UP'
                  ? `Completed • Final Invoice ${liveSaasOrder.finalInvoiceNumber || ''}`
                  : 'Pending Pharmacy Confirmation'
            }
            onTrackOrder={() => setActiveTab('LIVE_TRACKING')}
            onViewInvoice={() => setIsInvoiceOpen(true)}
            onViewOrders={onViewOrders}
          />
        )}

        {/* VIEW 3: PAYMENT FAILURE */}
        {activeTab === 'FAILURE' && (
          <PaymentFailureScreen
            errorMessage={paymentErrorMessage}
            onRetry={handleConfirmPayment}
            onChooseAlternate={() => setActiveTab('CHECKOUT')}
            onSwitchToCod={() => {
              setPaymentMethod('CASH_ON_DELIVERY');
              setActiveTab('CHECKOUT');
            }}
          />
        )}

        {/* VIEW 4: BESPOKE LIVE TRACKING MAP & TIMELINE */}
        {activeTab === 'LIVE_TRACKING' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-white p-3 rounded-2xl border border-slate-200">
              <span className="text-xs text-slate-600">
                Order for: <strong className="text-slate-900">{currentOrder.patientAlias}</strong>
              </span>
              <button
                type="button"
                onClick={() => setIsInvoiceOpen(true)}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"
              >
                <FileText className="w-3.5 h-3.5" />
                GST Tax Invoice
              </button>
            </div>

            <LiveTrackingMapTimeline
              order={currentOrder}
              onVerifyOtp={handleVerifyOtp}
              onAdvanceState={handleAdvanceDeliveryState}
              onCancelOrder={handleCancelOrder}
            />
          </div>
        )}
      </main>

      {/* Form 20 Tax Invoice Modal */}
      <TaxInvoiceModal
        order={currentOrder}
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
      />
    </div>
  );
};
