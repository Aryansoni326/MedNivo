import React, { ReactNode, useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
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
  currentStepIndex = 0,
}) => {

  // Render full-bleed native mobile experience on real mobile devices / Android APK WebView
  const detectSmallViewport = () => {
    if (typeof window === 'undefined') return { small: false, edgeToEdge: false };
    const ua = navigator.userAgent || '';
    const isNativeBridge =
      Boolean((window as any).MedNivoNative) ||
      Boolean((window as any).Capacitor) ||
      /Android.*wv\)|MedNivoApp|; wv\)/i.test(ua);
    const isStandalone =
      Boolean((navigator as any).standalone) ||
      Boolean(window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches));
    const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    const small = isNativeBridge || (isMobileView && window.innerWidth <= 560);
    // Edge-to-edge WebView or full-screen Android wrapper where OS status bar overlays top of viewport
    const androidFullscreenWebView =
      isMobileUa && window.innerWidth <= 560 && (window.screen.height - window.innerHeight) < 60;
    const edgeToEdge = isNativeBridge || isStandalone || androidFullscreenWebView;
    return { small, edgeToEdge };
  };

  const [viewportInfo, setViewportInfo] = useState<{ small: boolean; edgeToEdge: boolean }>(detectSmallViewport);

  useEffect(() => {
    const checkViewport = () => {
      setViewportInfo(detectSmallViewport());
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, [isMobileView]);

  if (viewportInfo.small) {
    return (
      <div className="min-h-[100dvh] h-[100dvh] w-full max-w-full bg-white text-slate-900 flex flex-col overflow-hidden">
        {/* Safe-area top clearance so OS clock, battery & signal icons never overlap app navbar */}
        <div
          aria-hidden="true"
          className="w-full shrink-0 bg-white"
          style={{
            height: viewportInfo.edgeToEdge
              ? 'max(env(safe-area-inset-top, 0px), 34px)'
              : 'env(safe-area-inset-top, 0px)',
          }}
        />
        <div className="flex-1 min-h-0 w-full flex flex-col overflow-hidden">
          {children}
        </div>
        {/* Safe-area bottom clearance for Android/iOS gesture bar */}
        <div
          aria-hidden="true"
          className="w-full shrink-0 bg-white"
          style={{
            height: viewportInfo.edgeToEdge
              ? 'max(env(safe-area-inset-bottom, 0px), 8px)'
              : 'env(safe-area-inset-bottom, 0px)',
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-slate-900 flex flex-col transition-colors duration-200">
      {/* Main Experience Viewport */}
      <main className="flex-1 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
        {isMobileView ? (
          /* Realistic iPhone 16 Pro Max Device Chassis (440x956 logical viewport) */
          <div className="relative w-full max-w-[458px] h-[956px] max-h-[94vh] bg-slate-950 rounded-[54px] p-2.5 shadow-2xl ring-1 ring-slate-800 shadow-slate-900/45 flex flex-col overflow-hidden">
            {/* Outer Frame Bezel */}
            <div className="relative w-full h-full bg-white rounded-[44px] overflow-hidden flex flex-col border border-slate-200">
              
              {/* Dynamic Island & Status Bar */}
              <div className="w-full h-11 px-6 flex items-center justify-between text-xs font-semibold text-slate-900 z-40 select-none shrink-0">
                <span>9:41</span>
                {/* Dynamic Island pill */}
                <div className="w-28 h-5 bg-black rounded-full flex items-center justify-center space-x-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-purple-500" />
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
              <div className="w-full h-4 flex items-center justify-center pb-1 shrink-0 bg-white">
                <div className="w-32 h-1 bg-slate-300 rounded-full" />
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
