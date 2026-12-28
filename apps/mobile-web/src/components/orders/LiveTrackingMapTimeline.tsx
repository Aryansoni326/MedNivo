import React, { useEffect, useRef, useState } from 'react';
import { 
  CheckCircle2, 
  Bike, 
  Phone, 
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import type { DeliveryOrder, DeliveryStatus } from '@mednivo/types';

interface LiveTrackingMapTimelineProps {
  order: DeliveryOrder;
  fulfillmentMode?: 'delivery' | 'pickup';
  isPharmacyApproved?: boolean;
  pharmacyCoords?: { lat: number; lng: number };
  customerCoords?: { lat: number; lng: number };
  onVerifyOtp: (otp: string) => boolean;
  onAdvanceState?: (nextStatus: DeliveryStatus) => void;
  onCancelOrder: (reason: string) => void;
}

export const LiveTrackingMapTimeline: React.FC<LiveTrackingMapTimelineProps> = ({
  order,
  fulfillmentMode = 'delivery',
  isPharmacyApproved = false,
  pharmacyCoords,
  customerCoords,
  onVerifyOtp: _onVerifyOtp,
  onAdvanceState,
  onCancelOrder,
}) => {
  const [cancelModalOpen, setCancelModalOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('Prescription dosage revised by physician');
  const [riderProgress, setRiderProgress] = useState<number>(
    order.deliveryStatus === 'DELIVERED' ? 1 : order.deliveryStatus === 'OUT_FOR_DELIVERY' ? 0.45 : 0.08
  );
  const [leafletReady, setLeafletReady] = useState<boolean>(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const riderMarkerRef = useRef<any>(null);

  const startLat = pharmacyCoords?.lat ?? 23.0395;
  const startLng = pharmacyCoords?.lng ?? 72.5582;
  const endLat = customerCoords?.lat ?? (order.riderLocation?.lat ? order.riderLocation.lat + 0.014 : 23.0535);
  const endLng = customerCoords?.lng ?? (order.riderLocation?.lng ? order.riderLocation.lng + 0.012 : 72.5702);

  // Smoothly animate delivery partner along route when Out For Delivery
  useEffect(() => {
    if (order.deliveryStatus === 'DELIVERED') {
      setRiderProgress(1);
      return;
    }
    if (order.deliveryStatus !== 'OUT_FOR_DELIVERY') {
      setRiderProgress(0.08);
      return;
    }
    const timer = window.setInterval(() => {
      setRiderProgress(prev => (prev >= 0.92 ? 0.35 : Number((prev + 0.03).toFixed(2))));
    }, 1800);
    return () => window.clearInterval(timer);
  }, [order.deliveryStatus]);

  const currentRiderLat = startLat + (endLat - startLat) * riderProgress;
  const currentRiderLng = startLng + (endLng - startLng) * riderProgress;

  // Initialize original Leaflet OpenStreetMap live map
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);

      const pharmacyIcon = L.divIcon({
        className: 'mednivo-pharmacy-pin',
        html: `<div style="background:#059669;color:#fff;padding:4px 8px;border-radius:9999px;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.25);white-space:nowrap;">🏥 ${order.pharmacyName}</div>`,
        iconSize: [120, 28],
        iconAnchor: [60, 14],
      });

      const customerIcon = L.divIcon({
        className: 'mednivo-customer-pin',
        html: `<div style="background:#7c3aed;color:#fff;padding:4px 8px;border-radius:9999px;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.25);white-space:nowrap;">📍 Your Location</div>`,
        iconSize: [110, 28],
        iconAnchor: [55, 14],
      });

      const riderIcon = L.divIcon({
        className: 'mednivo-rider-pin',
        html: `<div style="background:#0f172a;color:#fff;width:34px;height:34px;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-size:18px;border:3px solid #10b981;box-shadow:0 4px 14px rgba(16,185,129,0.55);">🏍️</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      L.marker([startLat, startLng], { icon: pharmacyIcon }).addTo(map);
      L.marker([endLat, endLng], { icon: customerIcon }).addTo(map);
      L.polyline(
        [
          [startLat, startLng],
          [endLat, endLng],
        ],
        { color: '#059669', weight: 4, dashArray: '8, 8', opacity: 0.9 }
      ).addTo(map);

      const riderMarker = L.marker([currentRiderLat, currentRiderLng], {
        icon: riderIcon,
        zIndexOffset: 1000,
      }).addTo(map);

      riderMarkerRef.current = riderMarker;
      mapInstanceRef.current = map;

      const bounds = L.latLngBounds([
        [startLat, startLng],
        [endLat, endLng],
      ]);
      map.fitBounds(bounds, { padding: [36, 36] });
      setLeafletReady(true);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        riderMarkerRef.current = null;
      }
    };
  }, [order.id, order.pharmacyName, startLat, startLng, endLat, endLng]);

  // Update rider marker position smoothly on live map
  useEffect(() => {
    if (riderMarkerRef.current) {
      riderMarkerRef.current.setLatLng([currentRiderLat, currentRiderLng]);
    }
  }, [currentRiderLat, currentRiderLng]);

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
    if (order.deliveryStatus === 'DELIVERED') return 'completed';
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'active';
    return 'pending';
  };

  const osmFallbackUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(startLng, endLng) - 0.015}%2C${Math.min(startLat, endLat) - 0.015}%2C${Math.max(startLng, endLng) + 0.015}%2C${Math.max(startLat, endLat) + 0.015}&layer=mapnik&marker=${currentRiderLat}%2C${currentRiderLng}`;

  return (
    <div className="space-y-4">
      {/* Live Original Interactive Map */}
      <div className="relative h-72 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-sm flex flex-col justify-between">
        <div ref={mapContainerRef} className="absolute inset-0 z-0 w-full h-full" />
        {!leafletReady && (
          <iframe
            title="Live Order Delivery Map"
            src={osmFallbackUrl}
            className="absolute inset-0 z-0 w-full h-full border-0"
          />
        )}

        {/* Live Status Overlay Header */}
        <div className="relative z-10 flex items-center justify-between p-3 pointer-events-none">
          <span className="text-xs font-bold bg-emerald-600 text-white px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            {order.deliveryStatus === 'DELIVERED'
              ? 'Order Delivered'
              : order.deliveryStatus === 'OUT_FOR_DELIVERY'
                ? 'Rider On The Way'
                : order.deliveryStatus.replace(/_/g, ' ')}
          </span>
          {order.riderLocation && order.deliveryStatus !== 'DELIVERED' && (
            <span className="text-xs font-bold text-slate-900 bg-white/95 border border-slate-200 px-2.5 py-1 rounded-full shadow-md">
              ETA: {order.riderLocation.etaMinutes} mins ({order.riderLocation.distanceRemainingKm} km)
            </span>
          )}
        </div>

        {/* Rider Details Card on Map */}
        <div className="relative z-10 m-3 bg-slate-900/92 backdrop-blur-md rounded-xl p-2.5 border border-slate-700/80 flex items-center justify-between shadow-lg">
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
            className="text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Phone className="w-3 h-3" /> Call
          </button>
        </div>
      </div>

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
