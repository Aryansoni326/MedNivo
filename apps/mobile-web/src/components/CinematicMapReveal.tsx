import React, { useState } from 'react';
import { MapPin, Navigation, Building2, CheckCircle2, ShieldCheck } from 'lucide-react';

interface CityHub {
  id: string;
  nameEn: string;
  nameHi: string;
  nameGu: string;
  cx: number;
  cy: number;
  pharmacyCount: number;
  localities: string[];
}

const GUJARAT_HUBS: CityHub[] = [
  {
    id: 'ahmedabad',
    nameEn: 'Ahmedabad',
    nameHi: 'अहमदाबाद',
    nameGu: 'અમદાવાદ',
    cx: 260,
    cy: 160,
    pharmacyCount: 142,
    localities: ['Navrangpura', 'Satellite', 'Bodakdev', 'SG Highway', 'Maninagar'],
  },
  {
    id: 'surat',
    nameEn: 'Surat',
    nameHi: 'सूरत',
    nameGu: 'સુરત',
    cx: 290,
    cy: 270,
    pharmacyCount: 98,
    localities: ['Athwa Lines', 'Adajan', 'Vesu', 'City Light', 'Varachha'],
  },
  {
    id: 'vadodara',
    nameEn: 'Vadodara',
    nameHi: 'वडोदरा',
    nameGu: 'વડોદરા',
    cx: 300,
    cy: 205,
    pharmacyCount: 76,
    localities: ['Alkapuri', 'Sayajigunj', 'Gotri Road', 'Fatehgunj'],
  },
  {
    id: 'rajkot',
    nameEn: 'Rajkot',
    nameHi: 'राजकोट',
    nameGu: 'રાજકોટ',
    cx: 170,
    cy: 195,
    pharmacyCount: 64,
    localities: ['Kalawad Road', 'Yagnik Road', 'University Road'],
  },
];

interface CinematicMapRevealProps {
  selectedCity: string;
  onSelectCity: (cityId: string, cityName: string) => void;
  lang: 'en' | 'hi' | 'gu';
}

export const CinematicMapReveal: React.FC<CinematicMapRevealProps> = ({
  selectedCity,
  onSelectCity,
  lang,
}) => {
  const [activeLocality, setActiveLocality] = useState<string>('');

  const currentHub = GUJARAT_HUBS.find(h => h.id === selectedCity) || GUJARAT_HUBS[0];

  return (
    <div className="relative w-full rounded-2xl bg-gradient-to-b from-[#090D16] to-[#0A1A22] border border-slate-800 p-4 overflow-hidden shadow-2xl">
      {/* Dynamic ambient header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
            Live PostGIS Network
          </span>
        </div>
        <div className="flex items-center space-x-1 text-slate-400 text-xs">
          <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" />
          <span>Gujarat Pilot Node</span>
        </div>
      </div>

      {/* Stylized Gujarat Vector Map */}
      <div className="relative w-full h-56 flex items-center justify-center">
        <svg viewBox="0 0 420 340" className="w-full h-full">
          {/* Subtle geographical boundary contour */}
          <path
            d="M 120 70 C 180 50 250 80 320 80 C 370 120 380 200 350 280 C 320 330 240 330 220 280 C 180 280 140 250 110 210 C 70 190 60 140 120 70 Z"
            fill="#0F4C5C"
            fillOpacity="0.12"
            stroke="#0F4C5C"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Connection vectors between major nodes */}
          <line x1="260" y1="160" x2="300" y2="205" stroke="#0F4C5C" strokeWidth="1.2" strokeOpacity="0.4" />
          <line x1="300" y1="205" x2="290" y2="270" stroke="#0F4C5C" strokeWidth="1.2" strokeOpacity="0.4" />
          <line x1="260" y1="160" x2="170" y2="195" stroke="#0F4C5C" strokeWidth="1.2" strokeOpacity="0.4" />

          {/* City Nodes */}
          {GUJARAT_HUBS.map(hub => {
            const isSelected = hub.id === selectedCity;
            const name = lang === 'gu' ? hub.nameGu : lang === 'hi' ? hub.nameHi : hub.nameEn;

            return (
              <g
                key={hub.id}
                className="cursor-pointer transition-all duration-300"
                onClick={() => onSelectCity(hub.id, hub.nameEn)}
              >
                {/* Radar pulse for selected city */}
                {isSelected && (
                  <circle
                    cx={hub.cx}
                    cy={hub.cy}
                    r="24"
                    fill="#E36414"
                    fillOpacity="0.25"
                    className="animate-radar"
                  />
                )}

                {/* Marker outer circle */}
                <circle
                  cx={hub.cx}
                  cy={hub.cy}
                  r={isSelected ? '10' : '7'}
                  fill={isSelected ? '#E36414' : '#0F4C5C'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="transition-all duration-300 shadow-lg"
                />

                {/* Center dot */}
                <circle cx={hub.cx} cy={hub.cy} r="3" fill="#FFFFFF" />

                {/* City Label */}
                <text
                  x={hub.cx}
                  y={hub.cy - 14}
                  textAnchor="middle"
                  className={`text-[11px] font-bold select-none ${
                    isSelected ? 'fill-brand-gold' : 'fill-slate-300'
                  }`}
                >
                  {name}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Selected City Floating Card */}
        <div className="absolute bottom-2 left-2 right-2 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2.5 flex items-center justify-between shadow-lg">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/30 flex items-center justify-center text-brand-gold">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-white">
                {lang === 'gu' ? currentHub.nameGu : lang === 'hi' ? currentHub.nameHi : currentHub.nameEn}
              </p>
              <p className="text-[10px] text-emerald-400 flex items-center space-x-1">
                <span>{currentHub.pharmacyCount} Verified Pharmacies</span>
                <span className="w-1 h-1 rounded-full bg-slate-500" />
                <span>Live Synced</span>
              </p>
            </div>
          </div>
          <span className="px-2 py-1 rounded bg-brand-accent/20 border border-brand-accent/40 text-[10px] font-bold text-brand-accent">
            Active Hub
          </span>
        </div>
      </div>

      {/* Quick Localities Chips */}
      <div className="mt-3">
        <p className="text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
          Popular Localities in {currentHub.nameEn}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {currentHub.localities.map(loc => (
            <button
              key={loc}
              onClick={() => setActiveLocality(loc)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                activeLocality === loc
                  ? 'bg-brand text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {loc}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
