import React, { useState, useEffect } from 'react';
import {
  Search,
  MapPin,
  LocateFixed,
  QrCode,
  ShieldCheck,
  Receipt,
  Lock,
  HelpCircle,
  Clock,
  Sparkles,
  ChevronRight,
  ChevronDown,
  User,
  ExternalLink,
  Moon,
  Sun,
  Globe,
  Bell,
  ArrowRight,
  Pill,
  Store,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Camera,
  FileText,
  Truck,
  Radio,
  Heart
} from 'lucide-react';
import { BrandMotif } from '../../components/BrandMotif';
import { SearchPage } from '../../shared/screens/SearchPage';
import { PharmacyDiscoveryPage } from '../../shared/screens/PharmacyDiscoveryPage';
import { ReservationFlowPage } from '../../shared/screens/ReservationFlowPage';
import { NotificationCenterScreen } from '../../shared/screens/NotificationCenterScreen';
import { PrivacyCenterScreen } from '../../shared/screens/PrivacyCenterScreen';
import { OrderHistoryScreen } from '../../shared/screens/OrderHistoryScreen';
import { HelpCenterScreen } from '../../shared/screens/HelpCenterScreen';
import { MedicineScannerScreen } from '../../shared/screens/MedicineScannerScreen';
import { PrescriptionFlowScreen } from '../../shared/screens/PrescriptionFlowScreen';
import { MyMedicinesDashboardScreen } from '../../shared/screens/MyMedicinesDashboardScreen';
import { CheckoutFlowScreen } from '../../shared/screens/CheckoutFlowScreen';
import { UnavailableMedicineScreen } from '../../shared/screens/UnavailableMedicineScreen';
import { ProfileDashboardScreen } from '../../shared/screens/ProfileDashboardScreen';
import { PartnerPharmacyDashboard } from '../pharmacy-partner/PartnerPharmacyDashboard';
import { MEDICINE_CATALOGUE } from '@mednivo/types';
import { pharmacyService } from '../../../../api/src/pharmacy.service';
import { supportService } from '../../../../api/src/support.service';
import { SupportedLanguage } from '@mednivo/types';
import { getDictionary } from '@mednivo/i18n';

interface DesktopAppLayoutProps {
  currentLang: SupportedLanguage;
  onChangeLang: (lang: SupportedLanguage) => void;
  isDark: boolean;
  onToggleDark: () => void;
  onNavigateLanding: () => void;
  initialWorkspace?: 'patient' | 'partner';
}

