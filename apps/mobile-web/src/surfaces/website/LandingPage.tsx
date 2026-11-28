import React, { useState } from 'react';
import {
  Search,
  MapPin,
  QrCode,
  ShieldCheck,
  Clock,
  Sparkles,
  ChevronRight,
  ArrowRight,
  Lock,
  PhoneCall,
  Pill,
  Building,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Globe,
  Sliders,
  Store,
  Layers,
  HeartHandshake
} from 'lucide-react';
import { BrandMotif } from '../../components/BrandMotif';
import { MedNivoStructuredData } from '../../components/seo/JsonLd';
import { searchService } from '../../../../api/src/search-engine';
import { pharmacyService } from '../../../../api/src/pharmacy.service';
import { SupportedLanguage } from '@mednivo/types';

interface LandingPageProps {
  onLaunchApp: (mode?: string) => void;
  onOpenSearch: (query?: string) => void;
  onOpenPharmacies: () => void;
  onOpenReserve: () => void;
  currentLang: SupportedLanguage;
  onChangeLang: (lang: SupportedLanguage) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchApp,
  onOpenSearch,
  onOpenPharmacies,
  onOpenReserve,
  currentLang,
  onChangeLang,
}) => {
  const [searchQuery, setSearchQuery] = useState('Augmentin');
  const [activeStep, setActiveStep] = useState(0);
  const [selectedCity, setSelectedCity] = useState('Ahmedabad');

  // Search results for the live interactive demo
  const searchResults = (searchService.search(searchQuery || 'Augmentin')?.results || []).slice(0, 3);
  const topPharmacies = (pharmacyService.searchNearbyPharmacies(23.0372, 72.5518, { city: selectedCity }) || [])
    .slice(0, 4)
    .map(item => ({
      id: item.branch.id,
      name: `${item.pharmacy.name} - ${item.branch.branchName}`,
      address: item.branch.address,
      distanceKm: item.distanceKm,
    }));

  const journeySteps = [
    {
      num: '01',
      stepEn: 'Need Medicine',
      stepGu: 'દવાની જરૂરિયાત',
      stepHi: 'दवा की आवश्यकता',
      title: 'Doctor Prescribes or Chronic Course Depletes',
      desc: 'No more frantic WhatsApp messages or driving between medical stores. Search by brand name, generic salt, or doctor prescription in Gujarati, Hindi, or English.',
      badge: 'Multilingual Typo-Tolerant',
      color: 'from-brand/20 to-teal-500/10 border-brand/30',
      icon: <Pill className="w-6 h-6 text-brand" />
    },
    {
      num: '02',
      stepEn: 'Find Live Stock',
      stepGu: 'લાઈવ સ્ટોક શોધો',
      stepHi: 'लाइव स्टॉक खोजें',
      title: 'Zero Stale Stock • 5 Canonical Availability Tiers',
      desc: 'See exactly which nearby pharmacy has verified inventory in real time. We never display outdated estimates as live stock. Know the distance, verified price, and stock freshness.',
      badge: 'LiveStock Intelligence',
      color: 'from-emerald-500/20 to-teal-900/10 border-emerald-500/30',
      icon: <MapPin className="w-6 h-6 text-emerald-400" />
    },
    {
      num: '03',
      stepEn: 'Smart Reserve',
      stepGu: 'સ્માર્ટ રિઝર્વ (૬૦ મિનિટ)',
      stepHi: 'स्मार्ट रिज़र्व (60 मिनट)',
      title: '60-Minute Atomic Stock Lock with Double-Allocation Guard',
      desc: 'One tap locks the medicine on the pharmacy POS counter basket. Atomic hold guards prevent duplicate sales while you travel. Extend hold by 30 minutes if caught in traffic.',
      badge: 'Anti-Double Allocation',
      color: 'from-amber-500/20 to-orange-900/10 border-amber-500/30',
      icon: <Clock className="w-6 h-6 text-brand-gold" />
    },
    {
      num: '04',
      stepEn: 'Secure QR Pickup',
      stepGu: 'સુરક્ષિત QR પિકઅપ',
      stepHi: 'सुरक्षित QR पिकअप',
      title: 'Ed25519 Signed Single-Use QR Token at the Counter',
      desc: 'Arrive at the counter, present your single-use offline-ready QR token. Pharmacist verifies via optical scan, hands over your sealed pack, and dispenses official GST invoice.',
      badge: 'Single-Use Replay Shield',
      color: 'from-purple-500/20 to-indigo-900/10 border-purple-500/30',
      icon: <QrCode className="w-6 h-6 text-purple-400" />
    }
  ];

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 font-sans selection:bg-brand selection:text-white overflow-x-hidden">
      <MedNivoStructuredData />

      {/* Top Glass Announcement & Navigation */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#090E1A]/85 border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          {/* Brand Logo & Tagline */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onLaunchApp('landing')}>
            <BrandMotif size="md" animated={true} />
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-200 to-amber-300 bg-clip-text text-transparent">
                  MedNivo
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Gujarat Live Network
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium hidden sm:block">
                Find Medicine. Connect Pharmacies. Power Healthcare.
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-7 text-xs font-semibold text-slate-300">
            <a href="#journey" className="hover:text-emerald-400 transition">How It Works</a>
            <a href="#livestock" className="hover:text-emerald-400 transition">LiveStock Tiers</a>
            <a href="#pharmacies" className="hover:text-emerald-400 transition">30 Gujarat Stores</a>
            <a href="#trust" className="hover:text-emerald-400 transition">DPDP Act Privacy</a>
            <a href="#helpline" className="hover:text-emerald-400 transition">Gujarat Helplines</a>
          </nav>

          {/* Controls: Language + CTA */}
          <div className="flex items-center space-x-3">
            {/* Vernacular Language Switcher */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-0.5 text-[11px] font-bold">
              {[
                { code: 'gu', label: 'ગુજરાતી' },
                { code: 'hi', label: 'हिंदी' },
                { code: 'en', label: 'EN' },
              ].map(item => (
                <button
                  key={item.code}
                  onClick={() => onChangeLang(item.code as SupportedLanguage)}
                  className={`px-2.5 py-1 rounded-lg transition ${
                    currentLang === item.code
                      ? 'bg-brand text-white shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => onLaunchApp('onboarding')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand to-teal-500 text-white text-xs font-bold hover:shadow-lg hover:shadow-brand/20 transition flex items-center space-x-1.5"
            >
              <span>Launch App</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section with Scroll Storytelling */}
      <section className="relative pt-12 pb-20 overflow-hidden">
        {/* Ambient Glow & Map Landform Background */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[550px] bg-gradient-to-b from-brand/15 via-emerald-600/5 to-transparent blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            {/* Gujarati-First Headline Badge */}
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs font-bold text-emerald-300 font-sans">
                ગુજરાતની ફાર્મસીઓમાં દવા શોધવાનું વિશ્વસનીય નેટવર્ક
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15]">
              Find Prescribed Medicine Nearby. <br />
              <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 bg-clip-text text-transparent">
                Reserve in 60s. Pick Up with Confidence.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              No more driving across medical stores or settling for untested substitutes. MedNivo connects Gujarat's neighborhood pharmacies with real-time stock verification, atomic counter reservations, and single-use signed QR pickup.
            </p>

            {/* Interactive Live Demo Search Bar */}
            <div className="mt-8 max-w-2xl mx-auto bg-slate-900/95 border-2 border-emerald-500/40 rounded-3xl p-2.5 shadow-2xl backdrop-blur-md">
              <div className="flex items-center space-x-3 px-3 py-1">
                <Search className="w-5 h-5 text-emerald-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Try typing 'Augmentin', 'Dolo', 'Telma 40', or 'ઇન્સ્યુલિન'..."
                  className="w-full bg-transparent text-sm font-semibold text-white placeholder-slate-500 outline-none"
                />
                <button
                  onClick={() => onOpenSearch(searchQuery)}
                  className="px-4 py-2 rounded-2xl bg-brand text-white text-xs font-bold shrink-0 hover:bg-brand/90 transition shadow-sm"
                >
                  Explore Stock
                </button>
              </div>

              {/* Instant Typing Live Results Dropdown Preview */}
              {searchResults.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-800 text-left space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3">
                    Instant Live Stock Matches ({searchResults.length})
                  </span>

                  <div className="grid grid-cols-1 gap-1.5">
                    {searchResults.map(med => (
                      <div
                        key={med.id}
                        onClick={() => onOpenSearch(med.brandName)}
                        className="p-2.5 rounded-2xl bg-slate-950/80 hover:bg-slate-800/80 border border-slate-800/80 transition flex items-center justify-between cursor-pointer group"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-xl bg-brand/20 text-brand flex items-center justify-center font-bold text-xs shrink-0">
                            {med.dosageForm === 'TABLET' || med.dosageForm === 'CAPSULE' ? '💊' : '💉'}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition">
                                {med.brandName}
                              </span>
                              <span className="text-[10px] font-semibold text-slate-400">
                                {med.strength}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400">
                              {med.genericComposition} • {med.dosageForm}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-bold text-emerald-400">
                            ₹{med.mrp.toFixed(2)}
                          </span>
                          <span className="block text-[9px] text-slate-400">
                            {med.packSize}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Guarantees Pill Bar */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300 font-medium">
              <span className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero Stale Stock Policy</span>
              </span>
              <span className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" />
                <span>No Silent Substitutions</span>
              </span>
              <span className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800">
                <Lock className="w-3.5 h-3.5 text-purple-400" />
                <span>DPDP Act 2023 Compliant</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Scroll-Driven Storytelling: Need -> Find -> Reserve -> Pickup */}
      <section id="journey" className="py-20 bg-[#090D18] border-y border-slate-800/80 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
              The MedNivo Journey
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-1.5">
              From Urgent Need to Counter Pickup in 4 Simple Steps
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              Designed with care for elderly parents, chronic patients, and busy caregivers.
            </p>
          </div>

          {/* 4 Interactive Journey Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {journeySteps.map((step, idx) => (
              <div
                key={step.num}
                onMouseEnter={() => setActiveStep(idx)}
                className={`p-6 rounded-3xl border bg-gradient-to-b transition-all duration-300 cursor-pointer ${
                  activeStep === idx
                    ? `${step.color} shadow-2xl scale-[1.02] ring-1 ring-emerald-400/30`
                    : 'from-slate-900/60 to-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                    {step.icon}
                  </div>
                  <span className="text-2xl font-black font-mono text-slate-600">
                    {step.num}
                  </span>
                </div>

                <div className="mb-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                    {currentLang === 'gu' ? step.stepGu : currentLang === 'hi' ? step.stepHi : step.stepEn}
                  </span>
                  <h3 className="text-sm font-bold text-white mt-0.5">
                    {step.title}
                  </h3>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  {step.desc}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 px-2 py-0.5 rounded bg-slate-950">
                    {step.badge}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LiveStock Intelligence: The 5 Canonical Availability Tiers */}
      <section id="livestock" className="py-20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Narrative */}
            <div className="lg:col-span-5 space-y-4">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                Core Innovation • LiveStock Intelligence
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                Never Present Stale Stock as Live.
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Most platforms display static catalogue entries or days-old inventory feeds. When a patient arrives, the medicine is gone. MedNivo enforces a strict 5-tier freshness state machine calibrated against live pharmacy POS updates.
              </p>

              <div className="pt-2">
                <button
                  onClick={onOpenPharmacies}
                  className="px-5 py-2.5 rounded-2xl bg-brand text-white text-xs font-bold hover:bg-brand/90 transition shadow-md flex items-center space-x-2"
                >
                  <span>Explore 30 Gujarat Stores</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right: The 5 Interactive Tiers Showcase */}
            <div className="lg:col-span-7 space-y-3">
              {[
                {
                  tier: 'LIVE_SYNCED',
                  title: 'Live Synced (Inventory updated < 15m ago)',
                  desc: 'Direct API sync with pharmacy POS. Stock quantity is guaranteed and immediately available for 60m Smart Reserve.',
                  color: 'border-emerald-500/40 bg-emerald-950/20 text-emerald-400',
                  dot: 'bg-emerald-400',
                  action: 'Instant Reserve'
                },
                {
                  tier: 'RECENTLY_CONFIRMED',
                  title: 'Recently Confirmed (Pharmacist verified < 2h ago)',
                  desc: 'Pharmacist manually confirmed physical shelf presence within 120 minutes. High confidence for counter walk-ins.',
                  color: 'border-blue-500/40 bg-blue-950/20 text-blue-400',
                  dot: 'bg-blue-400',
                  action: 'Reserve with Confidence'
                },
                {
                  tier: 'CONFIRMATION_REQUIRED',
                  title: 'Confirmation Required (Stock unverified > 2h)',
                  desc: 'Stock signal exists but requires counter check. Tap "Ask Pharmacy to Confirm" to trigger an instant TeroMed ping.',
                  color: 'border-amber-500/40 bg-amber-950/20 text-amber-400',
                  dot: 'bg-amber-400',
                  action: 'Ask Pharmacy to Confirm'
                },
                {
                  tier: 'OUT_OF_STOCK',
                  title: 'Out of Stock (Zero physical inventory)',
                  desc: 'Verified zero stock. Tap to trigger Supply Rescue demand pooling to help regional distributors replenish the area.',
                  color: 'border-red-500/40 bg-red-950/20 text-red-400',
                  dot: 'bg-red-400',
                  action: 'Request Supply Rescue'
                },
                {
                  tier: 'UNKNOWN',
                  title: 'Unknown Availability (Unmapped catalog)',
                  desc: 'Store exists in network but local inventory feed is not yet synced. Manual phone check suggested.',
                  color: 'border-slate-700 bg-slate-900/40 text-slate-400',
                  dot: 'bg-slate-500',
                  action: 'Contact Pharmacy'
                }
              ].map(t => (
                <div
                  key={t.tier}
                  className={`p-4 rounded-3xl border ${t.color} flex items-start justify-between transition hover:scale-[1.01]`}
                >
                  <div className="flex items-start space-x-3">
                    <span className={`w-2.5 h-2.5 rounded-full ${t.dot} shrink-0 mt-1.5`} />
                    <div>
                      <h4 className="text-xs font-bold text-white">
                        {t.title}
                      </h4>
                      <p className="text-[11px] text-slate-300 mt-0.5 max-w-lg">
                        {t.desc}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 shrink-0 ml-3">
                    {t.action}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 30 Gujarat Pharmacies Directory Preview */}
      <section id="pharmacies" className="py-20 bg-[#090D18] border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
                Connected Gujarat Network
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-white mt-1">
                30 Verified Stores in Ahmedabad, Surat, Vadodara & Rajkot
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                All pharmacies verified with licensed Form 20 & 21 drug dispensing credentials.
              </p>
            </div>

            {/* City Selector */}
            <div className="mt-4 md:mt-0 flex items-center space-x-2 bg-slate-900 border border-slate-800 p-1 rounded-2xl">
              {['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'].map(city => (
                <button
                  key={city}
                  onClick={() => setSelectedCity(city)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    selectedCity === city
                      ? 'bg-brand text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>

          {/* Pharmacy Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {topPharmacies.map(ph => (
              <div
                key={ph.id}
                onClick={onOpenPharmacies}
                className="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 transition cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Form 20/21 Verified
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {ph.distanceKm ? `${ph.distanceKm.toFixed(1)} km` : 'Near'}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-white mt-3 group-hover:text-emerald-300 transition">
                    {ph.name}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    {ph.address}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-semibold">
                  <span className="text-emerald-400 text-[11px] flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Live POS Active</span>
                  </span>
                  <span className="text-brand dark:text-emerald-400 font-bold flex items-center space-x-0.5">
                    <span>View Store</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & DPDP Act 2023 Compliance */}
      <section id="trust" className="py-20 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-br from-[#0F4C5C]/40 via-slate-900/80 to-slate-950 border border-emerald-500/30 shadow-2xl">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold">
                  <Lock className="w-4 h-4" />
                  <span>DPDP ACT 2023 STATUTORY COMPLIANCE</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Zero Patient Identity Leaked. Zero Silent Substitution.
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Under Section 6 of India's Digital Personal Data Protection Act, MedNivo ensures complete anonymity. Pharmacies only verify cryptographic single-use QR tokens at physical pickup. Your prescription history is never monetized or exposed.
                </p>

                <div className="space-y-2 pt-2 text-xs text-slate-300">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Lock-screen notification masking hides sensitive illness and drug names</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Section 11 Right to Data Portability (one-tap JSON export)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Section 12 Statutory Right to Erasure with 30-day cooling-off schedule</span>
                  </div>
                </div>
              </div>

              {/* Trust Metric Badge Box */}
              <div className="bg-slate-950/80 p-6 rounded-3xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <span className="text-xs font-bold text-slate-400">PATIENT PRIVACY BENCHMARK</span>
                  <span className="text-xs font-mono font-bold text-emerald-400">100% PASS</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-2xl font-black text-white">0</span>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5">
                      Silent Substitutions Permitted
                    </p>
                  </div>
                  <div>
                    <span className="text-2xl font-black text-emerald-400">60m</span>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5">
                      Guaranteed Hold Window
                    </p>
                  </div>
                  <div>
                    <span className="text-2xl font-black text-brand-gold">30</span>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5">
                      Form 20/21 Stores in Gujarat
                    </p>
                  </div>
                  <div>
                    <span className="text-2xl font-black text-purple-400">100%</span>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold mt-0.5">
                      DPDP Section 6 Compliance
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gujarat Emergency Helpline & Care Desk */}
      <section id="helpline" className="py-16 bg-[#090D18] border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="max-w-xl mx-auto">
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">
              Emergency Healthcare & Regulatory Assistance
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white mt-1">
              Gujarat State Emergency Numbers & FDCA Grievance
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
            <a
              href="tel:108"
              className="p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-red-500/40 transition block"
            >
              <span className="text-2xl font-black text-red-500">108</span>
              <p className="text-xs font-bold text-white mt-1">Gujarat Ambulance Emergency</p>
              <span className="text-[10px] text-slate-400">24x7 Government Service</span>
            </a>

            <a
              href="tel:104"
              className="p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 transition block"
            >
              <span className="text-2xl font-black text-emerald-400">104</span>
              <p className="text-xs font-bold text-white mt-1">Gujarat Health Advice Helpline</p>
              <span className="text-[10px] text-slate-400">Free Medical Guidance</span>
            </a>

            <a
              href="tel:18002335500"
              className="p-4 rounded-3xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 transition block"
            >
              <span className="text-lg font-black text-amber-400">1800 233 5500</span>
              <p className="text-xs font-bold text-white mt-1">FDCA Drug Controller Desk</p>
              <span className="text-[10px] text-slate-400">Pricing & Quality Grievance</span>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 bg-[#060A12] border-t border-slate-800/80 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <BrandMotif size="sm" animated={false} />
            <span className="font-bold text-white">MedNivo Technologies India</span>
            <span>•</span>
            <span>અમદાવાદ, ગુજરાત</span>
          </div>

          <div className="text-center md:text-right text-[11px] text-slate-500 space-y-1">
            <p>Compliant with Drugs and Cosmetics Act 1940 & DPDP Act 2023.</p>
            <p>Schedule H and H1 medicines require a valid doctor prescription for counter pickup.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
