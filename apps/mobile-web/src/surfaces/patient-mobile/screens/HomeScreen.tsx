import React, { useState } from 'react';
import {
  Search,
  MapPin,
  QrCode,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Bell,
  User,
  Lock,
  Receipt,
  HelpCircle,
  Camera,
  FileText,
  Heart,
  Pill
} from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { BrandMotif } from '../../../components/BrandMotif';

interface HomeScreenProps {
  locality: string;
  city: string;
  patientAlias: string;
  isGuest: boolean;
  onRestart: () => void;
  onOpenSearch?: () => void;
  onOpenPharmacies?: () => void;
  onOpenNotifications?: () => void;
  onOpenProfile?: () => void;
  onOpenPrivacy?: () => void;
  onOpenOrders?: () => void;
  onOpenHelp?: () => void;
  onOpenReservation?: () => void;
  onOpenScanner?: () => void;
  onOpenPrescription?: () => void;
  onOpenMedicines?: () => void;
  onOpenCheckout?: () => void;
  onOpenDemand?: () => void;
  t: TranslationKeys;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  locality,
  city,
  patientAlias,
  isGuest,
  onRestart,
  onOpenSearch,
  onOpenPharmacies,
  onOpenNotifications,
  onOpenProfile,
  onOpenPrivacy,
  onOpenOrders,
  onOpenHelp,
  onOpenReservation,
  onOpenScanner,
  onOpenPrescription,
  onOpenMedicines,
  onOpenCheckout,
  onOpenDemand,
  t,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Sample verified Gujarat pharmacies with the 5 canonical stock availability tiers
  const pharmacies = [
    {
      id: 'ph_1',
      name: 'Apollo Pharmacy - Navrangpura',
      address: 'Near Commerce Six Roads, Navrangpura, Ahmedabad',
      distanceKm: 0.8,
      stockStatus: 'LIVE_SYNCED',
      stockLabel: 'Live Synced (4m ago)',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
      dotColor: 'bg-emerald-500',
      medicineSample: 'Augmentin 625 Duo (Strip of 10) • ₹ 201.20',
      hasReserve: true,
    },
    {
      id: 'ph_2',
      name: 'Sanjivani Medical Store - Satellite',
      address: 'Ramdevnagar Cross Road, Satellite, Ahmedabad',
      distanceKm: 1.4,
      stockStatus: 'RECENTLY_CONFIRMED',
      stockLabel: 'Recently Confirmed (35m ago)',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
      dotColor: 'bg-blue-500',
      medicineSample: 'Dolo 650mg Tablet (Strip of 15) • ₹ 34.00',
      hasReserve: true,
    },
    {
      id: 'ph_3',
      name: 'Sterling Health Pharmacy - Bodakdev',
      address: 'Judges Bungalow Road, Bodakdev, Ahmedabad',
      distanceKm: 2.3,
      stockStatus: 'CONFIRMATION_REQUIRED',
      stockLabel: 'Confirmation Required',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      dotColor: 'bg-amber-500',
      medicineSample: 'Telma 40mg (Strip of 15) • ₹ 128.50',
      hasReserve: false,
    },
  ];

