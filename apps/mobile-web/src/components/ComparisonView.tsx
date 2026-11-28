import React from 'react';
import { MedicineProduct, ComparisonAnalysis } from '@mednivo/types';
import { MedicineVisual } from './MedicineVisual';
import { X, AlertTriangle, ShieldCheck, CheckCircle2, TrendingDown } from 'lucide-react';

interface ComparisonViewProps {
  products: MedicineProduct[];
  analysis: ComparisonAnalysis;
  onRemoveProduct: (id: string) => void;
  onClose: () => void;
  onSelectProduct: (med: MedicineProduct) => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  products,
  analysis,
  onRemoveProduct,
  onClose,
  onSelectProduct,
}) => {
  if (products.length === 0) return null;

  return (
    <div className="w-full rounded-3xl bg-white dark:bg-slate-900 border-2 border-brand/30 shadow-2xl p-4 sm:p-6 overflow-hidden">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
        <div>
          <h3 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center space-x-2">
            <span>Clinical & Price Comparison ({products.length} Items)</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Normalized price per unit analysis with dosage safety verification
          </p>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Safety Warnings Alert Stack */}
      {analysis.warnings.length > 0 && (
        <div className="mb-4 space-y-2">
          {analysis.warnings.map((warn, i) => (
            <div
              key={i}
              className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start space-x-2.5 text-xs text-amber-900 dark:text-amber-200"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{warn}</span>
            </div>
          ))}
        </div>
      )}

      {/* Price Savings Callout (If Comparable) */}
      {analysis.sameSalt && analysis.sameStrength && analysis.priceDiffPercent !== undefined && analysis.priceDiffPercent > 0 && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center space-x-2.5 text-xs text-emerald-900 dark:text-emerald-200">
          <TrendingDown className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="font-bold">
            Comparable Formulations: Switching to the most affordable brand saves up to {analysis.priceDiffPercent}% per dose!
          </span>
        </div>
      )}

      {/* Side-by-Side Comparison Grid */}
      <div className={`grid grid-cols-1 sm:grid-cols-${Math.min(products.length, 3)} gap-4 overflow-x-auto`}>
        {analysis.items.map(({ product, normalizedPricePerUnit }) => {
          const isCheapest = product.id === analysis.cheapestProductId && analysis.sameSalt && analysis.sameStrength;

          return (
            <div
              key={product.id}
              className={`p-4 rounded-2xl border-2 flex flex-col justify-between transition-all ${
                isCheapest
                  ? 'border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
              }`}
            >
              <div>
                {/* Remove button & Cheapest Badge */}
                <div className="flex items-center justify-between mb-2">
                  {isCheapest ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-black bg-emerald-500 text-white flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Best Unit Price</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">Option</span>
                  )}

                  <button
                    onClick={() => onRemoveProduct(product.id)}
                    className="p-1 text-slate-400 hover:text-red-500 transition"
                    title="Remove from comparison"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Medicine Visual & Brand */}
                <div className="flex items-center space-x-3 mb-3">
                  <MedicineVisual form={product.dosageForm} size="md" />
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-950 dark:text-white leading-tight">
                      {product.brandName}
                    </h4>
                    <span className="px-2 py-0.5 rounded bg-brand text-white font-bold text-[10px] mt-1 inline-block">
                      {product.strength}
                    </span>
                  </div>
                </div>

                {/* Parameters Comparison Roster */}
                <div className="space-y-2 text-xs divide-y divide-slate-200/60 dark:divide-slate-800">
                  <div className="pt-2 flex justify-between">
                    <span className="text-slate-400">Salt</span>
                    <span className="font-semibold text-slate-900 dark:text-white text-right line-clamp-1 max-w-[160px]">
                      {product.genericComposition}
                    </span>
                  </div>

                  <div className="pt-2 flex justify-between">
                    <span className="text-slate-400">Formulation</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {product.dosageForm}
                    </span>
                  </div>

                  <div className="pt-2 flex justify-between">
                    <span className="text-slate-400">Pack Size</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {product.packSize}
                    </span>
                  </div>

                  <div className="pt-2 flex justify-between">
                    <span className="text-slate-400">Manufacturer</span>
                    <span className="font-semibold text-slate-900 dark:text-white text-right line-clamp-1 max-w-[160px]">
                      {product.manufacturer}
                    </span>
                  </div>

                  <div className="pt-2 flex justify-between">
                    <span className="text-slate-400">Total MRP</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      ₹ {product.mrp}
                    </span>
                  </div>

                  <div className="pt-2 flex justify-between">
                    <span className="text-slate-400">Pharmacy Price</span>
                    <span className="font-extrabold text-brand text-sm">
                      ₹ {product.discountedPrice || product.mrp}
                    </span>
                  </div>

                  <div className="pt-2 flex justify-between bg-slate-100 dark:bg-slate-800/80 p-2 rounded-xl">
                    <span className="font-bold text-slate-700 dark:text-slate-300">Normalized Cost / Unit</span>
                    <span className="font-black text-brand text-sm">
                      ₹ {normalizedPricePerUnit}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => onSelectProduct(product)}
                  className="w-full py-2 rounded-xl bg-brand/10 hover:bg-brand hover:text-white text-brand dark:text-emerald-300 text-xs font-bold transition"
                >
                  View Details & Reserve
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
