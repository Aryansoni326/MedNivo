import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  QrCode,
  TrendingUp,
  IndianRupee,
  Bell,
  ShieldCheck,
  Store,
  FileText,
  Sparkles,
  Send,
} from 'lucide-react';

interface LiveEnquiry {
  id: string;
  patientAlias: string;
  distanceDisplay: string;
  medicineName: string;
  strength: string;
  quantity: string;
  hasPrescription: boolean;
  receivedAgo: string;
  mrp: number;
  status: 'PENDING' | 'CONFIRMED_AVAILABLE' | 'MARKED_OOS';
  quotedPrice?: number;
}

const INITIAL_ENQUIRIES: LiveEnquiry[] = [
  {
    id: 'ENQ-9041',
    patientAlias: 'Aarav M.',
    distanceDisplay: '450 m away',
    medicineName: 'Augmentin 625 Duo Tablet',
    strength: '500mg + 125mg',
    quantity: '2 Strips (20 Tabs)',
    hasPrescription: true,
    receivedAgo: '18s ago',
    mrp: 223,
    status: 'PENDING',
  },
  {
    id: 'ENQ-9042',
    patientAlias: 'Priya S.',
    distanceDisplay: '850 m away',
    medicineName: 'Telma 40 Tablet',
    strength: '40mg Telmisartan',
    quantity: '3 Strips (45 Tabs)',
    hasPrescription: true,
    receivedAgo: '1m ago',
    mrp: 360,
    status: 'PENDING',
  },
  {
    id: 'ENQ-9043',
    patientAlias: 'Kiran P.',
    distanceDisplay: '1.2 km away',
    medicineName: 'Dolo 650 + Pan 40',
    strength: '650mg / 40mg',
    quantity: '1 Strip each',
    hasPrescription: false,
    receivedAgo: '3m ago',
    mrp: 195,
    status: 'CONFIRMED_AVAILABLE',
    quotedPrice: 175,
  },
];

