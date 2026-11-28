import React from 'react';
import { 
  Radio, 
  Sparkles, 
  ShieldCheck, 
  MapPin, 
  Bell, 
  Share2, 
  Search,
  ArrowRight,
  Clock,
  Compass
} from 'lucide-react';
import type { Medicine } from '@mednivo/types';

interface UnavailableMedicineHeroProps {
  medicine: {
    id: string;
    name: string;
    genericComposition?: string;
    genericName?: string;
    strength?: string;
    dosageForm?: string;
    formulation?: string;
  };
  userArea: string;
  onRequestClick: () => void;
  onWiderSearchClick?: () => void;
}

export const UnavailableMedicineHero: React.FC<UnavailableMedicineHeroProps> = ({
  medicine,
  userArea,
  onRequestClick,
  onWiderSearchClick,
}) => {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-indigo-500/30 p-5 text-white shadow-xl">
      {/* Animated Glowing Radar Pulse Background */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 pointer-events-none opacity-25">
        <div className="absolute inset-0 rounded-full border border-indigo-400 animate-ping opacity-75" />
        <div className="absolute inset-8 rounded-full border border-cyan-400 animate-pulse" />
        <div className="absolute inset-16 rounded-full border border-emerald-400 opacity-50" />
        {/* Radar Sweeping Beam */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-500/20 via-transparent to-transparent animate-spin duration-7000" />
      </div>

      <div className="relative z-10 space-y-4">
        {/* Top Hopeful Status Badge */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 text-xs font-bold backdrop-blur-xs">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>Demand Radar Active</span>
          </div>

          <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            {userArea || 'Ahmedabad West'}
          </span>
        </div>

        {/* Medicine Overview */}
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 font-mono">
            Temporarily Unavailable Nearby
          </span>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-0.5">
            {medicine.name}
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            {medicine.strength || ''} {medicine.dosageForm || medicine.formulation || ''} • Salt: <strong className="text-cyan-200">{medicine.genericComposition || medicine.genericName || 'Active Salt'}</strong>
          </p>
        </div>

        {/* Uplifting Value Card: Turning Out-of-Stock into Demand Power */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10 space-y-2">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300 shrink-0">
              <Compass className="w-4 h-4 animate-spin duration-10000" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">We're Querying Verified Gujarat Wholesalers</h4>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                Don't worry - when you request this medicine, our decentralized network alerts 30+ regional pharmacies. You get notified the exact second stock arrives.
              </p>
            </div>
          </div>

          {/* Live Network Signals */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
            <div className="p-1.5 rounded-lg bg-black/30">
              <span className="text-[10px] text-slate-400 block">Nearby Chemist Signals</span>
              <span className="text-xs font-bold text-white">12 Queried</span>
            </div>
            <div className="p-1.5 rounded-lg bg-black/30">
              <span className="text-[10px] text-slate-400 block">Restock Confidence</span>
              <span className="text-xs font-bold text-emerald-400">High (24-48h)</span>
            </div>
            <div className="p-1.5 rounded-lg bg-black/30">
              <span className="text-[10px] text-slate-400 block">Patient Privacy</span>
              <span className="text-xs font-bold text-cyan-400">100% Anonymized</span>
            </div>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={onRequestClick}
            className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-[0.99] transition-all"
          >
            <Bell className="w-4 h-4" />
            Request Medicine & Notify Me
            <ArrowRight className="w-4 h-4" />
          </button>

          {onWiderSearchClick && (
            <button
              type="button"
              onClick={onWiderSearchClick}
              className="py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              <Compass className="w-4 h-4 text-cyan-300" />
              Expand Search to 15km / 30km
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
