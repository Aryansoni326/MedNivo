import React from 'react';
import { 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  FileText, 
  MapPin, 
  RefreshCw, 
  RotateCcw, 
  HelpCircle,
  Clock,
  ArrowRight
} from 'lucide-react';
import type { DeliveryOrder } from '@mednivo/types';

interface PaymentSuccessProps {
  order: DeliveryOrder;
  fulfillmentMode?: 'delivery' | 'pickup';
  saasOrderOtp?: string;
  draftNumber?: string;
  isDelivered?: boolean;
  orderStatusLabel?: string;
  onTrackOrder: () => void;
  onViewInvoice: () => void;
  onGoToRequests?: () => void;
}

export const PaymentSuccessScreen: React.FC<PaymentSuccessProps> = ({
  order,
  fulfillmentMode = 'delivery',
  saasOrderOtp,
  draftNumber,
  isDelivered = false,
  orderStatusLabel,
  onTrackOrder,
  onViewInvoice,
  onGoToRequests,
}) => {
  const displayOtp = saasOrderOtp || order.proofOfDelivery.deliveryOtp;
  return (
    <div className="space-y-5 py-2">
      {/* Celebratory Animated Green Confirmation Hero */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-teal-50 border border-emerald-200 shadow-sm text-center space-y-3">
        <div className="flex items-center justify-center mb-1">
          <img src="/mednivo-logo.png" alt="MedNivo" className="h-7 w-auto object-contain" />
        </div>

        <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-emerald-400/25 animate-ping" />
          <span className="absolute inset-1 rounded-full bg-emerald-200/60 animate-pulse" />
          <div className="relative w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/30 ring-4 ring-white">
            <CheckCircle2 className="w-9 h-9" />
          </div>
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Order Confirmed
          </span>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {fulfillmentMode === 'pickup'
              ? 'Your Store Pickup Order is Confirmed!'
              : 'Your Order is Confirmed!'}
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Synced live with <strong className="text-slate-900">{order.pharmacyName}</strong>.
          </p>
        </div>
      </div>

      {/* Order & Transaction Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs text-slate-500">Order ID</span>
          <span className="text-xs font-mono font-bold text-slate-900">{order.orderCode}</span>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs text-slate-500">Fulfilment Type</span>
          <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-purple-100 text-purple-700">
            {fulfillmentMode === 'pickup' ? 'Store Pickup' : 'Home Delivery'}
          </span>
        </div>

        {draftNumber && (
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs text-slate-500">Pharmacy Draft Bill</span>
            <span className="text-xs font-mono font-bold text-amber-700">
              {draftNumber} ({orderStatusLabel || 'Awaiting Pharmacy Confirmation'})
            </span>
          </div>
        )}

        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs text-slate-500">Amount Payable / Paid</span>
          <span className="text-sm font-extrabold text-emerald-700">
            ₹{order.priceBreakdown.totalPayable.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs text-slate-500">Payment Mode</span>
          <span className="text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
            {order.paymentMethod.replace('_', ' ')}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {fulfillmentMode === 'pickup' ? 'Counter Pickup Ready In' : 'Estimated Delivery'}
          </span>
          <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            {fulfillmentMode === 'pickup' ? '15 mins Counter Pickup' : '25-45 mins (Express)'}
          </span>
        </div>
      </div>

      {/* 4-Digit Delivery / Pickup OTP Badge */}
      <div className="bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 text-white rounded-3xl p-5 shadow-md border border-emerald-700/40 text-center space-y-2.5">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-300 block">
          {fulfillmentMode === 'pickup'
            ? '4-Digit Store Pickup Verification OTP'
            : '4-Digit Home Delivery Verification OTP'}
        </span>
        <div className="flex items-center justify-center gap-2.5">
          {String(displayOtp)
            .slice(0, 4)
            .split('')
            .map((digit, i) => (
              <span
                key={i}
                className="w-12 h-14 rounded-2xl bg-white/10 border border-emerald-400/40 flex items-center justify-center text-3xl font-mono font-black text-white shadow-inner"
              >
                {digit}
              </span>
            ))}
        </div>
        <p className="text-[11px] text-slate-300">
          {fulfillmentMode === 'pickup'
            ? `Show this 4-digit OTP at ${order.pharmacyName} counter to finalize your bill & collect medicines.`
            : `Share this 4-digit OTP upon delivery so ${order.pharmacyName} can verify & print your final bill.`}
        </p>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onTrackOrder}
          className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
        >
          <MapPin className="w-4 h-4" />
          <span>Track Your Order</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {onGoToRequests && (
          <button
            type="button"
            onClick={onGoToRequests}
            className="w-full py-3 px-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Go to Request Page</span>
          </button>
        )}

        {isDelivered && (
          <button
            type="button"
            onClick={onViewInvoice}
            className="w-full py-3 px-4 rounded-2xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-emerald-600" />
            <span>View Form 20 GST Tax Invoice</span>
          </button>
        )}
      </div>
    </div>
  );
};

interface PaymentFailureProps {
  errorMessage?: string;
  onRetry: () => void;
  onChooseAlternate: () => void;
  onSwitchToCod: () => void;
}

export const PaymentFailureScreen: React.FC<PaymentFailureProps> = ({
  errorMessage,
  onRetry,
  onChooseAlternate,
  onSwitchToCod,
}) => {
  return (
    <div className="space-y-5 py-2">
      {/* Failure Icon */}
      <div className="text-center pt-2">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm ring-8 ring-red-50">
          <XCircle className="w-9 h-9" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
          Payment Was Not Completed
        </h2>
        <p className="text-xs text-slate-600 mt-1 max-w-xs mx-auto">
          {errorMessage || 'Bank server timed out while authorizing the transaction. No funds were debited.'}
        </p>
      </div>

      {/* Reassurance Card */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 space-y-2">
        <h4 className="font-bold flex items-center gap-1.5 text-amber-950">
          <ShieldCheck className="w-4 h-4 text-amber-600" />
          Your Money & Reservation Are Safe:
        </h4>
        <ul className="list-disc list-inside space-y-1 text-slate-700 pl-1">
          <li>If debited by your bank, RBI auto-reversal will credit your account within 2-4 hours.</li>
          <li>Your medicines remain reserved at the pharmacy for 15 minutes.</li>
        </ul>
      </div>

      {/* Recovery Action Options */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onRetry}
          className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Payment
        </button>

        <button
          type="button"
          onClick={onChooseAlternate}
          className="w-full py-3 px-4 rounded-2xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
        >
          <RotateCcw className="w-4 h-4 text-slate-600" />
          Choose Another UPI / NetBanking App
        </button>

        <button
          type="button"
          onClick={onSwitchToCod}
          className="w-full py-3 px-4 rounded-2xl bg-slate-100 border border-slate-200 text-slate-800 hover:bg-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
        >
          Switch to Pay on Delivery (Cash or QR at Doorstep)
        </button>
      </div>
    </div>
  );
};