export const DesktopAppLayout: React.FC<DesktopAppLayoutProps> = ({
  currentLang,
  onChangeLang,
  isDark,
  onToggleDark,
  onNavigateLanding,
  initialWorkspace = 'patient',
}) => {
  const [workspaceMode, setWorkspaceMode] = useState<'patient' | 'partner'>(initialWorkspace);
  const [activeTab, setActiveTab] = useState<'search' | 'pharmacies' | 'reserve' | 'orders' | 'privacy' | 'notifications' | 'help' | 'scanner' | 'prescription' | 'medicines' | 'checkout' | 'demand' | 'profile'>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search).get('tab');
      if (p === 'demand') return 'demand';
      if (p === 'checkout') return 'checkout';
      if (p === 'medicines') return 'medicines';
      if (p === 'scanner') return 'scanner';
    }
    return 'search';
  });
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>('med_001');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string>('branch_01');
  const [patientAlias] = useState<string>('Mehta Family Caregiver');
  const [locationLabel, setLocationLabel] = useState<string>('Navrangpura, Ahmedabad (Live)');
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [navbarSearchQuery, setNavbarSearchQuery] = useState<string>('');
  const [placeholderIdx, setPlaceholderIdx] = useState<number>(0);

  const searchPlaceholders = [
    'Search "Augmentin 625 Duo"...',
    'Search "Dolo 650 mg Tablet"...',
    'Search "Cetaphil Gentle Cleanser"...',
    'Search "Accu-Chek Active Strips"...',
    'Search "Shelcal 500 Tablet"...',
    'Search "Volini Pain Relief Spray"...',
    'Search "Bournvita Health Drink"...',
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setPlaceholderIdx(prev => (prev + 1) % searchPlaceholders.length);
    }, 2500);
    return () => clearInterval(timer);
  }, [searchPlaceholders.length]);

  const handleUseLiveLocation = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        pos => {
          const lat = pos.coords.latitude.toFixed(2);
          const lng = pos.coords.longitude.toFixed(2);
          setLocationLabel(`Live GPS (${lat}, ${lng})`);
          setIsLocating(false);
        },
        () => {
          setLocationLabel('Ahmedabad (Live)');
          setIsLocating(false);
        },
        { timeout: 6000 }
      );
    } else {
      setLocationLabel('Ahmedabad (Live)');
    }
  };

  const t = getDictionary(currentLang);
  const selectedMedicine = MEDICINE_CATALOGUE.find(m => m.id === selectedMedicineId) || MEDICINE_CATALOGUE[0];
  const allPharmacies = pharmacyService.findNearby({ userLat: 23.0372, userLng: 72.5518, radiusKm: 15 });
  const selectedPharmacy = allPharmacies.find(p => p.id === selectedPharmacyId || p.branchId === selectedPharmacyId) || allPharmacies[0];
  const notifSummary = supportService.getNotifications('default');

  const navItems = [
    { id: 'search', label: 'Medicine Search & Compare', icon: <Search className="w-4 h-4" />, count: '200+' },
    { id: 'demand', label: 'Unavailable Medicine Radar', icon: <Radio className="w-4 h-4 text-cyan-400" />, count: 'Demand Capture' },
    { id: 'checkout', label: 'Express Delivery & UPI', icon: <Truck className="w-4 h-4 text-emerald-400" />, count: '45m Cold-Chain' },
    { id: 'medicines', label: 'My Medicines & Care Circle', icon: <Heart className="w-4 h-4 text-rose-400" />, count: 'Timeline & Refills' },
    { id: 'scanner', label: 'AI Medicine Scanner', icon: <Camera className="w-4 h-4" />, count: 'Vision OCR' },
    { id: 'prescription', label: 'Prescription Flow & Review', icon: <FileText className="w-4 h-4" />, count: 'Side-by-Side' },
    { id: 'pharmacies', label: 'Nearby Pharmacies & Map', icon: <MapPin className="w-4 h-4" />, count: '30 Stores' },
    { id: 'reserve', label: 'Smart Reserve & QR', icon: <QrCode className="w-4 h-4" />, count: '60m Hold' },
    { id: 'orders', label: 'Order History & Invoices', icon: <Receipt className="w-4 h-4" />, count: 'GST Form 20' },
    { id: 'notifications', label: 'Notification Centre', icon: <Bell className="w-4 h-4" />, count: notifSummary.unreadCount > 0 ? `${notifSummary.unreadCount} NEW` : undefined },
    { id: 'privacy', label: 'DPDP Privacy Center', icon: <Lock className="w-4 h-4" />, count: 'Statutory' },
    { id: 'help', label: 'Care & Help Desk', icon: <HelpCircle className="w-4 h-4" />, count: '108 / 104' },
  ];

  if (workspaceMode === 'partner') {
    return (
      <PartnerPharmacyDashboard
        currentLang={currentLang}
        onChangeLang={onChangeLang}
        onNavigateLanding={onNavigateLanding}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-slate-900 flex flex-col font-sans overflow-hidden">
      {/* Top Global Command Bar (Light Theme, Increased Height h-20) */}
      <header className="h-20 px-5 lg:px-8 bg-white/95 backdrop-blur-md border-b border-purple-100 flex items-center justify-between gap-6 shrink-0 z-40">
        {/* Left: Brand Logo + "You are at" Live Location + Animated Search Bar */}
        <div className="flex items-center space-x-5 flex-1 min-w-0">
          {/* Uploaded MedNivo Logo */}
          <button
            type="button"
            onClick={onNavigateLanding}
            aria-label="MedNivo Home"
            className="flex items-center shrink-0 cursor-pointer focus:outline-none hover:opacity-90 transition pr-2 border-r border-purple-100"
          >
            <img
              src="/mednivo-logo.png"
              alt="MedNivo - Medicine Near You"
              className="h-11 sm:h-12 w-auto object-contain select-none"
            />
          </button>

          {/* Blinkit-Style "You are at" + Live / Current Location Selector */}
          <button
            type="button"
            onClick={handleUseLiveLocation}
            title="Use My Live Location"
            className="hidden sm:flex flex-col items-start text-left px-2 py-1 rounded-xl hover:bg-purple-50/70 transition shrink-0 cursor-pointer"
          >
            <span className="text-sm font-black text-slate-900 leading-tight">
              You are at
            </span>
            <span className="flex items-center space-x-1 text-xs font-medium text-slate-600 mt-0.5">
              <span className="max-w-[200px] truncate">
                {isLocating ? 'Detecting live location...' : locationLabel}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-800 shrink-0 ${isLocating ? 'animate-bounce' : ''}`} />
            </span>
          </button>

          {/* Search Bar with Automatic Bottom-to-Top Moving Placeholder (Medicines & Healthcare Products) */}
          <form
            onSubmit={e => {
              e.preventDefault();
              setWorkspaceMode('patient');
              setActiveTab('search');
            }}
            className="relative flex-1 max-w-xl hidden md:flex items-center"
          >
            <Search className="w-4 h-4 text-purple-500 absolute left-4 z-10 pointer-events-none" />
            <input
              type="text"
              value={navbarSearchQuery}
              onChange={e => {
                setNavbarSearchQuery(e.target.value);
                if (activeTab !== 'search') {
                  setWorkspaceMode('patient');
                  setActiveTab('search');
                }
              }}
              aria-label="Search medicines and healthcare products"
              className="w-full h-11 pl-11 pr-4 rounded-2xl bg-[#FAF8FF] border border-purple-200 focus:border-purple-500 focus:outline-none text-xs sm:text-sm font-semibold text-slate-900 transition"
            />
            {!navbarSearchQuery && (
              <div className="pointer-events-none absolute left-11 right-4 h-5 overflow-hidden">
                <div
                  className="transition-transform duration-500 ease-in-out"
                  style={{ transform: `translateY(-${placeholderIdx * 20}px)` }}
                >
                  {searchPlaceholders.map(ph => (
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
          </form>
        </div>

        {/* Right: Clickable User Profile Section (Patients Only) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setWorkspaceMode('patient');
              setActiveTab('profile');
            }}
            className={`flex items-center space-x-2.5 pl-3 pr-4 py-2 rounded-2xl border transition cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-500/20'
                : 'bg-[#FAF8FF] border-purple-200/80 hover:border-purple-400 text-slate-900'
            }`}
          >
            <div
              className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                activeTab === 'profile'
                  ? 'bg-white/20 text-white'
                  : 'bg-purple-100 dark:bg-purple-900/50 text-purple-600 dark:text-purple-300'
              }`}
            >
              <User className="w-3.5 h-3.5" />
            </div>
            <div className="text-left hidden sm:block">
              <span className="block text-xs font-extrabold leading-none">{patientAlias}</span>
              <span
                className={`text-[10px] font-semibold leading-none ${
                  activeTab === 'profile' ? 'text-purple-100' : 'text-purple-600 dark:text-purple-300'
                }`}
              >
                Manage Profile →
              </span>
            </div>
          </button>
        </div>
      </header>

      {/* Main 3-Pane Body OR Partner Pharmacy Dashboard */}
      {workspaceMode === 'partner' ? (
        <main className="flex-1 overflow-y-auto p-6 max-w-7xl w-full mx-auto">
          <PartnerPharmacyDashboard />
        </main>
      ) : (
        <div className="flex-1 flex overflow-hidden">
        {/* Left Navigation Rail */}
        <aside className="w-56 md:w-64 bg-white dark:bg-[#0A0F1D] border-r border-slate-200 dark:border-slate-800/80 flex flex-col justify-between shrink-0 p-3 select-none">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-3 py-1 block">
              Patient Care Hub
            </span>

            {navItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full p-2.5 rounded-2xl flex items-center justify-between text-left text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-brand/10 dark:bg-emerald-500/15 text-brand dark:text-emerald-400 font-bold border border-brand/20 dark:border-emerald-500/30 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <span className={isActive ? 'text-brand dark:text-emerald-400' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.count && (
                    <span className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-md ${
                      isActive
                        ? 'bg-brand dark:bg-emerald-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Left Rail Footer with Verification Status */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 text-[10px] space-y-1.5">
            <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Gujarat FDCA Compliance</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 leading-tight">
              Live inventory synced with 30 licensed stores across Ahmedabad, Surat, Vadodara, and Rajkot.
            </p>
          </div>
        </aside>

        {/* Center Main Workspace */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-slate-50 dark:bg-[#070B14]">
          {activeTab === 'search' && (
            <SearchPage
              onBackToOnboarding={() => setActiveTab('pharmacies')}
              lang={currentLang}
            />
          )}

          {activeTab === 'medicines' && (
            <MyMedicinesDashboardScreen
              onBack={() => setActiveTab('search')}
              onNavigateToSearch={(q) => setActiveTab('search')}
              onNavigateToScanner={() => setActiveTab('scanner')}
              onNavigateToPrescription={() => setActiveTab('prescription')}
              onNavigateToReservation={(medName) => setActiveTab('reserve')}
            />
          )}

          {activeTab === 'scanner' && (
            <div className="h-[760px] rounded-3xl overflow-hidden border border-white/10 shadow-2xl relative">
              <MedicineScannerScreen
                onBack={() => setActiveTab('search')}
                onNavigateToPharmacies={(medId) => {
                  setSelectedMedicineId(medId);
                  setActiveTab('pharmacies');
                }}
                onNavigateToSearch={(q) => setActiveTab('search')}
              />
            </div>
          )}

          {activeTab === 'prescription' && (
            <PrescriptionFlowScreen
              onBack={() => setActiveTab('search')}
              onProceedToReservation={(params) => {
                setSelectedPharmacyId(params.branchId);
                setActiveTab('reserve');
              }}
            />
          )}

          {activeTab === 'pharmacies' && (
            <PharmacyDiscoveryPage
              initialCity="Ahmedabad"
              initialMedicineId={selectedMedicineId}
              currentLanguage={currentLang}
              onLanguageChange={onChangeLang}
              onNavigateHome={() => setActiveTab('search')}
              onNavigateSearch={() => setActiveTab('search')}
            />
          )}

          {activeTab === 'reserve' && (
            <ReservationFlowPage
              initialMedicineId={selectedMedicineId}
              initialBranchId={selectedPharmacyId}
              currentLanguage={currentLang}
              onNavigateHome={() => setActiveTab('search')}
              onNavigatePharmacies={() => setActiveTab('pharmacies')}
              onNavigateSearch={() => setActiveTab('search')}
            />
          )}

          {activeTab === 'orders' && (
            <OrderHistoryScreen
              onBack={() => setActiveTab('search')}
              onReReserve={() => setActiveTab('reserve')}
              t={t}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationCenterScreen
              onBack={() => setActiveTab('search')}
              onNavigateToReservation={() => setActiveTab('reserve')}
              onNavigateToSearch={() => setActiveTab('search')}
              t={t}
            />
          )}

          {activeTab === 'privacy' && (
            <PrivacyCenterScreen
              onBack={() => setActiveTab('search')}
              currentLang={currentLang}
              t={t}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileDashboardScreen
              onBack={() => setActiveTab('search')}
              onNavigateToPrivacy={() => setActiveTab('privacy')}
              onNavigateToOrders={() => setActiveTab('orders')}
              onNavigateToReservations={() => setActiveTab('reserve')}
              onNavigateToHelp={() => setActiveTab('help')}
              currentLang={currentLang}
              onChangeLanguage={onChangeLang}
              t={t}
            />
          )}

          {activeTab === 'help' && (
            <HelpCenterScreen
              onBack={() => setActiveTab('search')}
              t={t}
            />
          )}

          {activeTab === 'checkout' && (
            <CheckoutFlowScreen
              onBackToHome={() => setActiveTab('search')}
              selectedBranchId={selectedPharmacyId}
              customerName={(() => {
                try {
                  const s = JSON.parse(localStorage.getItem('mednivo_session_v1') || '{}');
                  return s.userName || patientAlias || 'Aarav Mehta';
                } catch {
                  return 'Aarav Mehta';
                }
              })()}
              customerPhone={(() => {
                try {
                  const s = JSON.parse(localStorage.getItem('mednivo_session_v1') || '{}');
                  return s.userContact || '+91 9876543210';
                } catch {
                  return '+91 9876543210';
                }
              })()}
              locationText={locationLabel}
              sourceSurface="WEBSITE"
            />
          )}

          {activeTab === 'demand' && (
            <UnavailableMedicineScreen
              onBackToHome={() => setActiveTab('search')}
              onNavigateToReservation={(pId, mId) => {
                setSelectedPharmacyId(pId);
                setSelectedMedicineId(mId);
                setActiveTab('reserve');
              }}
              onNavigateToCheckout={() => setActiveTab('checkout')}
            />
          )}
        </main>

        {/* Right Context Panel (Contextual Intelligence Drawer) */}
        <aside className="hidden xl:flex w-80 2xl:w-96 bg-white dark:bg-[#090E1A] border-l border-slate-200 dark:border-slate-800/80 flex-col justify-between shrink-0 p-4 overflow-y-auto select-none">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Live Context Inspector
              </span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-400">
                REAL-TIME
              </span>
            </div>

            {/* Selected Medicine Clinical Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-brand dark:text-emerald-400">
                <Pill className="w-4 h-4" />
                <span>Selected Prescription</span>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  {selectedMedicine.brandName}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedMedicine.strength} • {selectedMedicine.dosageForm}
                </p>
                <div className="mt-1 flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  <span>MRP: ₹{selectedMedicine.mrp.toFixed(2)}</span>
                  <span className="text-emerald-500">{selectedMedicine.packSize}</span>
                </div>
              </div>

              {/* Zero Silent Substitution Warning */}
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-500 space-y-0.5">
                <div className="flex items-center space-x-1 font-bold">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  <span>Clinical Safety Directive</span>
                </div>
                <p className="leading-tight text-slate-600 dark:text-slate-400">
                  No silent substitution. Exact salt: {selectedMedicine.genericName}.
                </p>
              </div>
            </div>

            {/* Selected Pharmacy Form 20/21 Verification Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-900 dark:text-white">
                <Store className="w-4 h-4 text-brand" />
                <span>Verified Dispensary</span>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  {selectedPharmacy.name}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                  {selectedPharmacy.address}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-[10px]">
                <div className="p-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400 block font-semibold">Licence</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300">FORM 20/21</span>
                </div>
                <div className="p-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400 block font-semibold">Cold Chain</span>
                  <span className="font-bold text-emerald-500">2°C - 8°C Verified</span>
                </div>
              </div>

              <button
                onClick={() => setActiveTab('reserve')}
                className="w-full py-2 rounded-xl bg-brand text-white text-[11px] font-bold hover:bg-brand/90 transition shadow-xs flex items-center justify-center space-x-1"
              >
                <span>Reserve at this Pharmacy</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Smart Reserve Token Status */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                <div className="flex items-center space-x-1.5">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <span>Smart Reserve Status</span>
                </div>
                <span className="text-[10px] text-emerald-400 font-mono">READY</span>
              </div>

              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 space-y-1">
                <span className="font-bold block">Double-Allocation Guard Active</span>
                <p className="text-slate-600 dark:text-slate-400 leading-tight">
                  Single-use HMAC-SHA256 token will be signed automatically on counter checkout.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Helplines Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Gujarat Ambulance: <strong className="text-red-500">108</strong></span>
            <span>Health Desk: <strong className="text-brand">104</strong></span>
          </div>
        </aside>
        </div>
      )}
    </div>
  );
};
