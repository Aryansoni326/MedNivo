import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Heart,
  Star,
  Store,
  ShoppingCart,
  ShieldCheck,
  Zap,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Truck,
} from 'lucide-react';
import {
  WellnessProduct,
  getLocalizedProduct,
  supportsUnitPurchase,
  getEffectiveUnitPricing,
} from '../../../data/wellnessCatalog';
import { CONCERN_MEDICINE_PHOTOS, getDisplayProductImage } from './MobileConcernsScreen';

export function getProductGalleryImages(product: WellnessProduct): string[] {
  const validImages = (product.images || []).filter(
    url => typeof url === 'string' && (url.startsWith('http') || url.startsWith('data:image/'))
  );
  const primary = validImages[0] || getDisplayProductImage(product, 0);
  const seed = product.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const pool = [...validImages];
  for (let i = 0; i < CONCERN_MEDICINE_PHOTOS.length && pool.length < 4; i++) {
    const candidate = CONCERN_MEDICINE_PHOTOS[(seed + i) % CONCERN_MEDICINE_PHOTOS.length];
    if (!pool.includes(candidate)) {
      pool.push(candidate);
    }
  }
  if (pool.length === 0) {
    pool.push(primary);
  }
  return pool.slice(0, 4);
}

interface ProductPageScreenProps {
  langCode?: string;
  product: WellnessProduct;
  isWishlisted: boolean;
  onBack: () => void;
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct, quantity?: number, purchaseMode?: 'pack' | 'unit') => void;
  onBuyNow: (product: WellnessProduct, quantity?: number, purchaseMode?: 'pack' | 'unit') => void;
}

