import React, { useState } from 'react';
import {
  User,
  ArrowLeft,
  Users,
  ShieldCheck,
  Phone,
  MapPin,
  Globe,
  Lock,
  Receipt,
  QrCode,
  HelpCircle,
  ChevronRight,
  Edit3,
  Check,
  Heart,
  Plus
} from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { SupportedLanguage } from '@mednivo/types';

interface ProfileDashboardScreenProps {
  onBack: () => void;
  onNavigateToPrivacy: () => void;
  onNavigateToOrders: () => void;
  onNavigateToReservations: () => void;
  onNavigateToHelp: () => void;
  currentLang: SupportedLanguage;
  onChangeLanguage: (lang: SupportedLanguage) => void;
  t: TranslationKeys;
}

export const ProfileDashboardScreen: React.FC<ProfileDashboardScreenProps> = ({
  onBack,
  onNavigateToPrivacy,
  onNavigateToOrders,
  onNavigateToReservations,
  onNavigateToHelp,
  currentLang,
  onChangeLanguage,
  t,
}) => {
  const [aliasName, setAliasName] = useState<string>('Mehta Family Caregiver');
  const [isEditingAlias, setIsEditingAlias] = useState<boolean>(false);
  const [isCaregiverMode, setIsCaregiverMode] = useState<boolean>(true);
  const [activeBeneficiary, setActiveBeneficiary] = useState<string>('ben-1');
  const [emergencyPhone, setEmergencyPhone] = useState<string>('+91 ******3210');

  const beneficiaries = [
    { id: 'ben-1', name: 'Ramesh Mehta', relation: 'Elder Father (Age 72)', condition: 'Hypertension, Type-2 Diabetes', active: true },
    { id: 'ben-2', name: 'Saroj Mehta', relation: 'Mother (Age 68)', condition: 'Thyroid, Joint Pain', active: false },
    { id: 'ben-3', name: 'Self', relation: 'Self Care', condition: 'Preventative / General', active: false },
  ];

  const savedAddresses = [
    { id: 'addr-1', tag: 'Home', address: 'B-402, Shivalik Residency, Navrangpura, Ahmedabad 380009', isDefault: true },
    { id: 'addr-2', tag: 'Parents Residence', address: '12, Shreyas Society, Paldi, Ahmedabad 380007', isDefault: false },
  ];

  return (
    <div className="flex-1 flex flex-col bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 overflow-y-auto">
      {/* Top Header */}
      <div className="sticky top-0 z-20 px-5 py-4 bg-white/95 dark:bg-[#0E1526]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              Profile & Care Dashboard
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Identity masking, caregiver mode & family prescriptions
            </p>
          </div>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="m-4 p-5 rounded-3xl bg-gradient-to-br from-brand via-[#0F4C5C] to-slate-900 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-radial from-brand-accent/20 to-transparent pointer-events-none" />

        <div className="flex items-start justify-between relative z-10">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-brand-gold">
              <User className="w-6 h-6" />
            </div>

            <div>
              {isEditingAlias ? (
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={aliasName}
                    onChange={(e) => setAliasName(e.target.value)}
                    className="px-2 py-1 rounded bg-black/40 border border-white/30 text-white text-xs font-bold outline-none"
                  />
                  <button
                    onClick={() => setIsEditingAlias(false)}
                    className="p-1 rounded bg-white text-brand"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <h2 className="text-sm font-bold tracking-tight">{aliasName}</h2>
                  <button
                    onClick={() => setIsEditingAlias(true)}
                    className="text-white/70 hover:text-white"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <p className="text-[11px] text-white/80 mt-0.5">
                Anonymous Patient Alias • Zero Legal Identity Leaked
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center space-x-1">
            <ShieldCheck className="w-3 h-3" />
            <span>VERIFIED</span>
          </span>
        </div>

        {/* Quick Trust Attributes */}
        <div className="mt-4 pt-3.5 border-t border-white/10 grid grid-cols-2 gap-3 text-[11px]">
          <div>
            <span className="text-white/60 block text-[10px] uppercase font-bold">Contact Shield</span>
            <span className="font-semibold text-white/90">{emergencyPhone}</span>
          </div>
          <div>
            <span className="text-white/60 block text-[10px] uppercase font-bold">DPDP Consent Status</span>
            <span className="font-semibold text-emerald-300 flex items-center space-x-1">
              <span>Section 6 Compliant</span>
            </span>
          </div>
        </div>
      </div>

      {/* Caregiver Mode & Beneficiary Selector */}
      <div className="px-4 py-2 space-y-3">
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-2xl bg-brand-accent/15 text-brand-accent">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Caregiver Mode (Family & Elders)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Manage medicine discovery and reservations for family members
                </p>
              </div>
            </div>

            <input
              type="checkbox"
              checked={isCaregiverMode}
              onChange={() => setIsCaregiverMode(!isCaregiverMode)}
              className="w-5 h-5 accent-brand-accent rounded cursor-pointer"
            />
          </div>

          {isCaregiverMode && (
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Active Prescription Beneficiary:
              </span>

              <div className="grid grid-cols-1 gap-2 pt-1">
                {beneficiaries.map(ben => (
                  <div
                    key={ben.id}
                    onClick={() => setActiveBeneficiary(ben.id)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      activeBeneficiary === ben.id
                        ? 'bg-brand/10 dark:bg-brand/20 border-brand text-slate-900 dark:text-white ring-1 ring-brand/20'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <div className={`w-3 h-3 rounded-full border-2 ${
                        activeBeneficiary === ben.id ? 'border-brand bg-brand' : 'border-slate-400'
                      }`} />
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold">{ben.name}</span>
                          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                            ({ben.relation})
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {ben.condition}
                        </p>
                      </div>
                    </div>

                    {activeBeneficiary === ben.id && (
                      <span className="text-[10px] font-bold text-brand dark:text-emerald-400">
                        ACTIVE
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Language Switcher */}
      <div className="px-4 py-2">
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2.5">
              <Globe className="w-4 h-4 text-brand" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                Preferred Language (ભાષા / भाषा)
              </h3>
            </div>
            <span className="text-[10px] font-bold text-brand uppercase">
              {currentLang.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { code: 'gu', label: 'ગુજરાતી', sub: 'Gujarati' },
              { code: 'hi', label: 'हिंदी', sub: 'Hindi' },
              { code: 'en', label: 'English', sub: 'English' },
            ].map(l => (
              <button
                key={l.code}
                onClick={() => onChangeLanguage(l.code as SupportedLanguage)}
                className={`py-2 px-3 rounded-xl border text-center transition-all ${
                  currentLang === l.code
                    ? 'bg-brand text-white border-brand shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-brand/40'
                }`}
              >
                <span className="block text-xs font-bold">{l.label}</span>
                <span className={`block text-[9px] ${currentLang === l.code ? 'text-white/80' : 'text-slate-400'}`}>
                  {l.sub}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Saved Addresses */}
      <div className="px-4 py-2">
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2.5">
              <MapPin className="w-4 h-4 text-brand-accent" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                Saved Locations ({savedAddresses.length})
              </h3>
            </div>
          </div>

          <div className="space-y-2">
            {savedAddresses.map(addr => (
              <div
                key={addr.id}
                className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-start justify-between"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {addr.tag}
                    </span>
                    {addr.isDefault && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-brand/10 text-brand dark:text-emerald-400">
                        DEFAULT
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {addr.address}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Navigation Hub */}
      <div className="p-4 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          Activity & Trust Hub
        </h3>

        <div className="grid grid-cols-1 gap-2">
          {/* Privacy Center */}
          <button
            onClick={onNavigateToPrivacy}
            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between hover:border-brand/40 transition group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 group-hover:scale-105 transition">
                <Lock className="w-4 h-4" />
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Privacy Center & DPDP Consents
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Data export, erasure, and statutory consent toggles
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-brand" />
          </button>

          {/* Orders & Receipts */}
          <button
            onClick={onNavigateToOrders}
            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between hover:border-brand/40 transition group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500 group-hover:scale-105 transition">
                <Receipt className="w-4 h-4" />
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Order History & Invoices
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Past pharmacy receipts, GST breakdown & Form 20/21 details
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-brand" />
          </button>

          {/* Active Reservations */}
          <button
            onClick={onNavigateToReservations}
            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between hover:border-brand/40 transition group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-brand/10 text-brand group-hover:scale-105 transition">
                <QrCode className="w-4 h-4" />
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Smart Reserve & Counter QRs
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Active holds, cryptographic QR tokens & extension requests
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-brand" />
          </button>

          {/* Help & Support */}
          <button
            onClick={onNavigateToHelp}
            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between hover:border-brand/40 transition group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500 group-hover:scale-105 transition">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Help Center & Emergency Helplines
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Conversational guides, ticket tracking & issue reports
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-brand" />
          </button>
        </div>
      </div>
    </div>
  );
};
