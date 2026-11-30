import React, { useState } from 'react';
import {
  FileText,
  Radio,
  QrCode,
  Share2,
  Truck,
  Bot,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Send,
  Mic,
  Upload,
} from 'lucide-react';
import { SEEDED_BRANCHES } from '@mednivo/types';
import {
  DeliveryOrderRecord,
  MedRouteMissionOrder,
  PharmaBatchItem,
  PharmaMedicineItem,
  PharmaPrescriptionRecord,
  StockReservationRecord,
} from '../pharmaOsTypes';

interface MedRouteOperationsModulesProps {
  activeView: 'prescriptions' | 'medroute' | 'reservations' | 'p2p' | 'delivery' | 'ai-assistant';
  medicines: PharmaMedicineItem[];
  batches: PharmaBatchItem[];
  prescriptions: PharmaPrescriptionRecord[];
  missions: MedRouteMissionOrder[];
  reservations: StockReservationRecord[];
  deliveries: DeliveryOrderRecord[];
  onVerifyPrescription: (rxId: string, status: PharmaPrescriptionRecord['status']) => void;
  onUpdateMissionStatus: (missionId: string, status: MedRouteMissionOrder['status']) => void;
  onUpdateReservation: (resId: string, action: 'CONFIRM' | 'RELEASE' | 'CANCEL' | 'EXTEND') => void;
  onCreateReservation: (res: StockReservationRecord) => void;
  onUpdateDeliveryStatus: (delId: string, status: DeliveryOrderRecord['status']) => void;
  onOpenVoiceAssistant: () => void;
  onShowToast: (msg: string) => void;
}

