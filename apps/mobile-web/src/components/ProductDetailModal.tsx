import React from 'react';
import { MedicineProduct } from '@mednivo/types';
import { MedicineVisual } from './MedicineVisual';
import { X, ShieldAlert, ShieldCheck, Scale, QrCode, Building, Info, FileText, CheckCircle2 } from 'lucide-react';

interface ProductDetailModalProps {
  medicine: MedicineProduct | null;
  onClose: () => void;
  onToggleCompare: (med: MedicineProduct) => void;
  isCompared: boolean;
  alternatives?: MedicineProduct[];
  onSelectAlternative?: (med: MedicineProduct) => void;
  lang?: 'en' | 'hi' | 'gu';
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  medicine,
  onClose,
  onToggleCompare,
  isCompared,
  alternatives = [],
  onSelectAlternative,
  lang = 'en',
}) => {
  if (!medicine) return null;

  const unitPrice = Math.round(((medicine.discountedPrice || medicine.mrp) / Math.max(1, medicine.unitsPerPack)) * 100) / 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header Bar */}
        <div className="p-4 sm:p-6 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between">
          <div className="flex items-start space-x-3.5">
            <MedicineVisual form={medicine.dosageForm} size="lg" />
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1 mb-1">
                <span className="px-2.5 py-0.5 rounded-lg bg-brand text-white font-black text-xs">
                  {medicine.strength}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {medicine.dosageForm}
                </span>
                {medicine.rxRequired && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300">
                    Rx REQUIRED
                  </span>
                )}
                {medicine.isDpcoCapped && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                    DPCO CAPPED (₹ {medicine.dpcoCeilingPrice}/unit)
                  </span>
                )}
              </div>

              <h2 className="text-xl font-extrabold text-slate-950 dark:text-white leading-tight">
                {medicine.brandName}
              </h2>
              <p className="text-xs font-semibold text-brand dark:text-emerald-400 mt-0.5">
                {medicine.genericComposition}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          
          {/* Key Product Parameters Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-semibold uppercase">Pack Size</span>
              <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{medicine.packSize}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-semibold uppercase">Formulation</span>
              <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{medicine.dosageForm}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-semibold uppercase">Schedule</span>
              <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{medicine.schedule}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
              <span className="text-[10px] text-slate-400 font-semibold uppercase">Barcode</span>
              <p className="text-xs font-mono font-bold text-slate-900 dark:text-white mt-0.5">{medicine.barcode}</p>
            </div>
          </div>

          {/* Description & Clinical Category */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-1 flex items-center space-x-1.5">
              <Info className="w-4 h-4 text-brand" />
              <span>Clinical Purpose & Category</span>
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {medicine.description}
            </p>
            <p className="text-[11px] text-slate-500 mt-2 font-medium">
              Category: <span className="font-semibold text-slate-700 dark:text-slate-300">{medicine.therapeuticCategory}</span>
            </p>
          </div>

          {/* Manufacturer & Storage Conditions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start space-x-2.5">
              <Building className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Manufacturer</span>
                <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">{medicine.manufacturer}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start space-x-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
              <div>
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Storage Conditions</span>
                <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">{medicine.storageConditions}</p>
              </div>
            </div>
          </div>

          {/* ZERO SILENT SUBSTITUTION RULE SECTION */}
          {alternatives.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 mb-3 flex items-start space-x-2">
                <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                    No Silent Substitutions Permitted
                  </p>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5 leading-normal">
                    MedNivo never silently auto-substitutes brands. The items below share the active salt formulation, but consult your prescribing doctor or retail pharmacist before altering brands.
                  </p>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2">
                Equivalent Salt Options in Gujarat Network
              </h4>
              <div className="space-y-2">
                {alternatives.map(alt => (
                  <div
                    key={alt.id}
                    onClick={() => onSelectAlternative && onSelectAlternative(alt)}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand/40 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between cursor-pointer transition"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{alt.brandName}</p>
                      <p className="text-[10px] text-slate-400">{alt.manufacturer} • {alt.packSize}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">₹ {alt.discountedPrice || alt.mrp}</p>
                      <span className="text-[10px] text-brand font-semibold">View</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-6 pt-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
          <div>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-lg font-black text-slate-950 dark:text-white">
                ₹ {medicine.discountedPrice || medicine.mrp}
              </span>
              {medicine.discountedPrice && (
                <span className="text-xs text-slate-400 line-through">
                  ₹ {medicine.mrp}
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-500">₹ {unitPrice} / unit</p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onToggleCompare(medicine)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition ${
                isCompared
                  ? 'bg-brand text-white shadow-xs'
                  : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Scale className="w-4 h-4" />
              <span>{isCompared ? 'Remove from Compare' : 'Add to Compare'}</span>
            </button>

            <button
              onClick={() => alert(`Smart Reserve initiated for ${medicine.brandName}! Directing to verified pharmacy hold...`)}
              className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-bold shadow-md shadow-brand/20 transition flex items-center space-x-1.5"
            >
              <QrCode className="w-4 h-4" />
              <span>Smart Reserve</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
