import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Heart,
  Star,
  Store,
  ShoppingCart,
  ShieldCheck,
  Zap,
  X,
  Plus,
  Minus,
} from 'lucide-react';
import {
  WellnessProduct,
  getLocalizedProduct,
  supportsUnitPurchase,
  getEffectiveUnitPricing,
} from '../../../data/wellnessCatalog';
import { getProductGalleryImages } from '../screens/ProductPageScreen';

interface WellnessProductDetailModalProps {
  langCode?: string;
  product: WellnessProduct | null;
  isWishlisted: boolean;
  onClose: () => void;
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct, quantity?: number, purchaseMode?: 'pack' | 'unit') => void;
  onBuyNow: (product: WellnessProduct, quantity?: number, purchaseMode?: 'pack' | 'unit') => void;
}

export const WellnessProductDetailModal: React.FC<WellnessProductDetailModalProps> = ({
  langCode = 'en',
  product,
  isWishlisted,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
}) => {
  const [imgIdx, setImgIdx] = useState(0);
  const [purchaseMode, setPurchaseMode] = useState<'pack' | 'unit'>('pack');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setPurchaseMode('pack');
    setQuantity(1);
    setImgIdx(0);
  }, [product?.id]);

  if (!product) return null;
  const loc = getLocalizedProduct(product, langCode);
  const canBuyUnits = supportsUnitPurchase(product);
  const effective = getEffectiveUnitPricing(product, purchaseMode);
  const lineTotal = Number((effective.price * quantity).toFixed(2));
  const lineMrp = Number((effective.mrp * quantity).toFixed(2));

  const images = getProductGalleryImages(product);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-md max-h-[90vh] rounded-3xl bg-white border border-purple-200 shadow-2xl overflow-hidden flex flex-col text-slate-900">
        {/* Top Bar with Back Arrow */}
        <div className="px-4 py-3 border-b border-purple-100 flex items-center justify-between bg-white">
          <div className="flex items-center space-x-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Go back"
              className="w-9 h-9 rounded-2xl bg-[#FAF8FF] border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 block">
                {product.categoryName}
              </span>
              <h2
                data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                className="text-sm font-black text-slate-900 truncate"
              >
                {loc.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleWishlist(product)}
              aria-label="Toggle wishlist"
              className={`w-9 h-9 rounded-2xl border flex items-center justify-center transition cursor-pointer ${
                isWishlisted
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-[#FAF8FF] text-purple-600 border-purple-200'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="w-9 h-9 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Product Image */}
          <div className="relative h-44 rounded-2xl bg-[#FAF8FF] border border-purple-100 overflow-hidden">
            <img
              src={images[imgIdx % images.length]}
              alt={loc.name}
              className="w-full h-full object-cover"
            />
            {product.discountPercent > 0 && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-purple-600 text-white text-[10px] font-extrabold shadow-xs">
                {product.discountPercent}% OFF
              </span>
            )}
            {images.length > 1 && (
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center space-x-1.5 bg-black/30 px-2 py-1 rounded-full">
                {images.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`View image ${idx + 1}`}
                    onClick={() => setImgIdx(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === imgIdx % images.length ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {images.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setImgIdx(idx)}
                  className={`aspect-square rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                    idx === imgIdx % images.length
                      ? 'border-purple-600 ring-2 ring-purple-200'
                      : 'border-purple-100 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt={`${loc.name} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Title, Brand, Rating */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-purple-700">{product.brand}</span>
              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-slate-800">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span>{product.rating}</span>
                <span className="text-[10px] text-slate-500">({product.reviewCount})</span>
              </span>
            </div>
            <h3
              data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
              className="text-lg font-black text-slate-900 leading-snug"
            >
              {loc.name}
            </h3>
            <p
              data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
              className="text-xs font-semibold text-slate-500"
            >
              {loc.packSize}
            </p>
          </div>

          {/* Flexible Quantity / Loose Unit Selector */}
          <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-purple-800">
                {canBuyUnits ? 'Choose Pack or Exact Number of Units' : 'Select Quantity'}
              </span>
              {canBuyUnits && (
                <span className="text-[10px] font-bold text-emerald-700">
                  ₹{getEffectiveUnitPricing(product, 'unit').price} / {getEffectiveUnitPricing(product, 'unit').label}
                </span>
              )}
            </div>

            {canBuyUnits && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white border border-purple-100">
                <button
                  type="button"
                  onClick={() => {
                    setPurchaseMode('pack');
                    setQuantity(1);
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    purchaseMode === 'pack'
                      ? 'bg-purple-600 text-white'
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
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    purchaseMode === 'unit'
                      ? 'bg-purple-600 text-white'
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
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition cursor-pointer ${
                      quantity === preset
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-white text-slate-700 border-purple-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="flex items-center space-x-1.5 bg-white border border-purple-200 rounded-xl px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-6 h-6 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="text-xs font-black px-1.5 min-w-[24px] text-center">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity(q => q + 1)}
                  aria-label="Increase quantity"
                  className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700">
              Product Details
            </span>
            <p className="text-xs text-slate-700 leading-relaxed">{product.description}</p>
          </div>

          {/* Verified Pharmacy Availability */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 truncate">
                  {product.providerPharmacyName}
                </p>
                <p className="text-[11px] font-semibold text-emerald-700">
                  In stock • {product.providerDistanceText} away
                </p>
              </div>
            </div>
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-4 py-3.5 border-t border-purple-100 bg-white flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-lg font-black text-slate-900">₹{lineTotal}</span>
              {lineMrp > lineTotal && (
                <span className="text-xs text-slate-400 line-through">₹{lineMrp}</span>
              )}
            </div>
            <span className="text-[10px] font-semibold text-emerald-600">
              {quantity} {effective.label}{quantity > 1 ? 's' : ''} • Free delivery ≥ ₹99 • Pickup Free
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => onAddToCart(product, quantity, purchaseMode)}
              className="px-3.5 py-2.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-800 text-xs font-extrabold flex items-center space-x-1.5 transition cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onBuyNow(product, quantity, purchaseMode);
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-md shadow-purple-500/20 transition cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