export const PartnerPharmacyDashboard: React.FC = () => {
  const [isStoreOnline, setIsStoreOnline] = useState(true);
  const [enquiries, setEnquiries] = useState<LiveEnquiry[]>(INITIAL_ENQUIRIES);
  const [qrInput, setQrInput] = useState('MN-QR-8821-VALID');
  const [qrResult, setQrResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleConfirmAvailable = (id: string) => {
    setEnquiries(prev =>
      prev.map(e =>
        e.id === id
          ? { ...e, status: 'CONFIRMED_AVAILABLE', quotedPrice: Math.round(e.mrp * 0.9) }
          : e
      )
    );
  };

  const handleMarkOos = (id: string) => {
    setEnquiries(prev =>
      prev.map(e => (e.id === id ? { ...e, status: 'MARKED_OOS' } : e))
    );
  };

  const handleVerifyQr = (e: React.FormEvent) => {
    e.preventDefault();
    if (qrInput.trim().toUpperCase().includes('VALID')) {
      setQrResult({
        ok: true,
        msg: 'QR Verified! Single-use token redeemed for Aarav M. (Augmentin 625 Duo - 2 Strips).',
      });
    } else {
      setQrResult({
        ok: false,
        msg: 'Invalid or already-redeemed QR token. Dispensing blocked.',
      });
    }
  };

  const pendingCount = enquiries.filter(e => e.status === 'PENDING').length;
  const confirmedCount = enquiries.filter(e => e.status === 'CONFIRMED_AVAILABLE').length;

  return (
    <div className="space-y-6">
      {/* Top Partner Store Status Bar */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-200 dark:border-[#2E254B] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 flex items-center justify-center shadow-md shadow-purple-500/25">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                Apollo Pharmacy - Navrangpura Desk
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300">
                Form 20/21 Verified
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              0% Commission on Direct Counter Pickups • Instant 1-Tap Enquiry Reply (No Catalog Upload Required)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsStoreOnline(!isStoreOnline)}
          className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold flex items-center space-x-2 border transition ${
            isStoreOnline
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40'
              : 'bg-slate-100 dark:bg-[#1A1528] text-slate-600 dark:text-slate-400 border-slate-300 dark:border-[#2E254B]'
          }`}
        >
          <span className={`w-2.5 h-2.5 rounded-full ${isStoreOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
          <span>{isStoreOnline ? 'Accepting Live Enquiries' : 'Store Paused'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Pending Enquiries',
            value: String(pendingCount),
            sub: 'Nearby patients waiting',
            icon: <Bell className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
          },
          {
            label: 'Confirmed Today',
            value: String(14 + confirmedCount),
            sub: 'Avg reply time: 28s',
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
          },
          {
            label: 'Counter Revenue',
            value: '₹18,450',
            sub: '0% MedNivo commission',
            icon: <IndianRupee className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
          },
          {
            label: 'Trust Score',
            value: '99.4%',
            sub: 'Zero silent substitutions',
            icon: <TrendingUp className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
          },
        ].map((kpi, i) => (
          <div
            key={i}
            className="p-4 rounded-3xl bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] space-y-2 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {kpi.label}
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-[#1A1528] flex items-center justify-center">
                {kpi.icon}
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">{kpi.value}</div>
            <div className="text-[11px] font-semibold text-purple-600 dark:text-purple-300">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Main Split: Live Incoming Enquiries + QR Counter Redemption */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Cols: Live Patient Enquiries */}
        <div className="lg:col-span-8 bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] rounded-3xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-purple-50 dark:border-[#27203D] pb-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Real-Time Nearby Medicine Enquiries</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Reply in 1 tap to lock customer pickup before they travel elsewhere
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 text-[10px] font-extrabold">
              {pendingCount} Action Needed
            </span>
          </div>

          <div className="space-y-3">
            {enquiries.map(enq => (
              <div
                key={enq.id}
                className="p-4 rounded-2xl bg-[#FAF8FF] dark:bg-[#1A1528] border border-purple-100 dark:border-[#2E254B] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-mono font-bold text-purple-600 dark:text-purple-300">
                      {enq.id}
                    </span>
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {enq.patientAlias}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      • {enq.distanceDisplay}
                    </span>
                    <span className="text-[10px] text-purple-600 dark:text-purple-400 font-bold flex items-center space-x-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{enq.receivedAgo}</span>
                    </span>
                  </div>

                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    {enq.medicineName}{' '}
                    <span className="text-xs font-semibold text-purple-600 dark:text-purple-300">
                      ({enq.strength})
                    </span>
                  </div>

                  <div className="flex items-center space-x-3 text-[11px] text-slate-600 dark:text-slate-300">
                    <span>Qty: <strong>{enq.quantity}</strong></span>
                    <span>MRP: <strong>₹{enq.mrp}</strong></span>
                    {enq.hasPrescription && (
                      <span className="inline-flex items-center space-x-1 text-purple-700 dark:text-purple-300 font-bold">
                        <FileText className="w-3 h-3" />
                        <span>Rx Attached</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* 1-Tap Pharmacist Actions */}
                <div className="flex items-center space-x-2 shrink-0">
                  {enq.status === 'PENDING' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleMarkOos(enq.id)}
                        className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center space-x-1 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Out of Stock</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmAvailable(enq.id)}
                        className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 text-xs font-extrabold flex items-center space-x-1.5 shadow-sm transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Available (₹{Math.round(enq.mrp * 0.9)})</span>
                      </button>
                    </>
                  ) : enq.status === 'CONFIRMED_AVAILABLE' ? (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirmed • ₹{enq.quotedPrice}</span>
                    </span>
                  ) : (
                    <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-bold">
                      Marked Unavailable
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 4 Cols: Cryptographic QR Counter Redemption */}
        <div className="lg:col-span-4 bg-white dark:bg-[#120F1D] border border-purple-100 dark:border-[#27203D] rounded-3xl p-5 space-y-4 shadow-xs">
          <div className="flex items-center space-x-2 border-b border-purple-50 dark:border-[#27203D] pb-3">
            <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-300 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Counter QR Redemption
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Single-use cryptographic hold verification
              </p>
            </div>
          </div>

          <form onSubmit={handleVerifyQr} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-purple-200 mb-1">
                Scan or Enter Customer QR Token
              </label>
              <input
                type="text"
                value={qrInput}
                onChange={e => setQrInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] dark:bg-[#0B0913] border border-purple-200 dark:border-[#2E254B] font-mono text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-400 text-white dark:text-slate-950 font-extrabold text-xs shadow-sm transition"
            >
              Verify &amp; Dispense
            </button>
          </form>

          {qrResult && (
            <div
              className={`p-3 rounded-2xl border text-xs font-semibold flex items-start space-x-2 ${
                qrResult.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{qrResult.msg}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
