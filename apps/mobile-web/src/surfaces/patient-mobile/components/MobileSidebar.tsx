import React from 'react';
import {
  X,
  Languages,
  History,
  FileText,
  Pill,
  ShieldCheck,
  HelpCircle,
  User,
  LogOut,
  ChevronRight,
  Heart,
  ShoppingCart,
  Bell,
} from 'lucide-react';
import { INDIAN_REGIONAL_LANGUAGES } from '../../../services/autoTranslate.service';

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
  currentLangCode: string;
  onOpenLanguageModal: () => void;
  userName: string;
  userContact: string;
  wishlistCount?: number;
  cartCount?: number;
  unreadCount?: number;
  onNavigate: (tab: string) => void;
  onLogout: () => void;
}

export const MobileSidebar: React.FC<MobileSidebarProps> = ({
  isOpen,
  onClose,
  currentLangCode,
  onOpenLanguageModal,
  userName,
  userContact,
  wishlistCount = 0,
  cartCount = 0,
  unreadCount = 0,
  onNavigate,
  onLogout,
}) => {
  if (!isOpen) return null;

  const activeLangObj =
    INDIAN_REGIONAL_LANGUAGES.find(l => l.code === currentLangCode) || INDIAN_REGIONAL_LANGUAGES[0];

  const menuItems = [
    {
      id: 'notifications',
      label: unreadCount > 0 ? `Notifications (${unreadCount} new)` : 'Notifications',
      icon: <Bell className="w-4 h-4" />,
      sub: 'Order alerts, refills & stock replies',
    },
    { id: 'cart', label: `My Cart (${cartCount})`, icon: <ShoppingCart className="w-4 h-4" />, sub: 'Review items & express checkout' },
    { id: 'wishlist', label: `My Wishlist (${wishlistCount})`, icon: <Heart className="w-4 h-4" />, sub: 'Saved medicines & wellness care' },
    { id: 'my-orders', label: 'Orders & Medicine History', icon: <History className="w-4 h-4" />, sub: 'Track orders, invoices & requests' },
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
        className="absolute inset-0 bg-black/45 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Panel (Light Theme Only) */}
      <aside className="relative w-80 max-w-[85vw] h-full bg-white border-l border-purple-100 flex flex-col justify-between shadow-2xl z-10 overflow-y-auto text-slate-900">
        <div className="p-5 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-purple-100">
            <div className="inline-flex items-center px-2.5 py-1 rounded-xl bg-white">
              <img
                src="/mednivo-logo.png"
                alt="MedNivo - Medicine Near You"
                className="h-8 w-auto object-contain select-none"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center hover:bg-purple-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Language Switcher Pill */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLanguageModal();
            }}
            aria-label="Change App Language"
            className="w-full p-3 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-between text-left hover:bg-purple-100/70 transition cursor-pointer"
          >
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                <Languages className="w-4 h-4" />
              </div>
              <div>
                <span className="block text-xs font-extrabold text-slate-900">App Language</span>
                <span className="block text-[10px] font-semibold text-purple-700">
                  {activeLangObj.nativeName} ({activeLangObj.name})
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-purple-600 shrink-0" />
          </button>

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
                className="w-full p-3 rounded-2xl hover:bg-purple-50 flex items-center justify-between text-left transition group cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-slate-900 group-hover:text-purple-700">
                      {item.label}
                    </span>
                    <span className="block text-[10px] text-slate-500">
                      {item.sub}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-purple-400" />
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Profile Section */}
        <div className="p-4 border-t border-purple-100 bg-purple-50/60 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              onNavigate('profile');
              onClose();
            }}
            className="w-full p-2.5 rounded-2xl bg-white border border-purple-200 flex items-center justify-between hover:border-purple-400 transition cursor-pointer"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 text-white flex items-center justify-center font-black shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="text-left min-w-0">
                <span className="block text-xs font-extrabold text-slate-900 truncate">
                  {userName}
                </span>
                <span className="block text-[10px] text-purple-600 truncate">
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
            className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold flex items-center justify-center space-x-1.5 hover:bg-rose-50 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
