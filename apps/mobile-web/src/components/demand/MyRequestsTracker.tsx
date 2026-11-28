import React from 'react';
import { 
  Radio, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  ChevronRight, 
  Compass, 
  AlertCircle,
  XCircle,
  Sparkles,
  Phone
} from 'lucide-react';
import type { MedicineDemandRequest } from '@mednivo/types';

interface MyRequestsTrackerProps {
  requests: MedicineDemandRequest[];
  onWidenRadius: (requestId: string, newRadiusKm: number) => void;
  onCancelRequest: (requestId: string) => void;
  onViewBackInStockReveal: (request: MedicineDemandRequest) => void;
}

export const MyRequestsTracker: React.FC<MyRequestsTrackerProps> = ({
  requests,
  onWidenRadius,
  onCancelRequest,
  onViewBackInStockReveal,
}) => {
  if (requests.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <Radio className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">No Active Demand Requests</h3>
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          When medicines are out of stock, submit a request to track replenishment across our network.
        </p>
      </div>
    );
  }

  const getStatusBadge = (status: MedicineDemandRequest['status']) => {
    switch (status) {
      case 'SUBMITTED':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          label: 'Request Submitted'
        };
      case 'SEARCHING_RADAR':
        return {
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200 animate-pulse',
          label: 'Radar Searching (30+ Chemists)'
        };
      case 'STOCK_LOCATED':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold',
          label: 'Stock Located Nearby!'
        };
      case 'RESTOCKED':
        return {
          bg: 'bg-teal-50 text-teal-800 border-teal-300 font-extrabold',
          label: 'Restocked & Verified'
        };
      case 'CANCELLED':
        return {
          bg: 'bg-slate-100 text-slate-500 border-slate-200',
          label: 'Cancelled'
        };
      default:
        return {
          bg: 'bg-slate-100 text-slate-600 border-slate-200',
          label: status
        };
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Radio className="w-4 h-4 text-emerald-600" />
          My Medicine Requests ({requests.length})
        </h3>
        <span className="text-[11px] font-semibold text-slate-500">
          Live Radar Tracking
        </span>
      </div>

      <div className="space-y-3">
        {requests.map((req) => {
          const badge = getStatusBadge(req.status);
          const hasConfirmedStock = req.pharmacyConfirmations.length > 0;

          return (
            <div
              key={req.id}
              className={`rounded-2xl border p-4 shadow-xs transition-all bg-white ${
                hasConfirmedStock
                  ? 'border-emerald-300 ring-1 ring-emerald-400/30'
                  : 'border-slate-200'
              }`}
            >
              {/* Header row */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-extrabold text-sm text-slate-900">{req.medicineName}</h4>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {req.quantityNeeded} {req.quantityNeeded === 1 ? 'pack' : 'packs'} requested • Urgency: <strong className="text-slate-700">{req.urgency.replace('_', ' ')}</strong>
                  </p>
                </div>

                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                  {new Date(req.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                </span>
              </div>

              {/* Progress Journey Bar */}
              <div className="mt-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 mb-1.5">
                  <span className={req.status !== 'CANCELLED' ? 'text-emerald-700 font-bold' : ''}>
                    1. Submitted
                  </span>
                  <span className={req.status === 'SEARCHING_RADAR' || hasConfirmedStock ? 'text-indigo-700 font-bold' : ''}>
                    2. Regional Radar
                  </span>
                  <span className={hasConfirmedStock ? 'text-emerald-700 font-bold' : ''}>
                    3. Stock Verified
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden flex">
                  <div className="h-full bg-emerald-500 w-1/3" />
                  <div
                    className={`h-full ${
                      req.status === 'SEARCHING_RADAR' || hasConfirmedStock
                        ? 'bg-indigo-500 w-1/3'
                        : 'bg-transparent w-1/3'
                    }`}
                  />
                  <div
                    className={`h-full ${
                      hasConfirmedStock ? 'bg-teal-500 w-1/3' : 'bg-transparent w-1/3'
                    }`}
                  />
                </div>
              </div>

              {/* Confirmed Stock Card or Expanding Search */}
              {hasConfirmedStock ? (
                <div className="mt-3 bg-emerald-50/80 rounded-xl p-3 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-emerald-600" />
                      Physical Stock Confirmed!
                    </span>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">
                      {req.pharmacyConfirmations[0].pharmacyName}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {req.pharmacyConfirmations[0].unitsAvailable} units ready • {req.pharmacyConfirmations[0].distanceKm} km away
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewBackInStockReveal(req)}
                    className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1"
                  >
                    View Details <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Searching within {req.searchRadiusKm} km</span>
                  </div>

                  {req.searchRadiusKm < 30 && (
                    <button
                      type="button"
                      onClick={() => onWidenRadius(req.id, req.searchRadiusKm === 5 ? 15 : 30)}
                      className="text-[11px] font-bold text-indigo-700 hover:text-indigo-900 underline"
                    >
                      Expand to {req.searchRadiusKm === 5 ? '15 km' : '30 km'}
                    </button>
                  )}
                </div>
              )}

              {/* Cancel Request Option */}
              {req.status !== 'CANCELLED' && req.status !== 'RESTOCKED' && (
                <div className="mt-2 text-right">
                  <button
                    type="button"
                    onClick={() => onCancelRequest(req.id)}
                    className="text-[10px] text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    Cancel request
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
