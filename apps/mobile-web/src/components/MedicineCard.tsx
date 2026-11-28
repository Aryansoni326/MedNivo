import React from 'react';
import { MedicineProduct } from '@mednivo/types';
import { MedicineVisual } from './MedicineVisual';
import { ShieldCheck, AlertCircle, ChevronRight, Scale, Check, Clock } from 'lucide-react';

interface MedicineCardProps {
  medicine: MedicineProduct;
  onSelect: (med: MedicineProduct) => void;
  onToggleCompare?: (med: MedicineProduct) => void;
  isCompared?: boolean;
  lang?: 'en' | 'hi' | 'gu';
}

export const MedicineCard: React.FC<MedicineCardProps> = ({
  medicine,
  onSelect,
  onToggleCompare,
  isCompared = false,
  lang = 'en',
}) => {
  const brandName = lang === 'gu' && medicine.brandNameGu ? medicine.brandNameGu : lang === 'hi' && medicine.brandNameHi ? medicine.brandNameHi : medicine.brandName;
  const genericName = lang === 'gu' && medicine.genericCompositionGu ? medicine.genericCompositionGu : lang === 'hi' && medicine.genericCompositionHi ? medicine.genericCompositionHi : medicine.genericComposition;

  const unitPrice = Math.round(((medicine.discountedPrice || medicine.mrp) / Math.max(1, medicine.unitsPerPack)) * 100) / 100;

  return (
    <div className={`p-4 rounded-3xl border transition-all duration-200 bg-white dark:bg-[#120F1D] shadow-xs hover:shadow-md ${
      isCompared
        ? 'border-purple-500 ring-2 ring-purple-500/20 bg-purple-50/50 dark:bg-purple-950/30'
        : 'border-purple-100 dark:border-[#27203D] hover:border-purple-300 dark:hover:border-purple-500/40'
    }`}>
      {/* Top Meta Badges Bar */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
          {/* Bold Strength Chip */}
          <span className="px-2.5 py-0.5 rounded-lg bg-brand text-white font-extrabold text-xs shadow-xs tracking-wide">
            {medicine.strength}
          </span>

          {/* Rx Required Marker */}
          {medicine.rxRequired ? (
            <span className="px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 text-[10px] font-black tracking-wider">
              Rx ONLY
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
              OTC
            </span>
          )}

          {/* DPCO Price Ceiling Badge */}
          {medicine.isDpcoCapped && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              DPCO CAPPED
            </span>
          )}
        </div>

        {/* Live Availability Status */}
        <div className="flex items-center space-x-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/60">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Live Synced</span>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex items-start space-x-3.5">
        {/* Expressive Medicine Visual by Formulation */}
        <MedicineVisual form={medicine.dosageForm} size="md" className="shrink-0 mt-0.5" />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div>
              <h3
                onClick={() => onSelect(medicine)}
                className="text-sm font-bold text-slate-950 dark:text-white leading-tight cursor-pointer hover:text-brand transition truncate"
              >
                {brandName}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-2">
                {genericName}
              </p>
            </div>
          </div>

          <div className="mt-2 flex items-center space-x-2 text-[10px] text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">{medicine.packSize}</span>
            <span>•</span>
            <span className="truncate">{medicine.manufacturer}</span>
          </div>
        </div>
      </div>

      {/* Pricing & Comparison Footer Bar */}
      <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
        {/* Price & Unit Breakdown */}
        <div>
          <div className="flex items-baseline space-x-1.5">
            <span className="text-sm font-black text-slate-950 dark:text-white">
              ₹ {medicine.discountedPrice || medicine.mrp}
            </span>
            {medicine.discountedPrice && medicine.discountedPrice < medicine.mrp && (
              <span className="text-[11px] text-slate-400 line-through">
                ₹ {medicine.mrp}
              </span>
            )}
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              (₹ {unitPrice} / {medicine.dosageForm === 'TABLET' || medicine.dosageForm === 'CAPSULE' ? 'unit' : 'pack'})
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          {onToggleCompare && (
            <button
              onClick={() => onToggleCompare(medicine)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 transition ${
                isCompared
                  ? 'bg-brand text-white shadow-xs'
                  : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Add to Comparison Drawer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isCompared ? 'Compared' : 'Compare'}</span>
            </button>
          )}

          <button
            onClick={() => onSelect(medicine)}
            className="px-3 py-1.5 rounded-lg bg-brand/10 dark:bg-brand/20 hover:bg-brand hover:text-white text-brand dark:text-emerald-300 text-xs font-bold transition flex items-center space-x-1"
          >
            <span>View Details</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
