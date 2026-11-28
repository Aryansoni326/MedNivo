import React, { useState } from 'react';
import { Navigation, Camera, Bell, Check, ShieldAlert, ArrowRight, ShieldCheck } from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';

interface PermissionsScreenProps {
  onContinue: () => void;
  t: TranslationKeys;
}

export const PermissionsScreen: React.FC<PermissionsScreenProps> = ({
  onContinue,
  t,
}) => {
  const [locationGranted, setLocationGranted] = useState(true);
  const [cameraGranted, setCameraGranted] = useState(true);
  const [notificationsGranted, setNotificationsGranted] = useState(true);

  const hasDenied = !locationGranted || !cameraGranted || !notificationsGranted;

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div>
        <div className="w-10 h-10 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-emerald-400 flex items-center justify-center mb-4">
          <ShieldCheck className="w-5 h-5" />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.permissions.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.permissions.subtitle}
        </p>

        {/* Permission Item Cards */}
        <div className="mt-6 space-y-3">
          {/* Location Permission */}
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
            <div className="flex items-start space-x-3 mr-3">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0 mt-0.5">
                <Navigation className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {t.permissions.locationTitle}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.permissions.locationDesc}
                </p>
              </div>
            </div>
            <button
              onClick={() => setLocationGranted(!locationGranted)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                locationGranted
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {locationGranted ? t.permissions.granted : t.permissions.grantAction}
            </button>
          </div>

          {/* Camera Permission */}
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
            <div className="flex items-start space-x-3 mr-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 mt-0.5">
                <Camera className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {t.permissions.cameraTitle}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.permissions.cameraDesc}
                </p>
              </div>
            </div>
            <button
              onClick={() => setCameraGranted(!cameraGranted)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                cameraGranted
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {cameraGranted ? t.permissions.granted : t.permissions.grantAction}
            </button>
          </div>

          {/* Notification Permission */}
          <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
            <div className="flex items-start space-x-3 mr-3">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {t.permissions.notificationTitle}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.permissions.notificationDesc}
                </p>
              </div>
            </div>
            <button
              onClick={() => setNotificationsGranted(!notificationsGranted)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${
                notificationsGranted
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {notificationsGranted ? t.permissions.granted : t.permissions.grantAction}
            </button>
          </div>
        </div>

        {/* Graceful Fallback Notice if Any Denied */}
        {hasDenied && (
          <div className="mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start space-x-2">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-800 dark:text-amber-300 leading-normal">
              {t.permissions.deniedNotice}
            </p>
          </div>
        )}
      </div>

      <div className="pt-4">
        <button
          onClick={onContinue}
          className="w-full py-3.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-sm shadow-lg shadow-brand/20 transition-all active:scale-[0.99] flex items-center justify-center space-x-2"
        >
          <span>{t.permissions.continueWithSelected}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
