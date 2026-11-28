import React from 'react';
import { MapPin, Heart, Menu, ChevronDown } from 'lucide-react';

interface MobileTopNavbarProps {
  locationText: string;
  onChangeLocation: () => void;
  wishlistCount: number;
  onOpenWishlist: () => void;
  onOpenSidebar: () => void;
}

export const MobileTopNavbar: React.FC<MobileTopNavbarProps> = ({
  locationText,
  onChangeLocation,
  wishlistCount,
  onOpenWishlist,
  onOpenSidebar,
}) => {
  return (
    <header className="sticky top-0 z-30 px-4 py-3 bg-white/95 dark:bg-[#07060B]/95 backdrop-blur-md border-b border-purple-100 dark:border-[#27203D] flex items-center justify-between">
      {/* Left: Live Location (Dummy for MVP) */}
      <button
        type="button"
        onClick={onChangeLocation}
        aria-label="Change live location"
        className="flex items-center space-x-2 text-left group min-h-[40px] pr-2"
      >
        <div className="w-9 h-9 rounded-2xl bg-purple-100 dark:bg-purple-950/70 border border-purple-200 dark:border-purple-500/30 flex items-center justify-center text-purple-600 dark:text-purple-300 shrink-0">
          <MapPin className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center space-x-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              Live Location
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[165px]">
              {locationText}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-purple-500 shrink-0 group-hover:translate-y-0.5 transition-transform" />
          </div>
        </div>
      </button>

      {/* Right: Wishlist Heart + Hamburger (3 Horizontal Lines) */}
      <div className="flex items-center space-x-2">
        <button
          type="button"
          onClick={onOpenWishlist}
          aria-label="Open wishlisted items"
          className="relative w-10 h-10 rounded-2xl bg-purple-50 dark:bg-[#120F1D] border border-purple-200 dark:border-[#27203D] flex items-center justify-center text-purple-600 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/40 transition"
        >
          <Heart className={`w-4 h-4 ${wishlistCount > 0 ? 'fill-purple-500 text-purple-500 dark:fill-purple-400 dark:text-purple-400' : ''}`} />
          {wishlistCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-purple-600 dark:bg-purple-400 text-white dark:text-slate-950 text-[10px] font-black flex items-center justify-center shadow">
              {wishlistCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open menu sidebar"
          className="w-10 h-10 rounded-2xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 flex items-center justify-center shadow-sm shadow-purple-500/30 hover:bg-purple-700 dark:hover:bg-purple-400 transition"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};
