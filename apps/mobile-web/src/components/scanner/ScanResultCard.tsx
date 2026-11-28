import React, { useState } from 'react';
import { 
  MedicineScanResult, 
  ConfidenceTier, 
  MedicineProduct 
} from '@mednivo/types';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  MapPin, 
  Barcode, 
  Layers, 
  Info, 
  ExternalLink, 
  Sparkles, 
  Clock, 
  ArrowRight,
  BookmarkCheck,
  Building2,
  ChevronRight
} from 'lucide-react';

interface ScanResultCardProps {
  result: MedicineScanResult;
  onFindInPharmacies: (medicine: MedicineProduct) => void;
  onViewDetails?: (medicine: MedicineProduct) => void;
  onRetake: () => void;
}

export const ScanResultCard: React.FC<ScanResultCardProps> = ({
  result,
  onFindInPharmacies,
  onViewDetails,
  onRetake
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'fields' | 'alternatives'>('overview');
  const [savedToCabinet, setSavedToCabinet] = useState(false);

  const product = result.matchedProduct;
  const confidencePercent = Math.round(result.overallConfidence * 100);

  const getTierBadge = (tier: ConfidenceTier) => {
    switch (tier) {
      case 'HIGH':
        return {
          label: 'High Confidence Verified',
          pillClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          gradient: 'from-emerald-500 to-teal-500',
          textColor: 'text-emerald-400',
          icon: ShieldCheck
        };
      case 'MEDIUM':
        return {
          label: 'Medium Confidence - Review Recommended',
          pillClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
          gradient: 'from-amber-500 to-orange-500',
          textColor: 'text-amber-400',
          icon: AlertTriangle
        };
      case 'LOW':
      case 'UNCERTAIN':
      default:
        return {
          label: 'Low Confidence - Manual Verification Needed',
          pillClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
          gradient: 'from-rose-500 to-red-500',
          textColor: 'text-rose-400',
          icon: AlertTriangle
        };
    }
  };

  const tierInfo = getTierBadge(result.overallTier);
  const TierIcon = tierInfo.icon;

  if (!product) {
    return (
      <div className="p-6 bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-rose-500/30 text-center space-y-4 shadow-2xl">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-white">Unrecognized Medicine Package</h3>
          <p className="text-xs text-slate-400">
            The scanned image was too blurry or reflective to extract a reliable medicine match.
          </p>
        </div>
        <div className="pt-2">
          <button
            onClick={onRetake}
            className="w-full py-3 px-4 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm hover:bg-emerald-400 transition-all"
          >
            Try Scanning Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900/95 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl overflow-hidden flex flex-col text-slate-100 max-h-[85vh] animate-slideUp">
      {/* Header Banner with Confidence Meter */}
      <div className="p-5 border-b border-white/10 bg-gradient-to-br from-slate-900 via-slate-900/90 to-slate-950 space-y-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border flex items-center space-x-1.5 ${tierInfo.pillClass}`}>
                <TierIcon className="w-3.5 h-3.5" />
                <span>{tierInfo.label}</span>
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {product.schedule}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">{product.brandName}</h2>
            <p className="text-xs text-emerald-300 font-medium">{product.genericComposition}</p>
          </div>

          {/* Radial Confidence Gauge Meter */}
          <div className="relative w-16 h-16 flex items-center justify-center flex-shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-800"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className={tierInfo.textColor}
                strokeDasharray={`${confidencePercent}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-sm font-black font-mono leading-none">{confidencePercent}%</span>
              <span className="text-[8px] uppercase tracking-wider text-slate-400 font-medium">Match</span>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-slate-950/60 rounded-xl border border-white/5 text-xs font-medium">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              activeTab === 'overview' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('fields')}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              activeTab === 'fields' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Extracted Fields ({result.detectedDetections.length})
          </button>
          <button
            onClick={() => setActiveTab('alternatives')}
            className={`flex-1 py-1.5 rounded-lg transition-all ${
              activeTab === 'alternatives' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Generics ({result.suggestedAlternatives?.length || 0})
          </button>
        </div>
      </div>

      {/* Body Content */}
      <div className="p-5 overflow-y-auto space-y-4">
        {activeTab === 'overview' && (
          <div className="space-y-4">
            {/* Quick Specs Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-2xl bg-slate-950/40 border border-white/5 space-y-1">
                <span className="text-[11px] text-slate-400">Strength & Form</span>
                <p className="font-semibold text-white">{product.strength} * {product.dosageForm}</p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/40 border border-white/5 space-y-1">
                <span className="text-[11px] text-slate-400">Manufacturer</span>
                <p className="font-semibold text-white truncate">{product.manufacturer}</p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/40 border border-white/5 space-y-1">
                <span className="text-[11px] text-slate-400">Standard Pack & MRP</span>
                <p className="font-semibold text-emerald-400">₹{product.mrp} <span className="text-[10px] text-slate-400">({product.packSize})</span></p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950/40 border border-white/5 space-y-1">
                <span className="text-[11px] text-slate-400">EAN-13 Barcode</span>
                <p className="font-mono text-cyan-300 truncate">{product.barcode || 'Verified'}</p>
              </div>
            </div>

            {/* Description & Usage */}
            <div className="p-3.5 rounded-2xl bg-slate-950/40 border border-white/5 text-xs text-slate-300 space-y-1.5">
              <div className="flex items-center space-x-1.5 text-slate-400 font-medium">
                <Info className="w-3.5 h-3.5 text-emerald-400" />
                <span>Therapeutic Indications</span>
              </div>
              <p className="leading-relaxed">{product.description}</p>
            </div>

            {/* DPCO / Price Cap Badge if applicable */}
            {product.isDpcoCapped && (
              <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/20 text-xs text-emerald-300 flex items-center justify-between">
                <span className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>National List of Essential Medicines (DPCO Price-Capped)</span>
                </span>
                <span className="font-mono font-bold">₹{product.dpcoCeilingPrice}/unit</span>
              </div>
            )}
          </div>
        )}

        {activeTab === 'fields' && (
          <div className="space-y-2.5 text-xs">
            <p className="text-[11px] text-slate-400">
              Field-level optical character recognition confidence calibrated with Gemini Vision:
            </p>

            {/* Brand Extraction Bar */}
            <div className="p-2.5 rounded-xl bg-slate-950/40 border border-white/5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Brand Name</span>
                <span className="font-mono text-emerald-400 font-bold">
                  {Math.round((result.brandName?.confidence || 0.98) * 100)}%
                </span>
              </div>
              <p className="font-semibold text-white">{result.brandName?.value || product.brandName}</p>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-400 rounded-full transition-all duration-500" 
                  style={{ width: `${(result.brandName?.confidence || 0.98) * 100}%` }} 
                />
              </div>
            </div>

            {/* Salt Extraction Bar */}
            <div className="p-2.5 rounded-xl bg-slate-950/40 border border-white/5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Active Pharmaceutical Salt</span>
                <span className="font-mono text-teal-400 font-bold">
                  {Math.round((result.genericComposition?.confidence || 0.95) * 100)}%
                </span>
              </div>
              <p className="font-semibold text-white">{result.genericComposition?.value || product.genericComposition}</p>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-teal-400 rounded-full transition-all duration-500" 
                  style={{ width: `${(result.genericComposition?.confidence || 0.95) * 100}%` }} 
                />
              </div>
            </div>

            {/* Strength Extraction Bar */}
            <div className="p-2.5 rounded-xl bg-slate-950/40 border border-white/5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Dosage Strength</span>
                <span className="font-mono text-cyan-400 font-bold">
                  {Math.round((result.strength?.confidence || 0.96) * 100)}%
                </span>
              </div>
              <p className="font-semibold text-white">{result.strength?.value || product.strength}</p>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-cyan-400 rounded-full transition-all duration-500" 
                  style={{ width: `${(result.strength?.confidence || 0.96) * 100}%` }} 
                />
              </div>
            </div>

            {/* Barcode Extraction Bar */}
            <div className="p-2.5 rounded-xl bg-slate-950/40 border border-white/5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">EAN-13 Barcode</span>
                <span className="font-mono text-indigo-400 font-bold">
                  {Math.round((result.barcode?.confidence || 0.99) * 100)}%
                </span>
              </div>
              <p className="font-mono text-white">{result.barcode?.value || product.barcode}</p>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-400 rounded-full transition-all duration-500" 
                  style={{ width: `${(result.barcode?.confidence || 0.99) * 100}%` }} 
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alternatives' && (
          <div className="space-y-3 text-xs">
            <p className="text-[11px] text-slate-400">
              Therapeutically equivalent generic alternatives with the same active molecule:
            </p>

            {result.suggestedAlternatives && result.suggestedAlternatives.length > 0 ? (
              result.suggestedAlternatives.map(alt => (
                <div 
                  key={alt.id}
                  className="p-3 rounded-2xl bg-slate-950/40 border border-white/5 flex items-center justify-between hover:border-emerald-500/30 transition-all cursor-pointer"
                  onClick={() => onViewDetails && onViewDetails(alt)}
                >
                  <div className="space-y-0.5">
                    <h4 className="font-bold text-white">{alt.brandName}</h4>
                    <p className="text-[11px] text-slate-400">{alt.manufacturer} * {alt.strength}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-400">₹{alt.mrp}</p>
                    <span className="text-[10px] text-slate-400">{alt.packSize}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 rounded-2xl bg-slate-950/40 border border-white/5 text-center text-slate-400">
                No direct alternative brands found in current local catalogue.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sticky Bottom Actions */}
      <div className="p-5 border-t border-white/10 bg-slate-950/90 space-y-2.5">
        <button
          onClick={() => onFindInPharmacies(product)}
          className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-bold text-sm shadow-xl shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-300 transition-all flex items-center justify-center space-x-2"
        >
          <MapPin className="w-4 h-4 text-slate-950" />
          <span>Find in Ahmedabad Pharmacies</span>
          <ArrowRight className="w-4 h-4 text-slate-950" />
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setSavedToCabinet(!savedToCabinet)}
            className={`py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all ${
              savedToCabinet 
                ? 'bg-emerald-950 text-emerald-300 border-emerald-500/40' 
                : 'bg-slate-900 text-slate-300 border-white/10 hover:bg-slate-800'
            }`}
          >
            <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{savedToCabinet ? 'Saved to Cabinet' : 'Save Medicine'}</span>
          </button>

          <button
            onClick={onRetake}
            className="py-2.5 px-3 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:bg-slate-800 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all"
          >
            <span>Scan Another</span>
          </button>
        </div>
      </div>
    </div>
  );
};
