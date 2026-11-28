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
  onTrackOrder: () => void;
  onViewInvoice: () => void;
}

export const PaymentSuccessScreen: React.FC<PaymentSuccessProps> = ({
  order,
  onTrackOrder,
  onViewInvoice,
}) => {
  return (
    <div className="space-y-5 py-2">
      {/* Celebratory Checkmark */}
      <div className="text-center pt-2">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm ring-8 ring-emerald-50">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
          Payment Confirmed!
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Your medicine order is being cold-chain packed at {order.pharmacyName}.
        </p>
      </div>

      {/* Order & Transaction Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs text-slate-500">Order ID</span>
          <span className="text-xs font-mono font-bold text-slate-900">{order.orderCode}</span>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs text-slate-500">Amount Paid</span>
          <span className="text-sm font-extrabold text-emerald-700">
            ₹{order.priceBreakdown.totalPayable.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs text-slate-500">Transaction ID</span>
          <span className="text-[11px] font-mono text-slate-600 truncate max-w-[200px]">
            {order.gatewayTransactionId || 'TXN-RZP-9941'}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs text-slate-500">Payment Mode</span>
          <span className="text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
            {order.paymentMethod.replace('_', ' ')}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">Estimated Delivery</span>
          <span className="text-xs font-bold text-slate-900 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            45 mins (Express Cold-Chain)
          </span>
        </div>
      </div>

      {/* Doorstep OTP Badge */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-sm text-center">
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-1">
          Doorstep Verification Code
        </span>
        <div className="text-3xl font-mono font-extrabold tracking-widest text-white my-1">
          {order.proofOfDelivery.deliveryOtp}
        </div>
        <p className="text-[11px] text-slate-300">
          Share this 4-digit OTP with rider Vikram Patel upon cold-chain seal inspection.
        </p>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onTrackOrder}
          className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
        >
          <MapPin className="w-4 h-4" />
          Track Live Delivery Route
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onViewInvoice}
          className="w-full py-3 px-4 rounded-2xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
        >
          <FileText className="w-4 h-4 text-emerald-600" />
          View Form 20 GST Tax Invoice
        </button>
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
