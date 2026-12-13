import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Phone,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Sun,
  Moon,
  User,
  Mail,
} from 'lucide-react';
import {
  signInWithGooglePopup,
  sendEmailFourDigitOtp,
  verifyEmailFourDigitOtp,
} from '../../services/googleEmailAuth';
import { mednivoApi } from '../../api-client/mednivoApi';

interface DesktopAuthPageProps {
  initialMode?: 'login' | 'register';
  isDark: boolean;
  onToggleTheme: () => void;
  onBackToLanding: () => void;
  onAuthSuccess: (user: { name: string; contact: string; method: 'google' | 'mobile' }) => void;
}

export const DesktopAuthPage: React.FC<DesktopAuthPageProps> = ({
  initialMode = 'login',
  isDark,
  onToggleTheme,
  onBackToLanding,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [step, setStep] = useState<'form' | 'otp' | 'email-otp'>('form');
  const [authChannel, setAuthChannel] = useState<'email' | 'mobile'>('email');
  const [fullName, setFullName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [verifiedGoogleName, setVerifiedGoogleName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailDeliveryMode, setEmailDeliveryMode] = useState<'smtp' | 'preview'>('preview');
  const [emailPreviewOtp, setEmailPreviewOtp] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const dispatchEmailOtp = async (targetEmail: string, targetName?: string) => {
    setAuthError(null);
    setIsLoading(true);
    try {
      const resp = await sendEmailFourDigitOtp(targetEmail, targetName);
      setIsLoading(false);
      if (!resp.ok) {
        setAuthError(resp.error || 'Could not send 4-digit OTP to your email.');
        return;
      }
      setEmailInput(resp.email || targetEmail);
      setEmailDeliveryMode(resp.deliveryMode || 'preview');
      setEmailPreviewOtp(resp.previewOtp || null);
      setEmailOtpCode('');
      setStep('email-otp');
    } catch {
      setIsLoading(false);
      setAuthError('Network error while sending 4-digit OTP.');
    }
  };

  const handleGoogleAuth = async () => {
    setAuthError(null);
    setIsLoading(true);
    try {
      const googleUser = await signInWithGooglePopup();
      setEmailInput(googleUser.email);
      setVerifiedGoogleName(googleUser.name);
      await dispatchEmailOtp(googleUser.email, fullName.trim() || googleUser.name);
    } catch (err: any) {
      setIsLoading(false);
      setAuthError(err?.message || 'Google Sign-In failed.');
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (authChannel === 'email') {
      void dispatchEmailOtp(emailInput.trim(), fullName.trim());
      return;
    }
    const cleanedPhone = phoneNumber.replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      setAuthError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setIsLoading(true);
    try {
      await mednivoApi.sendMobileOtp(cleanedPhone);
      setOtpCode('');
      setStep('otp');
    } catch (err: any) {
      setAuthError(err?.message || 'Could not send mobile OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleaned = emailOtpCode.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length !== 4) {
      setAuthError('Please enter the 4-digit OTP sent to your email.');
      return;
    }
    setIsLoading(true);
    try {
      const resp = await verifyEmailFourDigitOtp(emailInput.trim(), cleaned);
      setIsLoading(false);
      if (!resp.ok) {
        setAuthError(resp.error || 'Invalid 4-digit OTP.');
        return;
      }
      onAuthSuccess({
        name: resp.name || verifiedGoogleName || fullName.trim() || emailInput.split('@')[0] || 'MedNivo User',
        contact: resp.email || emailInput.trim(),
        method: 'google',
      });
    } catch {
      setIsLoading(false);
      setAuthError('Could not verify OTP. Please try again.');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanedOtp = otpCode.replace(/\D/g, '');
    if (cleanedOtp.length < 4) {
      setAuthError('Please enter the OTP sent to your mobile number.');
      return;
    }
    setIsLoading(true);
    try {
      const resp = await mednivoApi.verifyMobileOtp(phoneNumber.replace(/\D/g, ''), cleanedOtp, fullName.trim() || undefined);
      if (resp.accessToken) {
        mednivoApi.setAccessToken(resp.accessToken);
      }
      onAuthSuccess({
        name: resp.user?.fullName || fullName.trim() || 'MedNivo Patient',
        contact: `+91 ${phoneNumber.replace(/\D/g, '').slice(-10)}`,
        method: 'mobile',
      });
    } catch (err: any) {
      setAuthError(err?.message || 'Invalid mobile OTP.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white flex flex-col justify-between font-sans">
      {/* Top Bar */}
      <header className="px-6 py-4 flex items-center justify-between max-w-6xl w-full mx-auto">
        <button
          type="button"
          onClick={onBackToLanding}
          className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center space-x-1.5 hover:border-purple-400 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="inline-flex items-center px-3 py-1 rounded-xl bg-white/95">
          <img
            src="/mednivo-logo.png"
            alt="MedNivo - Medicine Near You"
            className="h-9 w-auto object-contain select-none"
          />
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle theme"
          className="w-9 h-9 rounded-xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] text-purple-600 dark:text-purple-300 flex items-center justify-center"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Center Auth Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] rounded-3xl p-8 shadow-2xl shadow-purple-500/10 space-y-6">
          <div className="text-center space-y-1.5">
            <span className="inline-block px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 text-[10px] font-extrabold uppercase tracking-wider">
              {mode === 'login' ? 'Welcome Back' : 'Create Your Account'}
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              {mode === 'login' ? 'Login to MedNivo' : 'Register on MedNivo'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {mode === 'login'
                ? 'Sign in to search live stock, reserve medicines, and order delivery.'
                : 'Join Gujarat’s connected pharmacy network in seconds.'}
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 text-center">
              {authError}
            </div>
          )}

          {step === 'form' ? (
            <div className="space-y-4">
              {/* Email / Mobile Toggle */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-purple-50 dark:bg-[#1A1528] border border-purple-100 dark:border-[#2E254B]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthChannel('email');
                    setAuthError(null);
                  }}
                  className={`py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    authChannel === 'email'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-purple-200 hover:text-purple-700'
                  }`}
                >
                  Email (4-Digit OTP)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthChannel('mobile');
                    setAuthError(null);
                  }}
                  className={`py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    authChannel === 'mobile'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-purple-200 hover:text-purple-700'
                  }`}
                >
                  Mobile Number
                </button>
              </div>

              <form onSubmit={handleSendOtp} className="space-y-3.5">
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-purple-200 mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-purple-50/50 dark:bg-[#0B0913] border border-purple-200 dark:border-[#2E254B] text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>
                )}

                {authChannel === 'email' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-purple-200 mb-1">
                      Registered Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        required
                        value={emailInput}
                        onChange={e => setEmailInput(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-purple-50/50 dark:bg-[#0B0913] border border-purple-200 dark:border-[#2E254B] text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-purple-200 mb-1">
                      Mobile Number
                    </label>
                    <div className="flex items-center space-x-2">
                      <div className="px-3.5 py-3 rounded-2xl bg-purple-50 dark:bg-[#1A1528] border border-purple-200 dark:border-[#2E254B] text-xs font-extrabold text-purple-700 dark:text-purple-300">
                        +91
                      </div>
                      <div className="relative flex-1">
                        <Phone className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />
                        <input
                          type="tel"
                          maxLength={10}
                          required
                          value={phoneNumber}
                          onChange={e => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                          placeholder="10-digit mobile number"
                          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-purple-50/50 dark:bg-[#0B0913] border border-purple-200 dark:border-[#2E254B] text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 transition cursor-pointer"
                >
                  <span>
                    {authChannel === 'email'
                      ? isLoading
                        ? 'Sending 4-Digit OTP...'
                        : mode === 'login'
                          ? 'Send 4-Digit Email OTP'
                          : 'Sign Up with Email OTP'
                      : mode === 'login'
                        ? 'Login with Mobile OTP'
                        : 'Register with Mobile OTP'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-purple-100 dark:border-[#27203D]" />
                <span className="shrink mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Or
                </span>
                <div className="flex-grow border-t border-purple-100 dark:border-[#27203D]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-2xl bg-white dark:bg-[#1A1528] border-2 border-purple-200 dark:border-[#2E254B] hover:border-purple-400 text-slate-900 dark:text-white font-bold text-sm flex items-center justify-center space-x-3 transition cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
                  <path fill="#FBBC05" d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.8z" />
                  <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z" />
                </svg>
                <span>{mode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}</span>
              </button>
            </div>
          ) : step === 'email-otp' ? (
            <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-purple-700 dark:text-purple-300 truncate max-w-[240px]">
                  4-Digit OTP sent to {emailInput}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setAuthError(null);
                  }}
                  className="font-bold text-purple-600 dark:text-purple-400 underline shrink-0 cursor-pointer"
                >
                  Change Email
                </button>
              </div>

              {emailDeliveryMode === 'smtp' ? (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 font-semibold">
                  Check your email inbox for the 4-digit MedNivo verification OTP.
                </p>
              ) : (
                <p className="text-xs text-purple-700 bg-purple-50 border border-purple-200 rounded-xl px-3 py-2 font-semibold">
                  Email OTP Preview: <span className="font-mono font-black">{emailPreviewOtp}</span> (Add SMTP_USER &amp; SMTP_PASS in .env for live inbox email)
                </p>
              )}

              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                required
                placeholder="• • • •"
                value={emailOtpCode}
                onChange={e => setEmailOtpCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full text-center tracking-[0.65em] font-mono text-2xl font-black py-3.5 rounded-2xl bg-purple-50/50 dark:bg-[#0B0913] border border-purple-300 dark:border-purple-500/40 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isLoading ? 'Verifying OTP...' : 'Verify 4-Digit OTP & Continue'}</span>
              </button>

              <button
                type="button"
                disabled={isLoading}
                onClick={() => void dispatchEmailOtp(emailInput.trim(), verifiedGoogleName || fullName.trim())}
                className="w-full text-xs font-bold text-purple-600 hover:underline cursor-pointer"
              >
                Resend 4-Digit OTP
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-purple-700 dark:text-purple-300">
                  Verify +91 {phoneNumber}
                </span>
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="font-bold text-purple-600 dark:text-purple-400 underline"
                >
                  Change Number
                </button>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enter the 6-digit OTP sent to your mobile number.
              </p>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="• • • • • •"
                value={otpCode}
                onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full text-center tracking-[0.5em] font-mono text-xl font-black py-3.5 rounded-2xl bg-purple-50/50 dark:bg-[#0B0913] border border-purple-300 dark:border-purple-500/40 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isLoading ? 'Verifying...' : 'Verify & Continue'}</span>
              </button>
            </form>
          )}

          {/* Bottom Link to Register / Login Page */}
          <div className="pt-4 border-t border-purple-100 dark:border-[#27203D] text-center">
            {mode === 'login' ? (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setStep('form');
                  }}
                  className="font-extrabold text-purple-600 dark:text-purple-400 hover:underline"
                >
                  Register here
                </button>
              </p>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setStep('form');
                  }}
                  className="font-extrabold text-purple-600 dark:text-purple-400 hover:underline"
                >
                  Login here
                </button>
              </p>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 px-6 text-center text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center space-x-4">
        <span className="flex items-center space-x-1">
          <ShieldCheck className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
          <span>Form 20/21 Verified</span>
        </span>
        <span className="flex items-center space-x-1">
          <Lock className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
          <span>DPDP Act 2023 Compliant</span>
        </span>
      </footer>
    </div>
  );
};
