import React, { useState } from 'react';
import {
  LifeBuoy,
  X,
  CheckCircle2,
  Store,
  AlertCircle,
  Clock,
  Send,
  MessageSquare
} from 'lucide-react';
import { SupportTicketCategory, SupportTicket } from '@mednivo/types';
import { supportService } from '../../../../api/src/support.service';

interface SupportTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPharmacyId?: string;
  defaultPharmacyName?: string;
}

export const SupportTicketModal: React.FC<SupportTicketModalProps> = ({
  isOpen,
  onClose,
  defaultPharmacyId,
  defaultPharmacyName,
}) => {
  const [category, setCategory] = useState<SupportTicketCategory>('STOCK_MISMATCH');
  const [subject, setSubject] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [pharmacyName, setPharmacyName] = useState<string>(defaultPharmacyName || 'Apollo Pharmacy - Navrangpura');
  const [submittedTicket, setSubmittedTicket] = useState<SupportTicket | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;

    const ticket = supportService.createSupportTicket({
      category,
      subject,
      description,
      pharmacyId: defaultPharmacyId || 'apollo-navrangpura',
      pharmacyName: pharmacyName
    });

    setSubmittedTicket(ticket);
  };

  const handleResetAndClose = () => {
    setSubmittedTicket(null);
    setSubject('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#0E1526] rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Submit Support Ticket
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Direct escalation to MedNivo Network Care Desk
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

        {submittedTicket ? (
          <div className="py-6 text-center space-y-4 flex-1 flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {submittedTicket.id}
              </span>
              <h4 className="text-base font-bold text-slate-900 dark:text-white mt-2">
                Ticket Raised Successfully
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mt-1">
                Our team is reviewing the issue with {submittedTicket.pharmacyName}. Average resolution time is under 2 hours.
              </p>
            </div>

            <div className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 text-left border border-slate-200 dark:border-slate-800 text-[11px] space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400 font-semibold">Category:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{submittedTicket.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 font-semibold">Status:</span>
                <span className="font-bold text-amber-500">OPEN (In Queue)</span>
              </div>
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
            {/* Category Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Issue Category
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'STOCK_MISMATCH', label: 'Stock Mismatch' },
                  { id: 'PHARMACY_CLOSED', label: 'Pharmacy Closed' },
                  { id: 'BILLING_ISSUE', label: 'Billing / Overcharge' },
                  { id: 'APP_BUG', label: 'App / QR Issue' },
                ].map(c => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setCategory(c.id as SupportTicketCategory)}
                    className={`py-2 px-3 rounded-xl text-left border text-xs font-semibold transition ${
                      category === c.id
                        ? 'bg-brand/10 border-brand text-brand dark:text-emerald-400'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Affected Pharmacy */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Affected Pharmacy
              </label>
              <input
                type="text"
                value={pharmacyName}
                onChange={(e) => setPharmacyName(e.target.value)}
                placeholder="e.g. Apollo Pharmacy, Sanjivani Store"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-brand"
              />
            </div>

            {/* Subject */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Subject
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of what happened"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-brand"
              />
            </div>

            {/* Detailed Description */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Description
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe the incident, timing, and any counter discussions..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-brand resize-none"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand text-white text-xs font-bold flex items-center justify-center space-x-2 shadow-md hover:bg-brand/90 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Ticket</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
