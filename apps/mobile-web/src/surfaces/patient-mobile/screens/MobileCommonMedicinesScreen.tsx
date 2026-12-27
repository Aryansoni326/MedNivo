import React, { useState } from 'react';
import { ArrowLeft, Search, Plus, Mic, Heart } from 'lucide-react';
import { WellnessProduct, getLocalizedProduct } from '../../../data/wellnessCatalog';
import {
  getAllConsumerStockedProducts,
  useMedNivoSaasDb,
} from '../../../services/mednivoSaasDb';
import { getDisplayProductImage } from './MobileConcernsScreen';

interface MobileCommonMedicinesScreenProps {
  langCode?: string;
  isDesktopSurface?: boolean;
  wishlistIds?: string[];
  onToggleWishlist?: (product: WellnessProduct) => void;
  onBack: () => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
  onViewProduct?: (product: WellnessProduct) => void;
  onOpenVoiceSearch?: () => void;
}

export const MobileCommonMedicinesScreen: React.FC<MobileCommonMedicinesScreenProps> = ({
  langCode = 'en',
  isDesktopSurface = false,
  wishlistIds = [],
  onToggleWishlist,
  onBack,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  onOpenVoiceSearch,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const [query, setQuery] = useState('');
  const [filterSub, setFilterSub] = useState<string>('all');
  const liveProducts = getAllConsumerStockedProducts(saasDb);

  const subFilters = [
    { id: 'all', label: 'All Medicines' },
    { id: 'pain-fever', label: 'Fever & Pain' },
    { id: 'gastric', label: 'Acidity & Gastric' },
    { id: 'antibiotics', label: 'Antibiotics' },
    { id: 'diabetes', label: 'Diabetes' },
    { id: 'cardiac-bp', label: 'Heart & BP' },
  ];

  const items = liveProducts.filter(prod => {
    if (filterSub !== 'all' && prod.medicineSubCategoryId !== filterSub) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const loc = getLocalizedProduct(prod, langCode);
      return (
        prod.name.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        prod.brand.toLowerCase().includes(q) ||
        prod.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-lg font-black text-slate-900">All Commonly Used Medicines</h1>
          <p className="text-[11px] text-purple-600 font-semibold">
            {items.length} medicines &amp; daily healthcare essentials
          </p>
        </div>
      </div>

      <div className="flex items-center bg-white border border-purple-200 focus-within:border-purple-500 rounded-2xl px-3.5 py-2">
        <Search className="w-4 h-4 text-slate-400 mr-2.5 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search Dolo, Pan-D, Augmentin, Shelcal..."
          className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none py-1"
        />
        {onOpenVoiceSearch && (
          <button
            type="button"
            onClick={onOpenVoiceSearch}
            aria-label="Voice Search"
            className="p-1.5 rounded-xl text-purple-600 hover:bg-purple-50 transition shrink-0 cursor-pointer"
          >
            <Mic className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {subFilters.map(f => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilterSub(f.id)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 border transition ${
              filterSub === f.id
                ? 'bg-purple-600 text-white border-purple-600'
                : 'bg-white text-slate-600 border-purple-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div
        className={`grid ${
          isDesktopSurface
            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
            : 'grid-cols-2 gap-3'
        } pb-4`}
      >
        {items.map((prod, idx) => {
          const loc = getLocalizedProduct(prod, langCode);
          return (
          <div
            key={prod.id}
            onClick={() => (onViewProduct ? onViewProduct(prod) : onBuyNow(prod))}
            className="rounded-3xl bg-white border border-purple-100 hover:border-purple-300 hover:shadow-md p-3 sm:p-3.5 shadow-2xs flex flex-col justify-between space-y-2.5 cursor-pointer transition"
          >
            <div className="space-y-2">
              <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#FAF8FF] border border-purple-50">
                <img
                  src={getDisplayProductImage(prod, idx)}
                  alt={loc.name}
                  className="w-full h-full object-cover"
                />
                {prod.rxRequired && (
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-[9px] font-black text-rose-600">
                    Rx
                  </span>
                )}
                {onToggleWishlist && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onToggleWishlist(prod);
                    }}
                    aria-label="Toggle wishlist"
                    className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center shadow-2xs transition cursor-pointer ${
                      wishlistIds.includes(prod.id)
                        ? 'bg-purple-600 text-white'
                        : 'bg-white/90 text-purple-600 hover:bg-purple-100'
                    }`}
                  >
                    <Heart className={`w-3 h-3 ${wishlistIds.includes(prod.id) ? 'fill-current' : ''}`} />
                  </button>
                )}
              </div>
              <div>
                <h3
                  data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                  className="text-xs font-black text-slate-900 line-clamp-2 leading-snug"
                >
                  {loc.name}
                </h3>
                <p
                  data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                  className="text-[10px] text-slate-500 mt-0.5"
                >
                  {loc.packSize}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-black text-slate-900">
                <span>₹{prod.price.toFixed(2)}</span>
                <span className="text-[10px] font-bold text-emerald-600">{prod.discountPercent}% OFF</span>
              </div>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  onAddToCart(prod);
                }}
                className="w-full py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-[11px] flex items-center justify-center space-x-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
};
