import React, { useState } from 'react';
import { 
  Package, 
  CheckCircle2, 
  Bike, 
  MapPin, 
  Phone, 
  ShieldCheck, 
  Clock, 
  KeyRound, 
  AlertTriangle,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import type { DeliveryOrder, DeliveryStatus } from '@mednivo/types';

interface LiveTrackingMapTimelineProps {
  order: DeliveryOrder;
  fulfillmentMode?: 'delivery' | 'pickup';
  isPharmacyApproved?: boolean;
  onVerifyOtp: (otp: string) => boolean;
  onAdvanceState?: (nextStatus: DeliveryStatus) => void;
  onCancelOrder: (reason: string) => void;
}

export const LiveTrackingMapTimeline: React.FC<LiveTrackingMapTimelineProps> = ({
  order,
  fulfillmentMode = 'delivery',
  isPharmacyApproved = false,
  onVerifyOtp,
  onAdvanceState,
  onCancelOrder,
}) => {
  const [otpInput, setOtpInput] = useState<string>('');
  const [otpError, setOtpError] = useState<string>('');
  const [cancelModalOpen, setCancelModalOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('Prescription dosage revised by physician');

  const steps =
    fulfillmentMode === 'pickup'
      ? [
          {
            key: 'ORDER_PLACED',
            label: 'Pharmacy Approved Order',
            desc: isPharmacyApproved ? `Approved by ${order.pharmacyName}` : `Awaiting approval from ${order.pharmacyName}`,
          },
          { key: 'PHARMACIST_PACKAGING', label: 'Order is Being Prepared', desc: 'Packing medicines & sealing counter bag' },
          { key: 'OUT_FOR_DELIVERY', label: 'Order is Ready for Pick Up', desc: 'Ready at pharmacy counter - show 4-digit OTP' },
          { key: 'DELIVERED', label: 'Picked Up & Invoice Issued', desc: 'OTP verified at counter' },
        ]
      : [
          {
            key: 'ORDER_PLACED',
            label: 'Pharmacy Approved Order',
            desc: isPharmacyApproved ? `Approved by ${order.pharmacyName}` : `Awaiting approval from ${order.pharmacyName}`,
          },
          { key: 'PHARMACIST_PACKAGING', label: 'Order is Being Shipped', desc: 'Packing medicines in sealed pouch' },
          { key: 'RIDER_ASSIGNED', label: 'Order is Shipped', desc: `Handed over to delivery rider (${order.proofOfDelivery.riderName})` },
          { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'Delivery partner on the way on motorcycle' },
          { key: 'DELIVERED', label: 'Delivered & Invoice Issued', desc: 'OTP verified at doorstep' },
        ];

  const getStepStatus = (stepKey: string) => {
    const sequence = ['ORDER_PLACED', 'PHARMACIST_PACKAGING', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
    const currentIndex = sequence.indexOf(order.deliveryStatus);
    const stepIndex = sequence.indexOf(stepKey);

    if (order.deliveryStatus === 'CANCELLED') return 'cancelled';
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'active';
    return 'pending';
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpInput.trim()) return;
    const ok = onVerifyOtp(otpInput.trim());
    if (ok) {
      setOtpError('');
    } else {
      setOtpError('Invalid OTP. Please check the 4-digit code provided on invoice.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Route Map Banner */}
      <div className="relative h-44 rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 shadow-inner flex flex-col justify-between p-3.5">
        {/* Animated Map SVG Graphic */}
        <div className="absolute inset-0 opacity-40">
          <svg className="w-full h-full" viewBox="0 0 400 200" fill="none">
            {/* Road Network */}
            <path d="M20 180 Q100 120 180 140 T320 80 T380 40" stroke="#334155" strokeWidth="12" strokeLinecap="round" />
            <path d="M50 40 Q120 80 200 70 T350 160" stroke="#334155" strokeWidth="8" strokeLinecap="round" />
            
            {/* Active Delivery Path with Pulsing Stroke */}
            <path 
              d="M30 160 Q120 130 200 110 T320 60" 
              stroke="#059669" 
              strokeWidth="4" 
              strokeDasharray="6 6"
              className="animate-pulse"
            />
            
            {/* Pharmacy Node */}
            <circle cx="30" cy="160" r="8" fill="#10b981" />
            <text x="42" y="165" fill="#e2e8f0" fontSize="10" fontWeight="bold">{order.pharmacyName}</text>
            
            {/* Customer Node */}
            <circle cx="320" cy="60" r="8" fill="#f59e0b" />
            <text x="240" y="55" fill="#e2e8f0" fontSize="10" fontWeight="bold">Your Location</text>

            {/* Rider Motorcycle Marker when Out for Delivery */}
            {order.deliveryStatus === 'OUT_FOR_DELIVERY' && (
              <g transform="translate(185, 95)">
                <circle cx="15" cy="15" r="22" fill="#10b981" opacity="0.28" className="animate-ping" />
                <circle cx="15" cy="15" r="15" fill="#059669" stroke="#ffffff" strokeWidth="2" />
                <text x="15" y="20" textAnchor="middle" fontSize="14">🏍️</text>
              </g>
            )}
          </svg>
        </div>

        {/* Live Status Overlay Header */}
        <div className="relative z-10 flex items-center justify-between">
          <span className="text-xs font-bold bg-emerald-500/90 text-white px-2.5 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-xs">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            {order.deliveryStatus === 'OUT_FOR_DELIVERY' ? 'Rider On The Way' : order.deliveryStatus.replace(/_/g, ' ')}
          </span>
          {order.riderLocation && (
            <span className="text-xs font-bold text-slate-200 bg-slate-800/80 px-2.5 py-1 rounded-full backdrop-blur-xs">
              ETA: {order.riderLocation.etaMinutes} mins ({order.riderLocation.distanceRemainingKm} km)
            </span>
          )}
        </div>

        {/* Rider Details Card on Map */}
        <div className="relative z-10 bg-slate-800/90 backdrop-blur-md rounded-xl p-2.5 border border-slate-700/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-600/30 text-emerald-400 flex items-center justify-center font-bold text-xs border border-emerald-500/40">
              <Bike className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-white block">
                {order.proofOfDelivery.riderName}
              </span>
              <span className="text-[10px] text-slate-300">
                {order.proofOfDelivery.riderVehicleNumber} • 4.9⭐ (2.1k trips)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => alert(`Calling rider: ${order.proofOfDelivery.riderPhoneMasked}`)}
            className="text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
          >
            <Phone className="w-3 h-3" /> Call
          </button>
        </div>
      </div>

      {/* Doorstep Proof of Delivery OTP Input */}
      {order.deliveryStatus === 'OUT_FOR_DELIVERY' && !order.proofOfDelivery.isOtpVerified && (
        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-emerald-600" />
              Doorstep 4-Digit Proof of Delivery OTP
            </span>
            <span className="text-xs font-mono font-extrabold bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded">
              Your Code: {order.proofOfDelivery.deliveryOtp}
            </span>
          </div>
          <p className="text-[11px] text-emerald-800 mb-2">
            Test simulation: Enter the 4-digit OTP below as the rider would upon verifying the cold-chain package.
          </p>
          <form onSubmit={handleOtpSubmit} className="flex gap-2">
            <input
              type="text"
              maxLength={4}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="e.g. 8841"
              className="flex-1 text-xs font-mono font-bold tracking-widest text-center px-3 py-2 rounded-xl border border-emerald-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors"
            >
              Verify OTP
            </button>
          </form>
          {otpError && <p className="text-[11px] text-red-600 font-semibold mt-1.5">{otpError}</p>}
        </div>
      )}

      {/* Delivered Success Message */}
      {order.deliveryStatus === 'DELIVERED' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
          <div>
            <h4 className="text-xs font-bold text-emerald-950">Medicine Delivered & Verified</h4>
            <p className="text-[11px] text-emerald-800">
              Cold-chain seal {order.proofOfDelivery.digitalSealCode} verified. Handover confirmed.
            </p>
          </div>
        </div>
      )}

      {/* Timeline Steps */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          Order & Delivery Milestones
        </h3>
        <div className="space-y-4 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
          {steps.map((st) => {
            const status = getStepStatus(st.key);
            return (
              <div key={st.key} className="flex items-start gap-3 relative z-10">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                    status === 'completed'
                      ? 'bg-emerald-600 text-white'
                      : status === 'active'
                      ? 'bg-emerald-100 text-emerald-800 ring-4 ring-emerald-50'
                      : 'bg-slate-100 text-slate-400 border border-slate-300'
                  }`}
                >
                  {status === 'completed' ? <CheckCircle2 className="w-3.5 h-3.5" /> : '•'}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${status === 'active' ? 'text-emerald-800' : 'text-slate-800'}`}>
                      {st.label}
                    </span>
                    {status === 'active' && onAdvanceState && st.key !== 'DELIVERED' && (
                      <button
                        type="button"
                        onClick={() => {
                          const seq: DeliveryStatus[] = ['ORDER_PLACED', 'PHARMACIST_PACKAGING', 'RIDER_ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
                          const next = seq[seq.indexOf(order.deliveryStatus) + 1];
                          if (next) onAdvanceState(next);
                        }}
                        className="text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200"
                      >
                        Advance Step ➔
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">{st.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cancellation & Refund Trigger */}
      {order.deliveryStatus !== 'DELIVERED' && order.deliveryStatus !== 'CANCELLED' && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setCancelModalOpen(true)}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 underline"
          >
            Cancel Order & Request Instant Refund
          </button>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-4 shadow-xl border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Cancel Order & Refund
            </h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to cancel this order? The full amount of ₹{order.priceBreakdown.totalPayable.toFixed(2)} will be refunded immediately back to your original payment method.
            </p>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Reason for cancellation
              </label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full text-xs p-2 rounded-xl border border-slate-200 text-slate-800"
              >
                <option value="Prescription dosage revised by physician">Prescription dosage revised by physician</option>
                <option value="Ordered duplicate medicine by mistake">Ordered duplicate medicine by mistake</option>
                <option value="Delivery ETA too long">Delivery ETA too long</option>
                <option value="Purchased locally from chemist">Purchased locally from chemist</option>
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={() => {
                  setCancelModalOpen(false);
                  onCancelOrder(cancelReason);
                }}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Refund Completed Banner */}
      {order.deliveryStatus === 'CANCELLED' && order.refundDetails.status === 'CREDITED_TO_SOURCE' && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
            <RotateCcw className="w-4 h-4 text-emerald-600" />
            Refund Credited to Original Payment Source
          </div>
          <p className="text-xs text-slate-700">
            Amount: <span className="font-extrabold text-slate-900">₹{order.refundDetails.amount.toFixed(2)}</span>
          </p>
          <p className="text-[11px] font-mono text-slate-600">
            Bank Reference (UTR): {order.refundDetails.bankReferenceNumber}
          </p>
          <p className="text-[11px] font-mono text-slate-600">
            Refund ID: {order.refundDetails.refundId}
          </p>
        </div>
      )}
    </div>
  );
};
