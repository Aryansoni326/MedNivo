import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Sparkles, AlertTriangle, ArrowRight, CornerDownLeft, Layers, Mic } from 'lucide-react';
import { GroupedSuggestions, SearchSuggestionItem, MedicineProduct } from '@mednivo/types';
import { MedicineVisual } from './MedicineVisual';

interface SearchAutocompleteProps {
  query: string;
  onChangeQuery: (q: string) => void;
  suggestions: GroupedSuggestions;
  onSelectMedicine: (med: MedicineProduct) => void;
  onSubmitSearch: () => void;
  onOpenVoiceSearch?: () => void;
  lang?: 'en' | 'hi' | 'gu';
  placeholder?: string;
}

export const SearchAutocomplete: React.FC<SearchAutocompleteProps> = ({
  query,
  onChangeQuery,
  suggestions,
  onSelectMedicine,
  onSubmitSearch,
  onOpenVoiceSearch,
  lang = 'en',
  placeholder = 'Search Augmentin 625, Dolo 650, Telma 40, Paracetamol, barcode...',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const hasSuggestions =
    suggestions.exactMatches.length > 0 ||
    suggestions.compositionMatches.length > 0 ||
    suggestions.alternatives.length > 0;

  const renderHighlighted = (text: string, highlight: string) => {
    if (!highlight || highlight.length < 2) return text;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return (
      <span>
        {parts.map((part, i) =>
          part.toLowerCase() === highlight.toLowerCase() ? (
            <mark key={i} className="bg-brand/20 text-brand dark:text-emerald-300 font-extrabold rounded-xs px-0.5">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </span>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full z-40">
      {/* Search Input Bar */}
      <div className="relative flex items-center">
        <div className="absolute left-3.5 text-slate-400">
          <Search className="w-5 h-5 text-brand" />
        </div>

        <input
          type="text"
          value={query}
          onChange={e => {
            onChangeQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              onSubmitSearch();
              setIsOpen(false);
            }
          }}
          placeholder={placeholder}
          className="w-full pl-11 pr-28 py-3 rounded-2xl border-2 border-purple-200 bg-white text-sm font-semibold text-slate-900 outline-none focus:border-purple-500 shadow-xs transition-all"
        />

        <div className="absolute right-2.5 flex items-center space-x-1">
          {query && (
            <button
              type="button"
              onClick={() => {
                onChangeQuery('');
                setIsOpen(false);
              }}
              aria-label="Clear search"
              className="p-1.5 rounded-full hover:bg-purple-50 text-slate-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {onOpenVoiceSearch && (
            <button
              type="button"
              onClick={onOpenVoiceSearch}
              aria-label="Voice Search in any language"
              title="Voice Search (Any Language)"
              className="p-1.5 rounded-xl bg-purple-50 text-purple-600 hover:bg-purple-100 transition cursor-pointer"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onSubmitSearch();
              setIsOpen(false);
            }}
            className="p-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 shadow-xs transition cursor-pointer"
            title="Execute Search"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Animated Grouped Suggestions Dropdown */}
      {isOpen && query.length >= 2 && hasSuggestions && (
        <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl max-h-[480px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in zoom-in-95 duration-150">
          
          {/* GROUP 1: EXACT MATCHES */}
          {suggestions.exactMatches.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center space-x-1">
                <Sparkles className="w-3 h-3 text-emerald-500" />
                <span>Exact Brand Matches</span>
              </div>
              <div className="space-y-1">
                {suggestions.exactMatches.map(item => (
                  <div
                    key={item.medicine.id}
                    onClick={() => {
                      onSelectMedicine(item.medicine);
                      setIsOpen(false);
                    }}
                    className="p-2 rounded-xl hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 cursor-pointer flex items-center justify-between transition"
                  >
                    <div className="flex items-center space-x-2.5">
                      <MedicineVisual form={item.medicine.dosageForm} size="sm" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {renderHighlighted(item.medicine.brandName, query)}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          {item.medicine.genericComposition}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand text-white">
                        {item.medicine.strength}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        ₹ {item.medicine.discountedPrice || item.medicine.mrp}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GROUP 2: COMPOSITION MATCHES */}
          {suggestions.compositionMatches.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 flex items-center space-x-1">
                <Layers className="w-3 h-3 text-blue-500" />
                <span>Active Composition Matches</span>
              </div>
              <div className="space-y-1">
                {suggestions.compositionMatches.map(item => (
                  <div
                    key={item.medicine.id}
                    onClick={() => {
                      onSelectMedicine(item.medicine);
                      setIsOpen(false);
                    }}
                    className="p-2 rounded-xl hover:bg-blue-50/60 dark:hover:bg-blue-950/30 cursor-pointer flex items-center justify-between transition"
                  >
                    <div className="flex items-center space-x-2.5">
                      <MedicineVisual form={item.medicine.dosageForm} size="sm" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.medicine.brandName}
                        </p>
                        <p className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold line-clamp-1">
                          {renderHighlighted(item.medicine.genericComposition, query)}
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      ₹ {item.medicine.discountedPrice || item.medicine.mrp}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GROUP 3: EQUIVALENT SALT ALTERNATIVES (WITH STRICT DOCTOR/PHARMACIST WARNING) */}
          {suggestions.alternatives.length > 0 && (
            <div className="p-2 bg-amber-50/30 dark:bg-amber-950/20">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 flex items-center space-x-1">
                <AlertTriangle className="w-3 h-3 text-amber-500" />
                <span>Equivalent Salt Alternatives (Doctor Confirmation Required)</span>
              </div>
              <div className="space-y-1">
                {suggestions.alternatives.map(item => (
                  <div
                    key={item.medicine.id}
                    onClick={() => {
                      onSelectMedicine(item.medicine);
                      setIsOpen(false);
                    }}
                    className="p-2 rounded-xl hover:bg-amber-100/50 dark:hover:bg-amber-900/30 cursor-pointer flex items-center justify-between transition"
                  >
                    <div className="flex items-center space-x-2.5">
                      <MedicineVisual form={item.medicine.dosageForm} size="sm" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.medicine.brandName} ({item.medicine.manufacturer})
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Same salt: {item.medicine.strength} • ₹ {item.medicine.discountedPrice || item.medicine.mrp}
                        </p>
                      </div>
                    </div>

                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100">
                      Alternate Brand
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom helper */}
          <div className="p-2.5 bg-slate-50 dark:bg-slate-950/80 text-center text-[10px] text-slate-400 flex items-center justify-center space-x-2">
            <span>Press <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border rounded font-mono">Enter</kbd> to see full catalog results</span>
          </div>
        </div>
      )}
    </div>
  );
};
