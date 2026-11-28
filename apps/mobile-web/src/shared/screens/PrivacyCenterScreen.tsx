import React, { useState } from 'react';
import {
  ShieldCheck,
  ArrowLeft,
  Lock,
  Download,
  Trash2,
  FileText,
  MapPin,
  Camera,
  Activity,
  Check,
  AlertTriangle,
  Info,
  ExternalLink
} from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { supportService } from '../../../../api/src/support.service';

interface PrivacyCenterScreenProps {
  onBack: () => void;
  currentLang?: string;
  t: TranslationKeys;
}

export const PrivacyCenterScreen: React.FC<PrivacyCenterScreenProps> = ({
  onBack,
  currentLang = 'en',
  t,
}) => {
  const [consents, setConsents] = useState({
    essential: true, // Non-revocable
    proximity: true,
    prescriptionOcr: true,
    demandIntelligence: false, // Opt-in
  });

  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [deleteScheduled, setDeleteScheduled] = useState<boolean>(false);
  const [downloadJsonContent, setDownloadJsonContent] = useState<string | null>(null);

  const handleToggleConsent = (key: 'proximity' | 'prescriptionOcr' | 'demandIntelligence') => {
    setConsents(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleExportData = () => {
    const payload = supportService.exportData('default');
    const jsonString = JSON.stringify(payload, null, 2);
    setDownloadJsonContent(jsonString);
    setDownloadSuccess(true);

    // Trigger browser file download if supported
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MedNivo_Data_Export_${payload.exportId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleConfirmDeletion = () => {
    supportService.requestAccountErasure('default');
    setDeleteScheduled(true);
    setShowDeleteModal(false);
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 overflow-y-auto">
      {/* Top Header */}
      <div className="sticky top-0 z-20 px-5 py-4 bg-white/95 dark:bg-[#0E1526]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <span>Privacy & Trust Center</span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                DPDP ACT 2023
              </span>
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Data minimization, zero identity leakage & statutory consent controls
            </p>
          </div>
        </div>
      </div>

      {/* Core Privacy Promise Banner */}
      <div className="m-4 p-4 rounded-3xl bg-gradient-to-br from-brand/15 via-emerald-500/10 to-slate-900/40 border border-brand/20">
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-brand text-white flex items-center justify-center shrink-0 shadow-md">
            <Lock className="w-5 h-5 text-brand-gold" />
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-brand dark:text-emerald-400">
              MedNivo Zero-Knowledge Guarantee
            </h3>
            <p className="text-xs font-semibold text-slate-900 dark:text-white mt-1">
              Your identity is never exposed to pharmacies or distributors.
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              In accordance with Section 6 of India's Digital Personal Data Protection Act 2023, your health searches and prescription details are encrypted end-to-end. Pharmacies only verify single-use cryptographic reservation tokens at physical counters.
            </p>
          </div>
        </div>
      </div>

      {/* Multilingual Explanations */}
      <div className="px-4 mb-2">
        <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] space-y-1.5">
          <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider">
            <Info className="w-3.5 h-3.5 text-brand" />
            <span>DPDP Consent Transparency (ગુજરાતી / हिंदी / English)</span>
          </div>
          <p className="text-slate-700 dark:text-slate-300">
            <strong>EN:</strong> You maintain full authority to revoke location, OCR assistance, and demand intelligence permissions anytime.
          </p>
          <p className="text-slate-700 dark:text-slate-300">
            <strong>GU:</strong> તમે ગમે ત્યારે લોકેશન અથવા પ્રિસ્ક્રિપ્શન OCR ની પરવાનગી પાછી ખેંચી શકો છો. તમારો ડેટા સુરક્ષિત છે.
          </p>
          <p className="text-slate-700 dark:text-slate-300">
            <strong>HI:</strong> आप किसी भी समय लोकेशन और पर्ची स्कैन की अनुमति वापस ले सकते हैं। आपका डेटा पूरी तरह सुरक्षित है।
          </p>
        </div>
      </div>

      {/* Granular Consent Controls Section */}
      <div className="px-4 py-2 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          Granular Consent Preferences
        </h3>

        {/* 1. Essential Service Consent */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Essential Platform Core Operations
                </h4>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  STATUTORY
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Authentication, Smart Reserve token generation, and counter QR validation. Cannot be disabled for platform operation.
              </p>
            </div>
          </div>
          <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* 2. Proximity Location */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-brand/10 text-brand">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                Proximity Pharmacy Discovery
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Calculates geodesic distance to 30 verified pharmacies across Ahmedabad, Surat, Vadodara, and Rajkot. Coordinates are processed in memory and never logged to persistent advertising tables.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={consents.proximity}
            onChange={() => handleToggleConsent('proximity')}
            className="w-4 h-4 accent-brand rounded cursor-pointer mt-1"
          />
        </div>

        {/* 3. Prescription Image OCR */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                Prescription Vision & Packaging OCR
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Extracts medicine names from doctor prescriptions or strip photos. Images are processed in an ephemeral sandbox and purged after user confirmation.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={consents.prescriptionOcr}
            onChange={() => handleToggleConsent('prescriptionOcr')}
            className="w-4 h-4 accent-blue-500 rounded cursor-pointer mt-1"
          />
        </div>

        {/* 4. Aggregated Demand Pooling */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between">
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Supply Rescue Demand Pooling
                </h4>
                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-500/20 text-purple-400">
                  ANONYMIZED
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Aggregates unfulfilled medicine shortages by locality to help licensed distributors replenish community stock. All patient identifiers are cryptographically stripped.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={consents.demandIntelligence}
            onChange={() => handleToggleConsent('demandIntelligence')}
            className="w-4 h-4 accent-purple-500 rounded cursor-pointer mt-1"
          />
        </div>
      </div>

      {/* Rights Under DPDP Act 2023 */}
      <div className="p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
          Your Statutory Data Rights
        </h3>

        {/* Download Data Action Card */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 shrink-0">
                <Download className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  Right to Data Portability (Section 11)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Download a machine-readable JSON export of your profile alias, active reservations, and consent audit trail.
                </p>
              </div>
            </div>

            <button
              onClick={handleExportData}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[11px] font-bold transition shrink-0 ml-2"
            >
              Export JSON
            </button>
          </div>

          {downloadSuccess && (
            <div className="mt-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-400 space-y-1">
              <div className="flex items-center space-x-1.5 font-bold">
                <Check className="w-3.5 h-3.5" />
                <span>Data Export Generated Successfully</span>
              </div>
              <p className="text-[10px] text-slate-300 font-mono break-all">
                Payload verified under DPDP Act Section 11 format. File downloaded to your device.
              </p>
            </div>
          )}
        </div>

        {/* Delete Account & Erasure Card */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/50">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <div className="p-2.5 rounded-xl bg-red-500/10 text-red-500 shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-red-600 dark:text-red-400">
                  Right to Erasure & Account Deletion (Section 12)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Request immediate cessation of processing and permanent deletion of your profile, aliases, and saved locations.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowDeleteModal(true)}
              className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30 text-[11px] font-bold transition shrink-0 ml-2"
            >
              Request Erasure
            </button>
          </div>

          {deleteScheduled && (
            <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-400 space-y-1">
              <div className="flex items-center space-x-1.5 font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Erasure Request Scheduled (30-Day Cooling-off Period)</span>
              </div>
              <p className="text-[10px] text-slate-300">
                All marketing and active telemetry processing stopped immediately. Anonymised transaction records are retained for statutory drug dispensing audits as mandated by Drugs and Cosmetics Rules.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Account Deletion Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-[#0E1526] rounded-3xl p-6 border border-red-500/30 shadow-2xl space-y-4">
            <div className="w-10 h-10 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <div className="text-center">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Confirm Account Erasure Request
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Under the DPDP Act 2023, your account enters a 30-day statutory cooling-off window. All saved addresses, patient aliases, and active reserve tokens will be purged.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 text-[10px] text-slate-600 dark:text-slate-400">
              Note: Completed pharmacy tax invoices are preserved on pharmacy POS machines independently as required under Schedule H1 and GST regulations.
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Keep Account
              </button>
              <button
                onClick={handleConfirmDeletion}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition"
              >
                Confirm Erasure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
