import React, { useEffect, useState, useCallback } from 'react';
import { AlertTriangle, RotateCcw, RefreshCw, CheckCircle2 } from 'lucide-react';
import { mednivoApi } from '../../api-client/mednivoApi';
import { AgentTracePanel } from '../../shared/components/AgentTracePanel';
import { PharmaAiAssistantWidget } from './PharmaAiAssistantWidget';

interface PharmaLiveReplanBarProps {
  requestId?: string;
  onToast?: (msg: string) => void;
}

export const PharmaLiveReplanBar: React.FC<PharmaLiveReplanBarProps> = ({
  requestId = 'req_seed_001',
  onToast,
}) => {
  const [plan, setPlan] = useState<any>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    if (!mednivoApi.getAccessToken()) return;
    try {
      const resp = await mednivoApi.getFulfilment(requestId);
      setPlan(resp?.activePlan || null);
    } catch {
      // ignore if not logged in to backend yet
    }
  }, [requestId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!mednivoApi.getAccessToken()) return null;

  const handleInit = async () => {
    setResetting(true);
    try {
      await mednivoApi.initFulfilmentPlan(requestId);
      await load();
      onToast?.('Live fulfilment plan v1 initialized');
    } catch (err: any) {
      onToast?.(err?.message || 'Could not initialize plan');
    } finally {
      setResetting(false);
    }
  };

  const handleReject = async (item: any) => {
    if (!item.pharmacyId || !item.productId) return;
    setBusyId(item.id);
    try {
      const res = await mednivoApi.rejectFulfilmentItem(requestId, {
        pharmacyId: item.pharmacyId,
        productId: item.productId,
        reason: 'Pharmacist marked out of stock at counter',
      });
      await load();
      onToast?.(res?.changeSummary || 'Rejected & replanned live!');
    } catch (err: any) {
      onToast?.(err?.message || 'Could not reject item');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await mednivoApi.resetDemo();
      await load();
      onToast?.('Demo state reset to Plan v1');
    } catch (err: any) {
      onToast?.(err?.message || 'Reset demo requires super_admin');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="mx-4 mt-3 mb-1 p-3.5 rounded-2xl bg-white border border-purple-200 shadow-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-black uppercase">
            Live Replan Engine
          </span>
          <span className="text-xs font-extrabold text-slate-900">
            Request {requestId} {plan ? `• Plan v${plan.version} (₹${plan.totalPriceInr})` : ''}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          {!plan && (
            <button
              type="button"
              onClick={() => void handleInit()}
              disabled={resetting}
              className="px-3 py-1 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold cursor-pointer"
            >
              Init Demo Plan
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleResetDemo()}
            disabled={resetting}
            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl border border-purple-200 hover:bg-purple-50 text-purple-700 text-[11px] font-extrabold cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{resetting ? 'Resetting...' : 'Reset Demo'}</span>
          </button>
          <button
            type="button"
            onClick={() => void load()}
            className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 cursor-pointer"
            title="Refresh plan"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {plan && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {(plan.items || []).map((item: any) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-100 text-xs"
            >
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900 truncate">
                  {item.prescriptionItem?.medicineName || item.productId}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {item.status === 'PLANNED' ? (
                    <span className="text-emerald-700 font-semibold inline-flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{item.pharmacy?.name || item.pharmacyId}</span>
                    </span>
                  ) : (
                    <span className="text-rose-600 font-semibold">UNAVAILABLE</span>
                  )}
                </p>
              </div>
              {item.status === 'PLANNED' && (
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleReject(item)}
                  className="shrink-0 inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-extrabold cursor-pointer"
                >
                  <AlertTriangle className="w-3 h-3" />
                  <span>{busyId === item.id ? 'Replanning...' : 'Reject Item'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <AgentTracePanel requestId={requestId} />
      <PharmaAiAssistantWidget />
    </div>
  );
};
