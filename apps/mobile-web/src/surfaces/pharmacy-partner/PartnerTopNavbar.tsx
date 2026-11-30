import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Mic,
  Camera,
  X,
  Bell,
  Store,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Package,
  UserCheck,
} from 'lucide-react';
import {
  MedRouteMissionOrder,
  PharmaBatchItem,
  PharmaMedicineItem,
  PharmaModuleId,
  PharmaNotificationItem,
} from './pharmaOsTypes';

interface PartnerTopNavbarProps {
  storeName: string;
  licenseLabel: string;
  locationText?: string;
  onOpenLocationPicker?: () => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onSubmitSearch: (q: string) => void;
  onOpenVoiceSearch: () => void;
  onOpenCameraScan: () => void;
  notifications: PharmaNotificationItem[];
  onSelectNotification: (notif: PharmaNotificationItem) => void;
  matchingMissions: MedRouteMissionOrder[];
  matchingMedicines: Array<{ medicine: PharmaMedicineItem; totalStock: number; batch?: PharmaBatchItem }>;
  onSelectMedicineHit: (med: PharmaMedicineItem) => void;
  onSelectMissionHit: (mission: MedRouteMissionOrder) => void;
  onOpenPharmacyProfile: () => void;
  onNavigateModule: (mod: PharmaModuleId) => void;
  isProfileActive: boolean;
}

const PHARMACY_SEARCH_PLACEHOLDERS = [
  'Search medicine, generic salt, barcode, batch, invoice, or MedRoute mission...',
  'Search "Augmentin 625 Duo", "Dolo 650", or "MSN-7801"...',
  'Press / to search stock, expiry batches, customers, or suppliers...',
  'Speak in EN / HI / GU or scan Rx & strips via Camera...',
];