export const ProductPageScreen: React.FC<ProductPageScreenProps> = ({
  langCode = 'en',
  product,
  isWishlisted,
  onBack,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) => {
  const [imgIdx, setImgIdx] = useState(0);
  const [purchaseMode, setPurchaseMode] = useState<'pack' | 'unit'>('pack');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setImgIdx(0);
    setPurchaseMode('pack');
    setQuantity(1);
  }, [product.id]);

  const loc = getLocalizedProduct(product, langCode);
  const canBuyUnits = supportsUnitPurchase(product);
  const effective = getEffectiveUnitPricing(product, purchaseMode);
  const lineTotal = Number((effective.price * quantity).toFixed(2));
  const lineMrp = Number((effective.mrp * quantity).toFixed(2));
  const totalSavings = Number(Math.max(0, lineMrp - lineTotal).toFixed(2));
  const galleryImages = getProductGalleryImages(product);
  const activeImage = galleryImages[imgIdx % galleryImages.length];

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-3 sm:p-4 space-y-4">
      {/* Top Back Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center space-x-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 block">
              {product.categoryName} • {product.brand}
            </span>
            <h1
              data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
              className="text-sm sm:text-base font-black text-slate-900 truncate"
            >
              {loc.name}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleWishlist(product)}
          aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
          className={`px-3 py-2 rounded-2xl border text-xs font-extrabold flex items-center space-x-1.5 transition shrink-0 cursor-pointer ${
            isWishlisted
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'bg-white text-purple-700 border-purple-200 hover:border-purple-400'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          <span>{isWishlisted ? 'Wishlisted' : 'Wishlist'}</span>
        </button>
      </div>

      {/* Main 2-Column Balanced Responsive Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Multi-Image Gallery + Verified Pharmacy Card (balances vertical height cleanly) */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="relative aspect-[4/3] lg:aspect-square lg:max-h-[340px] w-full rounded-3xl bg-white border border-purple-200/80 shadow-sm overflow-hidden">
              <img
                src={activeImage}
                alt={`${loc.name} image ${imgIdx + 1}`}
                className="w-full h-full object-cover transition-all duration-300"
              />

              {product.discountPercent > 0 && (
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-purple-600 text-white text-xs font-extrabold shadow-sm">
                  {product.discountPercent}% OFF
                </span>
              )}

              {product.rxRequired && (
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-black">
                  Rx Required
                </span>
              )}

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setImgIdx(prev => (prev - 1 + galleryImages.length) % galleryImages.length)
                    }
                    aria-label="Previous product image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-purple-100 text-slate-800 flex items-center justify-center shadow-md cursor-pointer transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgIdx(prev => (prev + 1) % galleryImages.length)}
                    aria-label="Next product image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-purple-100 text-slate-800 flex items-center justify-center shadow-md cursor-pointer transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Clickable Multiple Product Image Thumbnails */}
            <div className="grid grid-cols-4 gap-2">
              {galleryImages.map((imgUrl, idx) => {
                const isSelected = idx === imgIdx % galleryImages.length;
                return (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setImgIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`aspect-square rounded-2xl overflow-hidden bg-white border-2 transition cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 ring-2 ring-purple-200 shadow-md'
                        : 'border-purple-100 opacity-75 hover:opacity-100 hover:border-purple-300'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${loc.name} thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verified Pharmacy Availability Card */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                  {product.providerPharmacyName}
                </p>
                <p className="text-[11px] sm:text-xs font-semibold text-emerald-700">
                  In stock • {product.providerDistanceText} away • Pickup / Delivery
                </p>
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          </div>
        </div>

        {/* Right: Product Info, Ratings, Pack/Quantity, Actions, Details */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-3.5">
          <div className="p-5 rounded-3xl bg-white border border-purple-200/80 shadow-sm space-y-3.5 flex-1 flex flex-col justify-between">
            <div className="space-y-3">
              {/* Brand & Rating Row */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-xs font-extrabold text-purple-700">
                  {product.brand}
                </span>
                <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-slate-900">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                  <span>{product.rating.toFixed(1)}</span>
                  <span className="text-slate-500 font-semibold">
                    ({product.reviewCount.toLocaleString()} ratings)
                  </span>
                </div>
              </div>

              {/* Name & Pack Size */}
              <div className="space-y-0.5">
                <h2
                  data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                  className="text-xl sm:text-2xl font-black text-slate-900 leading-snug"
                >
                  {loc.name}
                </h2>
                <p
                  data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                  className="text-xs sm:text-sm font-semibold text-slate-500"
                >
                  {loc.packSize} • {product.categoryName}
                </p>
              </div>

              {/* Transparent Price Block */}
              <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-baseline space-x-2">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900">
                      ₹{lineTotal}
                    </span>
                    {lineMrp > lineTotal && (
                      <span className="text-sm text-slate-400 line-through font-semibold">
                        ₹{lineMrp}
                      </span>
                    )}
                    {totalSavings > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold text-emerald-700">
                        Save ₹{totalSavings}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                    {quantity} {effective.label}{quantity > 1 ? 's' : ''} • Inclusive of all taxes
                  </p>
                </div>

                <div className="flex items-center space-x-1.5 text-xs font-bold text-purple-700 bg-white px-3 py-1.5 rounded-xl border border-purple-100">
                  <Truck className="w-4 h-4 text-purple-600" />
                  <span>Free delivery ≥ ₹99</span>
                </div>
              </div>

              {/* Pack / Exact Loose Unit + Quantity Selector */}
              <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-purple-800">
                    {canBuyUnits ? 'Choose Full Strip or Exact Loose Tablets' : 'Select Quantity'}
                  </span>
                  {canBuyUnits && (
                    <span className="text-[11px] font-bold text-emerald-700">
                      ₹{getEffectiveUnitPricing(product, 'unit').price} / {getEffectiveUnitPricing(product, 'unit').label}
                    </span>
                  )}
                </div>

                {canBuyUnits && (
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white border border-purple-100">
                    <button
                      type="button"
                      onClick={() => {
                        setPurchaseMode('pack');
                        setQuantity(1);
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                        purchaseMode === 'pack'
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-purple-50'
                      }`}
                    >
                      Full Strip ({product.unitsPerPack}) • ₹{product.price}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPurchaseMode('unit');
                        setQuantity(3);
                      }}
                      className={`py-2 px-3 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                        purchaseMode === 'unit'
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-purple-50'
                      }`}
                    >
                      Exact Tablets (Loose)
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-1.5">
                    {[1, 2, 3, 5].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setQuantity(preset)}
                        className={`px-3 py-1 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                          quantity === preset
                            ? 'bg-purple-600 text-white border-purple-600'
                            : 'bg-white text-slate-700 border-purple-200 hover:border-purple-400'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center space-x-2 bg-white border border-purple-200 rounded-xl px-2 py-1">
                    <button
                      type="button"
                      onClick={() => setQuantity(q => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-7 h-7 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={e => setQuantity(Math.max(1, Math.round(Number(e.target.value) || 1)))}
                      aria-label="Exact quantity"
                      className="w-12 text-sm font-black text-center bg-transparent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity(q => q + 1)}
                      aria-label="Increase quantity"
                      className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Product Details & Clinical Information (Integrated cleanly with zero gap) */}
              <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-2">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-purple-700">
                  Product Details &amp; Clinical Information
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {product.description}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5 text-[11px] font-bold text-slate-700">
                  <div className="px-3 py-2 rounded-xl bg-white border border-purple-100 flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>100% Genuine &amp; Batch Verified</span>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-white border border-purple-100 flex items-center space-x-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                    <span>Zero Silent Brand Substitution</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons: Wishlist + Add to Cart + Buy Now */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onToggleWishlist(product)}
                className={`py-3 px-4 rounded-2xl border text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-2 transition cursor-pointer ${
                  isWishlisted
                    ? 'bg-rose-50 border-rose-300 text-rose-700'
                    : 'bg-[#FAF8FF] border-purple-200 text-purple-700 hover:bg-purple-50'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                <span>{isWishlisted ? 'Saved' : 'Wishlist'}</span>
              </button>

              <button
                type="button"
                onClick={() => onAddToCart(product, quantity, purchaseMode)}
                className="py-3 px-4 rounded-2xl bg-purple-100 hover:bg-purple-200 text-purple-800 text-xs sm:text-sm font-extrabold flex items-center justify-center space-x-2 transition cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                onClick={() => onBuyNow(product, quantity, purchaseMode)}
                className="py-3 px-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-black flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 transition cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                <span>Buy Now</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
