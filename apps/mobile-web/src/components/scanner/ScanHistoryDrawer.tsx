import React from 'react';
import { ScanHistoryItem } from '@mednivo/types';
import { Clock, ShieldCheck, ChevronRight, Trash2, ArrowUpRight, History } from 'lucide-react';

interface ScanHistoryDrawerProps {
  history: ScanHistoryItem[];
  onSelectHistoryItem: (item: ScanHistoryItem) => void;
  onClearHistory: () => void;
  onClose: () => void;
}

export const ScanHistoryDrawer: React.FC<ScanHistoryDrawerProps> = ({
  history,
  onSelectHistoryItem,
  onClearHistory,
  onClose
}) => {
  return (
    <div className="bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl overflow-hidden flex flex-col text-slate-100 max-h-[80vh] animate-slideUp">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
        <div className="flex items-center space-x-2">
          <History className="w-4 h-4 text-emerald-400" />
          <h3 className="font-bold text-white text-base">Scan History</h3>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-300">
            {history.length}
          </span>
        </div>

        {history.length > 0 && (
          <button
            onClick={onClearHistory}
            className="text-xs text-rose-400 hover:text-rose-300 flex items-center space-x-1 p-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* List */}
      <div className="p-4 overflow-y-auto space-y-2.5">
        {history.length === 0 ? (
          <div className="py-12 text-center space-y-2 text-slate-400">
            <Clock className="w-8 h-8 mx-auto text-slate-600" />
            <p className="text-sm font-medium">No previous scans found</p>
            <p className="text-xs text-slate-500">Scan any medicine pack or barcode to build your history</p>
          </div>
        ) : (
          history.map(item => {
            const formattedDate = new Date(item.timestamp).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div
                key={item.id}
                onClick={() => onSelectHistoryItem(item)}
                className="p-3 rounded-2xl bg-slate-950/40 border border-white/5 hover:border-emerald-500/30 transition-all cursor-pointer flex items-center justify-between group"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-800 flex-shrink-0 border border-white/10">
                    <img 
                      src={item.thumbnailUrl} 
                      alt={item.medicineName} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300" 
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-white text-sm group-hover:text-emerald-400 transition-colors">
                        {item.medicineName}
                      </h4>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        item.confidenceTier === 'HIGH' 
                          ? 'bg-emerald-500/20 text-emerald-400' 
                          : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {Math.round(item.overallConfidence * 100)}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                      {item.genericComposition}
                    </p>
                    <span className="text-[10px] text-slate-500 flex items-center space-x-1">
                      <Clock className="w-2.5 h-2.5" />
                      <span>{formattedDate}</span>
                    </span>
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-slate-900 text-slate-400 group-hover:text-emerald-400 group-hover:bg-emerald-500/10 transition-all">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Close */}
      <div className="p-3 border-t border-white/10 bg-slate-950/80">
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 text-xs font-semibold transition-all"
        >
          Close History
        </button>
      </div>
    </div>
  );
};
