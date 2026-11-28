import React from 'react';
import { Home, Heart, Package, Search, ShoppingCart } from 'lucide-react';

export type BottomNavTab = 'home' | 'wishlist' | 'orders' | 'search' | 'cart';

interface MobileBottomNavProps {
  activeTab: BottomNavTab | string;
  onSelectTab: (tab: BottomNavTab) => void;
  wishlistCount: number;
  cartCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  wishlistCount,
  cartCount,
}) => {
  const tabs: Array<{ id: BottomNavTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'wishlist', label: 'Wishlist', icon: <Heart className="w-5 h-5" />, badge: wishlistCount },
    { id: 'orders', label: 'Orders', icon: <Package className="w-5 h-5" /> },
    { id: 'search', label: 'Search Meds', icon: <Search className="w-5 h-5" /> },
    { id: 'cart', label: 'Your Cart', icon: <ShoppingCart className="w-5 h-5" />, badge: cartCount },
  ];

  return (
    <nav
      aria-label="Bottom Navigation"
      className="sticky bottom-0 z-30 w-full bg-white/95 dark:bg-[#07060B]/95 backdrop-blur-lg border-t border-purple-100 dark:border-[#27203D] px-2 py-1.5 flex items-center justify-around"
    >
      {tabs.map(tab => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            aria-label={tab.label}
            className={`relative flex flex-col items-center justify-center py-1.5 px-2.5 rounded-2xl min-w-[58px] transition-all ${
              isActive
                ? 'text-purple-700 dark:text-purple-300 bg-purple-100/80 dark:bg-purple-950/60 font-extrabold'
                : 'text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-300 font-medium'
            }`}
          >
            <div className="relative">
              {tab.icon}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-purple-600 dark:bg-purple-400 text-white dark:text-slate-950 text-[9px] font-black flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 leading-none">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
