import React from 'react';
import { CheckCircle2, Globe, Sparkles } from 'lucide-react';
import { SupportedLanguage } from '@mednivo/types';
import { TranslationKeys } from '@mednivo/i18n';

interface LanguageScreenProps {
  currentLang: SupportedLanguage;
  onSelectLang: (lang: SupportedLanguage) => void;
  onContinue: () => void;
  t: TranslationKeys;
}

export const LanguageScreen: React.FC<LanguageScreenProps> = ({
  currentLang,
  onSelectLang,
  onContinue,
  t,
}) => {
  const options = [
    {
      code: 'gu' as SupportedLanguage,
      label: 'ગુજરાતી',
      sublabel: 'Gujarati',
      preview: 'નજીકના મેડિકલ સ્ટોર પર ઉપલબ્ધ સાચી દવાઓ શોધો',
      badge: 'Gujarat Native',
      fontClass: 'font-gujarati',
    },
    {
      code: 'hi' as SupportedLanguage,
      label: 'हिन्दी',
      sublabel: 'Hindi',
      preview: 'नजदीकी मेडिकल स्टोर पर असली दवाइयां खोजें',
      badge: 'Rashtrabhasha',
      fontClass: 'font-hindi',
    },
    {
      code: 'en' as SupportedLanguage,
      label: 'English',
      sublabel: 'English',
      preview: 'Find verified medicines nearby with zero guesswork',
      badge: 'Standard',
      fontClass: 'font-sans',
    },
  ];

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div>
        <div className="w-10 h-10 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-emerald-400 flex items-center justify-center mb-4">
          <Globe className="w-5 h-5" />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.language.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.language.subtitle}
        </p>

        {/* Visual Language Picker Cards */}
        <div className="mt-6 space-y-3">
          {options.map(opt => {
            const isSelected = currentLang === opt.code;
            return (
              <div
                key={opt.code}
                onClick={() => onSelectLang(opt.code)}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-brand bg-brand/5 dark:bg-brand/15 shadow-md shadow-brand/10'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2.5">
                    <span className={`text-base font-bold text-slate-950 dark:text-white ${opt.fontClass}`}>
                      {opt.label}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      ({opt.sublabel})
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {opt.badge}
                    </span>
                    {isSelected ? (
                      <CheckCircle2 className="w-5 h-5 text-brand" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-slate-300 dark:border-slate-700" />
                    )}
                  </div>
                </div>

                {/* Visual Preview Box */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-950/80 border border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                  "{opt.preview}"
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-4 text-center">
          {t.language.hint}
        </p>
      </div>

      <div className="pt-4">
        <button
          onClick={onContinue}
          className="w-full py-3.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-sm shadow-lg shadow-brand/20 transition-all active:scale-[0.99]"
        >
          {t.common.continue}
        </button>
      </div>
    </div>
  );
};
