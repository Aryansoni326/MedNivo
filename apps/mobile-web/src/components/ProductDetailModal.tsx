import React, { useState, useEffect } from 'react';
import { MedicineProduct } from '@mednivo/types';
import { MedicineVisual } from './MedicineVisual';
import { X, ArrowLeft, ShieldAlert, ShieldCheck, QrCode, Building, Info, Plus, Minus, ShoppingCart } from 'lucide-react';

interface ProductDetailModalProps {
  medicine: MedicineProduct | null;
  onClose: () => void;
  onToggleCompare?: (med: MedicineProduct) => void;
  isCompared?: boolean;
  alternatives?: MedicineProduct[];
  onSelectAlternative?: (med: MedicineProduct) => void;
  onSmartReserve?: (med: MedicineProduct) => void;
  onBuyMedicine?: (med: MedicineProduct, quantity: number, purchaseMode: 'pack' | 'unit') => void;
  lang?: 'en' | 'hi' | 'gu';
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  medicine,
  onClose,
  alternatives = [],
  onSelectAlternative,
  onSmartReserve,
  onBuyMedicine,
  lang = 'en',
}) => {
  const [purchaseMode, setPurchaseMode] = useState<'pack' | 'unit'>('pack');
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    setPurchaseMode('pack');
    setQuantity(1);
  }, [medicine?.id]);

  if (!medicine) return null;

  const localizedBrand =
    lang === 'gu' && medicine.brandNameGu
      ? medicine.brandNameGu
      : lang === 'hi' && medicine.brandNameHi
        ? medicine.brandNameHi
        : medicine.brandName;
  const localizedGeneric =
    lang === 'gu' && medicine.genericCompositionGu
      ? medicine.genericCompositionGu
      : lang === 'hi' && medicine.genericCompositionHi
        ? medicine.genericCompositionHi
        : medicine.genericComposition;
  const isNativeLoc =
    (lang === 'gu' && Boolean(medicine.brandNameGu)) ||
    (lang === 'hi' && Boolean(medicine.brandNameHi));

  const unitPrice = Math.round(((medicine.discountedPrice || medicine.mrp) / Math.max(1, medicine.unitsPerPack)) * 100) / 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/55 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-purple-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-900">
        
        {/* Header Bar with Back Arrow */}
        <div className="p-4 sm:p-5 pb-3 border-b border-purple-100 flex items-start justify-between gap-2 bg-white">
          <div className="flex items-start space-x-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Go back"
              className="w-9 h-9 rounded-2xl bg-[#FAF8FF] border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition shrink-0 mt-0.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <MedicineVisual form={medicine.dosageForm} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center space-x-2 flex-wrap gap-y-1 mb-1">
                <span className="px-2.5 py-0.5 rounded-lg bg-purple-600 text-white font-black text-xs">
                  {medicine.strength}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-100">
                  {medicine.dosageForm}
                </span>
                {medicine.rxRequired && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-red-100 text-red-700">
                    Rx REQUIRED
                  </span>
                )}
                {medicine.isDpcoCapped && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                    DPCO CAPPED (₹ {medicine.dpcoCeilingPrice}/unit)
                  </span>
                )}
              </div>

              <h2
                data-no-translate={isNativeLoc ? 'true' : undefined}
                className="text-lg font-extrabold text-slate-900 leading-tight"
              >
                {localizedBrand}
              </h2>
              <p
                data-no-translate={isNativeLoc ? 'true' : undefined}
                className="text-xs font-semibold text-purple-700 mt-0.5"
              >
                {localizedGeneric}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-1.5 rounded-full hover:bg-purple-50 text-slate-400 hover:text-purple-700 transition shrink-0 cursor-pointer"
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

        {/* Footer Actions with Strip / Exact Loose Tablet Selector */}
        <div className="p-4 sm:p-5 pt-3 border-t border-purple-100 bg-[#FAF8FF] space-y-3">
          {medicine.unitsPerPack > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-1 bg-white border border-purple-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setPurchaseMode('pack');
                    setQuantity(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                    purchaseMode === 'pack'
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-600 hover:bg-purple-50'
                  }`}
                >
                  Full Strip ({medicine.unitsPerPack})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPurchaseMode('unit');
                    setQuantity(3);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                    purchaseMode === 'unit'
                      ? 'bg-purple-600 text-white'
                      : 'text-slate-600 hover:bg-purple-50'
                  }`}
                >
                  Loose Units (₹{unitPrice}/unit)
                </button>
              </div>

              <div className="flex items-center space-x-1.5 bg-white border border-purple-200 rounded-xl px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-6 h-6 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-xs font-black px-1.5 min-w-[22px] text-center">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(q => q + 1)}
                  aria-label="Increase quantity"
                  className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-baseline space-x-1.5">
                <span className="text-lg font-black text-slate-900">
                  ₹{' '}
                  {(
                    (purchaseMode === 'unit' && medicine.unitsPerPack > 1
                      ? unitPrice
                      : medicine.discountedPrice || medicine.mrp) * quantity
                  ).toFixed(2)}
                </span>
              </div>
              <p className="text-[10px] text-slate-500">
                {quantity}{' '}
                {purchaseMode === 'unit' && medicine.unitsPerPack > 1
                  ? `${medicine.dosageForm.toLowerCase()}(s)`
                  : 'strip(s)'}{' '}
                • Free delivery ≥ ₹99
              </p>
            </div>

            <div className="flex items-center space-x-1.5">
              {onBuyMedicine && (
                <button
                  type="button"
                  onClick={() => {
                    onBuyMedicine(medicine, quantity, purchaseMode);
                    onClose();
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs transition flex items-center space-x-1 cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Buy {quantity}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (onSmartReserve) {
                    onSmartReserve(medicine);
                  } else {
                    onClose();
                  }
                }}
                className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20 transition flex items-center space-x-1 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Reserve</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
