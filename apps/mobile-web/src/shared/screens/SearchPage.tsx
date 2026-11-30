import React, { useState, useMemo, useEffect } from 'react';
import { MedicineProduct, SearchFilters, SortOption, DosageForm } from '@mednivo/types';
import { MedicineSearchEngine } from '../../../../api/src/search-engine';
import { SearchAutocomplete } from '../../components/SearchAutocomplete';
import { MedicineCard } from '../../components/MedicineCard';
import { ProductDetailModal } from '../../components/ProductDetailModal';
import {
  ArrowLeft,
  Filter,
  SlidersHorizontal,
  Sparkles,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';

interface SearchPageProps {
  onBackToOnboarding?: () => void;
  lang?: 'en' | 'hi' | 'gu';
  initialQuery?: string;
  initialSelectedProduct?: MedicineProduct | null;
  onOpenVoiceSearch?: () => void;
  onSmartReserve?: (medicine: MedicineProduct) => void;
  onBuyMedicine?: (medicine: MedicineProduct, quantity: number, purchaseMode: 'pack' | 'unit') => void;
  onViewMedicinePage?: (medicine: MedicineProduct) => void;
}

const searchEngine = new MedicineSearchEngine();

export const SearchPage: React.FC<SearchPageProps> = ({
  onBackToOnboarding,
  lang = 'en',
  initialQuery = '',
  initialSelectedProduct = null,
  onOpenVoiceSearch,
  onSmartReserve,
  onBuyMedicine,
  onViewMedicinePage,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortOption>('RELEVANCE');
  const [filters, setFilters] = useState<SearchFilters>({});
  
  // URL Params or Voice Search initialization
  const [selectedProduct, setSelectedProduct] = useState<MedicineProduct | null>(() => {
    if (initialSelectedProduct) return initialSelectedProduct;
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const detailId = params.get('detail');
    if (detailId) {
      return searchEngine['catalogue'].find(m => m.id === detailId) || null;
    }
    return null;
  });

  useEffect(() => {
    if (initialQuery !== undefined) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    if (initialSelectedProduct) {
      setSelectedProduct(initialSelectedProduct);
    }
  }, [initialSelectedProduct]);

  // Search Results
  const searchResult = useMemo(() => {
    return searchEngine.search(query, filters, sort);
  }, [query, filters, sort]);

  const { results, suggestions, queryTimeMs } = searchResult;

  // Alternatives for currently selected product
  const selectedAlternatives = useMemo(() => {
    if (!selectedProduct) return [];
    return results.filter(
      r =>
        r.genericComposition.toLowerCase() === selectedProduct.genericComposition.toLowerCase() &&
        r.id !== selectedProduct.id
    );
  }, [selectedProduct, results]);

  const handleToggleFormFilter = (form: DosageForm) => {
    setFilters(prev => {
      const active = prev.dosageForms || [];
      const updated = active.includes(form)
        ? active.filter(f => f !== form)
        : [...active, form];
      return { ...prev, dosageForms: updated.length ? updated : undefined };
    });
  };

  const resetFilters = () => {
    setFilters({});
    setSort('RELEVANCE');
    setQuery('');
  };

  const [showFilters, setShowFilters] = useState(false);
  const dosageOptions: DosageForm[] = ['TABLET', 'CAPSULE', 'SYRUP', 'INJECTION', 'RESPULES', 'INHALER', 'OINTMENT', 'DROPS'];

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white">
      {/* Search Header Bar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-purple-100 px-3.5 py-3 space-y-2.5">
        <div className="flex items-center gap-2">
          {onBackToOnboarding && (
            <button
              type="button"
              onClick={onBackToOnboarding}
              aria-label="Go back"
              className="w-9 h-9 rounded-2xl bg-[#FAF8FF] border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="flex-1 min-w-0">
            <SearchAutocomplete
              query={query}
              onChangeQuery={setQuery}
              suggestions={suggestions}
              onSelectMedicine={setSelectedProduct}
              onSubmitSearch={() => {}}
              onOpenVoiceSearch={onOpenVoiceSearch}
              lang={lang}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters(prev => !prev)}
            aria-label="Toggle filters"
            className={`p-2.5 rounded-xl border transition shrink-0 cursor-pointer ${
              showFilters
                ? 'bg-purple-600 text-white border-purple-600'
                : 'bg-purple-50 text-purple-600 border-purple-200'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Quick Sort & Rx Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setFilters(prev => ({ ...prev, rxRequired: prev.rxRequired === false ? undefined : false }))}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 transition ${
              filters.rxRequired === false
                ? 'bg-purple-600 text-white border-purple-600'
                : 'bg-white dark:bg-[#120F1D] text-slate-700 dark:text-slate-300 border-purple-100 dark:border-[#27203D]'
            }`}
          >
            OTC Only
          </button>
          <button
            type="button"
            onClick={() => setFilters(prev => ({ ...prev, rxRequired: prev.rxRequired === true ? undefined : true }))}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 transition ${
              filters.rxRequired === true
                ? 'bg-purple-600 text-white border-purple-600'
                : 'bg-white dark:bg-[#120F1D] text-slate-700 dark:text-slate-300 border-purple-100 dark:border-[#27203D]'
            }`}
          >
            Rx Required
          </button>
          <button
            type="button"
            onClick={() => setSort(prev => (prev === 'PRICE_ASC' ? 'RELEVANCE' : 'PRICE_ASC'))}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 transition ${
              sort === 'PRICE_ASC'
                ? 'bg-purple-600 text-white border-purple-600'
                : 'bg-white dark:bg-[#120F1D] text-slate-700 dark:text-slate-300 border-purple-100 dark:border-[#27203D]'
            }`}
          >
            Price: Low-High
          </button>
        </div>

        {/* Live Search Metadata Sub-bar */}
        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
          <span className="font-bold text-purple-700 dark:text-purple-300">
            {results.length} Medicines Found • {queryTimeMs}ms
          </span>
          <span className="flex items-center space-x-1 text-emerald-600 dark:text-emerald-400 font-semibold">
            <ShieldCheck className="w-3 h-3" />
            <span>Zero Stale Stock</span>
          </span>
        </div>
      </header>

      {/* Main Mobile Content */}
      <main className="p-3.5 space-y-3.5">
        {/* Collapsible Filter Drawer */}
        {showFilters && (
          <div className="bg-white dark:bg-[#120F1D] rounded-2xl border border-purple-200 dark:border-[#2E254B] p-3.5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-purple-100 dark:border-[#27203D]">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <Filter className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>Dosage Form &amp; Max Price</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-[10px] text-purple-600 dark:text-purple-400 font-bold flex items-center space-x-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {dosageOptions.map(form => {
                const isActive = (filters.dosageForms || []).includes(form);
                return (
                  <button
                    key={form}
                    type="button"
                    onClick={() => handleToggleFormFilter(form)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                      isActive
                        ? 'bg-purple-600 text-white'
                        : 'bg-purple-50 dark:bg-[#1A1528] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {form}
                  </button>
                );
              })}
            </div>

            <div>
              <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                Max MRP: ₹ {filters.maxPrice || 4000}
              </span>
              <input
                type="range"
                min="20"
                max="4000"
                step="50"
                value={filters.maxPrice || 4000}
                onChange={e => setFilters(prev => ({ ...prev, maxPrice: Number(e.target.value) }))}
                className="w-full accent-purple-600 cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* Single-Column Mobile Results List */}
        <section className="space-y-3">
          {results.length > 0 ? (
            <div className="grid grid-cols-1 gap-3">
              {results.map(med => (
                <MedicineCard
                  key={med.id}
                  medicine={med}
                  onSelect={selected => {
                    if (onViewMedicinePage) {
                      onViewMedicinePage(selected);
                    } else {
                      setSelectedProduct(selected);
                    }
                  }}
                  lang={lang}
                />
              ))}
            </div>
          ) : (
            /* Empty State */
            <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                No matching medicines found
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Try searching by salt name (e.g. Paracetamol), brand name (e.g. Augmentin), or relax active filters.
              </p>
              <button
                onClick={resetFilters}
                className="mt-4 px-4 py-2 rounded-xl bg-brand text-white text-xs font-bold"
              >
                Clear Filters
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Product Detail Modal */}
      <ProductDetailModal
        medicine={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        alternatives={selectedAlternatives}
        onSelectAlternative={setSelectedProduct}
        onSmartReserve={med => {
          setSelectedProduct(null);
          onSmartReserve?.(med);
        }}
        onBuyMedicine={onBuyMedicine}
        lang={lang}
      />
    </div>
  );
};