export const MedRouteOperationsModules: React.FC<MedRouteOperationsModulesProps> = ({
  activeView,
  medicines,
  batches,
  prescriptions,
  missions,
  reservations,
  deliveries,
  onVerifyPrescription,
  onUpdateMissionStatus,
  onUpdateReservation,
  onCreateReservation,
  onUpdateDeliveryStatus,
  onOpenVoiceAssistant,
  onShowToast,
}) => {
  // P2P Coordination State
  const [p2pQuery, setP2pQuery] = useState('Augmentin 625 Duo');
  const [p2pRequestsSent, setP2pRequestsSent] = useState<string[]>([]);

  // AI Assistant State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiHistory, setAiHistory] = useState<Array<{ q: string; a: string }>>([
    {
      q: 'Which products are approaching expiry or low stock?',
      a: 'Advisory Insight: Batch MN-2501B is nearing expiry (2026-12-20) - FEFO prioritizes it first. Dolo 650 mg (6 packs) is below minimum stock (10). Recommended reorder: +50 packs from MedPlus Distributors (18% margin). Pharmacist/owner approval required before PO.',
    },
  ]);

  // QR Verify state in reservations
  const [qrCheckInput, setQrCheckInput] = useState('MN-QR-8821-VALID');
  const [qrVerifyMsg, setQrVerifyMsg] = useState<string | null>(null);

  // ---------------- VIEW 1: PRESCRIPTION MANAGEMENT ----------------
  if (activeView === 'prescriptions') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <FileText className="w-5 h-5 text-purple-600" />
              <span>Prescription OCR Review &amp; Pharmacist Verification</span>
            </h1>
            <p className="text-xs text-slate-500">
              AI OCR extraction with confidence score, Schedule H/H1/X checks, access audit logs &amp; mandatory registered pharmacist approval
            </p>
          </div>
          <label className="px-4 py-2 rounded-2xl bg-purple-600 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Upload Rx (Image / PDF)</span>
            <input type="file" accept="image/*,.pdf" className="hidden" onChange={() => onShowToast('Rx uploaded & queued for OCR + pharmacist check')} />
          </label>
        </div>

        <div className="space-y-4">
          {prescriptions.map(rx => (
            <div key={rx.id} className="p-5 rounded-3xl bg-white border border-purple-100 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-50 pb-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-black text-purple-700">{rx.id.toUpperCase()}</span>
                    <span className="text-sm font-black text-slate-900">{rx.patientAlias}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                      OCR Confidence: {rx.ocrConfidence}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Prescriber: {rx.doctorName} • Date: {rx.rxDate} • Assigned: {rx.assignedPharmacist} • Access Logs: {rx.accessLogCount}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-extrabold">
                  {rx.status}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {rx.extractedLines.map((line, i) => (
                  <div key={i} className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">{line.medicineName}</span>
                      <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-extrabold">{line.schedule}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Strength: {line.strength} • Dosage: {line.dosage} • Qty: {line.quantity}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-semibold text-slate-500">
                  Note: AI extraction must always be checked against the original prescription by a Registered Pharmacist.
                </span>
                <div className="flex items-center space-x-2">
                  <button type="button" onClick={() => onVerifyPrescription(rx.id, 'CLARIFICATION_REQUESTED')} className="px-3 py-2 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold cursor-pointer">
                    Request Clarification
                  </button>
                  <button type="button" onClick={() => onVerifyPrescription(rx.id, 'REJECTED')} className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer">
                    Reject
                  </button>
                  <button type="button" onClick={() => onVerifyPrescription(rx.id, 'VERIFIED')} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">
                    Pharmacist Verify &amp; Approve
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 2: MEDROUTE ORDER MANAGEMENT ----------------
  if (activeView === 'medroute') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Radio className="w-5 h-5 text-purple-600" />
            <span>MedRoute Mission &amp; Order Fulfillment Center</span>
          </h1>
          <p className="text-xs text-slate-500">
            Receive multi-medicine patient missions, accept full/partial, submit quoted prices, pack, handover &amp; track lifecycle
          </p>
        </div>

        <div className="space-y-4">
          {missions.map(m => (
            <div key={m.id} className="p-5 rounded-3xl bg-white border border-purple-100 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-black text-purple-700">{m.missionId}</span>
                    <span className="font-mono text-[11px] text-slate-500">Order {m.customerOrderId}</span>
                    <span className="text-sm font-black text-slate-900">{m.patientAlias}</span>
                    <span className="text-xs text-slate-500">• {m.distanceDisplay}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {m.fulfilmentType} • ETA {m.fulfilmentEta} • Instructions: &ldquo;{m.patientInstructions}&rdquo;
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-extrabold">
                  {m.status}
                </span>
              </div>

              <div className="space-y-2">
                {m.items.map((it, idx) => (
                  <div key={idx} className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <strong>{it.medicineName}</strong> ({it.strength}) • Requested: <strong>{it.requestedQty}</strong> • Store Stock: <strong className="text-emerald-700">{it.availableQty}</strong>
                    </div>
                    <div className="font-extrabold text-purple-700">
                      MRP ₹{it.mrp} → Quoted ₹{it.quotedPrice}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {m.status === 'NEW' && (
                  <>
                    <button type="button" onClick={() => onUpdateMissionStatus(m.id, 'ACCEPTED_FULL')} className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
                      Accept Full &amp; Quote
                    </button>
                    <button type="button" onClick={() => onUpdateMissionStatus(m.id, 'ACCEPTED_PARTIAL')} className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold cursor-pointer">
                      Accept Partial
                    </button>
                    <button type="button" onClick={() => onUpdateMissionStatus(m.id, 'REJECTED')} className="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer">
                      Reject / Unavailable
                    </button>
                  </>
                )}
                {['ACCEPTED_FULL', 'ACCEPTED_PARTIAL'].includes(m.status) && (
                  <button type="button" onClick={() => onUpdateMissionStatus(m.id, 'PACKING')} className="px-3.5 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
                    Start Packing
                  </button>
                )}
                {m.status === 'PACKING' && (
                  <button type="button" onClick={() => onUpdateMissionStatus(m.id, m.fulfilmentType === 'DELIVERY' ? 'OUT_FOR_DELIVERY' : 'READY_PICKUP')} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">
                    Mark Ready / Dispatch
                  </button>
                )}
                {['READY_PICKUP', 'OUT_FOR_DELIVERY'].includes(m.status) && (
                  <button type="button" onClick={() => onUpdateMissionStatus(m.id, 'COMPLETED')} className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-extrabold cursor-pointer">
                    Confirm Handover &amp; Complete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 3: STOCK RESERVATION MANAGEMENT ----------------
  if (activeView === 'reservations') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <QrCode className="w-5 h-5 text-purple-600" />
              <span>Atomic Stock Reservations &amp; Counter QR Holds</span>
            </h1>
            <p className="text-xs text-slate-500">
              Batch-wise atomic stock locking, expiry countdowns, extend/release/cancel, duplicate prevention &amp; QR counter dispensing
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const med = medicines[0];
              const batch = batches.find(b => b.medicineId === med.id && b.quantity > 0) || batches[0];
              if (!med || !batch) return;
              onCreateReservation({
                id: `res_${Date.now()}`,
                reservationId: `RES-${Math.floor(5000 + Math.random() * 4000)}-TK`,
                missionId: `MSN-${Math.floor(7810 + Math.random() * 90)}`,
                medicineId: med.id,
                medicineName: med.brandName,
                batchId: batch.id,
                batchNumber: batch.batchNumber,
                quantity: 1,
                expiresInMins: 60,
                qrToken: `MN-QR-${Math.floor(1000 + Math.random() * 8999)}-VALID`,
                status: 'ACTIVE',
              });
            }}
            className="px-4 py-2 rounded-2xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer"
          >
            + Create Atomic Hold
          </button>
        </div>

        <form
          onSubmit={e => {
            e.preventDefault();
            const hit = reservations.find(r => r.qrToken.toUpperCase() === qrCheckInput.trim().toUpperCase() && r.status === 'ACTIVE');
            if (hit) {
              onUpdateReservation(hit.id, 'CONFIRM');
              setQrVerifyMsg(`Redeemed ${hit.reservationId} (${hit.medicineName}) - counter dispensing unlocked.`);
            } else {
              setQrVerifyMsg('Invalid, expired, or already redeemed QR token.');
            }
          }}
          className="p-4 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row items-center gap-3 shadow-2xs"
        >
          <input value={qrCheckInput} onChange={e => setQrCheckInput(e.target.value)} placeholder="Enter Customer QR Token (e.g. MN-QR-8821-VALID)" className="flex-1 w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer shrink-0">
            Verify &amp; Redeem QR
          </button>
          {qrVerifyMsg && <span className="text-xs font-bold text-emerald-700">{qrVerifyMsg}</span>}
        </form>

        <div className="space-y-3">
          {reservations.map(r => (
            <div key={r.id} className="p-4 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-black text-purple-700">{r.reservationId}</span>
                  <span className="text-xs font-bold text-slate-500">Mission {r.missionId}</span>
                  <span className="text-sm font-black text-slate-900">{r.medicineName}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Batch {r.batchNumber} • Locked Qty: <strong>{r.quantity}</strong> • Token: <span className="font-mono">{r.qrToken}</span> • Expires in {r.expiresInMins}m
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">{r.status}</span>
                {r.status === 'ACTIVE' && (
                  <>
                    <button type="button" onClick={() => onUpdateReservation(r.id, 'EXTEND')} className="px-2.5 py-1.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold cursor-pointer">+15m Extend</button>
                    <button type="button" onClick={() => onUpdateReservation(r.id, 'RELEASE')} className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer">Release</button>
                    <button type="button" onClick={() => onUpdateReservation(r.id, 'CONFIRM')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">Confirm</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 4: PHARMACY-TO-PHARMACY COORDINATION ----------------
  if (activeView === 'p2p') {
    const partnerStores = SEEDED_BRANCHES.slice(1, 7);
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Share2 className="w-5 h-5 text-purple-600" />
              <span>Pharmacy-to-Pharmacy Stock Coordination Network</span>
            </h1>
            <p className="text-xs text-slate-500">
              Find unavailable medicines at nearby participating MedNivo pharmacies, compare confirmed prices, freshness &amp; split multi-pharmacy missions
            </p>
          </div>
          <input
            value={p2pQuery}
            onChange={e => setP2pQuery(e.target.value)}
            placeholder="Find unavailable medicine across network..."
            className="w-full sm:w-72 px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {partnerStores.map((st, idx) => {
            const requested = p2pRequestsSent.includes(st.id);
            const quotedPrice = 195 + idx * 4;
            return (
              <div key={st.id} className="p-5 rounded-3xl bg-white border border-purple-100 space-y-3 shadow-2xs">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{st.branchName}</h3>
                    <p className="text-[11px] text-slate-500">{st.locality}, {st.city} • {(0.7 + idx * 0.4).toFixed(1)} km</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                    Synced {(idx + 1) * 4}m ago
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 text-xs">
                  <div>Requested Item: <strong>{p2pQuery || 'Unavailable Rx Line'}</strong></div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Confirmed Price: <strong className="text-purple-700">₹{quotedPrice}</strong> • Pickup: Yes • Delivery: {st.hasDelivery ? 'Yes' : 'No'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!requested) {
                      setP2pRequestsSent(prev => [...prev, st.id]);
                      onShowToast(`Split fulfillment request sent to ${st.branchName}`);
                    }
                  }}
                  className={`w-full py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                    requested ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-purple-600 text-white hover:bg-purple-700'
                  }`}
                >
                  {requested ? 'Fulfillment Request Sent ✓' : 'Assign & Request Stock Split'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 5: DELIVERY & PICKUP MANAGEMENT ----------------
  if (activeView === 'delivery') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Truck className="w-5 h-5 text-purple-600" />
            <span>Pickup &amp; Home Delivery Dispatch Queue</span>
          </h1>
          <p className="text-xs text-slate-500">
            Delivery OTP handover proof, rider tracking, fee calculation &amp; failed return-to-pharmacy tracking (Only where legally permitted)
          </p>
        </div>

        <div className="space-y-3">
          {deliveries.map(d => (
            <div key={d.id} className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-black text-purple-700">{d.orderId}</span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">{d.type}</span>
                  <span className="text-sm font-black text-slate-900">{d.patientAlias}</span>
                </div>
                <p className="text-xs text-slate-600">{d.address} • {d.instructions}</p>
                <p className="text-[11px] font-mono text-slate-500">
                  Partner: {d.partnerName} • Fee: ₹{d.deliveryFee} • Handover OTP: <strong>{d.otp}</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold">{d.status}</span>
                <button type="button" onClick={() => onUpdateDeliveryStatus(d.id, 'DISPATCHED')} className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">Dispatch</button>
                <button type="button" onClick={() => onUpdateDeliveryStatus(d.id, 'HANDOVER_DONE')} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer">Handover Done</button>
                <button type="button" onClick={() => onUpdateDeliveryStatus(d.id, 'FAILED_RETURNED')} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer">Failed / Return</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- VIEW 6: AI PHARMACY BUSINESS ASSISTANT ----------------
  const runAiQuery = (question: string) => {
    const q = question.trim();
    if (!q) return;
    const low = q.toLowerCase();
    let answer = '';
    if (low.includes('expir')) {
      const soon = batches.filter(b => new Date(b.expiryDate) < new Date('2027-02-01'));
      answer = `Advisory: ${soon.length} batches expire before Feb 2027 (e.g. ${soon[0]?.medicineName} Batch ${soon[0]?.batchNumber} on ${soon[0]?.expiryDate}). Prioritize via FEFO or initiate supplier return.`;
    } else if (low.includes('reorder') || low.includes('low') || low.includes('stock')) {
      const lowMeds = batches.filter(b => b.quantity <= 10);
      answer = `Advisory: ${lowMeds.length} items need reorder (${lowMeds.slice(0, 3).map(m => m.medicineName).join(', ')}). Best distributor rate: Zydus C&F Ahmedabad (avg 21% discount). Approve PO in Purchases tab.`;
    } else if (low.includes('sale') || low.includes('highest') || low.includes('trend')) {
      answer = `Advisory: Top-selling SKUs today are Augmentin 625 Duo, Telma 40, and Dolo 650. Estimated daily margin is 22.4%. Demand forecast predicts +18% uptick for fever/antibiotic SKUs this week.`;
    } else {
      answer = `Advisory Insight for "${q}": Analyzed ${medicines.length} SKUs across ${batches.length} batches. Inventory health is 94%, with ${missions.filter(m => m.status === 'NEW').length} new MedRoute missions awaiting confirmation. Pharmacist/owner sign-off required for any action.`;
    }
    setAiHistory(prev => [{ q, a: answer }, ...prev]);
    setAiPrompt('');
  };

  return (
    <div className="space-y-5">
      <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Bot className="w-5 h-5 text-purple-600" />
            <span>AI Pharmacy Business Assistant (EN / HI / GU Voice Ready)</span>
          </h1>
          <p className="text-xs text-slate-500">
            Operational insights for sales trends, expiry risk, demand forecasting, reorder suggestions &amp; supplier comparison (Advisory only)
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenVoiceAssistant}
          className="px-4 py-2.5 rounded-2xl bg-purple-600 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
        >
          <Mic className="w-4 h-4" />
          <span>Voice Command (EN / HI / GU)</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          'Which medicines generated highest sales?',
          'Which products are approaching expiry?',
          'Which medicines should I reorder?',
          'Compare supplier performance & rates',
        ].map(prompt => (
          <button
            key={prompt}
            type="button"
            onClick={() => runAiQuery(prompt)}
            className="px-3.5 py-2 rounded-2xl bg-white border border-purple-200 text-purple-700 text-xs font-bold hover:bg-purple-50 cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      <form
        onSubmit={e => {
          e.preventDefault();
          runAiQuery(aiPrompt);
        }}
        className="flex items-center gap-2"
      >
        <input
          value={aiPrompt}
          onChange={e => setAiPrompt(e.target.value)}
          placeholder="Ask AI Pharmacy Assistant in English, Hindi, or Gujarati..."
          className="flex-1 px-4 py-3 rounded-2xl bg-white border border-purple-200 text-xs font-bold"
        />
        <button type="submit" className="px-5 py-3 rounded-2xl bg-purple-600 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer">
          <Send className="w-4 h-4" />
          <span>Ask AI</span>
        </button>
      </form>

      <div className="space-y-3">
        {aiHistory.map((item, idx) => (
          <div key={idx} className="p-4 rounded-3xl bg-white border border-purple-100 space-y-2 shadow-2xs">
            <div className="text-xs font-black text-purple-700">Q: {item.q}</div>
            <div className="p-3 rounded-2xl bg-[#FAF8FF] text-xs text-slate-700 leading-relaxed flex items-start space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{item.a}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
