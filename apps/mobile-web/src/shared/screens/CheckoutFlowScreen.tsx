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

interface CheckoutFlowScreenProps {
  onBackToHome?: () => void;
  initialOrderId?: string;
  cartItems?: CartItemEntry[];
  initialFulfillmentMode?: 'delivery' | 'pickup';
}

export const CheckoutFlowScreen: React.FC<CheckoutFlowScreenProps> = ({
  onBackToHome,
  initialOrderId,
  cartItems,
  initialFulfillmentMode = 'delivery',
}) => {
  const [fulfillmentMode, setFulfillmentMode] = useState<'delivery' | 'pickup'>(initialFulfillmentMode);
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
    label: 'Home (Mehta Residence)',
    recipientName: 'Rameshchandra Mehta (Bauji) / Aarav',
    flatBuilding: 'B-402, Shivalik Platinum',
    streetArea: 'Near Vastrapur Lake, Bodakdev',
    landmark: 'Opposite Alpha One Mall',
    city: 'Ahmedabad',
    pincode: '380015',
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

  // Handler: Confirm & Process Payment
  const handleConfirmPayment = async () => {
    setIsProcessingPayment(true);
    setPaymentErrorMessage('');

    try {
      // Create fresh idempotency key
      const idempotencyKey = `pay_btn_${currentOrder.id}_${Date.now()}`;
      const result = await orderPaymentService.processPayment(
        currentOrder.id,
        idempotencyKey,
        paymentMethod
      );

      setIsProcessingPayment(false);
      if (result.success) {
        setCurrentOrder({ ...result.order });
        setActiveTab('SUCCESS');
      } else {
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
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white pb-6">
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

          <span className="text-[10px] font-extrabold bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 px-2.5 py-1 rounded-full border border-purple-200 dark:border-purple-500/30 shrink-0">
            Apollo Vastrapur
          </span>
        </div>

        {/* Full-Width Spacious Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-purple-50 dark:bg-[#120F1D] p-1 rounded-2xl border border-purple-100 dark:border-[#27203D]">
          <button
            type="button"
            onClick={() => setActiveTab('CHECKOUT')}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all ${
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
            className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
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
      <main className="px-4 pt-4">
        {/* VIEW 1: CHECKOUT SCREEN */}
        {activeTab === 'CHECKOUT' && (
          <div className="space-y-4">
            {/* Delivery vs Free Store Pickup Toggle */}
            <div className="p-3 rounded-3xl bg-white border border-purple-200 grid grid-cols-2 gap-2 shadow-2xs">
              <button
                type="button"
                onClick={() => setFulfillmentMode('delivery')}
                className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                  fulfillmentMode === 'delivery'
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'bg-[#FAF8FF] text-slate-700 border-purple-100'
                }`}
              >
                <div className="text-xs font-black">Home Delivery</div>
                <div className={`text-[10px] mt-0.5 ${fulfillmentMode === 'delivery' ? 'text-purple-100' : 'text-slate-500'}`}>
                  Free ≥ ₹99 (small order ₹15–₹22)
                </div>
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentMode('pickup')}
                className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                  fulfillmentMode === 'pickup'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-[#FAF8FF] text-slate-700 border-purple-100'
                }`}
              >
                <div className="text-xs font-black">Store Pickup</div>
                <div className={`text-[10px] mt-0.5 ${fulfillmentMode === 'pickup' ? 'text-emerald-100' : 'text-emerald-700 font-bold'}`}>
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
            />

            {/* Payment Method Selector & Gateway Action */}
            <PaymentMethodSelector
              selectedMethod={paymentMethod}
              onSelectMethod={setPaymentMethod}
              totalPayable={priceBreakdown.totalPayable}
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
            onTrackOrder={() => setActiveTab('LIVE_TRACKING')}
            onViewInvoice={() => setIsInvoiceOpen(true)}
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
