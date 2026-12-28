import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Search,
  List,
  ChevronRight,
  Camera,
  Image as ImageIcon,
  MapPin,
  Send,
  X,
  CheckCircle2,
  Clock,
  Store,
  Mic,
} from 'lucide-react';
import { MobileMedicineRequest } from './MobileHistoryScreen';
import {
  getAllConsumerStockedProducts,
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

const COMMON_MEDICINES = ['Dolo 650', 'Pan D', 'Azithromycin 500mg'];

export const MobileRequestScreen: React.FC<MobileRequestScreenProps> = ({
  locationText,
  requests = [],
  initialMedicineName,
  onClearInitialMedicine,
  onRemoveRequest,
  onBack,
  onChangeLocation,
  onOpenCamera,
  onOpenVoiceSearch,
  onSendRequest,
}) => {
  const [medInput, setMedInput] = useState('');
  const [selectedMeds, setSelectedMeds] = useState<string[]>([]);
  const [showMedList, setShowMedList] = useState(false);
  const [attachmentLabel, setAttachmentLabel] = useState<string | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const livePickList = getAllConsumerStockedProducts(saasDb, locationText);

  useEffect(() => {
    const clean = initialMedicineName?.trim();
    if (!clean) return;
    setSelectedMeds(prev => (prev.includes(clean) ? prev : [...prev, clean]));
    onClearInitialMedicine?.();
  }, [initialMedicineName]);

  const addMedicine = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    if (!selectedMeds.includes(clean)) {
      setSelectedMeds(prev => [...prev, clean]);
    }
    setMedInput('');
  };

  const removeMedicine = (name: string) => {
    setSelectedMeds(prev => prev.filter(m => m !== name));
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachmentLabel(file.name);
    }
  };

  const canSend = selectedMeds.length > 0 || medInput.trim().length > 0 || Boolean(attachmentLabel);

  const handleSubmit = () => {
    const finalMeds = [...selectedMeds];
    if (medInput.trim() && !finalMeds.includes(medInput.trim())) {
      finalMeds.push(medInput.trim());
    }
    if (finalMeds.length === 0 && !attachmentLabel) return;
    onSendRequest({ medicines: finalMeds, attachmentLabel });
    setSelectedMeds([]);
    setMedInput('');
    setAttachmentLabel(undefined);
  };

  return (
    <div className="flex-1 flex flex-col justify-between bg-white text-slate-900 overflow-y-auto">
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
            <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 text-xs font-semibold text-slate-500">
              No active medicine requests yet. Add a medicine below and send to nearby stores.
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

        {/* Medicines Input Section matching Ref #12 */}
        <div className="space-y-3">
          <h2 className="text-base font-black text-slate-900">Medicines</h2>

          <div className="flex items-center bg-[#FAF8FF] border border-purple-200 focus-within:border-purple-500 rounded-2xl px-4 py-3 gap-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={medInput}
              onChange={e => setMedInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMedicine(medInput);
                }
              }}
              placeholder="Type or speak a medicine name"
              className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {onOpenVoiceSearch && (
              <button
                type="button"
                onClick={onOpenVoiceSearch}
                aria-label="Speak Medicine Name"
                title="Search medicine using Voice Search"
                className="p-1.5 rounded-xl bg-purple-100/80 hover:bg-purple-200 text-purple-700 shrink-0 cursor-pointer transition"
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
            {medInput.trim() && (
              <button
                type="button"
                onClick={() => addMedicine(medInput)}
                className="px-2.5 py-1 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold shrink-0"
              >
                + Add
              </button>
            )}
          </div>

          {selectedMeds.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedMeds.map(med => (
                <span
                  key={med}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-purple-600 text-white text-xs font-extrabold shadow-xs"
                >
                  <span>{med}</span>
                  <button
                    type="button"
                    onClick={() => removeMedicine(med)}
                    aria-label={`Remove ${med}`}
                    className="hover:opacity-80"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Pick from the medicine list */}
          <div>
            <button
              type="button"
              onClick={() => setShowMedList(v => !v)}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white border border-purple-200 text-xs font-extrabold text-purple-700 hover:bg-purple-50 transition"
            >
              <List className="w-4 h-4" />
              <span>Pick from the medicine list</span>
              <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showMedList ? 'rotate-90' : ''}`} />
            </button>

            {showMedList && (
              <div className="mt-2 p-2.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 max-h-40 overflow-y-auto space-y-1">
                {livePickList.length === 0 ? (
                  <div className="px-3 py-2 text-xs text-slate-500 font-semibold">
                    No stocked medicines from nearby pharmacies yet. Type any medicine name above.
                  </div>
                ) : (
                  livePickList.slice(0, 15).map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addMedicine(item.name)}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-white text-xs font-bold text-slate-800 flex items-center justify-between"
                    >
                      <span className="truncate">{item.name}</span>
                      <span className="text-purple-600 text-[10px] font-extrabold shrink-0 ml-2">
                        + Add
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* COMMON MEDICINES */}
          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              COMMON MEDICINES
            </div>
            <div className="flex flex-wrap gap-2">
              {COMMON_MEDICINES.map(name => (
                <button
                  key={name}
                  type="button"
                  onClick={() => addMedicine(name)}
                  className="px-3.5 py-1.5 rounded-full bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 text-xs font-bold text-slate-700 transition"
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Add a photo Section matching Ref #12 */}
        <div className="space-y-2.5 pt-2">
          <div>
            <h2 className="text-base font-black text-slate-900">Add a photo</h2>
            <p className="text-xs text-slate-500">Prescription or the medicine strip</p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFilePicked}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenCamera}
              className="p-4 rounded-2xl bg-white border border-purple-100 hover:border-purple-400 flex flex-col items-center justify-center space-y-2 transition shadow-2xs cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <span className="text-xs font-extrabold text-slate-800">Camera</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-4 rounded-2xl bg-white border border-purple-100 hover:border-purple-400 flex flex-col items-center justify-center space-y-2 transition shadow-2xs cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </div>
              <span className="text-xs font-extrabold text-slate-800">Gallery</span>
            </button>
          </div>

          {attachmentLabel && (
            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs font-bold text-emerald-700">
              <span className="flex items-center space-x-2 truncate">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">Attached: {attachmentLabel}</span>
              </span>
              <button
                type="button"
                onClick={() => setAttachmentLabel(undefined)}
                className="text-emerald-800 ml-2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Live Requested & Auto-Replanned Pharmacy Orders */}
        {pendingOrReplannedOrders.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-sm font-black text-slate-900">
              Requested Orders ({pendingOrReplannedOrders.length})
            </h2>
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

      {/* Bottom Sticky Broadcast CTA matching Ref #12 */}
      <div className="p-4 border-t border-purple-100 bg-white space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center space-x-1.5 text-slate-600 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-purple-600 shrink-0" />
            <span className="truncate">
              To stores near <strong className="text-slate-900">{locationText.split(',')[0]}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={onChangeLocation}
            className="text-xs font-extrabold text-purple-600 hover:underline shrink-0 ml-2"
          >
            Change
          </button>
        </div>

        <button
          type="button"
          disabled={!canSend}
          onClick={handleSubmit}
          className={`w-full py-3.5 rounded-2xl font-extrabold text-sm flex items-center justify-center space-x-2 transition ${
            canSend
              ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-500/25 cursor-pointer'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Send to nearby stores</span>
        </button>
      </div>
    </div>
  );
};
