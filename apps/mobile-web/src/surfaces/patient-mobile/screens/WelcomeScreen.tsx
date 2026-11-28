import React from 'react';
import { ShieldCheck, Activity, QrCode, ArrowRight, Zap, Sparkles } from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { BrandMotif } from '../../../components/BrandMotif';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onExploreGuest: () => void;
  t: TranslationKeys;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onGetStarted,
  onExploreGuest,
  t,
}) => {
  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      {/* Top Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <BrandMotif size="sm" animated={false} />
            <span className="font-extrabold text-base tracking-tight text-brand dark:text-emerald-400">
              MedNivo
            </span>
          </div>

          <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <Zap className="w-3 h-3 text-brand-gold" />
            <span>&lt; 45s Onboarding</span>
          </span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight leading-tight text-slate-950 dark:text-white mt-3">
          {t.welcome.heroTitle}
        </h1>
        
        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {t.welcome.heroSubtitle}
        </p>
      </div>

      {/* Feature Value Cards */}
      <div className="my-6 space-y-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 flex items-start space-x-3.5 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-brand/10 dark:bg-brand/25 text-brand dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              {t.welcome.feature1Title}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
              {t.welcome.feature1Desc}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 flex items-start space-x-3.5 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-brand-accent/10 dark:bg-brand-accent/25 text-brand-accent flex items-center justify-center shrink-0 mt-0.5">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              {t.welcome.feature2Title}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
              {t.welcome.feature2Desc}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 flex items-start space-x-3.5 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              {t.welcome.feature3Title}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
              {t.welcome.feature3Desc}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2 pt-2">
        <button
          onClick={onGetStarted}
          className="w-full py-3.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-brand/20 transition-all active:scale-[0.99]"
        >
          <span>{t.welcome.ctaPrimary}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={onExploreGuest}
          className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs transition"
        >
          {t.welcome.ctaGuest}
        </button>

        <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 pt-1">
          {t.common.guarantee}
        </p>
      </div>
    </div>
  );
};
