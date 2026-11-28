import React, { useState, useEffect, useRef } from 'react';
import { KeyRound, RefreshCw, AlertCircle, ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';

interface OtpScreenProps {
  phoneNumber: string;
  onVerify: (otp: string) => Promise<boolean>;
  onResend: () => Promise<void>;
  onChangePhone: () => void;
  mockCode?: string;
  t: TranslationKeys;
}

export const OtpScreen: React.FC<OtpScreenProps> = ({
  phoneNumber,
  onVerify,
  onResend,
  onChangePhone,
  mockCode = '123456',
  t,
}) => {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [timeLeft, setTimeLeft] = useState(45);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Focus first input on mount
  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  // Timer countdown
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleDigitChange = (index: number, val: string) => {
    const char = val.replace(/\D/g, '').slice(-1);
    const newDigits = [...digits];
    newDigits[index] = char;
    setDigits(newDigits);
    setError(null);

    // Auto-advance
    if (char && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }

    // Auto-submit if all 6 filled
    if (newDigits.every(d => d !== '')) {
      submitOtp(newDigits.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const submitOtp = async (code: string) => {
    setIsVerifying(true);
    setError(null);
    try {
      const ok = await onVerify(code);
      if (!ok) {
        triggerShake(t.otp.errors.invalidOtp);
      }
    } catch {
      triggerShake('Verification error. Please retry.');
    } finally {
      setIsVerifying(false);
    }
  };

  const triggerShake = (msg: string) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleSimulatedAutoFill = () => {
    const code = mockCode.length === 6 ? mockCode : '123456';
    const split = code.split('');
    setDigits(split);
    submitOtp(code);
  };

  const handleResendClick = async () => {
    if (timeLeft > 0) return;
    await onResend();
    setTimeLeft(45);
    setDigits(['', '', '', '', '', '']);
    inputsRef.current[0]?.focus();
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div>
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={onChangePhone}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="text-xs text-slate-400">Step 3 of 8</span>
        </div>

        <div className="w-10 h-10 rounded-xl bg-brand/10 dark:bg-brand/20 text-brand dark:text-emerald-400 flex items-center justify-center mb-3">
          <KeyRound className="w-5 h-5" />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          {t.otp.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.otp.subtitle.replace('{{phone}}', phoneNumber.replace('+91', ''))}
        </p>

        {/* Simulated Android / iOS SMS Auto-Fill Banner */}
        <div className="mt-4 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-brand-gold animate-bounce" />
            <div className="text-[11px] text-emerald-800 dark:text-emerald-300">
              <span className="font-semibold">Simulated SMS code: </span>
              <span className="font-mono font-bold tracking-wider">{mockCode}</span>
            </div>
          </div>
          <button
            onClick={handleSimulatedAutoFill}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs transition"
          >
            Auto-fill
          </button>
        </div>

        {/* 6-Digit Cells */}
        <div className={`mt-6 flex justify-between gap-2 ${shake ? 'animate-shake' : ''}`}>
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={el => (inputsRef.current[idx] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={e => handleDigitChange(idx, e.target.value)}
              onKeyDown={e => handleKeyDown(idx, e)}
              className={`w-12 h-14 text-center text-xl font-extrabold rounded-xl border-2 transition-all outline-none ${
                digit
                  ? 'border-brand bg-brand/5 dark:bg-brand/15 text-slate-950 dark:text-white'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white'
              } ${error ? 'border-red-500' : 'focus:border-brand'}`}
            />
          ))}
        </div>

        {error && (
          <div className="mt-3 flex items-center space-x-1.5 text-xs text-red-600 dark:text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Resend & Change Phone Actions */}
        <div className="mt-6 flex items-center justify-between text-xs">
          <button
            onClick={onChangePhone}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-white underline font-medium"
          >
            {t.common.changeNumber}
          </button>

          <button
            onClick={handleResendClick}
            disabled={timeLeft > 0}
            className={`font-semibold flex items-center space-x-1 ${
              timeLeft > 0
                ? 'text-slate-400 cursor-not-allowed'
                : 'text-brand dark:text-emerald-400 hover:underline cursor-pointer'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${timeLeft > 0 ? '' : 'animate-spin-slow'}`} />
            <span>
              {timeLeft > 0
                ? t.common.resendIn.replace('{{seconds}}', String(timeLeft))
                : t.common.resendOtp}
            </span>
          </button>
        </div>
      </div>

      <div className="pt-4">
        <button
          onClick={() => submitOtp(digits.join(''))}
          disabled={isVerifying || digits.some(d => !d)}
          className={`w-full py-3.5 px-4 rounded-xl text-white font-bold text-sm shadow-lg transition-all active:scale-[0.99] flex items-center justify-center space-x-2 ${
            digits.every(d => d) && !isVerifying
              ? 'bg-brand hover:bg-brand-hover shadow-brand/20 cursor-pointer'
              : 'bg-slate-300 dark:bg-slate-800 cursor-not-allowed text-slate-400'
          }`}
        >
          {isVerifying ? <span>{t.common.loading}</span> : <span>{t.otp.verifyCta}</span>}
        </button>
      </div>
    </div>
  );
};