  return (
    <div className="flex-1 flex flex-col p-5 bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 overflow-y-auto">
      {/* Top Welcome Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center space-x-2.5">
          <BrandMotif size="sm" animated={false} />
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {isGuest ? 'Guest Explorer' : patientAlias}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-brand/10 text-brand dark:text-emerald-400">
                {isGuest ? 'GUEST' : 'ACTIVE'}
              </span>
            </div>
            <div className="flex items-center space-x-1 text-[11px] text-slate-500 dark:text-slate-400">
              <MapPin className="w-3 h-3 text-brand-accent" />
              <span>{locality}, {city}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {onOpenNotifications && (
            <button
              onClick={onOpenNotifications}
              className="relative p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-brand/40 transition"
              title="Notifications"
              aria-label="Open Notifications and Alerts"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand" />
            </button>
          )}

          {onOpenProfile && (
            <button
              onClick={onOpenProfile}
              className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-brand/40 transition"
              title="Profile & Care Dashboard"
              aria-label="Open User Profile and Care Dashboard"
            >
              <User className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={onRestart}
            className="px-3 py-2 min-h-[44px] rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800 flex items-center justify-center"
            aria-label="Reset Onboarding State"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Onboarding Success Banner */}
      <div className="mt-4 p-3 rounded-2xl bg-gradient-to-r from-brand/10 via-emerald-500/10 to-transparent border border-brand/20 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-brand-gold" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
              Onboarding Complete under 45s!
            </h4>
            <p className="text-[10px] text-slate-600 dark:text-slate-300">
              Zero fake stock. Live connection to Gujarat pharmacies.
            </p>
          </div>
        </div>
      </div>

      {/* Modules 8 & 9: My Medicines & Family Care Circle Banner */}
      {onOpenMedicines && (
        <div
          onClick={onOpenMedicines}
          className="mt-4 p-4 rounded-3xl bg-gradient-to-r from-amber-500/15 via-rose-500/10 to-slate-900 border border-amber-500/30 hover:border-amber-400 transition-all cursor-pointer shadow-md flex items-center justify-between group"
        >
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform border border-amber-500/30">
              <span>👴</span>
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 font-mono">
                  Modules 8 & 9
                </span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-400/20 text-amber-300">
                  4 Family Profiles
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                My Medicines & Family Circle
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Daily Timeline, Refill Rings & Caregiver Access
              </p>
            </div>
          </div>

          <div className="p-2 rounded-xl bg-slate-800/60 text-slate-300 group-hover:text-amber-400 group-hover:bg-amber-500/20 transition-all">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      )}

      {/* Modules 6 & 11: Express Delivery, UPI Checkout & Live Tracking Banner */}
      {onOpenCheckout && (
        <div
          onClick={onOpenCheckout}
          className="mt-3 p-4 rounded-3xl bg-gradient-to-r from-emerald-600/20 via-teal-600/10 to-slate-900 border border-emerald-500/30 hover:border-emerald-400 transition-all cursor-pointer shadow-md flex items-center justify-between group"
        >
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform border border-emerald-500/30">
              <span className="font-mono text-sm font-bold">45m</span>
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 font-mono">
                  Modules 6 & 11
                </span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-400/20 text-emerald-300">
                  Live GPS Route
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Express Delivery & UPI Checkout
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Cold-chain packaging, 4-digit OTP POD, GST Form 20 Invoices
              </p>
            </div>
          </div>

          <div className="p-2 rounded-xl bg-slate-800/60 text-slate-300 group-hover:text-emerald-400 group-hover:bg-emerald-500/20 transition-all">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      )}

      {/* Module 7: Unavailable Medicine Radar & Demand Capture Banner */}
      {onOpenDemand && (
        <div
          onClick={onOpenDemand}
          className="mt-3 p-4 rounded-3xl bg-gradient-to-r from-indigo-600/20 via-cyan-600/10 to-slate-900 border border-indigo-500/30 hover:border-cyan-400 transition-all cursor-pointer shadow-md flex items-center justify-between group"
        >
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 text-cyan-400 flex items-center justify-center text-xl flex-shrink-0 group-hover:scale-105 transition-transform border border-indigo-500/30">
              <span className="font-mono text-sm font-bold">📡</span>
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 font-mono">
                  Module 7
                </span>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-cyan-400/20 text-cyan-300">
                  Regional Radar
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Unavailable Medicine & Demand Radar
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Pulsing radar, back-in-stock alerts & DPDP demand heatmap
              </p>
            </div>
          </div>

          <div className="p-2 rounded-xl bg-slate-800/60 text-slate-300 group-hover:text-cyan-400 group-hover:bg-indigo-500/20 transition-all">
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      )}

      {/* Modules 3 & 4 AI Optical Vision Suite Cards */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          onClick={onOpenScanner}
          className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/15 via-slate-900 to-slate-900 border border-emerald-500/30 hover:border-emerald-500/60 transition-all text-left flex flex-col justify-between group shadow-sm"
        >
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Camera className="w-4 h-4" />
          </div>
          <div className="mt-2.5 space-y-0.5">
            <span className="text-[9px] font-bold tracking-wider uppercase text-emerald-400 font-mono">Module 3</span>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Medicine Scanner</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Camera, Barcode & Hints</p>
          </div>
        </button>

        <button
          onClick={onOpenPrescription}
          className="p-3.5 rounded-2xl bg-gradient-to-br from-cyan-500/15 via-slate-900 to-slate-900 border border-cyan-500/30 hover:border-cyan-500/60 transition-all text-left flex flex-col justify-between group shadow-sm"
        >
          <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform">
            <FileText className="w-4 h-4" />
          </div>
          <div className="mt-2.5 space-y-0.5">
            <span className="text-[9px] font-bold tracking-wider uppercase text-cyan-400 font-mono">Module 4</span>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">Prescription Flow</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Side-by-Side OCR Review</p>
          </div>
        </button>
      </div>

      {/* Main Search Input */}
      <div
        onClick={onOpenSearch}
        className="mt-4 relative cursor-pointer group"
      >
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 group-hover:text-brand transition" />
        <input
          type="text"
          readOnly
          value={searchQuery}
          onClick={onOpenSearch}
          placeholder="Search Augmentin 625, Dolo, Telma 40, Insulin... (Click to launch Module 2 Search)"
          className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none group-hover:border-brand shadow-xs cursor-pointer"
        />
      </div>

      {/* Quick Action Navigation Tiles */}
      <div className="mt-4 grid grid-cols-4 gap-2">
        {onOpenPharmacies && (
          <button
            onClick={onOpenPharmacies}
            className="p-2.5 min-h-[52px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-1 hover:border-brand/40 transition text-center"
            aria-label="Explore Live Pharmacy Map"
          >
            <div className="w-7 h-7 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">
              Live Map
            </span>
          </button>
        )}

        {onOpenReservation && (
          <button
            onClick={onOpenReservation}
            className="p-2.5 min-h-[52px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-1 hover:border-brand/40 transition text-center"
            aria-label="View Smart Reservations and QR Codes"
          >
            <div className="w-7 h-7 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">
              Smart Reserve
            </span>
          </button>
        )}

        {onOpenPrivacy && (
          <button
            onClick={onOpenPrivacy}
            className="p-2.5 min-h-[52px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-1 hover:border-brand/40 transition text-center"
            aria-label="Open DPDP Privacy Center and Consent Dashboard"
          >
            <div className="w-7 h-7 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">
              DPDP Privacy
            </span>
          </button>
        )}

        {onOpenHelp && (
          <button
            onClick={onOpenHelp}
            className="p-2.5 min-h-[52px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-1 hover:border-brand/40 transition text-center"
            aria-label="Open Support and Help Center"
          >
            <div className="w-7 h-7 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <HelpCircle className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">
              Care & Help
            </span>
          </button>
        )}
      </div>

      {/* Live Verified Pharmacies Section */}
      <div className="mt-5 flex-1">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
            Verified Stock Near You ({pharmacies.length})
          </h3>
          {onOpenPharmacies ? (
            <button
              type="button"
              onClick={onOpenPharmacies}
              className="text-[11px] font-bold text-brand dark:text-emerald-400 hover:underline flex items-center space-x-1"
            >
              <span>Explore Live Map & 30 Stores</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          ) : (
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>5 Canonical Tiers</span>
            </span>
          )}
        </div>

        <div className="space-y-3">
          {pharmacies.map(ph => (
            <div
              key={ph.id}
              onClick={onOpenPharmacies}
              className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-brand/40 transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                    <span>{ph.name}</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                  </h4>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {ph.address} • <span className="font-semibold">{ph.distanceKm} km</span>
                  </p>
                </div>

                {/* Canonical Availability Pill */}
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold flex items-center space-x-1 shrink-0 ${ph.badgeClass}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${ph.dotColor}`} />
                  <span>{ph.stockLabel}</span>
                </span>
              </div>

              {/* Medicine Sample Box */}
              <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  {ph.medicineSample}
                </span>

                <span className="text-[11px] font-bold text-brand dark:text-emerald-400 flex items-center space-x-1">
                  <span>Smart Reserve</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
