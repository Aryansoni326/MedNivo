import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, AlertTriangle, CheckCircle2, Radio, ArrowRight, PackageX } from 'lucide-react';
import { mednivoApi } from '../../api-client/mednivoApi';
import { AgentTracePanel } from './AgentTracePanel';

interface LiveFulfilmentReplanCardProps {
  requestId?: string;
}

export const LiveFulfilmentReplanCard: React.FC<LiveFulfilmentReplanCardProps> = ({
  requestId = 'req_seed_001',
}) => {
  const [data, setData] = useState<any>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastReplanBanner, setLastReplanBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFulfilment = useCallback(async () => {
    if (!mednivoApi.getAccessToken()) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await mednivoApi.getFulfilment(requestId);
      setData(resp);
      if (resp?.activePlan?.version > 1 && resp?.activePlan?.changeReason) {
        setLastReplanBanner(resp.activePlan.changeReason);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load live fulfilment plan');
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  const handleInitDemoPlan = async () => {
    setLoading(true);
    setError(null);
    try {
      await mednivoApi.initFulfilmentPlan(requestId);
      await loadFulfilment();
    } catch (err: any) {
      setError(err?.message || 'Could not initialize live plan');
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFulfilment();
  }, [loadFulfilment]);

  useEffect(() => {
    const unsub = mednivoApi.subscribePatientEvents(requestId, (eventType, payload) => {
      if (eventType === 'connected') {
        setSseConnected(true);
        return;
      }
      if (eventType === 'plan_replanned') {
        setLastReplanBanner(payload?.changeSummary || 'Fulfilment plan updated automatically.');
        void loadFulfilment();
        return;
      }
      if (eventType === 'demo_reset' || eventType === 'plan_created') {
        setLastReplanBanner(null);
        void loadFulfilment();
      }
    });
    return unsub;
  }, [requestId, loadFulfilment]);

  if (!mednivoApi.getAccessToken()) {
    return null;
  }

  const activePlan = data?.activePlan;

  return (
    <div className="rounded-2xl border border-purple-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-purple-100 text-purple-800">
            <Radio className={`w-3 h-3 ${sseConnected ? 'text-emerald-600 animate-pulse' : 'text-slate-400'}`} />
            <span>{sseConnected ? 'Live SSE Connected' : 'Connecting SSE...'}</span>
          </span>
          <h3 className="text-sm font-black text-slate-900">
            Live Prescription Fulfilment ({requestId})
          </h3>
        </div>

        <div className="flex items-center space-x-2">
          {!activePlan && (
            <button
              type="button"
              onClick={() => void handleInitDemoPlan()}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer"
            >
              {loading ? 'Planning...' : 'Activate Live Plan'}
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadFulfilment()}
            disabled={loading}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {lastReplanBanner && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 space-y-1">
          <div className="flex items-center space-x-1.5 text-xs font-black uppercase tracking-wide text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>What Changed &amp; Why (Auto-Replanned Live)</span>
          </div>
          <p className="text-xs font-semibold">{lastReplanBanner}</p>
        </div>
      )}

      {activePlan ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600 bg-purple-50/70 px-3 py-2 rounded-xl">
            <span>
              Plan <span className="text-purple-700 font-black">v{activePlan.version}</span> •{' '}
              {activePlan.coveredCount}/{activePlan.totalItems} items covered •{' '}
              {activePlan.pharmacyCount} pharmacy(s)
            </span>
            <span className="text-slate-900 font-black">Total: ₹{activePlan.totalPriceInr}</span>
          </div>

          <div className="divide-y divide-slate-100">
            {(activePlan.items || []).map((item: any) => (
              <div key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-extrabold text-slate-900 truncate">
                    {item.prescriptionItem?.medicineName || item.productId}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.status === 'PLANNED' ? (
                      <span className="inline-flex items-center space-x-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{item.pharmacy?.name || item.pharmacyId}</span>
                        <ArrowRight className="w-2.5 h-2.5" />
                        <span>₹{item.unitPriceInr} × {item.quantity}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1 text-rose-600 font-semibold">
                        <PackageX className="w-3 h-3" />
                        <span>Unavailable across participating pharmacies</span>
                      </span>
                    )}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                    item.status === 'PLANNED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          Click &ldquo;Activate Live Plan&rdquo; to generate Plan v1 and listen for live PharmaOS updates over SSE.
        </p>
      )}

      <AgentTracePanel requestId={requestId} />
    </div>
  );
};
