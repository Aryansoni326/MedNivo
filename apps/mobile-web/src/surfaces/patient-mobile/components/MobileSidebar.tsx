import React from 'react';
import {
  X,
  Sun,
  Moon,
  Languages,
  History,
  FileText,
  Pill,
  ShieldCheck,
  HelpCircle,
  User,
  LogOut,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { INDIAN_REGIONAL_LANGUAGES } from '../../../services/autoTranslate.service';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  currentLangCode: string;
  onOpenLanguageModal: () => void;
  userName: string;
  userContact: string;
  onNavigate: (tab: string) => void;
  onLogout: () => void;
}

export const MobileSidebar: React.FC<MobileSidebarProps> = ({
  isOpen,
  onClose,
  isDark,
  onToggleTheme,
  currentLangCode,
  onOpenLanguageModal,
  userName,
  userContact,
  onNavigate,
  onLogout,
}) => {
  if (!isOpen) return null;

  const activeLangObj =
    INDIAN_REGIONAL_LANGUAGES.find(l => l.code === currentLangCode) || INDIAN_REGIONAL_LANGUAGES[0];

  const menuItems = [
    { id: 'orders', label: 'Order & Medicine History', icon: <History className="w-4 h-4" />, sub: 'Track past orders & invoices' },
    { id: 'prescription', label: 'My Prescriptions & OCR', icon: <FileText className="w-4 h-4" />, sub: 'AES-256 encrypted scans' },
    { id: 'medicines', label: 'My Medicines & Family Circle', icon: <Pill className="w-4 h-4" />, sub: 'Refills & daily timeline' },
    { id: 'privacy', label: 'DPDP Privacy & Security', icon: <ShieldCheck className="w-4 h-4" />, sub: 'Consents & data rights' },
    { id: 'help', label: 'Care & Help Center', icon: <HelpCircle className="w-4 h-4" />, sub: '24x7 support & 108 helpline' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Panel */}
      <aside className="relative w-80 max-w-[85vw] h-full bg-white dark:bg-[#0B0913] border-l border-purple-100 dark:border-[#27203D] flex flex-col justify-between shadow-2xl z-10 overflow-y-auto">
        <div className="p-5 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-purple-100 dark:border-[#27203D]">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 flex items-center justify-center font-black text-sm">
                M
              </div>
              <div>
                <span className="text-sm font-black text-slate-900 dark:text-white">MedNivo</span>
                <span className="block text-[10px] font-semibold text-purple-600 dark:text-purple-400">
                  Healthcare & Wellness
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-[#161224] text-purple-700 dark:text-purple-300 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Compact Icon-Only Theme Toggle & Language Logo Bar */}
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              className="w-11 h-11 rounded-2xl bg-white dark:bg-[#09070F] border border-purple-200 dark:border-purple-500/40 flex items-center justify-center shadow-xs hover:border-purple-400 transition active:scale-95"
            >
              {isDark ? (
                <Moon className="w-5 h-5 text-purple-400" />
              ) : (
                <Sun className="w-5 h-5 text-purple-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLanguageModal();
              }}
              aria-label="Change App Language"
              title="Change App Language"
              className="w-11 h-11 rounded-2xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 flex items-center justify-center shadow-sm shadow-purple-500/25 hover:bg-purple-700 dark:hover:bg-purple-400 transition active:scale-95"
            >
              <Languages className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Options */}
          <div className="space-y-1.5">
            {menuItems.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
                className="w-full p-3 rounded-2xl hover:bg-purple-50 dark:hover:bg-[#161224] flex items-center justify-between text-left transition group"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-700 dark:group-hover:text-purple-300">
                      {item.label}
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      {item.sub}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-purple-400" />
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Profile Section (Pinned at bottom of sidebar as requested) */}
        <div className="p-4 border-t border-purple-100 dark:border-[#27203D] bg-purple-50/60 dark:bg-[#120F1D] space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onNavigate('profile');
              onClose();
            }}
            className="w-full p-2.5 rounded-2xl bg-white dark:bg-[#1A1528] border border-purple-200 dark:border-[#2E254B] flex items-center justify-between hover:border-purple-400 transition"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 text-white flex items-center justify-center font-black shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="text-left min-w-0">
                <span className="block text-xs font-extrabold text-slate-900 dark:text-white truncate">
                  {userName}
                </span>
                <span className="block text-[10px] text-purple-600 dark:text-purple-300 truncate">
                  {userContact} • View Profile
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-purple-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full py-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center justify-center space-x-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
