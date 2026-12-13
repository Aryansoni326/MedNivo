import React, { useState } from 'react';
import {
  ArrowLeft,
  Phone,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import {
  signInWithGooglePopup,
  sendEmailFourDigitOtp,
  verifyEmailFourDigitOtp,
} from '../../../services/googleEmailAuth';
import { mednivoApi } from '../../../api-client/mednivoApi';

interface AuthLandingScreenProps {
  isDark?: boolean;
  onToggleTheme?: () => void;
  onBack?: () => void;
  onAuthSuccess: (user: { name: string; contact: string; method: 'google' | 'mobile' }) => void;
}

export const AuthLandingScreen: React.FC<AuthLandingScreenProps> = ({
  onBack,
  onAuthSuccess,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [step, setStep] = useState<'choice' | 'mobile-otp' | 'email-otp'>('choice');
  const [fullName, setFullName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [verifiedGoogleName, setVerifiedGoogleName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailDeliveryMode, setEmailDeliveryMode] = useState<'smtp' | 'preview'>('preview');
  const [emailPreviewOtp, setEmailPreviewOtp] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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

  const handleSendMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const cleanedPhone = phoneNumber.replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      setAuthError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setIsLoading(true);
    try {
      await mednivoApi.sendMobileOtp(cleanedPhone);
      setOtpCode('');
      setStep('mobile-otp');
    } catch (err: any) {
      setAuthError(err?.message || 'Could not send mobile OTP.');
    } finally {
      setIsLoading(false);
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
    <div className="flex-1 flex flex-col justify-between p-6 bg-white text-slate-900 overflow-y-auto">
      {/* Top Bar with Back Arrow + Brand Logo (Light Theme Only) */}
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center space-x-2.5">
          {(step === 'mobile-otp' || onBack) && (
            <button
              type="button"
              onClick={() => {
                if (step === 'mobile-otp') {
                  setStep('choice');
                } else {
                  onBack?.();
                }
              }}
              aria-label="Go back"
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
      </div>

      {/* Hero Visual & Product-Focused Copy */}
      <div className="my-5 space-y-5">
        <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-100/90 via-purple-50 to-white border border-purple-200 space-y-3 shadow-sm">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-purple-600/10 text-purple-700">
            <Sparkles className="w-3 h-3" />
            <span>Your Personal Medicine &amp; Care Companion</span>
          </span>

          <h1 className="text-2xl font-black leading-tight text-slate-900">
            Every Medicine You Need,{' '}
            <span className="text-purple-600">Confirmed Before You Step Out.</span>
          </h1>

          <p className="text-xs text-slate-600 leading-relaxed">
            Find exact brands, upload prescriptions securely, and reserve genuine medicines or wellness essentials in minutes - with zero guesswork.
          </p>
        </div>

        {/* Create Account / Login Mode Switcher */}
        <div className="p-1 rounded-2xl bg-purple-50 border border-purple-100 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setStep('choice');
            }}
            className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
              authMode === 'login'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-purple-700'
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
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-purple-700'
            }`}
          >
            Create Account
          </button>
        </div>

        {authError && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 text-center">
            {authError}
          </div>
        )}

        {step === 'choice' ? (
          <div className="space-y-3.5">
            {/* Google Sign In / Sign Up Button at Top */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-2xl bg-white border-2 border-purple-200 hover:border-purple-400 text-slate-900 font-bold text-sm flex items-center justify-center space-x-3 shadow-xs transition active:scale-98"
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

            {/* Divider */}
            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-purple-100" />
              <span className="shrink mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Or Continue With Mobile
              </span>
              <div className="flex-grow border-t border-purple-100" />
            </div>

            {authMode === 'signup' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-4 py-3 rounded-2xl bg-purple-50/50 border border-purple-200 text-sm font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
                />
              </div>
            )}

            {/* Email Login/Create (4-Digit OTP) */}
            <form
              onSubmit={e => {
                e.preventDefault();
                void dispatchEmailOtp(emailInput.trim(), fullName.trim());
              }}
              className="space-y-2.5"
            >
              <label className="block text-[11px] font-bold text-slate-700">
                {authMode === 'login' ? 'Or Login with Email (4-Digit OTP)' : 'Or Sign Up with Email (4-Digit OTP)'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-purple-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-purple-50/50 border border-purple-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-2xl bg-purple-100 hover:bg-purple-200 text-purple-800 font-extrabold text-xs flex items-center justify-center space-x-2 transition"
              >
                <span>{isLoading ? 'Sending 4-Digit OTP...' : 'Send 4-Digit Email OTP'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* Mobile Number Login/Create */}
            <form onSubmit={handleSendMobileOtp} className="space-y-2.5">
              <label className="block text-[11px] font-bold text-slate-700">
                {authMode === 'login' ? 'Login with Mobile Number' : 'Sign Up with Mobile Number'}
              </label>
              <div className="flex items-center space-x-2">
                <div className="px-3.5 py-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs font-extrabold text-purple-700">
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
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-purple-50/50 border border-purple-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25 transition active:scale-98"
              >
                <span>{authMode === 'login' ? 'Continue with Mobile' : 'Create Account via OTP'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : step === 'email-otp' ? (
          /* 4-Digit Email OTP Verification Step */
          <form onSubmit={handleVerifyEmailOtp} className="space-y-3.5 p-4 rounded-3xl bg-purple-50/70 border border-purple-200">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-purple-700 truncate">
                4-Digit OTP sent to {emailInput}
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep('choice');
                  setAuthError(null);
                }}
                className="text-[11px] font-bold text-purple-600 underline shrink-0"
              >
                Edit
              </button>
            </div>

            {emailDeliveryMode === 'smtp' ? (
              <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 font-semibold">
                Check your email inbox for the 4-digit verification OTP.
              </p>
            ) : (
              <p className="text-[11px] text-purple-700 bg-white border border-purple-200 rounded-xl px-3 py-2 font-semibold">
                Email OTP Preview: <span className="font-mono font-black">{emailPreviewOtp}</span>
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
              className="w-full text-center tracking-[0.65em] font-mono text-xl font-black py-3 rounded-2xl bg-white border border-purple-300 text-slate-900 focus:outline-none focus:border-purple-500"
            />

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isLoading ? 'Verifying OTP...' : 'Verify 4-Digit OTP & Enter MedNivo'}</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void dispatchEmailOtp(emailInput.trim(), verifiedGoogleName || fullName.trim())}
              className="w-full text-[11px] font-bold text-purple-700 underline"
            >
              Resend 4-Digit OTP
            </button>
          </form>
        ) : (
          /* Mobile OTP Verification Step */
          <form onSubmit={handleVerifyOtp} className="space-y-3.5 p-4 rounded-3xl bg-purple-50/70 border border-purple-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-purple-700">
                Verify +91 {phoneNumber}
              </span>
              <button
                type="button"
                onClick={() => setStep('choice')}
                className="text-[11px] font-bold text-purple-600 underline"
              >
                Edit
              </button>
            </div>

            <p className="text-[11px] text-slate-600">
              Enter the 6-digit OTP sent to your mobile number.
            </p>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="• • • • • •"
              value={otpCode}
              onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full text-center tracking-[0.5em] font-mono text-lg font-black py-3 rounded-2xl bg-white border border-purple-300 text-slate-900 focus:outline-none focus:border-purple-500"
            />

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/25"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isLoading ? 'Signing In...' : 'Verify & Enter MedNivo'}</span>
            </button>
          </form>
        )}
      </div>

      <div className="h-2" />
    </div>
  );
};
