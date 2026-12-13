import React, { useEffect, useState, useCallback } from 'react';
import { Bot, Download, Play, CheckCircle2, Clock, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { mednivoApi } from '../../api-client/mednivoApi';

interface AgentTracePanelProps {
  requestId?: string;
}

export const AgentTracePanel: React.FC<AgentTracePanelProps> = ({
  requestId = 'req_seed_001',
}) => {
  const [steps, setSteps] = useState<any[]>([]);
  const [running, setRunning] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const loadTrace = useCallback(async () => {
    try {
      const resp = await mednivoApi.getAgentTrace(requestId);
      setSteps(resp?.trace || []);
    } catch {
      // ignore when unauthenticated & public trace disabled
    }
  }, [requestId]);

  useEffect(() => {
    void loadTrace();
  }, [loadTrace]);

  useEffect(() => {
    const unsub = mednivoApi.subscribePatientEvents(requestId, (eventType, payload) => {
      if (eventType === 'agent_step' && payload?.agentName) {
        setSteps(prev => {
          const idx = prev.findIndex(
            s => s.stepOrder === payload.stepOrder && s.agentName === payload.agentName
          );
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = { ...next[idx], ...payload };
            return next;
          }
          return [...prev, payload].sort((a, b) => (a.stepOrder || 0) - (b.stepOrder || 0));
        });
      } else if (eventType === 'plan_replanned' || eventType === 'demo_reset') {
        void loadTrace();
      }
    });
    return unsub;
  }, [requestId, loadTrace]);

  const handleRunOrchestrator = async () => {
    setRunning(true);
    setExpanded(true);
    try {
      const res = await mednivoApi.runOrchestrator({ requestId });
      setSteps(res?.trace || []);
    } finally {
      setRunning(false);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify({ requestId, exportedAt: new Date().toISOString(), trace: steps }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mednivo-agent-trace-${requestId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-purple-200/80 bg-[#FAF8FF] p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded(e => !e)}
          className="inline-flex items-center space-x-1.5 text-xs font-black text-purple-900 cursor-pointer"
        >
          <Bot className="w-4 h-4 text-purple-600" />
          <span>7-Agent Execution Trace ({steps.length} steps)</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        <div className="flex items-center space-x-2">
          {mednivoApi.getAccessToken() && (
            <button
              type="button"
              onClick={() => void handleRunOrchestrator()}
              disabled={running}
              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-extrabold cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>{running ? 'Running 7 Agents...' : 'Run 7-Agent Trace'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadJson}
            disabled={steps.length === 0}
            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg border border-purple-200 bg-white hover:bg-purple-50 text-purple-800 text-[11px] font-extrabold disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Download trace JSON</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-1.5 pt-1">
          {steps.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              No agent executions recorded yet for {requestId}. Click &ldquo;Run 7-Agent Trace&rdquo; to execute all 7 agents.
            </p>
          ) : (
            steps.map((s, idx) => (
              <div
                key={s.id || `${s.agentName}_${idx}`}
                className="rounded-lg bg-white border border-purple-100 px-2.5 py-2 text-[11px] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5 font-extrabold text-slate-900">
                    <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px]">
                      #{s.stepOrder}
                    </span>
                    <span>{s.agentName}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {typeof s.durationMs === 'number' && (
                      <span className="text-[10px] font-mono text-slate-500">{s.durationMs}ms</span>
                    )}
                    <span
                      className={`inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                        s.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : s.status === 'FAILED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {s.status === 'COMPLETED' ? (
                        <CheckCircle2 className="w-2.5 h-2.5" />
                      ) : s.status === 'FAILED' ? (
                        <AlertCircle className="w-2.5 h-2.5" />
                      ) : (
                        <Clock className="w-2.5 h-2.5" />
                      )}
                      <span>{s.status}</span>
                    </span>
                  </div>
                </div>
                {s.output && (
                  <pre className="text-[10px] font-mono text-slate-600 bg-slate-50 rounded p-1.5 overflow-x-auto">
                    {JSON.stringify(s.output)}
                  </pre>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
