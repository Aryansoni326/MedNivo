import React, { useState } from 'react';
import {
  ArrowLeft,
  X,
  Clock,
  Store,
} from 'lucide-react';
import { MobileMedicineRequest } from './MobileHistoryScreen';
import {
  reserveApprovedRequestFromConsumer,
  useMedNivoSaasDb,
} from '../../../services/mednivoSaasDb';

interface MobileRequestScreenProps {
  locationText: string;
  requests?: MobileMedicineRequest[];
  initialMedicineName?: string;
  onClearInitialMedicine?: () => void;
  onRemoveRequest?: (id: string) => void;
  onBack?: () => void;
  onChangeLocation: () => void;
  onOpenCamera: () => void;
  onOpenVoiceSearch?: () => void;
  onSendRequest: (payload: { medicines: string[]; attachmentLabel?: string }) => void;
}

export const MobileRequestScreen: React.FC<MobileRequestScreenProps> = ({
  requests = [],
  onRemoveRequest,
  onBack,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const [reservedMsg, setReservedMsg] = useState<string | null>(null);

  const approvedResponses = saasDb.customerRequests.flatMap(creq =>
    Object.values(creq.branchApprovals)
      .filter(ap => ap.status === 'APPROVED_ALL' || ap.status === 'APPROVED_PARTIAL' || ap.status === 'RESERVED')
      .map(ap => ({ request: creq, approval: ap }))
  );

  const pendingOrReplannedOrders = (saasDb.customerOrders || []).filter(
    o => o.status === 'PENDING_CONFIRMATION' || o.status === 'CANCELLED'
  );

  const unapprovedSaasRequests = saasDb.customerRequests.filter(
    creq =>
      Object.values(creq.branchApprovals).length === 0 ||
      Object.values(creq.branchApprovals).every(ap => ap.status === 'PENDING')
  );

  const totalPendingRequestsCount =
    requests.length + pendingOrReplannedOrders.length + unapprovedSaasRequests.length;

  return (
    <div className="flex-1 flex flex-col bg-white text-slate-900 overflow-y-auto">
      <div className="p-5 space-y-6">
        <div className="flex items-center space-x-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-9 h-9 rounded-2xl bg-[#FAF8FF] border border-purple-200 flex items-center justify-center text-purple-600 hover:bg-purple-50 transition shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <h1 className="text-2xl font-black text-slate-900">Your request</h1>
        </div>

        {/* Current Requested Medicines Section */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-slate-900">
              Current Requested Medicines ({totalPendingRequestsCount})
            </h2>
            {totalPendingRequestsCount > 0 && (
              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px] font-extrabold text-amber-800">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span>Awaiting Pharmacy Approval</span>
              </span>
            )}
          </div>

          {totalPendingRequestsCount === 0 ? (
            <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 text-xs font-semibold text-slate-500">
              No requested medicines awaiting pharmacy approval right now.
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingOrReplannedOrders.map(ord => (
                <div
                  key={ord.id}
                  className="p-4 rounded-3xl bg-white border border-purple-200 shadow-xs space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-slate-900">
                        {ord.items.map(it => `${it.medicineName} × ${it.quantity}`).join(', ')}
                      </div>
                      <div className="text-[11px] font-semibold text-purple-700">
                        {ord.status === 'CANCELLED'
                          ? `Rejected by ${ord.pharmacyName}`
                          : `Requested from ${ord.pharmacyName}`}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                        ord.status === 'CANCELLED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ord.status === 'CANCELLED' ? 'Unavailable' : 'Awaiting Pharmacy Confirmation'}
                    </span>
                  </div>

                  {ord.replannedMessage && (
                    <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-950">
                      {ord.replannedMessage}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{ord.orderNumber} • Draft {ord.draftNumber}</span>
                    <span className="font-black text-slate-900">₹{ord.grandTotal}</span>
                  </div>
                </div>
              ))}

              {unapprovedSaasRequests.map(creq => (
                <div
                  key={creq.id}
                  className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {creq.items.map((it, idx) => (
                        <span
                          key={`${creq.id}_${idx}`}
                          className="px-2.5 py-1 rounded-full bg-purple-600 text-white text-[11px] font-extrabold"
                        >
                          {it.brandName} × {it.requestedQty}
                        </span>
                      ))}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black shrink-0">
                      Not Approved Yet
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                    <span className="inline-flex items-center space-x-1 text-purple-700">
                      <Store className="w-3 h-3" />
                      <span>
                        Sent to {Object.values(creq.branchApprovals).length} pharmacy(s)
                      </span>
                    </span>
                    <span className="inline-flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(creq.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                    </span>
                  </div>
                </div>
              ))}

              {requests.map(req => (
                <div
                  key={req.id}
                  className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {req.medicines.map((m, idx) => (
                        <span
                          key={`${req.id}_${idx}`}
                          className="px-2.5 py-1 rounded-full bg-purple-600 text-white text-[11px] font-extrabold"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                    {onRemoveRequest && (
                      <button
                        type="button"
                        onClick={() => onRemoveRequest(req.id)}
                        aria-label="Remove request"
                        className="p-1 text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {req.attachmentLabel && (
                    <div className="text-[11px] font-bold text-purple-700 truncate">
                      Photo: {req.attachmentLabel}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 pt-0.5">
                    <span className="inline-flex items-center space-x-1 text-emerald-700">
                      <Store className="w-3 h-3" />
                      <span>{req.matchedStoresCount} nearby stores notified</span>
                    </span>
                    <span className="inline-flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{req.createdAt}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Pharmacy HITL Approvals & 1-Tap Batch Reserve */}
        {approvedResponses.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-sm font-black text-slate-900">
              Pharmacy Responses &amp; Live Availability ({approvedResponses.length})
            </h2>
            {reservedMsg && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-700">
                {reservedMsg}
              </div>
            )}
            <div className="space-y-2">
              {approvedResponses.map(({ request: creq, approval }) => (
                <div
                  key={`${creq.id}_${approval.branchId}`}
                  className="p-3.5 rounded-2xl bg-white border border-purple-200 space-y-2 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-slate-900">{approval.pharmacyName}</div>
                      <div className="text-[10px] text-slate-500">
                        {approval.locality} • Verified by {approval.approvedByStaff || 'Pharmacist'}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      approval.status === 'RESERVED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : approval.status === 'APPROVED_ALL'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}>
                      {approval.status === 'RESERVED'
                        ? 'Reserved (60m Hold)'
                        : approval.status === 'APPROVED_ALL'
                          ? 'All Items Available'
                          : 'Partial Available'}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px]">
                    {approval.items
                      .filter(it => it.approvedQty > 0)
                      .map(it => (
                        <div key={it.productId} className="flex justify-between text-slate-700">
                          <span>
                            {it.brandName} × {it.approvedQty}{' '}
                            <span className="font-mono text-[10px] text-slate-400">
                              (Batch {it.batchNumber})
                            </span>
                          </span>
                          <strong>₹{it.unitPrice * it.approvedQty}</strong>
                        </div>
                      ))}
                  </div>

                  {approval.status === 'RESERVED' ? (
                    <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-mono font-bold text-emerald-800">
                      Reserved! QR: {approval.qrToken} • Draft Bill ready at pharmacy counter
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const draft = reserveApprovedRequestFromConsumer(creq.id, approval.branchId);
                        if (draft) {
                          setReservedMsg(
                            `Reserved at ${approval.pharmacyName}! QR ${draft.qrToken} • Draft ${draft.draftNumber} sent to counter.`
                          );
                        }
                      }}
                      className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Reserve Stock (₹{approval.totalQuoted}) →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Pharmacy HITL Approvals & 1-Tap Batch Reserve */}
        {approvedResponses.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-sm font-black text-slate-900">
              Pharmacy Responses &amp; Live Availability ({approvedResponses.length})
            </h2>
            {reservedMsg && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-700">
                {reservedMsg}
              </div>
            )}
            <div className="space-y-2">
              {approvedResponses.map(({ request: creq, approval }) => (
                <div
                  key={`${creq.id}_${approval.branchId}`}
                  className="p-3.5 rounded-2xl bg-white border border-purple-200 space-y-2 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-slate-900">{approval.pharmacyName}</div>
                      <div className="text-[10px] text-slate-500">
                        {approval.locality} • Verified by {approval.approvedByStaff || 'Pharmacist'}
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      approval.status === 'RESERVED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : approval.status === 'APPROVED_ALL'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}>
                      {approval.status === 'RESERVED'
                        ? 'Reserved (60m Hold)'
                        : approval.status === 'APPROVED_ALL'
                          ? 'All Items Available'
                          : 'Partial Available'}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px]">
                    {approval.items
                      .filter(it => it.approvedQty > 0)
                      .map(it => (
                        <div key={it.productId} className="flex justify-between text-slate-700">
                          <span>
                            {it.brandName} × {it.approvedQty}{' '}
                            <span className="font-mono text-[10px] text-slate-400">
                              (Batch {it.batchNumber})
                            </span>
                          </span>
                          <strong>₹{it.unitPrice * it.approvedQty}</strong>
                        </div>
                      ))}
                  </div>

                  {approval.status === 'RESERVED' ? (
                    <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-mono font-bold text-emerald-800">
                      Reserved! QR: {approval.qrToken} • Draft Bill ready at pharmacy counter
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const draft = reserveApprovedRequestFromConsumer(creq.id, approval.branchId);
                        if (draft) {
                          setReservedMsg(
                            `Reserved at ${approval.pharmacyName}! QR ${draft.qrToken} • Draft ${draft.draftNumber} sent to counter.`
                          );
                        }
                      }}
                      className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Reserve Stock (₹{approval.totalQuoted}) →
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
