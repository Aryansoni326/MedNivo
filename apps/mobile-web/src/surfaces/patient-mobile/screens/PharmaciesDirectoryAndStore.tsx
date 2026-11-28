import React, { useState } from 'react';
import {
  ArrowLeft,
  Star,
  MapPin,
  Tag,
  Store,
  Upload,
  Camera,
  Clock,
  Phone,
  CheckCircle2,
  ShieldCheck,
  Search,
} from 'lucide-react';
import {
  NEARBY_PHARMACIES_DATA,
  ALL_CATALOG_PRODUCTS,
  NearbyPharmacyCardData,
  WellnessProduct,
} from '../../../data/wellnessCatalog';
import { ProductRecommendationCard } from '../components/ProductRecommendationCard';

interface PharmaciesDirectoryAndStoreProps {
  mode: 'all-pharmacies' | 'pharmacy-store';
  selectedPharmacy: NearbyPharmacyCardData | null;
  wishlistIds: string[];
  onBack: () => void;
  onSelectPharmacy: (pharmacy: NearbyPharmacyCardData) => void;
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
  onOpenRxFlow: () => void;
  onOpenCameraScan: () => void;
}

export const PharmaciesDirectoryAndStore: React.FC<PharmaciesDirectoryAndStoreProps> = ({
  mode,
  selectedPharmacy,
  wishlistIds,
  onBack,
  onSelectPharmacy,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onOpenRxFlow,
  onOpenCameraScan,
}) => {
  const [storeSearch, setStoreSearch] = useState('');
  const [rxUploadBanner, setRxUploadBanner] = useState<string | null>(null);

  if (mode === 'all-pharmacies') {
    return (
      <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white p-4 space-y-4">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="w-9 h-9 rounded-2xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#27203D] flex items-center justify-center text-purple-600 dark:text-purple-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base font-black text-slate-900 dark:text-white">
              All Nearby Pharmacies
            </h1>
            <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
              {NEARBY_PHARMACIES_DATA.length} Verified Stores sorted by distance
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {NEARBY_PHARMACIES_DATA.map(pharmacy => (
            <div
              key={pharmacy.id}
              onClick={() => onSelectPharmacy(pharmacy)}
              className="p-4 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] hover:border-purple-400 dark:hover:border-purple-400 shadow-xs transition cursor-pointer space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start space-x-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                    <Store className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center space-x-1.5">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {pharmacy.name}
                      </h3>
                      <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {pharmacy.branchName} • {pharmacy.address}
                    </p>
                  </div>
                </div>
              </div>

              {/* Badges: Google Rating, Distance, Offer, Open 24x7 */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-[11px] font-bold text-slate-900 dark:text-purple-200">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span>{pharmacy.googleRating}</span>
                  <span className="text-slate-400 font-normal">({pharmacy.googleReviewsCount})</span>
                </span>

                <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-[11px] font-bold text-purple-700 dark:text-purple-300">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{pharmacy.distanceDisplay} away</span>
                </span>

                <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-purple-500" />
                  <span>{pharmacy.isOpen24x7 ? 'Open 24x7' : `${pharmacy.deliveryEtaMins}m delivery`}</span>
                </span>

                {pharmacy.offerBadge && (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold">
                    <Tag className="w-3 h-3" />
                    <span>{pharmacy.offerBadge}</span>
                  </span>
                )}
              </div>

              <div className="pt-2 border-t border-purple-50 dark:border-[#27203D] flex items-center justify-between">
                <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-300">
                  Rx Upload &amp; Express Delivery Available
                </span>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onSelectPharmacy(pharmacy);
                  }}
                  className="px-4 py-2 rounded-xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 text-xs font-extrabold hover:bg-purple-700 transition shadow-sm"
                >
                  View Pharmacy
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Individual Pharmacy Store Page
  const activePharmacy = selectedPharmacy || NEARBY_PHARMACIES_DATA[0];
  // Products available at this pharmacy (include matched provider products + core medicines)
  const pharmacyProducts = ALL_CATALOG_PRODUCTS.filter(
    p =>
      (p.providerPharmacyId === activePharmacy.id || p.categoryId === 'medicine' || p.isPopular) &&
      (!storeSearch.trim() ||
        p.name.toLowerCase().includes(storeSearch.toLowerCase()) ||
        p.categoryName.toLowerCase().includes(storeSearch.toLowerCase()))
  );

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-2xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#27203D] flex items-center justify-center text-purple-600 dark:text-purple-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base font-black text-slate-900 dark:text-white truncate">
            {activePharmacy.name}
          </h1>
          <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold truncate">
            {activePharmacy.branchName} • {activePharmacy.distanceDisplay} away
          </p>
        </div>
      </div>

      {/* Store Overview Banner */}
      <div className="p-4 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] space-y-3 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg bg-purple-100 dark:bg-purple-950/70 text-[11px] font-bold text-purple-700 dark:text-purple-300">
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                <span>{activePharmacy.googleRating} Google Rating</span>
              </span>
              {activePharmacy.offerBadge && (
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                  <Tag className="w-3 h-3" />
                  <span>{activePharmacy.offerBadge}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
              {activePharmacy.address}
            </p>
          </div>

          <a
            href={`tel:${activePharmacy.phone}`}
            aria-label="Call pharmacy"
            className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0"
          >
            <Phone className="w-4 h-4" />
          </a>
        </div>

        {/* Upload / Click & Order Medicine directly from this Pharmacy */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 dark:from-purple-500 dark:to-violet-500 text-white dark:text-slate-950 space-y-2.5 shadow-md shadow-purple-500/20">
          <div>
            <h3 className="text-xs font-black">
              Upload or Click Prescription to Order from This Pharmacy
            </h3>
            <p className="text-[10px] opacity-90">
              Pharmacist at {activePharmacy.branchName} verifies &amp; packs in {activePharmacy.deliveryEtaMins} mins
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setRxUploadBanner(`Prescription upload opened for ${activePharmacy.name}`);
                onOpenRxFlow();
              }}
              className="py-2.5 px-3 rounded-xl bg-white text-purple-700 font-extrabold text-[11px] flex items-center justify-center space-x-1.5 shadow-xs hover:bg-purple-50 transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Rx</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRxUploadBanner(`Camera scanner opened for ${activePharmacy.name}`);
                onOpenCameraScan();
              }}
              className="py-2.5 px-3 rounded-xl bg-black/20 dark:bg-black/15 text-white dark:text-slate-950 font-extrabold text-[11px] flex items-center justify-center space-x-1.5 border border-white/25 hover:bg-black/30 transition"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Click Photo</span>
            </button>
          </div>

          {rxUploadBanner && (
            <div className="flex items-center space-x-1.5 text-[10px] font-bold bg-black/20 px-2.5 py-1.5 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{rxUploadBanner}</span>
            </div>
          )}
        </div>
      </div>

      {/* Store Inventory Search */}
      <div className="relative flex items-center bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#27203D] rounded-2xl px-3">
        <Search className="w-4 h-4 text-purple-500 shrink-0" />
        <input
          type="text"
          value={storeSearch}
          onChange={e => setStoreSearch(e.target.value)}
          placeholder={`Search products in ${activePharmacy.name}...`}
          className="w-full py-2.5 px-2 bg-transparent text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
        />
      </div>

      {/* Pharmacy Products Grid */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-black text-slate-900 dark:text-white">
          Available Products &amp; Medicines ({pharmacyProducts.length})
        </h2>

        <div className="grid grid-cols-2 gap-3">
          {pharmacyProducts.map(product => (
            <ProductRecommendationCard
              key={`store_${product.id}`}
              product={{
                ...product,
                providerPharmacyId: activePharmacy.id,
                providerPharmacyName: `${activePharmacy.name} • ${activePharmacy.branchName}`,
              }}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onBuyNow={onBuyNow}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
