import React from 'react';
import { 
  X, 
  Sparkles, 
  MapPin, 
  Phone, 
  ShieldCheck, 
  Clock, 
  CheckCircle2, 
  ArrowRight,
  Store
} from 'lucide-react';
import type { MedicineDemandRequest } from '@mednivo/types';

interface BackInStockRevealModalProps {
  request: MedicineDemandRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onReserveHold: (pharmacyId: string, medicineId: string) => void;
  onOrderDelivery: (pharmacyId: string, medicineId: string) => void;
}

export const BackInStockRevealModal: React.FC<BackInStockRevealModalProps> = ({
  request,
  isOpen,
  onClose,
  onReserveHold,
  onOrderDelivery,
}) => {
  if (!isOpen || !request) return null;

  const confirmation = request.pharmacyConfirmations[0];
  if (!confirmation) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-emerald-200 overflow-hidden relative space-y-4">
        {/* Uplifting Header Banner */}
        <div className="text-center pt-2">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 shadow-sm ring-8 ring-emerald-50">
            <Sparkles className="w-8 h-8 text-emerald-600 animate-spin duration-10000" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Stock Located & Verified!
          </span>
          <h3 className="text-lg font-black text-slate-900 tracking-tight mt-1">
            {request.medicineName} Is Back!
          </h3>
          <p className="text-xs text-slate-600 max-w-xs mx-auto mt-0.5">
            Confirmed by dispensing pharmacist at {confirmation.pharmacyName}.
          </p>
        </div>

        {/* Pharmacy & Stock Details Card */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2.5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">{confirmation.pharmacyName}</h4>
                <p className="text-[11px] text-slate-500">{confirmation.branchArea}</p>
              </div>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-lg">
              {confirmation.distanceKm} km away
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 block">Verified Available</span>
              <span className="font-extrabold text-slate-900">{confirmation.unitsAvailable} Packs Ready</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Pharmacist Confirmed</span>
              <span className="font-medium text-slate-700 flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" /> Just now
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onReserveHold(confirmation.pharmacyId, request.medicineId);
              onClose();
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-[0.99] transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            Reserve 60-Min Counter Hold (Free)
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              onOrderDelivery(confirmation.pharmacyId, request.medicineId);
              onClose();
            }}
            className="w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            Order Express Cold-Chain Delivery (45m)
          </button>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-full text-center text-xs text-slate-400 hover:text-slate-600 pt-1"
        >
          Dismiss for now
        </button>
      </div>
    </div>
  );
};
