import React, { useState } from 'react';
import { 
  X, 
  Bell, 
  Clock, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle,
  Pill,
  Send
} from 'lucide-react';
import type { RequestUrgency } from '@mednivo/types';

interface MedicineRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  medicine: {
    id: string;
    name: string;
    genericComposition?: string;
    strength?: string;
    dosageForm?: string;
  };
  userPincode: string;
  onSubmit: (input: {
    quantityNeeded: number;
    urgency: RequestUrgency;
    notificationChannel: 'WHATSAPP' | 'SMS' | 'IN_APP';
    patientAlias: string;
  }) => void;
}

export const MedicineRequestModal: React.FC<MedicineRequestModalProps> = ({
  isOpen,
  onClose,
  medicine,
  userPincode,
  onSubmit,
}) => {
  const [quantity, setQuantity] = useState<number>(1);
  const [urgency, setUrgency] = useState<RequestUrgency>('WITHIN_3_DAYS');
  const [channel, setChannel] = useState<'WHATSAPP' | 'SMS' | 'IN_APP'>('WHATSAPP');
  const [patientAlias, setPatientAlias] = useState<string>('Bauji & Family');
  const [submitted, setSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      quantityNeeded: quantity,
      urgency,
      notificationChannel: channel,
      patientAlias,
    });
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-200 overflow-hidden relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Demand Capture
            </span>
            <h3 className="text-base font-extrabold text-slate-900 mt-1">
              Request Unavailable Medicine
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto ring-8 ring-emerald-50">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-slate-900">Request Broadcasted!</h4>
            <p className="text-xs text-slate-600 max-w-xs mx-auto">
              Our regional pharmacy radar in Pincode {userPincode} is now monitoring stock for {medicine.name}.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-3">
            {/* Medicine Capsule Card */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <h4 className="text-xs font-bold text-slate-900">{medicine.name}</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {medicine.strength || ''} • Generic Salt: {medicine.genericComposition || 'Active Salt'}
              </p>
            </div>

            {/* Quantity Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Quantity Needed (Packs / Units)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 5, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuantity(num)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                      quantity === num
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Urgency Level */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                How urgently do you need this?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'IMMEDIATE_24H' as RequestUrgency, label: 'Critical (24h)', desc: 'Priority radar' },
                  { key: 'WITHIN_3_DAYS' as RequestUrgency, label: 'In 2-3 Days', desc: 'Standard batch' },
                  { key: 'REFILL_NEXT_WEEK' as RequestUrgency, label: 'Next Week', desc: 'Routine refill' },
                ].map((u) => (
                  <button
                    key={u.key}
                    type="button"
                    onClick={() => setUrgency(u.key)}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      urgency === u.key
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs block font-bold">{u.label}</span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">{u.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Notification Channel Preference */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Notify me via
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'WHATSAPP' as const, label: 'WhatsApp', desc: '+91 98250 ••••' },
                  { key: 'SMS' as const, label: 'SMS Alert', desc: 'Direct mobile' },
                  { key: 'IN_APP' as const, label: 'App Alert', desc: 'Push notice' },
                ].map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setChannel(c.key)}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      channel === c.key
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs block font-bold">{c.label}</span>
                    <span className="text-[9px] text-slate-500 block">{c.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Privacy Assurance Rule */}
            <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100 flex items-center gap-2 text-[11px] text-slate-600">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Privacy Promise:</strong> Notifications never promise availability until a registered pharmacy physically confirms restock. Your request is anonymized under strict k-anonymity.
              </span>
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <Send className="w-4 h-4" />
              Submit Demand Request
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
