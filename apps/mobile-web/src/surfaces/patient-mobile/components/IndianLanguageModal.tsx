import React, { useState } from 'react';
import { X, Languages, CheckCircle2, Search } from 'lucide-react';
import { INDIAN_REGIONAL_LANGUAGES, IndianLanguageOption } from '../../../services/autoTranslate.service';

interface IndianLanguageModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLangCode: string;
  onSelectLanguage: (lang: IndianLanguageOption) => void;
}

export const IndianLanguageModal: React.FC<IndianLanguageModalProps> = ({
  isOpen,
  onClose,
  currentLangCode,
  onSelectLanguage,
}) => {
  const [filter, setFilter] = useState('');

  if (!isOpen) return null;

  const filtered = INDIAN_REGIONAL_LANGUAGES.filter(
    l =>
      l.name.toLowerCase().includes(filter.toLowerCase()) ||
      l.nativeName.toLowerCase().includes(filter.toLowerCase()) ||
      l.region.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs">
      <div
        data-no-translate="true"
        className="w-full max-w-md max-h-[82vh] bg-white dark:bg-[#0D0B14] border-t sm:border border-purple-200 dark:border-[#2E254B] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="p-4 border-b border-purple-100 dark:border-[#27203D] flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-2xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 flex items-center justify-center shadow-sm">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                Select App Language
              </h2>
              <p className="text-[10px] text-purple-600 dark:text-purple-300 font-semibold">
                All Indian Regional Languages Supported
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close language selector"
            className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-[#161224] text-purple-700 dark:text-purple-300 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Languages */}
        <div className="p-3 border-b border-purple-50 dark:border-[#27203D]">
          <div className="relative flex items-center bg-purple-50/60 dark:bg-[#161224] border border-purple-200 dark:border-[#2E254B] rounded-xl px-3">
            <Search className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <input
              type="text"
              value={filter}
              onChange={e => setFilter(e.target.value)}
              placeholder="Search Gujarati, Telugu, Tamil, Hindi..."
              className="w-full py-2 px-2 bg-transparent text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
            />
          </div>
        </div>

        {/* Language Grid */}
        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2">
          {filtered.map(lang => {
            const isSelected = currentLangCode === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  onSelectLanguage(lang);
                  onClose();
                }}
                className={`p-3 rounded-2xl border text-left transition flex items-center justify-between ${
                  isSelected
                    ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 border-purple-600 shadow-md shadow-purple-500/20'
                    : 'bg-purple-50/40 dark:bg-[#141022] text-slate-900 dark:text-white border-purple-100 dark:border-[#27203D] hover:border-purple-400'
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-sm font-black truncate">{lang.nativeName}</span>
                  <span
                    className={`block text-[10px] font-semibold truncate ${
                      isSelected ? 'text-purple-100 dark:text-slate-900' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {lang.name} • {lang.region}
                  </span>
                </div>
                {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0 ml-1" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
