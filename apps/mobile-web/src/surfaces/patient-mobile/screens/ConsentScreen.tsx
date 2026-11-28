import React, { useState } from 'react';
import { ShieldCheck, Lock, Eye, FileText, CheckCircle2, ChevronDown, ArrowRight } from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';

interface ConsentScreenProps {
  onAcceptConsent: (consents: { proximity: boolean; ocr: boolean; shortageIntelligence: boolean }) => void;
  t: TranslationKeys;
}

export const ConsentScreen: React.FC<ConsentScreenProps> = ({
  onAcceptConsent,
  t,
}) => {
  const [proximityConsent, setProximityConsent] = useState(true);
  const [ocrConsent, setOcrConsent] = useState(true);
  const [shortageConsent, setShortageConsent] = useState(true);
  const [showLegalDetails, setShowLegalDetails] = useState(false);

  const handleContinue = () => {
    onAcceptConsent({
      proximity: proximityConsent,
      ocr: ocrConsent,
      shortageIntelligence: shortageConsent,
    });
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      <div>
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
          <ShieldCheck className="w-5 h-5" />
        </div>

        <div className="flex items-center space-x-2">
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
            {t.common.dpdpBadge}
          </span>
          <span className="text-xs text-slate-400">Ver. 1.0</span>
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white mt-2">
          {t.consent.title}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {t.consent.subtitle}
        </p>

        {/* Granular Purpose Toggles */}
        <div className="mt-5 space-y-3">
          {/* Purpose 1: Proximity Search */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-start justify-between">
            <div className="mr-3">
              <div className="flex items-center space-x-1.5">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {t.consent.purpose1Title}
                </span>
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                  (Essential)
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                {t.consent.purpose1Desc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={proximityConsent}
              disabled={true}
              className="mt-1 rounded text-brand focus:ring-brand opacity-80 cursor-not-allowed"
            />
          </div>

          {/* Purpose 2: AI Prescription OCR */}
          <div
            onClick={() => setOcrConsent(!ocrConsent)}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-start justify-between cursor-pointer"
          >
            <div className="mr-3">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {t.consent.purpose2Title}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                {t.consent.purpose2Desc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={ocrConsent}
              onChange={() => {}}
              className="mt-1 rounded text-brand focus:ring-brand"
            />
          </div>

          {/* Purpose 3: Anonymized Shortage Intelligence */}
          <div
            onClick={() => setShortageConsent(!shortageConsent)}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-start justify-between cursor-pointer"
          >
            <div className="mr-3">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                {t.consent.purpose3Title}
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                {t.consent.purpose3Desc}
              </p>
            </div>
            <input
              type="checkbox"
              checked={shortageConsent}
              onChange={() => {}}
              className="mt-1 rounded text-brand focus:ring-brand"
            />
          </div>
        </div>

        {/* Expandable Terms Details */}
        <div className="mt-3">
          <button
            onClick={() => setShowLegalDetails(!showLegalDetails)}
            className="w-full py-2 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700"
          >
            <span className="flex items-center space-x-1">
              <FileText className="w-3.5 h-3.5" />
              <span>View DPDP Data Retention & Deletion Schedule</span>
            </span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showLegalDetails ? 'rotate-180' : ''}`} />
          </button>

          {showLegalDetails && (
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 text-[10px] text-slate-600 dark:text-slate-400 space-y-1.5 border border-slate-200 dark:border-slate-800">
              <p>• Prescription images are purged after 30 days unless saved to your encrypted Personal Health Locker.</p>
              <p>• Retail pharmacies never receive identifiable medical histories or phone numbers.</p>
              <p>• You may withdraw consent at any time under Settings &gt; Data Sovereignty.</p>
            </div>
          )}
        </div>
      </div>

      <div className="pt-4">
        <button
          onClick={handleContinue}
          className="w-full py-3.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-sm shadow-lg shadow-brand/20 transition-all active:scale-[0.99] flex items-center justify-center space-x-2"
        >
          <span>{t.consent.acceptAll}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
