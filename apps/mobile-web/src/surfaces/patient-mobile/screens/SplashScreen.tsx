import React, { useEffect } from 'react';
import { BrandMotif } from '../../../components/BrandMotif';
import { TranslationKeys } from '@mednivo/i18n';

interface SplashScreenProps {
  onNext: () => void;
  t: TranslationKeys;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onNext, t }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onNext();
    }, 2800);
    return () => clearTimeout(timer);
  }, [onNext]);

  return (
    <div
      onClick={onNext}
      className="flex-1 flex flex-col items-center justify-between p-8 bg-gradient-to-b from-[#090D16] via-[#0A2630] to-[#090D16] text-white cursor-pointer select-none relative overflow-hidden"
    >
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 w-72 h-72 rounded-full bg-brand/20 blur-3xl" />
      <div className="absolute bottom-1/4 w-72 h-72 rounded-full bg-brand-accent/15 blur-3xl" />

      {/* Top subtle tag */}
      <div className="pt-8 text-center z-10">
        <span className="px-3 py-1 rounded-full text-[11px] font-semibold tracking-wider uppercase bg-white/10 text-emerald-300 border border-white/10 backdrop-blur-sm">
          {t.common.dpdpBadge}
        </span>
      </div>

      {/* Center Cinematic Emblem & Branding */}
      <div className="flex flex-col items-center text-center z-10 my-auto">
        <BrandMotif size="xl" animated={true} />
        
        <h1 className="mt-8 text-3xl font-extrabold tracking-tight text-white flex items-center space-x-1">
          <span>Med</span>
          <span className="text-brand-gold">Nivo</span>
        </h1>
        
        <p className="mt-2 text-xs font-medium text-emerald-300 max-w-xs leading-relaxed">
          {t.common.tagline}
        </p>

        <p className="mt-1 text-[11px] text-slate-400 max-w-xs">
          {t.splash.subtitle}
        </p>
      </div>

      {/* Bottom Hint */}
      <div className="pb-4 text-center z-10">
        <div className="inline-flex items-center space-x-2 text-xs text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span>{t.splash.tapToStart}</span>
        </div>
      </div>
    </div>
  );
};
