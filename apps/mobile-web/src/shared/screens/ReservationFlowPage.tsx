import React, { useState, useEffect } from 'react';
import type {
  SmartReservation,
  ReservationStatus,
  SupportedLanguage,
} from '@mednivo/types';
import { MEDICINE_CATALOGUE, SEEDED_PHARMACIES, SEEDED_BRANCHES } from '@mednivo/types';
import { ReservationService } from '../../../../../apps/api/src/reservation.service';
import { RequestSentAnimation } from '../../components/reservation/RequestSentAnimation';
import { ReservationTimeline } from '../../components/reservation/ReservationTimeline';
import { CountdownRing } from '../../components/reservation/CountdownRing';
import { QrScreen } from '../../components/reservation/QrScreen';
import { colors, radii, shadows } from '../../../../../design-system/tokens';
import { ArrowLeft } from 'lucide-react';
import {
  placeCustomerOrderInSaasDb,
  useMedNivoSaasDb,
} from '../../services/mednivoSaasDb';

interface ReservationFlowPageProps {
  initialMedicineId?: string;
  initialBranchId?: string;
  initialState?: ReservationStatus;
  currentLanguage?: SupportedLanguage;
  onNavigateHome?: () => void;
  onNavigatePharmacies?: () => void;
  onNavigateSearch?: () => void;
}

