import React, { useState } from 'react';
import {
  AlertTriangle,
  X,
  CheckCircle2,
  ShieldAlert,
  Send,
  Building,
  Pill
} from 'lucide-react';
import { IssueReportType, IssueReport } from '@mednivo/types';
import { supportService } from '../../../../api/src/support.service';

interface ReportIncorrectModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPharmacyName?: string;
  initialMedicineName?: string;
}

export const ReportIncorrectModal: React.FC<ReportIncorrectModalProps> = ({
  isOpen,
  onClose,
  initialPharmacyName = 'Apollo Pharmacy - Navrangpura',
  initialMedicineName = 'Augmentin 625 Duo',
}) => {
  const [issueType, setIssueType] = useState<IssueReportType>('WRONG_STOCK');
  const [pharmacyName, setPharmacyName] = useState<string>(initialPharmacyName);
  const [medicineName, setMedicineName] = useState<string>(initialMedicineName);
  const [expectedPrice, setExpectedPrice] = useState<string>('204.50');
  const [reportedPrice, setReportedPrice] = useState<string>('225.00');
  const [details, setDetails] = useState<string>('');
  const [submittedReport, setSubmittedReport] = useState<IssueReport | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) return;

    const report = supportService.reportIssue({
      pharmacyId: 'apollo-navrangpura',
      pharmacyName,
      medicineName,
      issueType,
      expectedPrice: expectedPrice ? parseFloat(expectedPrice) : undefined,
      reportedPrice: reportedPrice ? parseFloat(reportedPrice) : undefined,
      details,
    });

    setSubmittedReport(report);
  };

  const handleResetAndClose = () => {
    setSubmittedReport(null);
    setDetails('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#0E1526] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-500">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Report Incorrect Information
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Guaranteed zero-stale-stock enforcement
              </p>
            </div>
          </div>

          <button
            onClick={handleResetAndClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submittedReport ? (
          <div className="py-6 text-center space-y-4 flex-1 flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {submittedReport.id}
              </span>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                Audit Signal Dispatched
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mt-1">
                Thank you for guarding community accuracy. The inventory confidence score for {submittedReport.pharmacyName} has been temporarily stepped down to "Confirmation Required" pending verification.
              </p>
            </div>

            <button
              onClick={handleResetAndClose}
              className="w-full py-3 rounded-xl bg-brand text-white text-xs font-bold hover:bg-brand/90 transition"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 overflow-y-auto flex-1 pr-1">
            {/* Issue Type */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                What is incorrect?
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'WRONG_STOCK', label: 'Wrong Stock Level' },
                  { id: 'WRONG_PRICE', label: 'Overcharging / Wrong Price' },
                  { id: 'WRONG_STRENGTH', label: 'Wrong Strength / Salt' },
                  { id: 'STORE_CLOSED', label: 'Pharmacy was Closed' },
                ].map(item => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setIssueType(item.id as IssueReportType)}
                    className={`py-2 px-3 rounded-xl text-left border text-xs font-semibold transition ${
                      issueType === item.id
                        ? 'bg-amber-500/10 border-amber-500 text-amber-600 dark:text-amber-400'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Pharmacy & Medicine */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Pharmacy
                </label>
                <input
                  type="text"
                  value={pharmacyName}
                  onChange={(e) => setPharmacyName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Medicine
                </label>
                <input
                  type="text"
                  value={medicineName}
                  onChange={(e) => setMedicineName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none"
                />
              </div>
            </div>

            {issueType === 'WRONG_PRICE' && (
              <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    App Listed Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Store Quoted Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={reportedPrice}
                    onChange={(e) => setReportedPrice(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-red-500"
                  />
                </div>
              </div>
            )}

            {/* Explanation Details */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Details & Observation
              </label>
              <textarea
                required
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="What did the pharmacist say? What was printed on the package or billing counter?"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-amber-500 resize-none"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center justify-center space-x-2 shadow-md hover:bg-amber-700 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Accuracy Report</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
