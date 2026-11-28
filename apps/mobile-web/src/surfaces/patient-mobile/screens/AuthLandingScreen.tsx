import React, { useState } from 'react';
import {
  Phone,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Sun,
  Moon,
  Lock,
} from 'lucide-react';

interface AuthLandingScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onAuthSuccess: (user: { name: string; contact: string; method: 'google' | 'mobile' }) => void;
}

export const AuthLandingScreen: React.FC<AuthLandingScreenProps> = ({
  isDark,
  onToggleTheme,
  onAuthSuccess,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [step, setStep] = useState<'choice' | 'mobile-otp'>('choice');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('9876543210');
  const [otpCode, setOtpCode] = useState('849201');
  const [isLoading, setIsLoading] = useState(false);

  const handleGoogleAuth = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onAuthSuccess({
        name: fullName.trim() || 'Aarav Mehta',
        contact: 'aarav.mehta@gmail.com',
        method: 'google',
      });
    }, 450);
  };

  const handleSendMobileOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber.replace(/\D/g, '').length < 10) return;
    setStep('mobile-otp');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onAuthSuccess({
        name: fullName.trim() || 'Mehta Family',
        contact: `+91 ${phoneNumber.slice(-10)}`,
        method: 'mobile',
      });
    }, 350);
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#07060B] text-slate-900 dark:text-white overflow-y-auto">
      {/* Top Bar with Brand & Theme Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 text-white flex items-center justify-center font-black text-lg shadow-lg shadow-purple-500/30">
            M
          </div>
          <div>
            <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
              MedNivo
            </span>
            <span className="block text-[10px] font-bold text-purple-600 dark:text-purple-400">
              Medicines & Wellness
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="p-2.5 rounded-2xl bg-purple-50 dark:bg-[#141022] border border-purple-200 dark:border-[#2E254B] text-purple-700 dark:text-purple-300 hover:bg-purple-100 transition"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Hero Visual & Copy */}
      <div className="my-6 space-y-5">
        <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-100/90 via-purple-50 to-white dark:from-purple-950/50 dark:via-[#141022] dark:to-[#0B0913] border border-purple-200 dark:border-[#2E254B] space-y-3">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-600/10 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300">
            <Sparkles className="w-3 h-3" />
            <span>Gujarat&apos;s Connected Pharmacy Network</span>
          </span>

          <h1 className="text-2xl font-black leading-tight text-slate-900 dark:text-white">
            Medicines, Wellness &amp; Daily Care in{' '}
            <span className="text-purple-600 dark:text-purple-400">Minutes</span>
          </h1>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Search live pharmacy stock, order wellness &amp; personal care essentials, or upload a prescription directly to your nearest verified store.
          </p>
        </div>

        {/* Create Account / Login Mode Switcher */}
        <div className="p-1 rounded-2xl bg-purple-50 dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setStep('choice');
            }}
            className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
              authMode === 'login'
                ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-purple-700'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup');
              setStep('choice');
            }}
            className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
              authMode === 'signup'
                ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-purple-700'
            }`}
          >
            Create Account
          </button>
        </div>

        {step === 'choice' ? (
          <div className="space-y-3.5">
            {authMode === 'signup' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-purple-200 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-4 py-3 rounded-2xl bg-purple-50/50 dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            )}

            {/* Mobile Number Login/Create */}
            <form onSubmit={handleSendMobileOtp} className="space-y-2.5">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-purple-200">
                {authMode === 'login' ? 'Login with Mobile Number' : 'Sign Up with Mobile Number'}
              </label>
              <div className="flex items-center space-x-2">
                <div className="px-3.5 py-3 rounded-2xl bg-purple-50 dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] text-xs font-extrabold text-purple-700 dark:text-purple-300">
                  +91
                </div>
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />
                  <input
                    type="tel"
                    maxLength={10}
                    value={phoneNumber}
                    onChange={e => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit mobile number"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-purple-50/50 dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 transition active:scale-98"
              >
                <span>{authMode === 'login' ? 'Continue with Mobile' : 'Create Account via OTP'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-purple-100 dark:border-[#27203D]" />
              <span className="shrink mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Or Continue With
              </span>
              <div className="flex-grow border-t border-purple-100 dark:border-[#27203D]" />
            </div>

            {/* Google Login Button */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-2xl bg-white dark:bg-[#120F1D] border-2 border-purple-200 dark:border-[#2E254B] hover:border-purple-400 dark:hover:border-purple-400 text-slate-900 dark:text-white font-bold text-sm flex items-center justify-center space-x-3 shadow-xs transition active:scale-98"
            >
              {/* Google G SVG */}
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
                <path fill="#FBBC05" d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.8z" />
                <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z" />
              </svg>
              <span>{authMode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}</span>
            </button>
          </div>
        ) : (
          /* Mobile OTP Verification Step */
          <form onSubmit={handleVerifyOtp} className="space-y-3.5 p-4 rounded-3xl bg-purple-50/70 dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-purple-700 dark:text-purple-300">
                Verify +91 {phoneNumber}
              </span>
              <button
                type="button"
                onClick={() => setStep('choice')}
                className="text-[11px] font-bold text-purple-600 dark:text-purple-400 underline"
              >
                Edit
              </button>
            </div>

            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              Demo OTP pre-filled: <span className="font-mono font-bold text-purple-700 dark:text-purple-300">849201</span>
            </p>

            <input
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={e => setOtpCode(e.target.value)}
              className="w-full text-center tracking-[0.5em] font-mono text-lg font-black py-3 rounded-2xl bg-white dark:bg-[#07060B] border border-purple-300 dark:border-purple-500/40 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
            />

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isLoading ? 'Signing In...' : 'Verify & Enter MedNivo'}</span>
            </button>
          </form>
        )}
      </div>

      {/* Bottom Statutory Trust Footer */}
      <div className="pt-4 border-t border-purple-100 dark:border-[#27203D] flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span className="flex items-center space-x-1">
          <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
          <span>Form 20/21 Verified Stores</span>
        </span>
        <span className="flex items-center space-x-1">
          <Lock className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
          <span>DPDP 2023 Encrypted</span>
        </span>
      </div>
    </div>
  );
};
