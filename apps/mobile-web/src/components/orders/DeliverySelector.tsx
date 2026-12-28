import React from 'react';
import { Truck, Zap, ShieldCheck, MapPin, CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import type { DeliverySpeed, UserAddress } from '@mednivo/types';

interface DeliverySelectorProps {
  selectedSpeed: DeliverySpeed;
  onSelectSpeed: (speed: DeliverySpeed) => void;
  selectedAddress: UserAddress;
  onEditAddress?: () => void;
  deliveryInstructions: string;
  onChangeInstructions: (inst: string) => void;
  pharmacyName: string;
}

export const DeliverySelector: React.FC<DeliverySelectorProps> = ({
  selectedSpeed,
  onSelectSpeed,
  selectedAddress,
  onEditAddress,
  deliveryInstructions,
  onChangeInstructions,
  pharmacyName,
}) => {
  return (
    <div className="space-y-4">
      {/* Delivery Speed Options */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-emerald-600" />
            Select Delivery Speed
          </label>
          <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            Dispensing from {pharmacyName}
          </span>
        </div>

        <div className="max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Express 45 Min Cold-Chain */}
          <button
            type="button"
            onClick={() => onSelectSpeed('EXPRESS_45MIN')}
            className={`relative p-3.5 rounded-2xl border-2 text-left transition-all ${
              selectedSpeed === 'EXPRESS_45MIN'
                ? 'border-emerald-600 bg-emerald-50/60 shadow-sm ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            {selectedSpeed === 'EXPRESS_45MIN' && (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 absolute top-3 right-3" />
            )}
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-1.5 bg-amber-100 text-amber-800 rounded-lg">
                <Zap className="w-4 h-4 fill-amber-500 text-amber-600" />
              </span>
              <span className="font-bold text-slate-900 text-sm">Express 45-Min</span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-white px-1.5 py-0.5 rounded">
                Cold-Chain
              </span>
            </div>
            <p className="text-xs text-slate-600 mb-2">
              Temperature-monitored sealed pouch (2°C - 8°C). Priority dispatch courier.
            </p>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-900 border-t border-slate-100 pt-1.5">
              <span className="flex items-center gap-1 text-emerald-700">
                <Clock className="w-3.5 h-3.5" /> Est. 35 - 45 mins
              </span>
              <span>₹35 <span className="text-[10px] font-normal text-slate-500">(Free &gt; ₹400)</span></span>
            </div>
          </button>

          {/* Standard Same Day */}
          <button
            type="button"
            onClick={() => onSelectSpeed('STANDARD_SAME_DAY')}
            className={`relative p-3.5 rounded-2xl border-2 text-left transition-all ${
              selectedSpeed === 'STANDARD_SAME_DAY'
                ? 'border-emerald-600 bg-emerald-50/60 shadow-sm ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            {selectedSpeed === 'STANDARD_SAME_DAY' && (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 absolute top-3 right-3" />
            )}
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-1.5 bg-blue-100 text-blue-800 rounded-lg">
                <Truck className="w-4 h-4 text-blue-600" />
              </span>
              <span className="font-bold text-slate-900 text-sm">Standard Same-Day</span>
            </div>
            <p className="text-xs text-slate-600 mb-2">
              Eco batch delivery. Delivered safely by 7:00 PM today.
            </p>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-900 border-t border-slate-100 pt-1.5">
              <span className="flex items-center gap-1 text-slate-600">
                <Clock className="w-3.5 h-3.5" /> By 7:00 PM Today
              </span>
              <span>₹25 <span className="text-[10px] font-normal text-slate-500">(Free &gt; ₹300)</span></span>
            </div>
          </button>
        </div>
      </div>

      {/* Delivery Address Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Delivery Address
            </span>
            <span className="text-[10px] font-semibold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
              {selectedAddress.type}
            </span>
          </div>
          {onEditAddress && (
            <button
              type="button"
              onClick={onEditAddress}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-0.5"
            >
              Change <ChevronRight className="w-3 h-3" />
            </button>
          )}
        </div>

        <p className="font-bold text-slate-900 text-sm">{selectedAddress.recipientName}</p>
        <p className="text-xs text-slate-600 mt-0.5">
          {selectedAddress.flatBuilding}, {selectedAddress.streetArea}
        </p>
        <p className="text-xs text-slate-500">
          {selectedAddress.landmark ? `Landmark: ${selectedAddress.landmark}, ` : ''}
          {selectedAddress.city}, {selectedAddress.state} - {selectedAddress.pincode}
        </p>
      </div>

      {/* Delivery Instructions Checklist */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          Delivery Notes for Rider (Select Instructions)
        </label>
        <div className="flex flex-wrap gap-2">
          {[
            'Ring bell twice',
            'Hand directly to patient / family',
            'Call on mobile before ringing',
            'Keep thermal box upright',
          ].map(item => {
            const isChecked = deliveryInstructions.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  const parts = deliveryInstructions
                    .split(/\s*\.\s*/)
                    .map(s => s.trim())
                    .filter(Boolean);
                  const next = isChecked
                    ? parts.filter(p => p !== item)
                    : [...parts, item];
                  onChangeInstructions(next.join('. '));
                }}
                className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border transition cursor-pointer ${
                  isChecked
                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                    : 'bg-white hover:bg-purple-50 border-slate-200 text-slate-700'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 ${isChecked ? 'text-white' : 'text-slate-400'}`} />
                <span>{item}</span>
              </button>
            );
          })}
        </div>
        <input
          type="text"
          value={deliveryInstructions}
          onChange={e => onChangeInstructions(e.target.value)}
          placeholder="Add any custom delivery note (optional)..."
          className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-slate-800 placeholder-slate-400"
        />
      </div>

      {/* Trust & Safety Assurance */}
      <div className="bg-emerald-50/50 border border-emerald-100 rounded-xl p-2.5 flex items-center gap-2.5">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span className="text-[11px] text-emerald-900 leading-snug">
          <strong>Cold-Chain Temperature Lock:</strong> Sealed with tamper-evident digital barcode. Temperature log verified upon handover.
        </span>
      </div>
    </div>
  );
};
