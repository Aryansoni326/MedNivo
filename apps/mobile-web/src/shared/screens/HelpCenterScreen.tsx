import React, { useState } from 'react';
import {
  HelpCircle,
  ArrowLeft,
  Search,
  ChevronDown,
  ChevronUp,
  PhoneCall,
  LifeBuoy,
  ShieldAlert,
  Heart,
  MessageSquare,
  ShieldCheck,
  ExternalLink,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { TranslationKeys } from '@mednivo/i18n';
import { SupportTicketModal } from '../../components/modals/SupportTicketModal';
import { ReportIncorrectModal } from '../../components/modals/ReportIncorrectModal';
import { FeedbackModal } from '../../components/modals/FeedbackModal';

interface HelpCenterScreenProps {
  onBack: () => void;
  t: TranslationKeys;
}

export const HelpCenterScreen: React.FC<HelpCenterScreenProps> = ({
  onBack,
  t,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedFaq, setExpandedFaq] = useState<string | null>('faq-1');
  const [isTicketModalOpen, setIsTicketModalOpen] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState<boolean>(false);

  const faqs = [
    {
      id: 'faq-1',
      question: 'How does Smart Reserve protect my medicine from being sold?',
      answer: 'When a participating pharmacy accepts your reservation, our double-allocation lock decrements available inventory on their billing POS. The medicine is held in a physical pickup basket for 60 minutes with an optional 30-minute extension. Only you can claim it using your single-use signed QR code.'
    },
    {
      id: 'faq-2',
      question: 'What do the 5 availability colors and labels mean?',
      answer: 'MedNivo NEVER shows stale stock as live: (1) Green [Live Synced]: Inventory synced within 15 minutes. (2) Blue [Recently Confirmed]: Pharmacist confirmed within 2 hours. (3) Amber [Confirmation Required]: Stock is unverified; use "Ask to confirm". (4) Red [Out of Stock]: Verified zero quantity. (5) Slate [Unknown]: Store inventory not yet connected.'
    },
    {
      id: 'faq-3',
      question: 'Why doesn\'t MedNivo suggest a substitute medicine?',
      answer: 'Patient safety is non-negotiable. MedNivo strictly enforces a zero-silent-substitution rule. Even if the active chemical (salt) is identical, different brands may have varied excipients, release profiles, or strengths. Any substitution must be explicitly consulted and confirmed with your prescribing doctor and licensed pharmacist.'
    },
    {
      id: 'faq-4',
      question: 'How does lock-screen privacy masking work?',
      answer: 'In compliance with DPDP Act 2023, push notifications on your device lock-screen will never reveal sensitive medicine names (e.g. Augmentin, Insulin) or disease conditions to passersby. The lock screen will simply say "MedNivo: Your reserved medicine package is verified and ready". The full medicine detail is visible only inside the authenticated app.'
    },
    {
      id: 'faq-5',
      question: 'What should I do if a pharmacy quotes a higher price than listed?',
      answer: 'MedNivo pharmacies commit to verified MRP and discount transparency. Use the "Report Incorrect Info" button below. Our verification desk audits pharmacy pricing logs against TeroMed within 2 hours, and pharmacies with repeated price gouging are demoted or delisted.'
    }
  ];

  const filteredFaqs = faqs.filter(f =>
    f.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            <h1 className="text-base font-bold text-slate-900 dark:text-white">
              MedNivo Care & Help Center
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Guidance, emergency helplines & instant escalation
            </p>
          </div>
        </div>
      </div>

      {/* Warm Conversational Search Header */}
      <div className="m-4 p-5 rounded-3xl bg-gradient-to-br from-[#0F4C5C] to-slate-900 text-white shadow-lg space-y-3">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-brand-gold" />
          <span className="text-[10px] font-black uppercase tracking-wider text-brand-gold">
            Conversational Care Guide
          </span>
        </div>

        <h2 className="text-sm font-bold">
          How can we help with your medicine search today?
        </h2>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions (Smart Reserve, 5 colors, privacy, price)..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/40 border border-white/20 text-xs text-white placeholder-slate-400 outline-none focus:border-brand-gold"
          />
        </div>
      </div>

      {/* Gujarat Emergency Helplines Card */}
      <div className="px-4 py-1">
        <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/20">
          <div className="flex items-center space-x-2 text-amber-500 dark:text-amber-400 text-xs font-bold mb-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Emergency Healthcare & Regulatory Helplines (Gujarat)</span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <a
              href="tel:108"
              className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 block hover:border-amber-500/40 transition"
            >
              <span className="text-xs font-black text-red-600 block">108</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Ambulance</span>
            </a>

            <a
              href="tel:104"
              className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 block hover:border-amber-500/40 transition"
            >
              <span className="text-xs font-black text-brand block">104</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">Gujarat Health</span>
            </a>

            <a
              href="tel:18002335500"
              className="p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 block hover:border-amber-500/40 transition"
            >
              <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 block">FDCA Desk</span>
              <span className="text-[9px] text-slate-500 dark:text-slate-400 font-medium">Drug Grievance</span>
            </a>
          </div>
        </div>
      </div>

      {/* Quick Action Assistance Hub */}
      <div className="p-4 space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Direct Escalations
        </span>

        <div className="grid grid-cols-3 gap-2">
          {/* Raise Support Ticket */}
          <button
            onClick={() => setIsTicketModalOpen(true)}
            className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center hover:border-purple-500/40 transition flex flex-col items-center space-y-1.5"
          >
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
              <LifeBuoy className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
              Raise Ticket
            </span>
          </button>

          {/* Report Incorrect Info */}
          <button
            onClick={() => setIsReportModalOpen(true)}
            className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center hover:border-amber-500/40 transition flex flex-col items-center space-y-1.5"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
              Report Stock
            </span>
          </button>

          {/* User Feedback */}
          <button
            onClick={() => setIsFeedbackModalOpen(true)}
            className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center hover:border-brand/40 transition flex flex-col items-center space-y-1.5"
          >
            <div className="w-8 h-8 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
              <Heart className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
              Give Feedback
            </span>
          </button>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="px-4 pb-6 space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Frequently Answered Questions ({filteredFaqs.length})
        </span>

        {filteredFaqs.map(faq => {
          const isExpanded = expandedFaq === faq.id;

          return (
            <div
              key={faq.id}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden transition-all"
            >
              <button
                onClick={() => setExpandedFaq(isExpanded ? null : faq.id)}
                className="w-full p-3.5 text-left flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition"
              >
                <span className="text-xs font-bold text-slate-900 dark:text-white pr-2">
                  {faq.question}
                </span>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-brand shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>

              {isExpanded && (
                <div className="px-3.5 pb-3.5 pt-1 text-[11px] text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Active Modals */}
      <SupportTicketModal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
      />

      <ReportIncorrectModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
      />

      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
      />
    </div>
  );
};
