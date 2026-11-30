import React, { useState, useEffect } from 'react';
import { ArrowLeft, ChevronRight, Sparkles, PackageOpen } from 'lucide-react';
import {
  WELLNESS_CATEGORIES,
  WELLNESS_PRODUCTS,
  ALL_CATALOG_PRODUCTS,
  CATEGORY_SUBCATEGORIES,
  WellnessCategory,
  WellnessProduct,
  MedicineSubCategory,
} from '../../../data/wellnessCatalog';
import { ProductRecommendationCard } from '../components/ProductRecommendationCard';
import {
  getAllConsumerStockedProducts,
  toConsumerWellnessProduct,
  useMedNivoSaasDb,
} from '../../../services/mednivoSaasDb';

interface CategoriesAndProductsViewProps {
  langCode?: string;
  isDesktopSurface?: boolean;
  mode: 'all-categories' | 'category-products' | 'all-wellness' | 'all-popular';
  selectedCategory: WellnessCategory | null;
  wishlistIds: string[];
  onBack: () => void;
  onSelectCategory: (cat: WellnessCategory) => void;
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
  onViewProduct?: (product: WellnessProduct) => void;
}

export const CategoriesAndProductsView: React.FC<CategoriesAndProductsViewProps> = ({
  langCode = 'en',
  isDesktopSurface = false,
  mode,
  selectedCategory,
  wishlistIds,
  onBack,
  onSelectCategory,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onViewProduct,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const [selectedSubCat, setSelectedSubCat] = useState<MedicineSubCategory | null>(null);

  const allCatalogWithCustom = getAllConsumerStockedProducts(saasDb);
  const customLiveProducts = saasDb.customProducts
    .filter(cp => {
      const bId = cp.addedByBranchId || 'branch_01';
      const st = saasDb.branchStocks[bId]?.[cp.id];
      return !saasDb.archivedProductIds.includes(cp.id) && st && st.quantity - st.reservedQty > 0;
    })
    .map(cp => toConsumerWellnessProduct(cp, cp.addedByBranchId, cp.sellingPrice, saasDb.tenants));

  // Reset sub-category whenever parent category or mode changes
  useEffect(() => {
    setSelectedSubCat(null);
  }, [selectedCategory?.id, mode]);

  if (mode === 'all-categories') {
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
              All Healthcare Categories
            </h1>
            <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
              {WELLNESS_CATEGORIES.length} Specialized Categories
            </p>
          </div>
        </div>

        <div
          className={`grid ${
            isDesktopSurface ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4' : 'grid-cols-2 gap-3'
          }`}
        >
          {WELLNESS_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className="p-4 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] hover:border-purple-400 dark:hover:border-purple-400 text-left flex items-center justify-between shadow-xs transition active:scale-98"
            >
              <div className="space-y-1.5">
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${cat.gradient} flex items-center justify-center text-2xl`}>
                  <span>{cat.emoji}</span>
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">{cat.name}</h3>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">{cat.tagline}</p>
                </div>
                <span className="inline-block text-[9px] font-bold text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-full">
                  {CATEGORY_SUBCATEGORIES[cat.id]?.length || 0} sub-categories
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-purple-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'all-wellness' || mode === 'all-popular') {
    const productsToShow =
      mode === 'all-wellness'
        ? allCatalogWithCustom.filter(
            p =>
              p.categoryId !== 'medicine' ||
              WELLNESS_PRODUCTS.some(w => w.id === p.id) ||
              customLiveProducts.some(c => c.id === p.id)
          )
        : [...allCatalogWithCustom].sort(
            (a, b) => b.weeklyOrders * b.repeatBuyRate - a.weeklyOrders * a.repeatBuyRate
          );
    const title = mode === 'all-wellness' ? 'Wellness & Daily Care' : 'Most Popular & Reordered';
    const subtitle =
      mode === 'all-wellness'
        ? `${productsToShow.length} curated wellness essentials`
        : `${productsToShow.length} products ranked by ML reorder velocity`;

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
            <h1 className="text-base font-black text-slate-900 dark:text-white">{title}</h1>
            <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">{subtitle}</p>
          </div>
        </div>

        <div
          className={`grid ${
            isDesktopSurface
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
              : 'grid-cols-2 gap-3'
          }`}
        >
          {productsToShow.map(product => (
            <ProductRecommendationCard
              key={`all_${product.id}`}
              langCode={langCode}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onBuyNow={onBuyNow}
              onViewProduct={onViewProduct}
            />
          ))}
        </div>
      </div>
    );
  }

  // UNIFIED TWO-LEVEL SUB-CATEGORY FLOW FOR ALL 12 CATEGORIES:
  // Step 1: Show all Sub-Categories belonging to `selectedCategory`
  // Step 2: Clicking any Sub-Category shows ONLY products/medicines for that Sub-Category
  const activeCat = selectedCategory || WELLNESS_CATEGORIES[0];
  const subCategories = CATEGORY_SUBCATEGORIES[activeCat.id] || [];

  if (!selectedSubCat && subCategories.length > 0) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white p-4 space-y-4">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-9 h-9 rounded-2xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#27203D] flex items-center justify-center text-purple-600 dark:text-purple-300"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-lg">{activeCat.emoji}</span>
              <h1 className="text-base font-black text-slate-900 dark:text-white">
                {activeCat.name} Categories
              </h1>
            </div>
            <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
              Select a {activeCat.name.toLowerCase()} category to explore available items
            </p>
          </div>
        </div>

        {/* Top-level Category Quick Switcher */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1">
          {WELLNESS_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border transition ${
                activeCat.id === cat.id
                  ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 border-purple-600'
                  : 'bg-white dark:bg-[#120F1D] text-slate-700 dark:text-slate-300 border-purple-100 dark:border-[#27203D]'
              }`}
            >
              {cat.emoji} {cat.name}
            </button>
          ))}
        </div>

        <div
          className={`grid ${
            isDesktopSurface ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4' : 'grid-cols-2 gap-3'
          }`}
        >
          {subCategories.map(sub => {
            const itemsInSub = ALL_CATALOG_PRODUCTS.filter(
              p => p.categoryId === activeCat.id && p.medicineSubCategoryId === sub.id
            );
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubCat(sub)}
                className="p-4 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] hover:border-purple-400 dark:hover:border-purple-400 text-left flex items-center justify-between shadow-xs transition active:scale-98"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${sub.gradient} flex items-center justify-center text-2xl`}>
                    <span>{sub.emoji}</span>
                  </div>
                  <div>
                    <h3 className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">
                      {sub.name}
                    </h3>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                      {sub.tagline}
                    </p>
                  </div>
                  <span className="inline-block text-[9px] font-bold text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-full">
                    {itemsInSub.length > 0 ? `${itemsInSub.length} available` : 'Explore'}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-purple-400 shrink-0 ml-1" />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Step 2: Filtered Products/Medicines for the selected Sub-Category ONLY
  const filteredProducts = selectedSubCat
    ? allCatalogWithCustom.filter(
        p => p.categoryId === activeCat.id && p.medicineSubCategoryId === selectedSubCat.id
      )
    : allCatalogWithCustom.filter(p => p.categoryId === activeCat.id || customLiveProducts.some(c => c.id === p.id));

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white p-4 space-y-4">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={() => (selectedSubCat ? setSelectedSubCat(null) : onBack())}
          aria-label="Back to sub-categories"
          className="w-9 h-9 rounded-2xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#27203D] flex items-center justify-center text-purple-600 dark:text-purple-300"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <div className="flex items-center space-x-1.5">
            <span className="text-lg">{selectedSubCat?.emoji || activeCat.emoji}</span>
            <h1 className="text-base font-black text-slate-900 dark:text-white">
              {selectedSubCat?.name || activeCat.name}
            </h1>
          </div>
          <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
            {filteredProducts.length} available items in {selectedSubCat?.name || activeCat.name}
          </p>
        </div>
      </div>

      {/* Sub-Category Quick Switcher Pills */}
      {subCategories.length > 0 && (
        <div className="flex items-center space-x-2 overflow-x-auto pb-1">
          {subCategories.map(sub => (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSelectedSubCat(sub)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 border transition ${
                selectedSubCat?.id === sub.id
                  ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 border-purple-600'
                  : 'bg-white dark:bg-[#120F1D] text-slate-700 dark:text-slate-300 border-purple-100 dark:border-[#27203D]'
              }`}
            >
              {sub.emoji} {sub.name}
            </button>
          ))}
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div className="p-8 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] text-center space-y-2">
          <PackageOpen className="w-8 h-8 text-purple-400 mx-auto" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Restocking {selectedSubCat?.name || activeCat.name} at nearby pharmacies soon!
          </p>
          <button
            type="button"
            onClick={() => setSelectedSubCat(null)}
            className="mt-2 px-4 py-2 rounded-xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 text-xs font-bold"
          >
            Back to {activeCat.name} Categories
          </button>
        </div>
      ) : (
        <div
          className={`grid ${
            isDesktopSurface
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
              : 'grid-cols-2 gap-3'
          }`}
        >
          {filteredProducts.map(product => (
            <ProductRecommendationCard
              key={product.id}
              langCode={langCode}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onBuyNow={onBuyNow}
              onViewProduct={onViewProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
};
