import React from 'react';
import { SupplyTracking } from '@mednivo/types';
import { ShoppingBag, AlertTriangle, CheckCircle2, Clock, Sparkles } from 'lucide-react';

interface RefillRingVisualProps {
  supply: SupplyTracking;
  medicineName: string;
  onQuickRefill?: () => void;
  compact?: boolean;
}

export const RefillRingVisual: React.FC<RefillRingVisualProps> = ({
  supply,
  medicineName,
  onQuickRefill,
  compact = false
}) => {
  const { currentPillsRemaining, totalPackSize, daysRemaining, needsRefill } = supply;
  const percentage = Math.min(100, Math.max(0, Math.round((currentPillsRemaining / totalPackSize) * 100)));

  // Gauge Color Theme based on supply status
  const getTheme = () => {
    if (needsRefill || daysRemaining <= 3) {
      return {
        text: 'text-rose-400',
        ring: 'text-rose-500',
        bg: 'text-rose-950/40',
        badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
        label: 'Low Supply - Refill Needed',
        glow: 'shadow-[0_0_20px_rgba(244,63,94,0.3)]'
      };
    }
    if (daysRemaining <= 7) {
      return {
        text: 'text-amber-400',
        ring: 'text-amber-500',
        bg: 'text-amber-950/40',
        badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        label: `${daysRemaining} Days Left`,
        glow: 'shadow-[0_0_20px_rgba(251,191,36,0.3)]'
      };
    }
    return {
      text: 'text-emerald-400',
      ring: 'text-emerald-500',
      bg: 'text-emerald-950/40',
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      label: 'Good Supply (15+ Days)',
      glow: 'shadow-[0_0_15px_rgba(52,211,153,0.2)]'
    };
  };

  const theme = getTheme();

  if (compact) {
    return (
      <div className="flex items-center space-x-2.5">
        <div className="relative w-10 h-10 flex-shrink-0 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
            <path
              className="text-slate-800"
              strokeWidth="4"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
            <path
              className={theme.ring}
              strokeDasharray={`${percentage}, 100`}
              strokeWidth="4"
              strokeLinecap="round"
              stroke="currentColor"
              fill="none"
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            />
          </svg>
          <span className="absolute text-[10px] font-black font-mono leading-none text-white">
            {daysRemaining}d
          </span>
        </div>
        <div className="space-y-0.5">
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${theme.badge}`}>
            {daysRemaining} Days Left
          </span>
          <p className="text-[10px] text-slate-400">{currentPillsRemaining} / {totalPackSize} pills</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`p-4 rounded-3xl bg-slate-900/90 border border-white/10 flex flex-col items-center text-center space-y-3 ${theme.glow}`}>
      {/* Circular Progress Gauge */}
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
          <path
            className="text-slate-800"
            strokeWidth="3.5"
            stroke="currentColor"
            fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />
          <path
            className={theme.ring}
            strokeDasharray={`${percentage}, 100`}
            strokeWidth="3.5"
            strokeLinecap="round"
            stroke="currentColor"
            fill="none"
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-black font-mono text-white leading-tight">
            {daysRemaining}
          </span>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
            Days Left
          </span>
        </div>
      </div>

      {/* Pill Counts & Alert Pill */}
      <div className="space-y-1">
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold border inline-flex items-center space-x-1.5 ${theme.badge}`}>
          {needsRefill && <AlertTriangle className="w-3.5 h-3.5" />}
          <span>{theme.label}</span>
        </span>
        <p className="text-xs text-slate-400 font-medium">
          {currentPillsRemaining} of {totalPackSize} pills remaining
        </p>
      </div>

      {/* Quick 1-Tap Refill Button */}
      {onQuickRefill && (
        <button
          onClick={onQuickRefill}
          className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center space-x-1.5 transition-all shadow-md ${
            needsRefill
              ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 hover:brightness-110 shadow-rose-500/20'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
          style={{ minHeight: '48px' }} // 70yo accessibility
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>{needsRefill ? 'Reserve Refill at Store' : 'Order Next Pack'}</span>
        </button>
      )}
    </div>
  );
};
