import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Smartphone, 
  QrCode, 
  Building2, 
  Banknote, 
  Lock, 
  ShieldAlert, 
  CheckCircle2, 
  ExternalLink,
  RefreshCw,
  Clock
} from 'lucide-react';
import type { PaymentMethod } from '@mednivo/types';

interface PaymentMethodSelectorProps {
  selectedMethod: PaymentMethod;
  onSelectMethod: (method: PaymentMethod) => void;
  totalPayable: number;
  careCoinsBalance?: number;
  useCareCoins?: boolean;
  onToggleCareCoins?: (use: boolean) => void;
  hasRxRequiredMedicines: boolean;
  rxVerifiedByPharmacist: boolean;
  canAcceptPayment: boolean;
  onSimulatePharmacistApproval?: () => void;
  onConfirmPayment: () => void;
  isProcessing: boolean;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  selectedMethod,
  onSelectMethod,
  totalPayable,
  careCoinsBalance = 0,
  useCareCoins = false,
  onToggleCareCoins,
  hasRxRequiredMedicines,
  rxVerifiedByPharmacist,
  canAcceptPayment,
  onSimulatePharmacistApproval,
  onConfirmPayment,
  isProcessing,
}) => {
  const coinsApplied = useCareCoins
    ? Math.min(careCoinsBalance, Math.floor(totalPayable))
    : 0;
  const remainingPayable = Math.max(0, Number((totalPayable - coinsApplied).toFixed(2)));
  const [qrTimerSeconds, setQrTimerSeconds] = useState<number>(300); // 5-minute dynamic QR countdown

  useEffect(() => {
    if (selectedMethod === 'UPI_QR' && qrTimerSeconds > 0) {
      const interval = setInterval(() => setQrTimerSeconds((prev) => Math.max(0, prev - 1)), 1000);
      return () => clearInterval(interval);
    }
  }, [selectedMethod, qrTimerSeconds]);

  const minutes = Math.floor(qrTimerSeconds / 60);
  const seconds = qrTimerSeconds % 60;
  const timerFormatted = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  const isLocked = hasRxRequiredMedicines && !rxVerifiedByPharmacist;

  return (
    <div className="space-y-4">
      {/* Strict Compliance Lock Banner if Rx is awaiting Pharmacist Approval */}
      {isLocked && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 shadow-sm animate-pulse-subtle">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-amber-100 rounded-xl text-amber-800 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Prescription Review In Progress (Clinical Lock)
              </h4>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                Per Indian Drugs and Cosmetics Act (1940) statutory regulations, prescription orders cannot accept payment before pharmacist clinical verification.
              </p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-amber-900">
                  Pharmacist: Dharmendra Patel (Reg #55910)
                </span>
                {onSimulatePharmacistApproval && (
                  <button
                    type="button"
                    onClick={onSimulatePharmacistApproval}
                    className="text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-xl transition-colors shadow-xs"
                  >
                    Simulate Approval
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Care Coins Wallet Split Payment */}
      {onToggleCareCoins && (
        <div
          onClick={() => careCoinsBalance > 0 && onToggleCareCoins(!useCareCoins)}
          className={`p-3.5 rounded-2xl border-2 transition cursor-pointer flex items-center justify-between gap-3 ${
            useCareCoins
              ? 'border-purple-600 bg-purple-50/70 shadow-xs'
              : 'border-purple-200 bg-white hover:border-purple-300'
          }`}
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-slate-900">Use Care Coins</span>
              <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black">
                Balance: {careCoinsBalance} Coins (₹{careCoinsBalance})
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              {useCareCoins && coinsApplied > 0
                ? `Applying ₹${coinsApplied} from Care Coins. Pay remaining ₹${remainingPayable.toFixed(2)} below.`
                : careCoinsBalance > 0
                  ? `Apply up to ₹${Math.min(careCoinsBalance, Math.floor(totalPayable))} and pay the rest via UPI, Card, or Cash.`
                  : 'Earn Care Coins on every order to redeem on future bills.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={useCareCoins}
            disabled={careCoinsBalance <= 0}
            onChange={e => onToggleCareCoins(e.target.checked)}
            onClick={e => e.stopPropagation()}
            className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500 shrink-0"
          />
        </div>
      )}

      {/* Payment Methods Accordion */}
      <div>
        <label className="text-sm font-semibold text-slate-800 block mb-2">
          Select Payment Method
        </label>

        <div className="space-y-2.5">
          {/* UPI Intent (GPay, PhonePe, Paytm, BHIM) */}
          <div
            onClick={() => onSelectMethod('UPI_INTENT')}
            className={`cursor-pointer p-3.5 rounded-2xl border-2 transition-all ${
              selectedMethod === 'UPI_INTENT'
                ? 'border-emerald-600 bg-emerald-50/40 shadow-xs ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">UPI Instant App</span>
                    <span className="text-[10px] font-bold bg-emerald-600 text-white px-1.5 py-0.2 rounded">
                      RECOMMENDED
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">Google Pay • PhonePe • Paytm • BHIM</p>
                </div>
              </div>
              <input
                type="radio"
                name="paymentMethod"
                checked={selectedMethod === 'UPI_INTENT'}
                onChange={() => onSelectMethod('UPI_INTENT')}
                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
            </div>

            {selectedMethod === 'UPI_INTENT' && (
              <div className="mt-3 pt-3 border-t border-emerald-100 flex items-center justify-between text-xs text-emerald-800">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Auto-opens installed UPI app with encrypted intent
                </span>
                <span className="font-bold">₹0 fee</span>
              </div>
            )}
          </div>

          {/* Dynamic UPI QR Code */}
          <div
            onClick={() => onSelectMethod('UPI_QR')}
            className={`cursor-pointer p-3.5 rounded-2xl border-2 transition-all ${
              selectedMethod === 'UPI_QR'
                ? 'border-emerald-600 bg-emerald-50/40 shadow-xs ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 text-purple-800 rounded-xl">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-sm text-slate-900 block">Dynamic UPI QR Code</span>
                  <p className="text-xs text-slate-500">Scan with any banking or UPI app</p>
                </div>
              </div>
              <input
                type="radio"
                name="paymentMethod"
                checked={selectedMethod === 'UPI_QR'}
                onChange={() => onSelectMethod('UPI_QR')}
                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
            </div>

            {selectedMethod === 'UPI_QR' && (
              <div className="mt-3 pt-3 border-t border-emerald-100 flex flex-col items-center text-center">
                <div className="bg-white p-3 rounded-2xl border-2 border-slate-200 shadow-inner mb-2 inline-block">
                  {/* SVG Mock QR */}
                  <svg className="w-32 h-32" viewBox="0 0 100 100" fill="currentColor">
                    <rect width="100" height="100" fill="#ffffff" />
                    <rect x="10" y="10" width="25" height="25" fill="#0f172a" />
                    <rect x="15" y="15" width="15" height="15" fill="#ffffff" />
                    <rect x="18" y="18" width="9" height="9" fill="#0f172a" />
                    <rect x="65" y="10" width="25" height="25" fill="#0f172a" />
                    <rect x="70" y="15" width="15" height="15" fill="#ffffff" />
                    <rect x="73" y="18" width="9" height="9" fill="#0f172a" />
                    <rect x="10" y="65" width="25" height="25" fill="#0f172a" />
                    <rect x="15" y="70" width="15" height="15" fill="#ffffff" />
                    <rect x="18" y="73" width="9" height="9" fill="#0f172a" />
                    <circle cx="50" cy="50" r="10" fill="#059669" />
                    <rect x="42" y="15" width="6" height="6" fill="#0f172a" />
                    <rect x="42" y="75" width="6" height="6" fill="#0f172a" />
                    <rect x="65" y="42" width="6" height="6" fill="#0f172a" />
                    <rect x="15" y="42" width="6" height="6" fill="#0f172a" />
                    <rect x="75" y="75" width="12" height="12" fill="#0f172a" />
                  </svg>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  QR Valid for: <span className="text-amber-700 font-mono">{timerFormatted}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Amount ₹{totalPayable.toFixed(2)} automatically prefilled
                </p>
              </div>
            )}
          </div>

          {/* Tokenized Cards */}
          <div
            onClick={() => onSelectMethod('TOKENIZED_CARD')}
            className={`cursor-pointer p-3.5 rounded-2xl border-2 transition-all ${
              selectedMethod === 'TOKENIZED_CARD'
                ? 'border-emerald-600 bg-emerald-50/40 shadow-xs ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 text-blue-800 rounded-xl">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-sm text-slate-900 block">Credit / Debit Card</span>
                  <p className="text-xs text-slate-500">RBI Tokenized • Visa, Mastercard, RuPay</p>
                </div>
              </div>
              <input
                type="radio"
                name="paymentMethod"
                checked={selectedMethod === 'TOKENIZED_CARD'}
                onChange={() => onSelectMethod('TOKENIZED_CARD')}
                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
            </div>
            {selectedMethod === 'TOKENIZED_CARD' && (
              <div className="mt-3 pt-3 border-t border-emerald-100 text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-800 font-medium">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  No card details stored. Secured via RBI Device Tokenization.
                </div>
              </div>
            )}
          </div>

          {/* NetBanking */}
          <div
            onClick={() => onSelectMethod('NETBANKING')}
            className={`cursor-pointer p-3.5 rounded-2xl border-2 transition-all ${
              selectedMethod === 'NETBANKING'
                ? 'border-emerald-600 bg-emerald-50/40 shadow-xs ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-teal-100 text-teal-800 rounded-xl">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-sm text-slate-900 block">Net Banking</span>
                  <p className="text-xs text-slate-500">SBI, HDFC, ICICI, Axis, BOB & 50+ Banks</p>
                </div>
              </div>
              <input
                type="radio"
                name="paymentMethod"
                checked={selectedMethod === 'NETBANKING'}
                onChange={() => onSelectMethod('NETBANKING')}
                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Cash / Doorstep UPI on Delivery */}
          <div
            onClick={() => onSelectMethod('CASH_ON_DELIVERY')}
            className={`cursor-pointer p-3.5 rounded-2xl border-2 transition-all ${
              selectedMethod === 'CASH_ON_DELIVERY'
                ? 'border-emerald-600 bg-emerald-50/40 shadow-xs ring-1 ring-emerald-600'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-sm text-slate-900 block">Pay on Delivery</span>
                  <p className="text-xs text-slate-500">Cash or UPI scan at your doorstep</p>
                </div>
              </div>
              <input
                type="radio"
                name="paymentMethod"
                checked={selectedMethod === 'CASH_ON_DELIVERY'}
                onChange={() => onSelectMethod('CASH_ON_DELIVERY')}
                className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Pay CTA Button */}
      <button
        type="button"
        disabled={isLocked || isProcessing}
        onClick={onConfirmPayment}
        className={`w-full py-3.5 px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-all ${
          isLocked
            ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
            : isProcessing
            ? 'bg-emerald-700 text-white cursor-wait opacity-80'
            : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-[0.99]'
        }`}
      >
        {isProcessing ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            Connecting to Payment Gateway...
          </>
        ) : isLocked ? (
          <>
            <Lock className="w-4 h-4" />
            Payment Locked (Pharmacist Review Required)
          </>
        ) : (
          <>
            <Lock className="w-4 h-4" />
            {remainingPayable <= 0
              ? 'Confirm Order with Care Coins (₹0.00)'
              : selectedMethod === 'CASH_ON_DELIVERY'
                ? `Confirm with COD (₹${remainingPayable.toFixed(2)})`
                : `Pay Now (₹${remainingPayable.toFixed(2)})`}
          </>
        )}
      </button>
    </div>
  );
};
