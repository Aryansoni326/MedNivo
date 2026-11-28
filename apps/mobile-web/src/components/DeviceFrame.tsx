import React, { ReactNode } from 'react';
import { Smartphone, Monitor, Globe, Moon, Sun, RotateCcw, ShieldCheck } from 'lucide-react';
import { SupportedLanguage } from '@mednivo/types';

interface DeviceFrameProps {
  children: ReactNode;
  isMobileView: boolean;
  onToggleView: () => void;
  lang: SupportedLanguage;
  onChangeLang: (lang: SupportedLanguage) => void;
  isDark: boolean;
  onToggleDark: () => void;
  onReset: () => void;
  currentStepIndex: number;
  totalSteps: number;
}

export const DeviceFrame: React.FC<DeviceFrameProps> = ({
  children,
  isMobileView,
  onToggleView,
  lang,
  onChangeLang,
  isDark,
  onToggleDark,
  onReset,
  currentStepIndex = 0,
  totalSteps = 11,
}) => {
  const safeStep = Number.isFinite(currentStepIndex) ? currentStepIndex : 0;
  return (
    <div className={`min-h-screen ${isDark ? 'dark bg-[#07060B] text-slate-100' : 'bg-[#FAF8FF] text-slate-900'} flex flex-col transition-colors duration-200`}>
      {/* Top Global Command Bar */}
      <header className="w-full bg-white/85 dark:bg-[#0D0B14]/85 backdrop-blur-md border-b border-purple-100 dark:border-[#27203D] py-2.5 px-4 sticky top-0 z-50 flex items-center justify-between">
        {/* Left: Brand Identity & Step Counter */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-purple-600 dark:bg-purple-500 flex items-center justify-center text-white dark:text-slate-950 font-bold text-xs shadow-sm shadow-purple-500/30">
              M
            </div>
            <span className="font-extrabold text-sm tracking-tight text-purple-700 dark:text-purple-300">
              MedNivo
            </span>
          </div>

          <div className="hidden sm:flex items-center space-x-1.5 bg-purple-50 dark:bg-[#161224] px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-purple-700 dark:text-purple-300 border border-purple-100 dark:border-[#27203D]">
            <span>Step {safeStep + 1} of {totalSteps}</span>
            <div className="w-16 h-1.5 bg-purple-200 dark:bg-[#27203D] rounded-full overflow-hidden ml-1">
              <div
                className="h-full bg-purple-600 dark:bg-purple-400 rounded-full transition-all duration-300"
                style={{ width: `${((safeStep + 1) / totalSteps) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right: Controls & Toggles */}
        <div className="flex items-center space-x-2">
          {/* Vernacular Language Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 text-xs font-semibold">
            {(['en', 'hi', 'gu'] as SupportedLanguage[]).map(l => (
              <button
                key={l}
                onClick={() => onChangeLang(l)}
                className={`px-2 py-1 rounded-md transition-all ${
                  lang === l
                    ? 'bg-brand text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {l === 'en' ? 'EN' : l === 'hi' ? 'हिन्दी' : 'ગુજરાતી'}
              </button>
            ))}
          </div>

          {/* Device Frame Viewport Toggle */}
          <button
            onClick={onToggleView}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            title="Toggle between Mobile Simulator & Responsive Desktop Layout"
          >
            {isMobileView ? (
              <>
                <Monitor className="w-3.5 h-3.5 text-brand" />
                <span className="hidden md:inline">Desktop Web</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5 text-brand" />
                <span className="hidden md:inline">Mobile Frame</span>
              </>
            )}
          </button>

          {/* Dark / Light Toggle */}
          <button
            onClick={onToggleDark}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            aria-label="Toggle Theme"
          >
            {isDark ? <Sun className="w-4 h-4 text-brand-gold" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          {/* Reset Flow */}
          <button
            onClick={onReset}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            title="Restart Onboarding Experience"
          >
            <RotateCcw className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </header>

      {/* Main Experience Viewport */}
      <main className="flex-1 flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
        {isMobileView ? (
          /* Realistic iPhone 15 Pro Device Chassis */
          <div className="relative w-full max-w-[412px] h-[860px] max-h-[92vh] bg-slate-900 rounded-[48px] p-3 shadow-2xl ring-1 ring-slate-800 shadow-slate-900/40 flex flex-col overflow-hidden">
            {/* Outer Frame Bezel */}
            <div className="relative w-full h-full bg-white dark:bg-[#090D16] rounded-[38px] overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800">
              
              {/* Dynamic Island & Status Bar */}
              <div className="w-full h-11 px-6 flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100 z-40 select-none">
                <span>9:41</span>
                {/* Dynamic Island pill */}
                <div className="w-24 h-5 bg-black rounded-full flex items-center justify-center space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-brand" />
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
                <div className="flex items-center space-x-1">
                  <span className="text-[10px]">5G</span>
                  <div className="w-4 h-2.5 border border-current rounded-sm p-[1px]">
                    <div className="w-full h-full bg-current rounded-xs" />
                  </div>
                </div>
              </div>

              {/* Screen Content Container */}
              <div className="flex-1 overflow-y-auto flex flex-col">
                {children}
              </div>

              {/* iOS Home Indicator Bar */}
              <div className="w-full h-4 flex items-center justify-center pb-1">
                <div className="w-32 h-1 bg-slate-300 dark:bg-slate-700 rounded-full" />
              </div>
            </div>
          </div>
        ) : (
          /* True Desktop Split-Panel Architectural Layout */
          <div className="w-full max-w-6xl min-h-[760px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col lg:flex-row">
            {/* Left Architectural Brand Column */}
            <div className="w-full lg:w-5/12 bg-gradient-to-br from-brand via-[#0A3A46] to-[#07242C] p-8 text-white flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white/5 blur-2xl" />
              <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-brand-accent/10 blur-2xl" />

              <div>
                <div className="flex items-center space-x-2 mb-6">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center font-bold text-sm">
                    M
                  </div>
                  <span className="text-xl font-bold tracking-tight">MedNivo</span>
                </div>
                <h2 className="text-2xl font-bold leading-snug mb-3">
                  India's Connected Pharmaceutical Intelligence Network
                </h2>
                <p className="text-slate-300 text-sm leading-relaxed mb-6">
                  Find genuine medicines, check live inventory confidence, and reserve with zero silent substitutions across Gujarat.
                </p>
                <div className="inline-flex items-center space-x-2 bg-white/10 px-3 py-1.5 rounded-full text-xs font-medium text-emerald-300 border border-white/10">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-gold" />
                  <span>DPDP Act 2023 & CDSCO Standard Compliant</span>
                </div>
              </div>

              {/* Progress Stepper List */}
              <div className="my-6 space-y-2 text-xs">
                {['Welcome', 'Language', 'Login & OTP', 'Profile & Consent', 'Location & Addresses'].map((title, idx) => (
                  <div key={title} className="flex items-center space-x-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      idx < currentStepIndex
                        ? 'bg-emerald-500 text-white'
                        : idx === currentStepIndex
                        ? 'bg-brand-accent text-white ring-2 ring-brand-accent/50'
                        : 'bg-white/10 text-slate-400'
                    }`}>
                      {idx + 1}
                    </div>
                    <span className={idx === currentStepIndex ? 'text-white font-semibold' : 'text-slate-400'}>
                      {title}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-[11px] text-slate-400">
                Pilot Regions: Ahmedabad • Surat • Vadodara • Rajkot
              </div>
            </div>

            {/* Right Interactive Screen Area */}
            <div className="w-full lg:w-7/12 p-6 sm:p-10 flex flex-col justify-center overflow-y-auto">
              <div className="max-w-md mx-auto w-full">
                {children}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
