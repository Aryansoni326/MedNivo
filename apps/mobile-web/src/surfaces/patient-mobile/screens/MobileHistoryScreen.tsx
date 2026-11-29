import React, { useState } from 'react';
import { ArrowLeft, Clock, CheckCircle2, MapPin, Plus } from 'lucide-react';

export interface MobileMedicineRequest {
  id: string;
  medicines: string[];
  attachmentLabel?: string;
  locationText: string;
  status: 'searching' | 'found' | 'not-found';
  matchedStoresCount: number;
  createdAt: string;
}

interface MobileHistoryScreenProps {
  requests: MobileMedicineRequest[];
  onBack?: () => void;
  onCreateNewRequest: () => void;
  embedded?: boolean;
}

export const MobileHistoryScreen: React.FC<MobileHistoryScreenProps> = ({
  requests,
  onBack,
  onCreateNewRequest,
  embedded = false,
}) => {
  const [filter, setFilter] = useState<'all' | 'searching' | 'found' | 'not-found'>('all');

  const fulfilledCount = requests.filter(r => r.status === 'found').length;
  const filtered = requests.filter(r => (filter === 'all' ? true : r.status === filter));

  return (
    <div className={embedded ? 'p-4 space-y-4 text-slate-900' : 'flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-5 space-y-5'}>
      {!embedded && (
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start space-x-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition shrink-0 mt-0.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h1 className="text-2xl font-black text-slate-900 leading-tight">
                My Requests
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Track your medicine searches
              </p>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-white border border-purple-100 shadow-2xs flex items-center justify-center text-sm font-black text-slate-800">
            {requests.length}
          </div>
        </div>
      )}

      {/* Stats Summary Card (Total Requests & Fulfilled) */}
      <div className="grid grid-cols-2 rounded-3xl bg-white border border-purple-100 shadow-xs py-4 divide-x divide-purple-100">
        <div className="text-center px-3">
          <div className="text-2xl font-black text-slate-900">{requests.length}</div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5">Total Requests</div>
        </div>
        <div className="text-center px-3">
          <div className="text-2xl font-black text-emerald-500">{fulfilledCount}</div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5">Fulfilled</div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="p-1.5 rounded-full bg-white border border-purple-100 flex items-center justify-between gap-1">
        {[
          { id: 'all', label: 'All' },
          { id: 'searching', label: 'Searching' },
          { id: 'found', label: 'Found' },
          { id: 'not-found', label: 'Not Found' },
        ].map(tab => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as any)}
              className={`flex-1 py-2 px-2 rounded-full text-xs font-extrabold transition cursor-pointer truncate ${
                active
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-purple-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Request List OR Empty State matching Ref #11 */}
      {filtered.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-24 h-24 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-purple-100/80 flex items-center justify-center text-purple-600">
              <Clock className="w-8 h-8" />
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900">
              No requests found
            </h3>
            <p className="text-xs text-slate-500 max-w-[240px]">
              You haven&apos;t searched for any medicines yet.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateNewRequest}
            className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25 flex items-center space-x-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Send First Medicine Request</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(req => (
            <div
              key={req.id}
              className="p-4 rounded-2xl bg-white border border-purple-100 shadow-xs space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-slate-400">
                  {req.createdAt}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    req.status === 'found'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : req.status === 'searching'
                        ? 'bg-purple-50 text-purple-700 border border-purple-200'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {req.status === 'found'
                    ? `${req.matchedStoresCount} Stores Confirmed`
                    : req.status === 'searching'
                      ? 'Broadcasting Nearby...'
                      : 'Not Found'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {req.medicines.map(med => (
                  <span
                    key={med}
                    className="px-3 py-1 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-black text-slate-900"
                  >
                    {med}
                  </span>
                ))}
                {req.attachmentLabel && (
                  <span className="px-3 py-1 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-700 flex items-center space-x-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{req.attachmentLabel}</span>
                  </span>
                )}
              </div>

              <div className="text-[11px] text-slate-500 flex items-center space-x-1">
                <MapPin className="w-3 h-3 text-purple-500 shrink-0" />
                <span className="truncate">Sent to stores near {req.locationText}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
