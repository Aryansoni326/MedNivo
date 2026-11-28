import React, { useState } from 'react';
import { 
  FulfilmentComparisonResult, 
  SinglePharmacyFulfilmentOption, 
  MultiPharmacyFulfilmentOption,
  PharmacyBranch
} from '@mednivo/types';
import { 
  ShieldCheck, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  ArrowRight, 
  Building2, 
  Layers, 
  Car, 
  Split, 
  Info,
  Check
} from 'lucide-react';

interface FulfilmentComparisonStepProps {
  comparison: FulfilmentComparisonResult;
  onSelectOption: (option: SinglePharmacyFulfilmentOption | MultiPharmacyFulfilmentOption) => void;
  onBackToReview: () => void;
}

export const FulfilmentComparisonStep: React.FC<FulfilmentComparisonStepProps> = ({
  comparison,
  onSelectOption,
  onBackToReview
}) => {
  const [selectedType, setSelectedType] = useState<'PRACTICAL_SINGLE' | 'FRAGMENTED_MULTI'>('PRACTICAL_SINGLE');

  const practicalSingle = comparison.singlePharmacyOptions[0];
  const fragmentedMulti = comparison.multiPharmacyOptions[0];

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 text-slate-100">
      {/* Title & Responsible Fulfilment Directive */}
      <div className="space-y-2 text-center">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Intelligent Fulfilment Optimization</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Fulfilment Options Comparison</h2>
        <p className="text-xs text-slate-400 max-w-xl mx-auto">
          MedNivo evaluates live inventory across Ahmedabad pharmacies, strictly prioritizing practical options 
          (fewest locations, nearest distance) over fragmented split trips.
        </p>
      </div>

      {/* Mode Toggle Switcher */}
      <div className="flex p-1.5 bg-slate-900 rounded-2xl border border-white/10 max-w-md mx-auto text-xs font-semibold">
        <button
          onClick={() => setSelectedType('PRACTICAL_SINGLE')}
          className={`flex-1 py-2 px-4 rounded-xl transition-all flex items-center justify-center space-x-1.5 ${
            selectedType === 'PRACTICAL_SINGLE'
              ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Recommended Single Stop (1)</span>
        </button>

        <button
          onClick={() => setSelectedType('FRAGMENTED_MULTI')}
          className={`flex-1 py-2 px-4 rounded-xl transition-all flex items-center justify-center space-x-1.5 ${
            selectedType === 'FRAGMENTED_MULTI'
              ? 'bg-slate-800 text-white shadow-lg'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Split className="w-4 h-4" />
          <span>Multi-Pharmacy Comparison (2 Stops)</span>
        </button>
      </div>

      {/* Option 1: THE PRACTICAL CHOICE (RECOMMENDED HERO CARD) */}
      {selectedType === 'PRACTICAL_SINGLE' && practicalSingle && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 border-2 border-emerald-500/60 shadow-2xl relative overflow-hidden space-y-5">
            {/* Top Recommended Pill */}
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500 text-slate-950 flex items-center space-x-1.5 shadow-md">
                <ShieldCheck className="w-4 h-4" />
                <span>★ Practical Choice: 1 Single Stop (100% In Stock)</span>
              </span>

              <span className="text-xs text-emerald-400 font-mono font-bold">
                {practicalSingle.distanceKm} km away * {practicalSingle.travelTimeMins} mins
              </span>
            </div>

            {/* Pharmacy Info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-xl font-bold text-white">{practicalSingle.pharmacy.name}</h3>
                <p className="text-xs text-slate-400 flex items-center space-x-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span>{practicalSingle.pharmacy.address}</span>
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-[11px] text-slate-400">Total Order Subtotal</span>
                <p className="text-2xl font-black text-emerald-400">₹{practicalSingle.subtotalInr}</p>
                <span className="text-[11px] text-slate-400 line-through">MRP ₹{practicalSingle.mrpInr}</span>
              </div>
            </div>

            {/* Medicines in Stock Checklist */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-300">
                Medicines Fulfilled at This Counter ({practicalSingle.fulfilledItemsCount}/{practicalSingle.totalItemsCount}):
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {practicalSingle.items.map((item, idx) => (
                  <div 
                    key={idx}
                    className="p-3 rounded-2xl bg-slate-950/50 border border-emerald-500/20 flex items-center space-x-2.5"
                  >
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                    <div className="truncate">
                      <p className="font-bold text-white truncate">{item.medicineName}</p>
                      <span className="text-[10px] text-emerald-400 font-mono">Verified Stock</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Why Practicality Matters Explanation */}
            <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 text-xs text-emerald-200 flex items-start space-x-2.5">
              <Info className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Why MedNivo recommends this:</strong> Completing your full prescription at a single verified location saves 
                driving across city traffic, eliminates second counter wait times, and guarantees you begin your course without missing a single medicine.
              </p>
            </div>

            {/* Primary Action Button */}
            <button
              onClick={() => onSelectOption(practicalSingle)}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black text-sm shadow-xl shadow-emerald-500/25 hover:from-emerald-400 hover:to-teal-300 transition-all flex items-center justify-center space-x-2"
            >
              <span>Reserve at {practicalSingle.pharmacy.name} (1 Stop)</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </button>
          </div>

          {/* Alternate Single-Pharmacy Option (e.g. 2nd closest) */}
          {comparison.singlePharmacyOptions.length > 1 && (
            <div className="p-4 rounded-3xl bg-slate-900/60 border border-white/10 flex items-center justify-between text-xs">
              <div className="space-y-0.5">
                <span className="text-[10px] text-slate-400 uppercase font-mono">Alternative 1-Stop Store</span>
                <h4 className="font-bold text-white text-sm">{comparison.singlePharmacyOptions[1].pharmacy.name}</h4>
                <p className="text-slate-400">{comparison.singlePharmacyOptions[1].distanceKm} km away * ₹{comparison.singlePharmacyOptions[1].subtotalInr}</p>
              </div>

              <button
                onClick={() => onSelectOption(comparison.singlePharmacyOptions[1])}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-all"
              >
                Select Instead
              </button>
            </div>
          )}
        </div>
      )}

      {/* Option 2: FRAGMENTED MULTI-PHARMACY (SPLIT ORDER TRADE-OFF VIEW) */}
      {selectedType === 'FRAGMENTED_MULTI' && fragmentedMulti && (
        <div className="p-6 rounded-3xl bg-slate-900/90 border border-amber-500/40 shadow-2xl space-y-5">
          {/* Trade-off Warning Banner */}
          <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 space-y-2 text-xs">
            <div className="flex items-center space-x-2 text-amber-400 font-bold">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Multi-Pharmacy Fragmented Trade-Off</span>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">
              {fragmentedMulti.tradeOffWarning}
            </p>
          </div>

          {/* Side-by-Side Comparison Matrix */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 space-y-2">
              <div className="flex items-center space-x-1.5 text-emerald-400 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Single Stop (Practical)</span>
              </div>
              <ul className="space-y-1 text-slate-300">
                <li>• 1 Location (0.8 km)</li>
                <li>• 8 mins total trip</li>
                <li>• 1 single checkout</li>
                <li>• Subtotal: ₹{practicalSingle?.subtotalInr || 384}</li>
              </ul>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-2">
              <div className="flex items-center space-x-1.5 text-amber-400 font-bold">
                <Split className="w-4 h-4" />
                <span>Split Order (Fragmented)</span>
              </div>
              <ul className="space-y-1 text-slate-300">
                <li>• 2 Locations ({fragmentedMulti.totalDistanceKm} km)</li>
                <li>• {fragmentedMulti.totalTravelTimeMins} mins total trip</li>
                <li>• 2 separate checkout lines</li>
                <li>• Subtotal: ₹{fragmentedMulti.combinedSubtotalInr} (Saves ₹{fragmentedMulti.potentialSavingsVsSingle})</li>
              </ul>
            </div>
          </div>

          {/* Stops Breakdown */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Required Stops:</h4>
            {fragmentedMulti.stops.map((stop, sIdx) => (
              <div 
                key={sIdx}
                className="p-3.5 rounded-2xl bg-slate-950/60 border border-white/5 flex items-center justify-between text-xs"
              >
                <div className="space-y-0.5">
                  <span className="text-[10px] text-amber-400 font-bold font-mono">STOP {sIdx + 1}</span>
                  <h5 className="font-bold text-white">{stop.pharmacy.name}</h5>
                  <p className="text-slate-400">{stop.itemsFulfilled.map(i => i.medicineName).join(', ')}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-white">₹{stop.subtotalInr}</p>
                  <span className="text-[10px] text-slate-400">{stop.distanceKm} km</span>
                </div>
              </div>
            ))}
          </div>

          {/* Action Button */}
          <button
            onClick={() => onSelectOption(fragmentedMulti)}
            className="w-full py-3.5 px-6 rounded-2xl bg-amber-500 text-slate-950 font-bold text-sm shadow-xl hover:bg-amber-400 transition-all flex items-center justify-center space-x-2"
          >
            <span>Proceed with Split Order (2 Stops)</span>
            <ArrowRight className="w-4 h-4 text-slate-950" />
          </button>
        </div>
      )}

      {/* Footer Back */}
      <div className="text-center pt-2">
        <button
          onClick={onBackToReview}
          className="text-xs text-slate-400 hover:text-white underline"
        >
          ← Back to Prescription Review
        </button>
      </div>
    </div>
  );
};
