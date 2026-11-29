import React from 'react';
import { MapPin, ChevronDown, Menu, Heart, ShoppingCart } from 'lucide-react';

interface MobileTopNavbarProps {
  locationText: string;
  onChangeLocation: () => void;
  wishlistCount?: number;
  cartCount?: number;
  unreadCount?: number;
  onOpenWishlist: () => void;
  onOpenCart: () => void;
  onOpenSidebar: () => void;
}

export const MobileTopNavbar: React.FC<MobileTopNavbarProps> = ({
  locationText,
  onChangeLocation,
  wishlistCount = 0,
  cartCount = 0,
  unreadCount = 0,
  onOpenWishlist,
  onOpenCart,
  onOpenSidebar,
}) => {
  const parts = locationText.split(',').map(p => p.trim());
  const primaryLoc = parts[0] || 'Select Location';
  const secondaryLoc = parts.slice(1).join(', ') || 'Tap to set exact GPS';

  return (
    <header className="sticky top-0 z-30 px-4 py-3 bg-white/95 backdrop-blur-md border-b border-purple-100 flex items-center justify-between gap-2">
      {/* Left: Exact Live Location */}
      <button
        type="button"
        onClick={onChangeLocation}
        aria-label="Change live location"
        className="flex items-start space-x-2 text-left group min-w-0 flex-1 pr-2 cursor-pointer"
      >
        <MapPin className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="flex items-center space-x-1">
            <span className="text-sm font-black text-slate-900 truncate max-w-[180px]">
              {primaryLoc}
            </span>
            <ChevronDown className="w-4 h-4 text-slate-700 shrink-0 group-hover:translate-y-0.5 transition-transform" />
          </div>
          <p className="text-[11px] font-medium text-slate-500 truncate max-w-[195px]">
            {secondaryLoc}
          </p>
        </div>
      </button>

      {/* Right: Wishlist + Cart + 3-Lines Menu (Notifications & Profile inside menu) */}
      <div className="flex items-center space-x-2 shrink-0">
        <button
          type="button"
          onClick={onOpenWishlist}
          aria-label="Open wishlist"
          className="relative w-9 h-9 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 hover:bg-purple-100 transition cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${wishlistCount > 0 ? 'fill-purple-600' : ''}`} />
          {wishlistCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-purple-600 text-white text-[9px] font-black flex items-center justify-center border border-white">
              {wishlistCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          aria-label="Open cart"
          className="relative w-9 h-9 rounded-full bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-700 hover:bg-purple-100 transition cursor-pointer"
        >
          <ShoppingCart className="w-4 h-4" />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center border border-white">
              {cartCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open menu"
          className="relative w-9 h-9 rounded-full bg-[#FAF8FF] border border-purple-100 flex items-center justify-center text-purple-700 hover:bg-purple-100 transition cursor-pointer"
        >
          <Menu className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-purple-600" />
          )}
        </button>
      </div>
    </header>
  );
};
