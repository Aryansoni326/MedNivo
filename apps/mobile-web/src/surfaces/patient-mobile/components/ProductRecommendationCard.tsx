import React, { useState, useEffect } from 'react';
import { Heart, Star, ShoppingCart, Zap, Store } from 'lucide-react';
import { WellnessProduct, getLocalizedProduct } from '../../../data/wellnessCatalog';

interface ProductRecommendationCardProps {
  langCode?: string;
  product: WellnessProduct;
  isWishlisted: boolean;
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
  onViewProduct?: (product: WellnessProduct) => void;
  compact?: boolean;
}

export const ProductRecommendationCard: React.FC<ProductRecommendationCardProps> = ({
  langCode = 'en',
  product,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  compact = false,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const loc = getLocalizedProduct(product, langCode);

  // Auto-slide product photos every 3 seconds
  useEffect(() => {
    if (product.images.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx(prev => (prev + 1) % product.images.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [product.images.length]);

  return (
    <div
      onClick={() => (onViewProduct ? onViewProduct(product) : onBuyNow(product))}
      className={`${compact ? 'rounded-2xl' : 'rounded-3xl'} bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] shadow-sm hover:shadow-md hover:border-purple-300 dark:hover:border-purple-500/50 transition-all overflow-hidden flex flex-col justify-between cursor-pointer`}
    >
      {/* Auto-sliding Image Carousel */}
      <div className={`relative ${compact ? 'h-24' : 'aspect-square'} bg-purple-50/70 dark:bg-[#1A1528] overflow-hidden`}>
        <div
          className="flex h-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${slideIdx * 100}%)` }}
        >
          {product.images.map((imgUrl, idx) => (
            <img
              key={idx}
              src={imgUrl}
              alt={`${product.name} view ${idx + 1}`}
              className="w-full h-full object-cover shrink-0"
            />
          ))}
        </div>

        {/* Discount Pill */}
        {product.discountPercent > 0 && (
          <span className={`absolute ${compact ? 'top-1.5 left-1.5 px-1.5 py-0.5 text-[8px]' : 'top-2.5 left-2.5 px-2 py-0.5 text-[10px]'} rounded-full font-extrabold bg-purple-600 text-white shadow-sm`}>
            {product.discountPercent}% OFF
          </span>
        )}

        {/* ML Popularity Badge (shown in 2-col mode; compact shows as pill below image) */}
        {!compact && product.mlTrendBadge && (
          <span className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-white/95 dark:bg-[#0D0B14]/90 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/40 backdrop-blur-sm">
            {product.mlTrendBadge}
          </span>
        )}

        {/* Wishlist Heart Button */}
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onToggleWishlist(product);
          }}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={`absolute ${compact ? 'top-1.5 right-1.5 w-6 h-6' : 'top-2 right-2 w-8 h-8'} rounded-full flex items-center justify-center transition-all shadow-sm ${
            isWishlisted
              ? 'bg-purple-600 text-white scale-105'
              : 'bg-white/90 dark:bg-[#120F1D]/90 text-purple-600 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/40'
          }`}
        >
          <Heart className={`${compact ? 'w-3 h-3' : 'w-4 h-4'} ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Slide Indicators */}
        {product.images.length > 1 && (
          <div className={`absolute bottom-1.5 ${compact ? 'left-1/2 -translate-x-1/2' : 'right-2.5'} flex items-center space-x-1 bg-black/25 dark:bg-black/50 px-1.5 py-0.5 rounded-full backdrop-blur-xs`}>
            {product.images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className={`h-1 rounded-full transition-all ${
                  idx === slideIdx ? 'w-3 bg-white' : 'w-1 bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className={`${compact ? 'p-2 space-y-1.5' : 'p-3 space-y-2'} flex-1 flex flex-col justify-between`}>
        <div className="space-y-1">
          {/* Reviews */}
          <div className="flex items-center justify-between gap-1">
            {!compact && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-300 truncate">
                {product.categoryName}
              </span>
            )}
            <span className={`flex items-center space-x-0.5 font-bold text-slate-700 dark:text-slate-200 bg-purple-50 dark:bg-purple-950/60 px-1.5 py-0.5 rounded-md ${compact ? 'text-[9px]' : 'text-[10px]'}`}>
              <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400 shrink-0" />
              <span>{product.rating}</span>
              {!compact && (
                <span className="text-slate-400 font-normal">
                  ({product.reviewCount > 999 ? `${(product.reviewCount / 1000).toFixed(1)}k` : product.reviewCount})
                </span>
              )}
            </span>
          </div>

          {/* Product Name */}
          <h4
            data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
            className={`${compact ? 'text-[11px]' : 'text-xs'} font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-tight`}
          >
            {loc.name}
          </h4>

          {/* Provider Pharmacy */}
          <div className={`flex items-center space-x-1 ${compact ? 'text-[9px]' : 'text-[10px]'} text-purple-700 dark:text-purple-300 font-semibold`}>
            <Store className="w-2.5 h-2.5 shrink-0 text-purple-500 dark:text-purple-400" />
            <span className="truncate">{product.providerPharmacyName}</span>
          </div>
        </div>

        {/* Price + Action Buttons */}
        <div className="pt-1.5 border-t border-purple-50 dark:border-[#27203D] space-y-1.5">
          <div className="flex items-baseline space-x-1">
            <span className={`${compact ? 'text-xs' : 'text-sm'} font-black text-slate-900 dark:text-white`}>
              ₹{product.price}
            </span>
            <span className="text-[9px] text-slate-400 line-through">
              ₹{product.mrp}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onAddToCart(product);
              }}
              className={`${compact ? 'py-1.5 px-1 text-[9px]' : 'py-2 px-2 text-[10px]'} rounded-lg border border-purple-300 dark:border-purple-500/40 bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-200 font-bold flex items-center justify-center space-x-0.5 transition active:scale-95`}
            >
              <ShoppingCart className="w-2.5 h-2.5 shrink-0" />
              <span>Add</span>
            </button>
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onBuyNow(product);
              }}
              className={`${compact ? 'py-1.5 px-1 text-[9px]' : 'py-2 px-2 text-[10px]'} rounded-lg bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 font-extrabold flex items-center justify-center space-x-0.5 shadow-xs transition active:scale-95`}
            >
              <Zap className="w-2.5 h-2.5 shrink-0" />
              <span>Buy</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