export const PartnerTopNavbar: React.FC<PartnerTopNavbarProps> = ({
  storeName,
  licenseLabel,
  searchQuery,
  onSearchQueryChange,
  onSubmitSearch,
  onOpenVoiceSearch,
  onOpenCameraScan,
  notifications,
  onSelectNotification,
  matchingMissions,
  matchingMedicines,
  onSelectMedicineHit,
  onSelectMissionHit,
  onOpenPharmacyProfile,
  onNavigateModule,
  isProfileActive,
}) => {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const alertsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setPlaceholderIdx(prev => (prev + 1) % PHARMACY_SEARCH_PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setIsSearchFocused(false);
        setIsAlertsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setIsAlertsOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  const hasQuery = searchQuery.trim().length > 0;
  const totalMatches = matchingMissions.length + matchingMedicines.length;
  const unreadAlerts = notifications.filter(n => !n.read);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-purple-100 shadow-2xs">
      <div className="w-full px-4 sm:px-6 h-20 flex items-center justify-between gap-3 sm:gap-5">
        {/* Left: MedNivo Logo */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              onSearchQueryChange('');
              onNavigateModule('dashboard');
            }}
            title="MedNivo PharmaOS Dashboard"
            aria-label="MedNivo PharmaOS Dashboard"
            className="flex items-center space-x-2 shrink-0 cursor-pointer focus:outline-none hover:opacity-90 transition"
          >
            <img
              src="/mednivo-logo.png"
              alt="MedNivo - Medicine Near You"
              className="h-10 sm:h-11 w-auto object-contain select-none"
            />
            <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-lg bg-purple-100 text-purple-700 text-[10px] font-black uppercase tracking-wider">
              PharmaOS
            </span>
          </button>
        </div>

        {/* Center: Wider Static Searchbar with Working Voice & Camera Icons */}
        <div className="relative flex-1 min-w-0">
          <form
            onSubmit={e => {
              e.preventDefault();
              setIsSearchFocused(false);
              onSubmitSearch(searchQuery);
            }}
            className="flex items-center w-full h-12 rounded-2xl bg-[#FAF8FF] border border-purple-200 focus-within:border-purple-500 focus-within:bg-white shadow-2xs px-4 transition"
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 shrink-0" />
            <div className="relative flex-1 min-w-0 h-full flex items-center">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
                onChange={e => {
                  onSearchQueryChange(e.target.value);
                  setIsSearchFocused(true);
                }}
                aria-label="Search medicines, salts, batches, invoices, or MedRoute missions"
                className="w-full h-full px-3 bg-transparent text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none z-10"
              />
              {!searchQuery && (
                <div className="pointer-events-none absolute left-3 right-2 h-5 overflow-hidden">
                  <div
                    className="transition-transform duration-500 ease-in-out"
                    style={{ transform: `translateY(-${placeholderIdx * 20}px)` }}
                  >
                    {PHARMACY_SEARCH_PLACEHOLDERS.map(ph => (
                      <div
                        key={ph}
                        className="h-5 leading-5 text-xs sm:text-sm font-medium text-slate-400 truncate"
                      >
                        {ph}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear search"
                className="p-1.5 text-slate-400 hover:text-purple-600 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <span className="hidden lg:inline-flex items-center px-1.5 py-0.5 mr-1.5 rounded-md bg-purple-100/80 text-[10px] font-mono font-bold text-purple-600 shrink-0">
              /
            </span>

            {/* Voice & Camera Action Icons Inside Searchbar */}
            <div className="flex items-center space-x-1 pl-2 border-l border-purple-200/80 shrink-0">
              <button
                type="button"
                onClick={onOpenVoiceSearch}
                aria-label="Voice Assistant Search"
                title="Voice Search (Gujarati / Hindi / English)"
                className="p-2 rounded-xl text-purple-600 hover:bg-purple-100/80 transition cursor-pointer"
              >
                <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                type="button"
                onClick={onOpenCameraScan}
                aria-label="Camera Scan Strip, Prescription or Barcode"
                title="Scan Strip / Prescription / Barcode"
                className="p-2 rounded-xl text-purple-600 hover:bg-purple-100/80 transition cursor-pointer"
              >
                <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </form>

          {/* Live Pharmacy Omni-Search Suggestions Dropdown */}
          {isSearchFocused && hasQuery && (
            <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-3xl bg-white border border-purple-200 shadow-2xl shadow-purple-500/15 overflow-hidden max-h-[430px] overflow-y-auto">
              {totalMatches === 0 ? (
                <div className="p-4 text-center space-y-1">
                  <p className="text-xs font-bold text-slate-600">
                    No matching medicine or MedRoute mission for &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Try brand, generic salt, barcode, or use Voice / Camera scan.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-purple-50">
                  {matchingMissions.length > 0 && (
                    <div>
                      <div className="px-4 py-2 bg-[#FAF8FF] text-[10px] font-extrabold uppercase tracking-wider text-purple-700 flex items-center justify-between">
                        <span>MedRoute Missions</span>
                        <span>{matchingMissions.length} matched</span>
                      </div>
                      {matchingMissions.slice(0, 4).map(m => (
                        <div
                          key={m.id}
                          onMouseDown={e => {
                            e.preventDefault();
                            setIsSearchFocused(false);
                            onSelectMissionHit(m);
                          }}
                          className="px-4 py-2.5 hover:bg-purple-50/70 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center space-x-2">
                              <span className="text-[10px] font-mono font-extrabold text-purple-600">
                                {m.missionId}
                              </span>
                              <span className="text-xs font-extrabold text-slate-900 truncate">
                                {m.items[0]?.medicineName}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate">
                              {m.patientAlias} • {m.distanceDisplay} • {m.fulfilmentType}
                            </p>
                          </div>
                          <span className="px-2.5 py-1 rounded-xl bg-purple-100 text-purple-700 text-[10px] font-extrabold shrink-0">
                            {m.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {matchingMedicines.length > 0 && (
                    <div>
                      <div className="px-4 py-2 bg-[#FAF8FF] text-[10px] font-extrabold uppercase tracking-wider text-purple-700 flex items-center justify-between">
                        <span>Shared MedNivo Catalogue &amp; Batches</span>
                        <span>{matchingMedicines.length} matched</span>
                      </div>
                      {matchingMedicines.slice(0, 6).map(({ medicine, totalStock, batch }) => (
                        <div
                          key={medicine.id}
                          onMouseDown={e => {
                            e.preventDefault();
                            setIsSearchFocused(false);
                            onSelectMedicineHit(medicine);
                          }}
                          className="px-4 py-2.5 hover:bg-purple-50/70 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center space-x-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center shrink-0">
                              <Package className="w-4 h-4 text-purple-600" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center space-x-1.5">
                                <span className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                  {medicine.brandName}
                                </span>
                                <span className="px-1.5 py-0.2 rounded bg-slate-100 text-[9px] font-bold text-slate-600 shrink-0">
                                  {medicine.schedule.replace('_', ' ')}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 truncate">
                                {medicine.genericComposition} • {batch ? `Batch ${batch.batchNumber} • Exp ${batch.expiryDate}` : medicine.packSize}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div
                              className={`text-xs font-black ${
                                totalStock === 0
                                  ? 'text-rose-600'
                                  : totalStock <= medicine.minStockLevel
                                    ? 'text-amber-600'
                                    : 'text-emerald-600'
                              }`}
                            >
                              {totalStock} in stock
                            </div>
                            <div className="text-[10px] font-semibold text-slate-500">
                              MRP ₹{medicine.mrp}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Alerts Bell + Clickable Pharmacy Profile (redirects directly to Pharmacy Profile Page) */}
        <div className="flex items-center space-x-2.5 shrink-0">
          {/* Operational Alerts Popover */}
          <div ref={alertsRef} className="relative">
            <button
              type="button"
              onClick={() => setIsAlertsOpen(prev => !prev)}
              aria-label="Pharmacy Alerts"
              title="Notifications & Smart Alerts"
              className="relative w-11 h-11 rounded-2xl bg-[#FAF8FF] border border-purple-200 hover:border-purple-400 flex items-center justify-center text-purple-700 transition cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadAlerts.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                  {unreadAlerts.length}
                </span>
              )}
            </button>

            {isAlertsOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-3xl bg-white border border-purple-200 shadow-2xl shadow-purple-500/15 overflow-hidden z-50">
                <div className="px-4 py-3 bg-[#FAF8FF] border-b border-purple-100 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">
                    PharmaOS Smart Alerts
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAlertsOpen(false);
                      onNavigateModule('notifications');
                    }}
                    className="text-[11px] font-extrabold text-purple-600 hover:underline cursor-pointer"
                  >
                    Open Notification Hub →
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-purple-50">
                  {notifications.slice(0, 5).map(alert => (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => {
                        setIsAlertsOpen(false);
                        onSelectNotification(alert);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-purple-50/70 flex items-start space-x-3 transition cursor-pointer"
                    >
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          alert.category === 'EXPIRY'
                            ? 'bg-amber-100 text-amber-700'
                            : alert.category === 'LOW_STOCK'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-purple-100 text-purple-700'
                        }`}
                      >
                        {alert.category === 'EXPIRY' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : alert.category === 'LOW_STOCK' ? (
                          <Package className="w-4 h-4" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 truncate">
                            {alert.title}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                            {alert.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{alert.detail}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Clickable Pharmacy Profile Pill -> Redirects to Pharmacy Profile Page */}
          <button
            type="button"
            onClick={onOpenPharmacyProfile}
            title="Open Pharmacy Profile, Licences, Hours & Branches"
            className={`flex items-center space-x-2.5 pl-2.5 pr-3.5 py-1.5 rounded-2xl border transition cursor-pointer ${
              isProfileActive
                ? 'bg-purple-600 border-purple-600 text-white shadow-md shadow-purple-500/20'
                : 'bg-[#FAF8FF] border-purple-200/80 hover:border-purple-400 text-slate-900'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isProfileActive ? 'bg-white/20 text-white' : 'bg-purple-600 text-white'
              }`}
            >
              <Store className="w-4 h-4" />
            </div>
            <div className="text-left hidden sm:block max-w-[165px]">
              <span className="block text-xs font-extrabold truncate leading-tight">
                {storeName}
              </span>
              <span
                className={`flex items-center space-x-1 text-[10px] font-bold leading-tight mt-0.5 ${
                  isProfileActive ? 'text-purple-100' : 'text-emerald-600'
                }`}
              >
                <ShieldCheck className="w-3 h-3 shrink-0" />
                <span className="truncate">{licenseLabel}</span>
              </span>
            </div>
            <UserCheck
              className={`w-4 h-4 shrink-0 ${
                isProfileActive ? 'text-purple-100' : 'text-purple-600'
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
};