export const ReservationFlowPage: React.FC<ReservationFlowPageProps> = ({
  initialMedicineId = 'med_001',
  initialBranchId = 'branch_01',
  initialState,
  currentLanguage = 'en',
  onNavigateHome,
  onNavigatePharmacies,
  onNavigateSearch,
}) => {
  // Initialize state machine service
  const [service] = useState(() => new ReservationService());

  const medicine = MEDICINE_CATALOGUE.find(m => m.id === initialMedicineId) || MEDICINE_CATALOGUE[0];
  const branch = SEEDED_BRANCHES.find(b => b.id === initialBranchId) || SEEDED_BRANCHES[0];
  const pharmacy = SEEDED_PHARMACIES.find(p => p.id === branch.pharmacyId) || SEEDED_PHARMACIES[0];

  // State
  const [saasDb] = useMedNivoSaasDb();
  const [placedSaasOrderId, setPlacedSaasOrderId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(2);
  const [patientAlias, setPatientAlias] = useState<string>('Dev / Parent Care');
  const [activeReservation, setActiveReservation] = useState<SmartReservation | null>(null);
  const [showSentCelebration, setShowSentCelebration] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current');
  const [scannerResultModal, setScannerResultModal] = useState<{ open: boolean; message: string; success: boolean } | null>(null);

  // Initialize or load reservation
  useEffect(() => {
    // If initial state requested (e.g. for screenshot demo)
    if (initialState) {
      const draft = service.createDraft({
        userId: 'user_live_demo',
        patientAlias,
        branchId: branch.id,
        pharmacyName: pharmacy.tradeName,
        pharmacyAddress: branch.addressLine1,
        pharmacyPhoneMasked: branch.contactPhoneMasked,
        items: [{
          productId: medicine.id,
          medicineName: medicine.brandName,
          genericComposition: medicine.genericComposition,
          strength: medicine.strength,
          dosageForm: medicine.dosageForm,
          packSize: medicine.packSize,
          quantity,
          unitPriceInr: medicine.discountedPrice || medicine.mrp,
          mrpInr: medicine.mrp,
        }],
      });

      if (initialState === 'DRAFT') {
        setActiveReservation(draft);
      } else if (initialState === 'REQUESTED') {
        const submitted = service.submitReservation(draft.id);
        setActiveReservation({ ...submitted });
      } else if (initialState === 'CONFIRMED' || initialState === 'READY_FOR_PICKUP') {
        service.submitReservation(draft.id);
        const accepted = service.pharmacyAcceptReservation(draft.id);
        if (initialState === 'READY_FOR_PICKUP') {
          const ready = service.pharmacyMarkReady(accepted.id);
          setActiveReservation({ ...ready });
        } else {
          setActiveReservation({ ...accepted });
        }
      } else if (initialState === 'REJECTED') {
        service.submitReservation(draft.id);
        const rejected = service.pharmacyRejectReservation(draft.id, 'Stock exhausted by in-store sales');
        setActiveReservation({ ...rejected });
      } else if (initialState === 'EXPIRED') {
        service.submitReservation(draft.id);
        service.pharmacyAcceptReservation(draft.id);
        const expired = service.sweepExpiredHolds(new Date(Date.now() + 70 * 60 * 1000))[0];
        if (expired) setActiveReservation({ ...expired });
      } else if (initialState === 'DISPENSED') {
        service.submitReservation(draft.id);
        const accepted = service.pharmacyAcceptReservation(draft.id);
        service.pharmacyMarkReady(accepted.id);
        const scan = service.verifyAndRedeemQrToken(accepted.qrToken!.tokenPayload, branch.id);
        if (scan.reservation) setActiveReservation({ ...scan.reservation });
      }
    }
  }, [initialState, branch.id, medicine.id, pharmacy.tradeName, service, quantity, patientAlias, branch.addressLine1, branch.contactPhoneMasked, medicine.brandName, medicine.genericComposition, medicine.strength, medicine.dosageForm, medicine.packSize, medicine.discountedPrice, medicine.mrp]);

  // Subscribe to live push updates
  useEffect(() => {
    const unsubscribe = service.subscribe((res) => {
      if (activeReservation && activeReservation.id === res.id) {
        setActiveReservation({ ...res });
      }
    });
    return unsubscribe;
  }, [service, activeReservation]);

  const handleCreateAndSubmit = () => {
    const draft = service.createDraft({
      userId: 'user_live_demo',
      patientAlias,
      branchId: branch.id,
      pharmacyName: pharmacy.tradeName,
      pharmacyAddress: branch.addressLine1,
      pharmacyPhoneMasked: branch.contactPhoneMasked,
      items: [{
        productId: medicine.id,
        medicineName: medicine.brandName,
        genericComposition: medicine.genericComposition,
        strength: medicine.strength,
        dosageForm: medicine.dosageForm,
        packSize: medicine.packSize,
        quantity,
        unitPriceInr: medicine.discountedPrice || medicine.mrp,
        mrpInr: medicine.mrp,
      }],
    });

    const submitted = service.submitReservation(draft.id);
    const unitPrice = medicine.discountedPrice || medicine.mrp;
    const saasOrd = placeCustomerOrderInSaasDb({
      branchId: branch.id,
      customerName: patientAlias || 'MedNivo Patient',
      deliveryAddressText: `Counter Pickup - ${pharmacy.tradeName}`,
      sourceSurface: 'MOBILE_APP',
      fulfilmentType: 'PICKUP',
      paymentMode: 'UPI',
      deliveryFee: 0,
      items: [
        {
          productId: medicine.id,
          medicineName: medicine.brandName,
          genericComposition: medicine.genericComposition,
          strength: medicine.strength,
          rxRequired: medicine.rxRequired,
          quantity,
          unitPrice,
          mrp: medicine.mrp,
        },
      ],
    });
    setPlacedSaasOrderId(saasOrd.id);
    setActiveReservation(submitted);
    setShowSentCelebration(true);
  };

  const handlePharmacyAccept = () => {
    if (!activeReservation) return;
    const res = service.pharmacyAcceptReservation(activeReservation.id);
    setActiveReservation({ ...res });
  };

  const handlePharmacyPartial = () => {
    if (!activeReservation) return;
    const res = service.pharmacyAcceptReservation(activeReservation.id, { [medicine.id]: 1 });
    setActiveReservation({ ...res });
  };

  const handlePatientConfirmPartial = () => {
    if (!activeReservation) return;
    const res = service.patientConfirmPartial(activeReservation.id);
    setActiveReservation({ ...res });
  };

  const handlePharmacyReject = () => {
    if (!activeReservation) return;
    const res = service.pharmacyRejectReservation(activeReservation.id, 'Stock exhausted before allocation');
    setActiveReservation({ ...res });
  };

  const handleCancel = () => {
    if (!activeReservation) return;
    const res = service.cancelReservation(activeReservation.id, 'Cancelled by patient');
    setActiveReservation({ ...res });
  };

  const handleExtend = () => {
    if (!activeReservation) return;
    try {
      const res = service.requestExtension(activeReservation.id, 30);
      setActiveReservation({ ...res });
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleSimulateExpiry = () => {
    if (!activeReservation) return;
    service.sweepExpiredHolds(new Date(Date.now() + 70 * 60 * 1000));
    const updated = service.getReservation(activeReservation.id);
    if (updated) setActiveReservation({ ...updated });
  };

  const handleScanAtCounter = () => {
    if (!activeReservation || !activeReservation.qrToken) return;
    const result = service.verifyAndRedeemQrToken(activeReservation.qrToken.tokenPayload, activeReservation.branchId);
    setScannerResultModal({
      open: true,
      success: result.success,
      message: result.message,
    });
    if (result.reservation) {
      setActiveReservation({ ...result.reservation });
    }
  };

  const handleScanReplayAttack = () => {
    if (!activeReservation || !activeReservation.qrToken) return;
    // Attempt re-scan with same token
    const result = service.verifyAndRedeemQrToken(activeReservation.qrToken.tokenPayload, activeReservation.branchId);
    setScannerResultModal({
      open: true,
      success: result.success,
      message: result.message,
    });
  };

  const userReservations = service.getUserReservations('user_live_demo');

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] dark:bg-[#07060B] text-slate-900 dark:text-white flex flex-col">
      {/* Clean Mobile Header */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#0D0B14]/95 backdrop-blur-md border-b border-purple-100 dark:border-[#27203D] px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5 min-w-0">
            <button
              type="button"
              onClick={onNavigatePharmacies || onNavigateHome}
              aria-label="Go back"
              className="w-9 h-9 rounded-2xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center hover:bg-purple-100 transition shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm font-black text-slate-900 dark:text-white truncate">
                Smart Reserve™
              </h1>
              <p className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold truncate">
                Zero Fake Stock • Single-Use QR Hold
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Switchers */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('current')}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold border transition ${
              activeTab === 'current'
                ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 border-purple-600 shadow-xs'
                : 'bg-white dark:bg-[#120F1D] text-slate-600 dark:text-slate-300 border-purple-100 dark:border-[#27203D]'
            }`}
          >
            Active Request
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-2 px-3 rounded-xl text-xs font-extrabold border transition ${
              activeTab === 'history'
                ? 'bg-purple-600 dark:bg-purple-500 text-white dark:text-slate-950 border-purple-600 shadow-xs'
                : 'bg-white dark:bg-[#120F1D] text-slate-600 dark:text-slate-300 border-purple-100 dark:border-[#27203D]'
            }`}
          >
            History ({userReservations.length})
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 p-4 space-y-4">
        <div className="w-full space-y-4">
          {/* TAB 1: CURRENT ACTIVE RESERVATION FLOW */}
          {activeTab === 'current' && (
            <>
              {/* STAGE A: CELEBRATION DISPATCH ANIMATION */}
              {showSentCelebration && activeReservation ? (
                <RequestSentAnimation
                  reservationCode={activeReservation.reservationCode}
                  pharmacyName={activeReservation.pharmacyName}
                  onProceed={() => setShowSentCelebration(false)}
                />
              ) : !activeReservation ? (
                /* STAGE B: CREATE & REVIEW RESERVATION FORM */
                <div className="bg-white dark:bg-[#120F1D] rounded-3xl p-4 border border-purple-200 dark:border-[#2E254B] shadow-sm space-y-4">
                  <div className="space-y-2">
                    <span className="inline-block bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 px-2.5 py-1 rounded-lg text-[10px] font-extrabold">
                      STEP 1 OF 2 · REVIEW &amp; SUBMIT
                    </span>
                    <h2 className="text-lg font-black text-slate-900 dark:text-white leading-snug">
                      Review Medicine Reservation
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Request a 60-minute guaranteed hold before you start travelling.
                    </p>

                    <div className="p-3 rounded-2xl bg-purple-50/70 dark:bg-[#1A1528] border border-purple-100 dark:border-[#27203D] flex items-center justify-between gap-2">
                      <div>
                        <span className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                          Target Store
                        </span>
                        <strong className="text-xs font-extrabold text-purple-700 dark:text-purple-300">
                          {pharmacy.tradeName}
                        </strong>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 text-right">
                        {branch.locality}, {branch.city}
                      </span>
                    </div>
                  </div>

                  {/* Selected Medicine Line Item */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: '#F8FAFC',
                      padding: '16px',
                      borderRadius: radii.xl,
                      border: '1px solid #E2E8F0',
                      marginBottom: '20px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: colors.light.textPrimary }}>
                        {medicine.brandName}
                      </div>
                      <div style={{ fontSize: '12px', color: colors.light.textSecondary, marginTop: '2px' }}>
                        {medicine.genericComposition} · {medicine.strength} · {medicine.packSize}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '6px', fontSize: '11px', fontWeight: 700 }}>
                        <span style={{ color: '#0369A1', backgroundColor: '#E0F2FE', padding: '2px 6px', borderRadius: '4px' }}>
                          Formulation: {medicine.dosageForm}
                        </span>
                        {medicine.rxRequired && (
                          <span style={{ color: '#B45309', backgroundColor: '#FEF3C7', padding: '2px 6px', borderRadius: '4px' }}>
                            Rx Prescription Required at Counter
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quantity Picker */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ textAlign: 'right', marginRight: '6px' }}>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: colors.brand.primary }}>
                          ₹{((medicine.discountedPrice || medicine.mrp) * quantity).toFixed(2)}
                        </div>
                        <div style={{ fontSize: '10.5px', color: colors.light.textMuted }}>
                          ₹{(medicine.discountedPrice || medicine.mrp).toFixed(2)} / pack
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #CBD5E1', borderRadius: '8px', overflow: 'hidden' }}>
                        <button
                          type="button"
                          onClick={() => setQuantity(q => Math.max(1, q - 1))}
                          style={{ padding: '6px 12px', background: '#F1F5F9', border: 'none', cursor: 'pointer', fontWeight: 800 }}
                        >
                          −
                        </button>
                        <span style={{ padding: '6px 12px', fontWeight: 800, fontSize: '14px', minWidth: '20px', textAlign: 'center' }}>
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(q => Math.min(5, q + 1))}
                          style={{ padding: '6px 12px', background: '#F1F5F9', border: 'none', cursor: 'pointer', fontWeight: 800 }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Patient Alias & DPDP Minimization */}
                  <div style={{ marginBottom: '22px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: colors.light.textPrimary, marginBottom: '6px' }}>
                      Patient Alias (Visible on Counter Pickup Slip)
                    </label>
                    <input
                      type="text"
                      value={patientAlias}
                      onChange={(e) => setPatientAlias(e.target.value)}
                      placeholder="e.g. Parent Care, Dev"
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        borderRadius: radii.md,
                        border: '1.5px solid #CBD5E1',
                        fontSize: '14px',
                        boxSizing: 'border-box',
                      }}
                    />
                    <div style={{ fontSize: '11px', color: '#059669', fontWeight: 600, marginTop: '5px' }}>
                      🛡️ DPDP Act 2023 Compliant: Your real phone number and full name are strictly hidden from retail store terminals.
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="button"
                    onClick={handleCreateAndSubmit}
                    style={{
                      width: '100%',
                      padding: '15px',
                      borderRadius: radii.lg,
                      backgroundColor: colors.brand.primary,
                      color: '#FFFFFF',
                      border: 'none',
                      fontSize: '15px',
                      fontWeight: 900,
                      cursor: 'pointer',
                      boxShadow: '0 4px 16px rgba(15, 76, 92, 0.3)',
                    }}
                  >
                    Submit Smart Reserve Request ➔
                  </button>
                </div>
              ) : (
                /* STAGE C: ACTIVE STATUS & QR WORKFLOW */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {(() => {
                    const liveOrd = placedSaasOrderId
                      ? (saasDb.customerOrders || []).find(o => o.id === placedSaasOrderId)
                      : undefined;
                    if (!liveOrd) return null;
                    return (
                      <div className="p-4 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                            4-Digit Store Pickup OTP • Draft {liveOrd.draftNumber}
                          </div>
                          <div className="text-xs text-slate-300 mt-0.5">
                            {liveOrd.otpVerified
                              ? `Completed • Final Invoice ${liveOrd.finalInvoiceNumber}`
                              : liveOrd.status === 'CONFIRMED_RESERVED'
                                ? 'Confirmed by Pharmacy - Ready for Pickup'
                                : 'Sent to Pharmacy POS - Pending Confirmation'}
                          </div>
                        </div>
                        <div className="text-2xl font-mono font-black tracking-widest text-white">
                          {liveOrd.otpCode}
                        </div>
                      </div>
                    );
                  })()}
                  {/* Top Status Card */}
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: radii['2xl'],
                      padding: '24px',
                      border: '1.5px solid #E2E8F0',
                      boxShadow: shadows.md,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 800, color: colors.brand.primary, textTransform: 'uppercase' }}>
                          RESERVATION {activeReservation.reservationCode}
                        </div>
                        <h2 style={{ margin: '4px 0', fontSize: '20px', fontWeight: 900, color: colors.light.textPrimary }}>
                          {activeReservation.pharmacyName}
                        </h2>
                        <div style={{ fontSize: '12px', color: colors.light.textSecondary }}>
                          {activeReservation.pharmacyAddress}
                        </div>
                      </div>

                      {/* Prominent Truth Status Pill */}
                      <span
                        style={{
                          padding: '6px 14px',
                          borderRadius: '999px',
                          fontSize: '12px',
                          fontWeight: 800,
                          backgroundColor:
                            activeReservation.status === 'CONFIRMED' || activeReservation.status === 'READY_FOR_PICKUP'
                              ? '#ECFDF5'
                              : activeReservation.status === 'REQUESTED'
                              ? '#FEF3C7'
                              : activeReservation.status === 'DISPENSED'
                              ? '#E0F2FE'
                              : '#FEE2E2',
                          color:
                            activeReservation.status === 'CONFIRMED' || activeReservation.status === 'READY_FOR_PICKUP'
                              ? '#065F46'
                              : activeReservation.status === 'REQUESTED'
                              ? '#B45309'
                              : activeReservation.status === 'DISPENSED'
                              ? '#0369A1'
                              : '#991B1B',
                          border: '1px solid currentColor',
                        }}
                      >
                        {activeReservation.status === 'REQUESTED' && '⏳ Awaiting pharmacy confirmation'}
                        {activeReservation.status === 'CONFIRMED' && '🔒 Stock Held (60m Lock)'}
                        {activeReservation.status === 'PARTIALLY_ACCEPTED' && '⚠️ Partial Stock Offered'}
                        {activeReservation.status === 'READY_FOR_PICKUP' && '📦 Packed & Ready for Pickup'}
                        {activeReservation.status === 'DISPENSED' && '✓ Dispensed & Completed'}
                        {activeReservation.status === 'CANCELLED' && '✕ Cancelled (Stock Released)'}
                        {activeReservation.status === 'REJECTED' && '✕ Declined by Pharmacy'}
                        {activeReservation.status === 'EXPIRED' && '⏰ Hold Window Expired'}
                      </span>
                    </div>

                    <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: colors.light.textSecondary }}>
                      {activeReservation.statusMessage}
                    </p>

                    {/* Countdown Ring (if hold active) */}
                    {activeReservation.holdExpiresAt &&
                      (activeReservation.status === 'CONFIRMED' || activeReservation.status === 'READY_FOR_PICKUP') && (
                        <CountdownRing
                          expiresAtIso={activeReservation.holdExpiresAt}
                          onExpire={handleSimulateExpiry}
                          onExtend={handleExtend}
                          canExtend={activeReservation.extensionCount < 1}
                        />
                      )}

                    {/* Partial Acceptance Review Banner */}
                    {activeReservation.status === 'PARTIALLY_ACCEPTED' && (
                      <div
                        style={{
                          backgroundColor: '#FFFBEB',
                          border: '1.5px solid #FDE68A',
                          borderRadius: '12px',
                          padding: '14px 16px',
                          margin: '14px 0',
                        }}
                      >
                        <h4 style={{ margin: '0 0 6px 0', fontSize: '14px', fontWeight: 800, color: '#92400E' }}>
                          Partial Stock Available ({activeReservation.items[0].acceptedQuantity} of {activeReservation.items[0].requestedQuantity} packs)
                        </h4>
                        <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: '#B45309' }}>
                          The pharmacy only has {activeReservation.items[0].acceptedQuantity} packs remaining on shelf. Would you like to reserve this partial quantity?
                        </p>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            onClick={handlePatientConfirmPartial}
                            style={{
                              padding: '8px 14px',
                              borderRadius: '8px',
                              backgroundColor: colors.brand.primary,
                              color: '#FFFFFF',
                              border: 'none',
                              fontSize: '12px',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            Accept {activeReservation.items[0].acceptedQuantity} Packs ➔
                          </button>
                          <button
                            type="button"
                            onClick={handleCancel}
                            style={{
                              padding: '8px 14px',
                              borderRadius: '8px',
                              backgroundColor: '#FFFFFF',
                              color: '#991B1B',
                              border: '1px solid #FCA5A5',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Decline & Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Animated Timeline */}
                    <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #F1F5F9' }}>
                      <ReservationTimeline
                        status={activeReservation.status}
                        createdAt={activeReservation.createdAt}
                        confirmedAt={activeReservation.confirmedAt}
                        holdExpiresAt={activeReservation.holdExpiresAt}
                        dispensedAt={activeReservation.status === 'DISPENSED' ? activeReservation.confirmedAt : null}
                        rejectionReason={activeReservation.rejectionReason}
                      />
                    </div>
                  </div>

                  {/* QR SCREEN COMPONENT (Visible when Confirmed / Ready) */}
                  {activeReservation.qrToken &&
                    (activeReservation.status === 'CONFIRMED' || activeReservation.status === 'READY_FOR_PICKUP') && (
                      <QrScreen
                        reservation={activeReservation}
                        onSimulateScanner={handleScanAtCounter}
                      />
                    )}

                  {/* EMPATHETIC NEXT-STEP CARD IF REJECTED OR EXPIRED */}
                  {(activeReservation.status === 'REJECTED' || activeReservation.status === 'EXPIRED') && (
                    <div
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: radii.xl,
                        padding: '24px',
                        border: '1.5px solid #E2E8F0',
                        boxShadow: shadows.md,
                        textAlign: 'center',
                      }}
                    >
                      <div style={{ fontSize: '36px', marginBottom: '8px' }}>🤝</div>
                      <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: 800, color: colors.light.textPrimary }}>
                        We're Here to Help You Find Your Medicine
                      </h3>
                      <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: colors.light.textSecondary }}>
                        Don't worry-there are other licensed medical stores in this neighborhood with verified stock.
                      </p>

                      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                        <button
                          type="button"
                          onClick={onNavigatePharmacies}
                          style={{
                            padding: '10px 18px',
                            borderRadius: '10px',
                            backgroundColor: colors.brand.primary,
                            color: '#FFFFFF',
                            border: 'none',
                            fontSize: '13px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Find at Another Nearby Pharmacy ➔
                        </button>
                        <button
                          type="button"
                          onClick={() => alert('Demand intelligence alert registered! Nearby distributors notified.')}
                          style={{
                            padding: '10px 16px',
                            borderRadius: '10px',
                            backgroundColor: '#F8FAFC',
                            color: colors.brand.primary,
                            border: '1px solid #CBD5E1',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          Notify Me When Restocked
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TESTING SIMULATION ACTION BAR */}
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: radii.lg,
                      padding: '16px',
                      border: '1px dashed #CBD5E1',
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 800, color: '#64748B', marginBottom: '8px', textTransform: 'uppercase' }}>
                      🧪 State Machine Simulator Controls (For Testing & Demo)
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {activeReservation.status === 'REQUESTED' && (
                        <>
                          <button
                            type="button"
                            onClick={handlePharmacyAccept}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              backgroundColor: '#059669',
                              color: '#FFFFFF',
                              border: 'none',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ✓ Simulate Pharmacy Accept (Full Hold)
                          </button>
                          <button
                            type="button"
                            onClick={handlePharmacyPartial}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              backgroundColor: '#D97706',
                              color: '#FFFFFF',
                              border: 'none',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ⚠️ Simulate Partial Stock Offer (1 Pack)
                          </button>
                          <button
                            type="button"
                            onClick={handlePharmacyReject}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              backgroundColor: '#DC2626',
                              color: '#FFFFFF',
                              border: 'none',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ✕ Simulate Pharmacy Decline (OOS)
                          </button>
                        </>
                      )}

                      {(activeReservation.status === 'CONFIRMED' || activeReservation.status === 'READY_FOR_PICKUP') && (
                        <>
                          <button
                            type="button"
                            onClick={handleScanAtCounter}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              backgroundColor: '#059669',
                              color: '#FFFFFF',
                              border: 'none',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            📷 Scan QR & Dispense at Counter
                          </button>
                          <button
                            type="button"
                            onClick={handleScanReplayAttack}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              backgroundColor: '#9333EA',
                              color: '#FFFFFF',
                              border: 'none',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            🛡️ Test Replay Attack Attempt
                          </button>
                          <button
                            type="button"
                            onClick={handleSimulateExpiry}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              backgroundColor: '#EA580C',
                              color: '#FFFFFF',
                              border: 'none',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            ⏰ Trigger Hold Expiry Timeout
                          </button>
                          <button
                            type="button"
                            onClick={handleCancel}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              backgroundColor: '#F1F5F9',
                              color: '#DC2626',
                              border: '1px solid #CBD5E1',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Cancel Reservation
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => setActiveReservation(null)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          backgroundColor: '#F8FAFC',
                          color: '#64748B',
                          border: '1px solid #E2E8F0',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Start New Reservation
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: RESERVATION HISTORY LIST */}
          {activeTab === 'history' && (
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: radii['2xl'], padding: '24px', border: '1.5px solid #E2E8F0' }}>
              <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: 800, color: colors.light.textPrimary }}>
                Your Reservation History
              </h3>
              {userReservations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
                  No reservations placed yet.
                </div>
              ) : (
                userReservations.map(res => (
                  <div
                    key={res.id}
                    onClick={() => {
                      setActiveReservation(res);
                      setActiveTab('current');
                    }}
                    style={{
                      padding: '16px',
                      borderRadius: radii.lg,
                      border: '1px solid #E2E8F0',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong style={{ fontSize: '14px', color: colors.brand.primary }}>{res.reservationCode}</strong>
                        <span style={{ fontSize: '11px', color: '#64748B' }}>{new Date(res.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: colors.light.textPrimary, marginTop: '2px' }}>
                        {res.pharmacyName}
                      </div>
                      <div style={{ fontSize: '12px', color: colors.light.textSecondary }}>
                        {res.items[0]?.medicineName} ({res.items[0]?.requestedQuantity} packs) · ₹{res.totalPriceInr.toFixed(2)}
                      </div>
                    </div>

                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 800,
                        backgroundColor: res.status === 'DISPENSED' ? '#E0F2FE' : res.status === 'CONFIRMED' ? '#ECFDF5' : '#F1F5F9',
                        color: res.status === 'DISPENSED' ? '#0369A1' : res.status === 'CONFIRMED' ? '#065F46' : '#64748B',
                      }}
                    >
                      {res.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mock Scanner Dialog for testing */}
      {scannerResultModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setScannerResultModal(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: radii.xl,
              padding: '24px',
              maxWidth: '460px',
              width: '100%',
              boxShadow: shadows.xl,
              border: scannerResultModal.success ? '2px solid #10B981' : '2px solid #EF4444',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <span style={{ fontSize: '24px' }}>{scannerResultModal.success ? '✅' : '🚨'}</span>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: scannerResultModal.success ? '#065F46' : '#991B1B' }}>
                {scannerResultModal.success ? 'Dispensation Verified & Completed' : 'Counter Security Alert'}
              </h3>
            </div>
            <p style={{ margin: '0 0 18px 0', fontSize: '13.5px', color: colors.light.textPrimary, lineHeight: '1.5' }}>
              {scannerResultModal.message}
            </p>
            <button
              type="button"
              onClick={() => setScannerResultModal(null)}
              style={{
                width: '100%',
                padding: '11px',
                borderRadius: '8px',
                backgroundColor: colors.brand.primary,
                color: '#FFFFFF',
                border: 'none',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
