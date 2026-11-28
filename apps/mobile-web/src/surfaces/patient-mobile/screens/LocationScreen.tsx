import React, { useState } from 'react';
import { MapPin, Navigation, Search, CheckCircle2, ArrowRight } from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { SupportedLanguage } from '@mednivo/types';
import { CinematicMapReveal } from '../../../components/CinematicMapReveal';

interface LocationScreenProps {
  onSelectLocation: (loc: { city: string; locality: string }) => void;
  lang: SupportedLanguage;
  t: TranslationKeys;
}

export const LocationScreen: React.FC<LocationScreenProps> = ({
  onSelectLocation,
  lang,
  t,
}) => {
  const [selectedCity, setSelectedCity] = useState('ahmedabad');
  const [cityName, setCityName] = useState('Ahmedabad');
  const [locality, setLocality] = useState('Navrangpura');
  const [isLocating, setIsLocating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleCitySelect = (cityId: string, name: string) => {
    setSelectedCity(cityId);
    setCityName(name);
    if (cityId === 'ahmedabad') setLocality('Navrangpura');
    if (cityId === 'surat') setLocality('Athwa Lines');
    if (cityId === 'vadodara') setLocality('Alkapuri');
    if (cityId === 'rajkot') setLocality('Kalawad Road');
  };

  const handleDetectGps = () => {
    setIsLocating(true);
    setTimeout(() => {
      setIsLocating(false);
      handleCitySelect('ahmedabad', 'Ahmedabad');
      setLocality('Satellite, Ahmedabad (GPS Detected)');
    }, 1200);
  };

  const handleContinue = () => {
    onSelectLocation({
      city: cityName,
      locality: searchQuery || locality,
    });
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div>
        <div className="w-10 h-10 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-emerald-400 flex items-center justify-center mb-4">
          <MapPin className="w-5 h-5" />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.location.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.location.subtitle}
        </p>

        {/* GPS Instant Detect Button */}
        <button
          onClick={handleDetectGps}
          disabled={isLocating}
          className="mt-4 w-full py-3 px-3.5 rounded-xl border border-brand/30 bg-brand/5 dark:bg-brand/15 hover:bg-brand/10 text-brand dark:text-emerald-400 font-bold text-xs flex items-center justify-center space-x-2 transition"
        >
          <Navigation className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
          <span>{isLocating ? t.location.detecting : t.location.detectGps}</span>
        </button>

        {/* Search Input Bar */}
        <div className="mt-3 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t.location.searchPlaceholder}
            className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white outline-none focus:border-brand"
          />
        </div>

        {/* Cinematic Map Reveal Widget */}
        <div className="mt-4">
          <CinematicMapReveal
            selectedCity={selectedCity}
            onSelectCity={handleCitySelect}
            lang={lang}
          />
        </div>

        {/* Current Active Location Badge */}
        <div className="mt-3 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              {locality}, {cityName}
            </span>
          </div>
          <span className="text-[10px] text-brand font-bold uppercase tracking-wider">
            Ready
          </span>
        </div>
      </div>

      <div className="pt-4">
        <button
          onClick={handleContinue}
          className="w-full py-3.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-sm shadow-lg shadow-brand/20 transition-all active:scale-[0.99] flex items-center justify-center space-x-2"
        >
          <span>{t.common.continue}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
