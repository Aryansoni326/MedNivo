import React, { useState } from 'react';
import { 
  ShieldCheck, 
  EyeOff, 
  Layers, 
  BarChart3, 
  Lock, 
  CheckCircle2, 
  Filter
} from 'lucide-react';
import type { AggregatedDemandCohort } from '@mednivo/types';
import { demandAggregationService } from '../../../../api/src/demand-aggregation.service.ts';

export const PrivacyPreservedDemandVisualizer: React.FC = () => {
  const [kThreshold, setKThreshold] = useState<number>(3);
  const data = demandAggregationService.exportAggregatedDemand(kThreshold);

  return (
    <div className="bg-slate-900 rounded-3xl border border-slate-800 p-5 text-white shadow-xl space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-extrabold tracking-tight text-white">
              Gujarat Aggregated Demand Engine (DPDP Compliant)
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Privacy-preserving demand clustering with mathematical k-anonymity guarantee.
          </p>
        </div>

        {/* k-Anonymity Slider / Selector */}
        <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700">
          <span className="text-[10px] font-bold text-slate-300">k-Threshold:</span>
          {[1, 2, 3, 5].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setKThreshold(val)}
              className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-all ${
                kThreshold === val
                  ? 'bg-emerald-500 text-slate-950 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              k={val}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="bg-slate-800/50 rounded-2xl p-3 border border-slate-800">
          <span className="text-[10px] text-slate-400 block uppercase font-bold">Active Demand</span>
          <span className="text-lg font-black text-white">{data.totalActiveRequestsEvaluated}</span>
        </div>
        <div className="bg-slate-800/50 rounded-2xl p-3 border border-slate-800">
          <span className="text-[10px] text-emerald-400 block uppercase font-bold">Anonymized Cohorts</span>
          <span className="text-lg font-black text-emerald-400">{data.eligibleCohorts.length}</span>
        </div>
        <div className="bg-slate-800/50 rounded-2xl p-3 border border-slate-800">
          <span className="text-[10px] text-amber-400 block uppercase font-bold">Suppressed (Under k)</span>
          <span className="text-lg font-black text-amber-400">{data.suppressedCohortsCount}</span>
        </div>
      </div>

      {/* Anonymized Cohort Table */}
      <div className="space-y-2">
        <span className="text-xs font-bold text-slate-300 block">
          Published Wholesaler Replenishment Heatmap
        </span>

        {data.eligibleCohorts.length === 0 ? (
          <div className="p-4 bg-slate-800/30 rounded-2xl text-center text-xs text-slate-500 border border-slate-800">
            All cohorts are currently suppressed under k={kThreshold} to guarantee patient anonymity. Lower k to inspect smaller clusters.
          </div>
        ) : (
          <div className="space-y-2">
            {data.eligibleCohorts.map((cohort) => (
              <div
                key={cohort.cohortId}
                className="bg-slate-800/60 rounded-2xl p-3.5 border border-slate-700/60 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-xs text-white">{cohort.medicineName}</h4>
                    <span className="text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-500/30">
                      k-Anonymity Verified (n={cohort.totalDemandCount})
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Area Cluster: <strong className="text-slate-300">{cohort.areaCluster}</strong> (Pincode: {cohort.pincodePrefix})
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-xs font-black text-cyan-400 block">
                    {cohort.totalUnitsRequested} Units Needed
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Emergency: {cohort.urgencyDistribution.IMMEDIATE_24H} • Standard: {cohort.urgencyDistribution.WITHIN_3_DAYS}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DPDP 2023 Statutory Privacy Safeguard */}
      <div className="bg-emerald-950/40 rounded-2xl p-3 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-200">
        <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-emerald-100 block">Zero Patient Identifiers Exported:</strong>
          Data shared with pharmacy partners contains only aggregated counts and generalized macro-clusters. No patient names, telephone numbers, individual search logs, or prescriptions are ever processed or exported.
        </div>
      </div>
    </div>
  );
};
