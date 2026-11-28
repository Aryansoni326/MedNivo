import React from 'react';
import { MedicineCabinetItem } from '@mednivo/types';
import { Bookmark, ShoppingBag, MapPin, X, ArrowRight, ShieldCheck } from 'lucide-react';

interface WatchlistDrawerProps {
  items: MedicineCabinetItem[];
  onRemoveFromWatchlist: (itemId: string) => void;
  onReserveRefill: (medicineName: string) => void;
  onClose: () => void;
}

export const WatchlistDrawer: React.FC<WatchlistDrawerProps> = ({
  items,
  onRemoveFromWatchlist,
  onReserveRefill,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/10 rounded-3xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col text-slate-100 shadow-2xl animate-scaleUp">
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2">
            <Bookmark className="w-4 h-4 text-amber-400 fill-amber-400/20" />
            <h3 className="font-bold text-white text-base">Watchlisted Medicines</h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-slate-800 text-slate-300">
              {items.length}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-3 text-xs">
          {items.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Bookmark className="w-8 h-8 mx-auto text-slate-600" />
              <p className="font-medium text-sm">No watchlisted medicines yet.</p>
              <p className="text-slate-500 text-xs">Tap the bookmark on any cabinet medicine to track inventory and price changes.</p>
            </div>
          ) : (
            items.map(med => (
              <div
                key={med.id}
                className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/5 flex items-center justify-between group hover:border-amber-500/30 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="font-bold text-white text-sm">{med.brandName}</h4>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      In Stock Nearby
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px]">{med.genericComposition} * {med.strength}</p>
                  <span className="text-[10px] text-amber-300 flex items-center space-x-1">
                    <span>{med.supply.daysRemaining} days left in current bottle</span>
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => onReserveRefill(med.brandName)}
                    className="px-3 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs flex items-center space-x-1 hover:bg-emerald-400 transition-all shadow-md"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Reserve</span>
                  </button>

                  <button
                    onClick={() => onRemoveFromWatchlist(med.id)}
                    className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
                    title="Remove from Watchlist"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-white/10 bg-slate-950/80">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-semibold text-xs hover:bg-slate-700 transition-all"
          >
            Close Watchlist
          </button>
        </div>
      </div>
    </div>
  );
};
