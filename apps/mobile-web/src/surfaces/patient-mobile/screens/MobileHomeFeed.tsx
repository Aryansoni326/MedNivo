import React, { useState } from 'react';
import {
  Search,
  Camera,
  Star,
  MapPin,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Store,
  Tag,
  X,
} from 'lucide-react';
import {
  WELLNESS_CATEGORIES,
  WELLNESS_PRODUCTS,
  ALL_CATALOG_PRODUCTS,
  NEARBY_PHARMACIES_DATA,
  WellnessProduct,
  WellnessCategory,
  NearbyPharmacyCardData,
} from '../../../data/wellnessCatalog';
import { ProductRecommendationCard } from '../components/ProductRecommendationCard';

interface MobileHomeFeedProps {
  wishlistIds: string[];
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
  onOpenCameraScan: () => void;
  onOpenPhotoUpload: () => void;
  onSelectCategory: (category: WellnessCategory) => void;
  onViewAllCategories: () => void;
  onViewAllWellness: () => void;
  onViewAllPopular: () => void;
  onNavigateSearch: () => void;
  onSelectPharmacy: (pharmacy: NearbyPharmacyCardData) => void;
  onViewAllPharmacies: () => void;
}

export const MobileHomeFeed: React.FC<MobileHomeFeedProps> = ({
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onOpenCameraScan,
  onOpenPhotoUpload,
  onSelectCategory,
  onViewAllCategories,
  onViewAllWellness,
  onViewAllPopular,
  onNavigateSearch,
  onSelectPharmacy,
  onViewAllPharmacies,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  // Search filter across all medicines & wellness products
  const searchMatches = searchQuery.trim()
    ? ALL_CATALOG_PRODUCTS.filter(
        p =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.categoryName.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 6)
    : [];

  // Keep 6 product recommendations in home feed (3 per row x 2 rows) + View All for all 12+
  const recommended6Products = WELLNESS_PRODUCTS.slice(0, 6);

  // Strictly 7 categories + 8th slot as "View All"
  const top7Categories = WELLNESS_CATEGORIES.slice(0, 7);

  // Strictly Top 4 nearest pharmacies
  const top4Pharmacies = NEARBY_PHARMACIES_DATA.slice(0, 4);

  // ML-trained Popular Products (keep 6 in home feed: 3 per row x 2 rows) + View All
  const popular6Products = [...ALL_CATALOG_PRODUCTS]
    .sort((a, b) => b.weeklyOrders * b.repeatBuyRate - a.weeklyOrders * a.repeatBuyRate)
    .slice(0, 6);

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white pb-6 space-y-6">
      {/* 1. SEARCH BAR SECTION (With Photo Upload & Photo Click) */}
      <section className="px-4 pt-4">
        <div className="relative flex items-center bg-white dark:bg-[#120F1D] border-2 border-purple-200 dark:border-[#2E254B] focus-within:border-purple-500 rounded-2xl shadow-sm transition">
          <Search className="w-4 h-4 text-purple-500 ml-3.5 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search medicine, soap, Bournvita..."
            className="w-full py-3 px-2.5 bg-transparent text-xs font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="p-1.5 text-slate-400 hover:text-purple-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <div className="flex items-center pr-2 pl-2 border-l border-purple-100 dark:border-[#27203D]">
            <button
              type="button"
              onClick={onOpenCameraScan}
              title="Open Camera to Scan or Upload"
              aria-label="Open camera to scan or upload medicine image"
              className="p-2 rounded-xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 hover:bg-purple-700 transition shadow-xs"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Search Results Dropdown */}
        {searchQuery.trim() && (
          <div className="mt-2 p-3 rounded-2xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] shadow-lg space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-purple-600 dark:text-purple-300 uppercase">
              <span>Search Results ({searchMatches.length})</span>
              <button type="button" onClick={() => setSearchQuery('')} className="underline">
                Close
              </button>
            </div>
            {searchMatches.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">No products found for &quot;{searchQuery}&quot;.</p>
            ) : (
              <div className="space-y-2">
                {searchMatches.map(item => (
                  <div
                    key={item.id}
                    className="p-2 rounded-xl bg-purple-50/50 dark:bg-[#1A1528] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{item.name}</p>
                      <p className="text-[10px] text-purple-600 dark:text-purple-300 truncate">
                        {item.categoryName} • ₹{item.price} • {item.providerPharmacyName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToCart(item)}
                      className="px-2.5 py-1.5 rounded-lg bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 text-[10px] font-bold shrink-0"
                    >
                      + Cart
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. SHOP BY CATEGORY (7 Categories + 8th View All Button) */}
      <section className="px-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Shop by Category
          </h2>
          <button
            type="button"
            onClick={onViewAllCategories}
            className="text-xs font-extrabold text-purple-600 dark:text-purple-400 flex items-center space-x-0.5"
          >
            <span>All 12 Categories</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          {top7Categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className="p-2.5 rounded-2xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] hover:border-purple-400 dark:hover:border-purple-400 flex flex-col items-center justify-center text-center space-y-1.5 shadow-xs transition active:scale-95"
            >
              <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center text-xl`}>
                <span>{cat.emoji}</span>
              </div>
              <span className="text-[10px] font-bold text-slate-800 dark:text-slate-100 leading-tight line-clamp-1">
                {cat.name}
              </span>
            </button>
          ))}

          {/* 8th Grid Button: View All */}
          <button
            type="button"
            onClick={onViewAllCategories}
            className="p-2.5 rounded-2xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 flex flex-col items-center justify-center text-center space-y-1.5 shadow-md shadow-purple-500/25 hover:bg-purple-700 transition active:scale-95"
          >
            <div className="w-10 h-10 rounded-2xl bg-white/20 dark:bg-black/15 flex items-center justify-center">
              <ChevronRight className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-black leading-tight">
              View All
            </span>
          </button>
        </div>
      </section>

      {/* 3. PRODUCT RECOMMENDATIONS BEYOND MEDICINE (6 Cards in 3x2 Grid + View All) */}
      <section className="space-y-3">
        <div className="px-4 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                Beyond Medicine
              </span>
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              Wellness &amp; Daily Care
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewAllWellness}
            className="px-3 py-1.5 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 text-xs font-extrabold flex items-center space-x-1 hover:bg-purple-200 transition"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3-Column Grid of 6 Recommendations (3 per row x 2 rows) */}
        <div className="px-3 grid grid-cols-3 gap-2">
          {recommended6Products.map(product => (
            <ProductRecommendationCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onBuyNow={onBuyNow}
              compact
            />
          ))}
        </div>
      </section>

      {/* 4. PHARMACIES NEAR YOU (Top 4 Nearest + View All at Top Right) */}
      <section className="px-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              Pharmacies Near You
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Tap any store to order products or upload Rx
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllPharmacies}
            className="px-3 py-1.5 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 text-xs font-extrabold flex items-center space-x-1 hover:bg-purple-200 transition"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {top4Pharmacies.map(pharmacy => (
            <div
              key={pharmacy.id}
              onClick={() => onSelectPharmacy(pharmacy)}
              className="p-3.5 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] hover:border-purple-400 dark:hover:border-purple-400 shadow-xs transition cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="flex items-start space-x-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5" />
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center space-x-1.5">
                    <h3 className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {pharmacy.name}
                    </h3>
                  </div>

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {pharmacy.branchName} • {pharmacy.address}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-[10px] font-bold text-slate-800 dark:text-purple-200">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <span>{pharmacy.googleRating}</span>
                    </span>

                    <span className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-950/60 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                      <MapPin className="w-3 h-3" />
                      <span>{pharmacy.distanceDisplay}</span>
                    </span>

                    {pharmacy.offerBadge && (
                      <span className="inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[9px] font-extrabold">
                        <Tag className="w-2.5 h-2.5" />
                        <span>{pharmacy.offerBadge}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  onSelectPharmacy(pharmacy);
                }}
                className="px-3 py-2 rounded-xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 text-[10px] font-extrabold shrink-0 hover:bg-purple-700 transition"
              >
                Visit
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 5. POPULAR PRODUCTS SECTION (6 Cards in 3x2 Grid + View All) */}
      <section className="space-y-3">
        <div className="px-4 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                ML Velocity &amp; Reorder Engine
              </span>
            </div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              Popular &amp; Most Reordered
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewAllPopular}
            className="px-3 py-1.5 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 text-xs font-extrabold flex items-center space-x-1 hover:bg-purple-200 transition"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="px-3 grid grid-cols-3 gap-2">
          {popular6Products.map(product => (
            <ProductRecommendationCard
              key={`pop_${product.id}`}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onBuyNow={onBuyNow}
              compact
            />
          ))}
        </div>
      </section>

      {/* 6. MEDNIVO IN-APP ADVERTISEMENT BANNER */}
      <section className="px-4">
        <div className="relative overflow-hidden rounded-3xl p-5 bg-gradient-to-br from-purple-600 via-violet-600 to-purple-800 dark:from-purple-500 dark:via-violet-600 dark:to-purple-900 text-white shadow-xl shadow-purple-500/25">
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/15 blur-xl pointer-events-none" />
          <div className="absolute -left-6 -bottom-10 w-28 h-28 rounded-full bg-purple-300/20 blur-lg pointer-events-none" />

          <div className="relative z-10 space-y-3">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[10px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              <span>MedNivo Express Network</span>
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black leading-snug">
                Need Prescribed Medicines Right Now?
              </h3>
              <p className="text-xs text-purple-100 leading-relaxed">
                Check real-time verified stock across nearby Form 20/21 pharmacies, reserve with QR, or get express cold-chain doorstep delivery.
              </p>
            </div>

            <button
              type="button"
              onClick={onNavigateSearch}
              className="w-full py-3 px-4 rounded-2xl bg-white text-purple-700 font-black text-xs flex items-center justify-center space-x-2 shadow-md hover:bg-purple-50 transition active:scale-98"
            >
              <Search className="w-4 h-4" />
              <span>Search Medicine Now</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 7. BIG BRAND TAGLINE HEADING AT BOTTOM */}
      <section className="px-5 pt-4 pb-6 text-center space-y-1.5">
        <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight bg-gradient-to-r from-purple-700 via-violet-500 to-purple-400 dark:from-purple-300 dark:via-violet-400 dark:to-purple-500 bg-clip-text text-transparent">
          India&apos;s Fastest Medicine Delivery App
        </h2>
        <p className="text-[11px] font-bold text-purple-600/80 dark:text-purple-400/80 uppercase tracking-widest">
          Find Medicine. Connect Pharmacies. Empower Healthcare
        </p>
      </section>
    </div>
  );
};
