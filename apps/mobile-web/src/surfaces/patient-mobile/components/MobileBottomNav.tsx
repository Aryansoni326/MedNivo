import React from 'react';
import { Home, MapPin, ShoppingBag, Mic, ClipboardList } from 'lucide-react';

export type BottomNavTab = 'home' | 'all-pharmacies' | 'my-orders' | 'orders' | 'request';

interface MobileBottomNavProps {
  activeTab: BottomNavTab | string;
  onSelectTab: (tab: BottomNavTab) => void;
  onOpenVoiceSearch: () => void;
  isVoiceOpen?: boolean;
  pendingRequestCount?: number;
  ordersCount?: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenVoiceSearch,
  isVoiceOpen = false,
  pendingRequestCount = 0,
  ordersCount = 0,
}) => {
  const isOrdersActive = activeTab === 'my-orders' || activeTab === 'orders';

  return (
    <nav
      aria-label="Bottom Navigation"
      className="sticky bottom-0 z-30 shrink-0 w-full bg-white/95 backdrop-blur-lg border-t border-purple-100 px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom,0px))] grid grid-cols-5 items-end"
    >
      {/* 1. Home */}
      <button
        type="button"
        onClick={() => onSelectTab('home')}
        aria-label="Home"
        className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer ${
          activeTab === 'home'
            ? 'text-purple-700 font-extrabold'
            : 'text-slate-400 hover:text-purple-600 font-semibold'
        }`}
      >
        <Home className="w-5 h-5" />
        <span className="text-[11px] mt-0.5 leading-none">Home</span>
      </button>

      {/* 2. Nearby */}
      <button
        type="button"
        onClick={() => onSelectTab('all-pharmacies')}
        aria-label="Nearby"
        className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer ${
          activeTab === 'all-pharmacies' || activeTab === 'pharmacy-store'
            ? 'text-purple-700 font-extrabold'
            : 'text-slate-400 hover:text-purple-600 font-semibold'
        }`}
      >
        <MapPin className="w-5 h-5" />
        <span className="text-[11px] mt-0.5 leading-none">Nearby</span>
      </button>

      {/* 3. Orders (Center - includes Orders & History tabs inside) */}
      <button
        type="button"
        onClick={() => onSelectTab('my-orders')}
        aria-label="Orders"
        className="relative flex flex-col items-center justify-center pb-1 pt-0.5 transition-all cursor-pointer group"
      >
        <div
          className={`relative -mt-4 w-11 h-11 rounded-2xl flex items-center justify-center shadow-md transition-all ${
            isOrdersActive
              ? 'bg-purple-700 text-white shadow-purple-500/40 scale-105'
              : 'bg-purple-600 text-white shadow-purple-500/25 group-hover:bg-purple-700'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          {(ordersCount + pendingRequestCount) > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center border border-white">
              {ordersCount + pendingRequestCount}
            </span>
          )}
        </div>
        <span
          className={`text-[11px] mt-1 leading-none ${
            isOrdersActive ? 'text-purple-700 font-black' : 'text-purple-600 font-bold'
          }`}
        >
          Orders
        </span>
      </button>

      {/* 4. Voice Mic (Direct Voice Access in bottom bar) */}
      <button
        type="button"
        onClick={onOpenVoiceSearch}
        aria-label="Voice"
        className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer ${
          isVoiceOpen
            ? 'text-purple-700 font-extrabold'
            : 'text-slate-500 hover:text-purple-600 font-semibold'
        }`}
      >
        <Mic className="w-5 h-5 text-purple-600" />
        <span className="text-[11px] mt-0.5 leading-none">Voice</span>
      </button>

      {/* 5. Request */}
      <button
        type="button"
        onClick={() => onSelectTab('request')}
        aria-label="Request"
        className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer ${
          activeTab === 'request'
            ? 'text-purple-700 font-extrabold'
            : 'text-slate-400 hover:text-purple-600 font-semibold'
        }`}
      >
        <ClipboardList className="w-5 h-5" />
        <span className="text-[11px] mt-0.5 leading-none">Request</span>
      </button>
    </nav>
  );
};
