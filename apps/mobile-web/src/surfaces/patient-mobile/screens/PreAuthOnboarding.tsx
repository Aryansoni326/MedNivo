import React, { useState, useEffect } from 'react';
import { TwinSquareLoader } from '../../../shared/components/TwinSquareLoader';
import {
  ArrowLeft,
  MapPin,
  LocateFixed,
  CheckCircle2,
  ArrowRight,
  Globe,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { INDIAN_REGIONAL_LANGUAGES, IndianLanguageOption } from '../../../services/autoTranslate.service';
import { getBestCoordinates, resolveExactAddress } from '../components/LocationPickerModal';

interface PreAuthOnboardingProps {
  step: 'language' | 'location';
  currentLangCode: string;
  currentLocation: string;
  onSelectLanguage: (lang: IndianLanguageOption) => void;
  onCompleteLanguage: () => void;
  onSelectLocation: (loc: string) => void;
  onCompleteLocation: () => void;
  onBackToLanguage?: () => void;
}

export const PreAuthOnboarding: React.FC<PreAuthOnboardingProps> = ({
  step,
  currentLangCode,
  onSelectLanguage,
  onCompleteLanguage,
  onSelectLocation,
  onCompleteLocation,
  onBackToLanguage,
}) => {
  const [isDetecting, setIsDetecting] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const quickLanguages = INDIAN_REGIONAL_LANGUAGES.slice(0, 8);

  const handleRequestLocationPermission = async () => {
    setLocationError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onCompleteLocation();
      return;
    }

    setIsDetecting(true);
    try {
      const { latitude, longitude, accuracy } = await getBestCoordinates();
      const resolved = await resolveExactAddress(latitude, longitude, accuracy);
      onSelectLocation(resolved);
      setIsDetecting(false);
      // Direct redirect to Login Page right after location access is allowed
      onCompleteLocation();
    } catch (err: any) {
      setIsDetecting(false);
      if (err?.code === 1) {
        setLocationError('Location permission was denied. Tap "While using the site" to allow GPS, or continue to Login.');
      } else {
        setLocationError('Could not lock GPS right now. Retry or continue to Login.');
      }
    }
  };

  // Wait for user click on "While using the site" / "Allow this time" so browsers always show the native permission prompt

  if (step === 'language') {
    return (
      <div className="flex-1 flex flex-col justify-between p-6 bg-white text-slate-900 overflow-y-auto">
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <img
              src="/mednivo-logo.png"
              alt="MedNivo - Medicine Near You"
              className="h-10 w-auto object-contain select-none"
            />
            <span className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-[10px] font-extrabold text-purple-700">
              Quick Setup
            </span>
          </div>

          <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-100/80 via-purple-50 to-white border border-purple-200 space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/25">
              <Globe className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-black text-slate-900">
              Choose Your Preferred Language
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Use MedNivo &amp; Voice Search in your comfort language. You can change this anytime.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {quickLanguages.map(langOpt => {
              const isSelected = currentLangCode === langOpt.code;
              return (
                <button
                  key={langOpt.code}
                  type="button"
                  onClick={() => onSelectLanguage(langOpt)}
                  className={`p-3.5 rounded-2xl border text-left transition flex items-center justify-between ${
                    isSelected
                      ? 'bg-purple-600 text-white border-purple-600 shadow-lg shadow-purple-500/25'
                      : 'bg-[#FAF8FF] text-slate-800 border-purple-100 hover:border-purple-300'
                  }`}
                >
                  <div>
                    <div className="text-sm font-black leading-tight">{langOpt.nativeName}</div>
                    <div className={`text-[10px] font-bold mt-0.5 ${isSelected ? 'text-purple-100' : 'text-slate-500'}`}>
                      {langOpt.englishName}
                    </div>
                  </div>
                  {isSelected && <CheckCircle2 className="w-4 h-4 text-white shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            // Trigger real native browser/device location permission popup synchronously from user click,
            // while redirecting directly to the Login Page!
            if (typeof navigator !== 'undefined' && navigator.geolocation) {
              void getBestCoordinates()
                .then(({ latitude, longitude, accuracy }) =>
                  resolveExactAddress(latitude, longitude, accuracy)
                )
                .then(resolved => {
                  onSelectLocation(resolved);
                })
                .catch(() => {
                  // User declined or GPS unavailable - continue smoothly on Login page
                });
            }
            onCompleteLanguage();
          }}
          className="w-full py-3.5 mt-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 transition cursor-pointer"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white text-slate-900 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          {onBackToLanguage && (
            <button
              type="button"
              onClick={onBackToLanguage}
              aria-label="Back to language selection"
              className="w-9 h-9 rounded-2xl bg-[#FAF8FF] border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <img
            src="/mednivo-logo.png"
            alt="MedNivo - Medicine Near You"
            className="h-9 w-auto object-contain select-none"
          />
        </div>
        <span className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-[10px] font-extrabold text-purple-700">
          Step 2 of 2
        </span>
      </div>

      {/* Native-Style Phone Location Permission Dialog */}
      <div className="my-auto py-4 space-y-4">
        <div className="p-6 rounded-3xl bg-[#FAF8FF] border border-purple-200 shadow-xl shadow-purple-500/10 space-y-5 text-center">
          <div className="mx-auto w-14 h-14 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center">
            {isDetecting ? (
              <TwinSquareLoader size="md" />
            ) : (
              <MapPin className="w-7 h-7" />
            )}
          </div>

          <div className="space-y-1.5">
            <h1 className="text-lg font-black text-slate-900 leading-snug">
              Allow MedNivo to access this device&apos;s location?
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isDetecting
                ? 'Waiting for your permission & fetching exact live GPS location...'
                : 'MedNivo uses your precise location to show real-time medicine availability near you.'}
            </p>
          </div>

          {/* Precise / Approximate Visual Indicator */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white border border-purple-200 text-[11px] font-bold text-purple-700">
            <LocateFixed className="w-3.5 h-3.5 text-purple-600" />
            <span>Precise Live GPS Access</span>
          </div>

          {locationError && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800 text-left">
              {locationError}
            </div>
          )}

          {/* Phone-style Permission Action Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={isDetecting}
              onClick={handleRequestLocationPermission}
              className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 disabled:opacity-70 text-white font-extrabold text-sm shadow-lg shadow-purple-500/25 transition cursor-pointer"
            >
              {isDetecting ? 'Fetching Live Location...' : 'While using the site'}
            </button>

            <button
              type="button"
              disabled={isDetecting}
              onClick={handleRequestLocationPermission}
              className="w-full py-3 rounded-2xl bg-white hover:bg-purple-50 border border-purple-200 text-purple-700 font-extrabold text-xs transition cursor-pointer"
            >
              Allow this time
            </button>

            <button
              type="button"
              onClick={onCompleteLocation}
              className="w-full py-2.5 rounded-2xl text-slate-500 hover:text-slate-800 font-bold text-xs transition cursor-pointer"
            >
              Don&apos;t allow (Continue to Login)
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center space-x-1.5 text-[10px] font-bold text-slate-400">
        <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
        <span>Redirects directly to Login once allowed</span>
      </div>
    </div>
  );
};
