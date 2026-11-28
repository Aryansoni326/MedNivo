import React, { useState } from 'react';
import { UserCheck, Heart, Shield, ArrowRight } from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { PatientProfile } from '@mednivo/types';

interface ProfileScreenProps {
  onSaveProfile: (profile: Partial<PatientProfile>) => void;
  t: TranslationKeys;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onSaveProfile,
  t,
}) => {
  const [alias, setAlias] = useState('Parent Care');
  const [birthYear, setBirthYear] = useState('1968');
  const [isCaregiver, setIsCaregiver] = useState(true);
  const [emergencyPhone, setEmergencyPhone] = useState('9876543210');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      aliasName: alias.trim() || 'Patient',
      birthYear: birthYear ? parseInt(birthYear, 10) : undefined,
      isCaregiverManaged: isCaregiver,
      emergencyContactMasked: emergencyPhone ? `+91 ${emergencyPhone.slice(0, 5)} *****` : undefined,
    });
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div>
        <div className="w-10 h-10 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-emerald-400 flex items-center justify-center mb-4">
          <UserCheck className="w-5 h-5" />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.profile.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.profile.subtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Alias Name Field */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              {t.profile.aliasLabel}
            </label>
            <input
              type="text"
              value={alias}
              onChange={e => setAlias(e.target.value)}
              placeholder={t.profile.aliasPlaceholder}
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-brand"
            />
            <p className="text-[10px] text-slate-400 mt-1">
              {t.profile.aliasHint}
            </p>
          </div>

          {/* Caregiver Role Mode Toggle */}
          <div
            onClick={() => setIsCaregiver(!isCaregiver)}
            className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start space-x-3 ${
              isCaregiver
                ? 'border-brand bg-brand/5 dark:bg-brand/15'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50'
            }`}
          >
            <div className={`p-1.5 rounded-lg ${isCaregiver ? 'bg-brand text-white' : 'bg-slate-200 text-slate-500'}`}>
              <Heart className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {t.profile.caregiverBadge}
                </span>
                <input
                  type="checkbox"
                  checked={isCaregiver}
                  onChange={() => {}}
                  className="rounded text-brand focus:ring-brand"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t.profile.caregiverToggle}
              </p>
            </div>
          </div>

          {/* Birth Year & Emergency Contact */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.profile.birthYearLabel}
              </label>
              <input
                type="number"
                value={birthYear}
                onChange={e => setBirthYear(e.target.value)}
                placeholder="1978"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.profile.emergencyContactLabel}
              </label>
              <input
                type="tel"
                value={emergencyPhone}
                onChange={e => setEmergencyPhone(e.target.value)}
                placeholder="98765 00000"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white text-xs outline-none focus:border-brand"
              />
            </div>
          </div>
        </form>
      </div>

      <div className="pt-4">
        <button
          onClick={handleSubmit}
          className="w-full py-3.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-sm shadow-lg shadow-brand/20 transition-all active:scale-[0.99] flex items-center justify-center space-x-2"
        >
          <span>{t.common.continue}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
