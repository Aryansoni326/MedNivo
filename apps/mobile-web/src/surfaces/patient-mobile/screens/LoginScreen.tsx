import React, { useState } from 'react';
import { Smartphone, Lock, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';

interface LoginScreenProps {
  onSendOtp: (phoneNumber: string) => Promise<boolean>;
  onExploreGuest: () => void;
  t: TranslationKeys;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onSendOtp,
  onExploreGuest,
  t,
}) => {
  const [phone, setPhone] = useState('9876543210');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(raw);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length !== 10) {
      setError(t.login.errors.invalidPhone);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const ok = await onSendOtp(`+91${phone}`);
      if (!ok) {
        setError(t.login.errors.rateLimited);
      }
    } catch {
      setError('Network communication failed. Please retry.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div>
        <div className="w-10 h-10 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-emerald-400 flex items-center justify-center mb-4">
          <Smartphone className="w-5 h-5" />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.login.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.login.subtitle}
        </p>

        {/* Mobile Input Container */}
        <form onSubmit={handleSubmit} className="mt-6">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Indian Mobile Number
          </label>

          <div className={`flex items-center rounded-xl border-2 transition-all ${
            error
              ? 'border-red-500 bg-red-50/20'
              : 'border-slate-300 dark:border-slate-700 focus-within:border-brand bg-slate-50 dark:bg-slate-900'
          }`}>
            {/* Country code prefix */}
            <div className="px-3.5 py-3 border-r border-slate-200 dark:border-slate-700 flex items-center space-x-1.5 select-none text-slate-600 dark:text-slate-300 font-bold text-sm">
              <span className="text-base">🇮🇳</span>
              <span>+91</span>
            </div>

            {/* Input field */}
            <input
              type="tel"
              value={phone}
              onChange={handlePhoneChange}
              placeholder="98765 43210"
              autoFocus
              className="w-full px-3.5 py-3 bg-transparent text-slate-900 dark:text-white font-bold text-base tracking-widest outline-none placeholder:text-slate-400"
            />
          </div>

          {error && (
            <div className="mt-2 flex items-center space-x-1.5 text-xs text-red-600 dark:text-red-400 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Quick preset selector for fast testing */}
          <div className="mt-3 flex items-center space-x-2 text-[11px] text-slate-500">
            <span>Sample numbers:</span>
            <button
              type="button"
              onClick={() => setPhone('9876543210')}
              className="text-brand hover:underline font-semibold"
            >
              98765 43210
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setPhone('9988776655')}
              className="text-brand hover:underline font-semibold"
            >
              99887 76655
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading || phone.length !== 10}
            className={`mt-6 w-full py-3.5 px-4 rounded-xl text-white font-bold text-sm flex items-center justify-center space-x-2 shadow-lg transition-all active:scale-[0.99] ${
              phone.length === 10 && !isLoading
                ? 'bg-brand hover:bg-brand-hover shadow-brand/20 cursor-pointer'
                : 'bg-slate-300 dark:bg-slate-800 cursor-not-allowed text-slate-400'
            }`}
          >
            {isLoading ? (
              <span>{t.common.loading}</span>
            ) : (
              <>
                <span>{t.login.sendOtp}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* DPDP Legal Disclaimer */}
        <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-800 flex items-start space-x-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
            {t.login.disclaimer}
          </p>
        </div>
      </div>

      {/* Guest Escape Hatch */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
        <button
          onClick={onExploreGuest}
          className="w-full py-2.5 px-4 text-center text-xs font-semibold text-brand dark:text-emerald-400 hover:underline"
        >
          {t.common.exploreAsGuest} ({t.login.guestHint})
        </button>
      </div>
    </div>
  );
};
