import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Clock,
  AlertTriangle,
  Headphones,
  XCircle,
  CheckCircle2,
  MapPin,
  ChevronRight,
  ArrowLeft,
  FileText,
  ShieldCheck,
  RefreshCw,
  Send,
  Package,
  Truck,
  Calendar,
  CreditCard,
  Download,
} from 'lucide-react';
import {
  mednivoApi,
  RegisteredPharmacyRecord,
} from '../../../api-client/mednivoApi';
import { syncApprovedPharmaciesIntoSaasDb } from '../../../services/mednivoSaasDb';

export type StaffSectionTab =
  | 'REGISTERED'
  | 'PENDING'
  | 'REJECTED'
  | 'CUSTOMER_ISSUES'
  | 'PHARMACY_ISSUES';

interface SuperStaffPharmacyOpsProps {
  staffName: string;
  customerIssuesCount: number;
  pharmacyIssuesCount: number;
  activeTab: StaffSectionTab;
  onSelectTab: (tab: StaffSectionTab) => void;
  onShowToast: (msg: string) => void;
  issuesContent?: React.ReactNode;
}

export const SuperStaffPharmacyOps: React.FC<SuperStaffPharmacyOpsProps> = ({
  staffName,
  customerIssuesCount,
  pharmacyIssuesCount,
  activeTab,
  onSelectTab,
  onShowToast,
  issuesContent,
}) => {
  const [registrations, setRegistrations] = useState<RegisteredPharmacyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [selectedRegId, setSelectedRegId] = useState<string | null>(null);

  // Action states
  const [actionBusy, setActionBusy] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [docRequestMode, setDocRequestMode] = useState(false);
  const [requestedDocName, setRequestedDocName] = useState('Form 20 / 21 Drug License');
  const [requestedDocNote, setRequestedDocNote] = useState('');

  const loadRegistrations = async () => {
    setLoading(true);
    try {
      const res = await mednivoApi.listPharmacyRegistrations();
      setRegistrations(res.registrations || []);
      const dir = await mednivoApi.getApprovedPharmaciesDirectory();
      syncApprovedPharmaciesIntoSaasDb(dir.pharmacies || []);
    } catch (err: any) {
      onShowToast(err?.message || 'Could not fetch pharmacy registrations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRegistrations();
  }, []);

  // Reset drill-down when switching top-level tabs
  const switchTab = (tab: StaffSectionTab) => {
    onSelectTab(tab);
    setSelectedState(null);
    setSelectedDistrict(null);
    setSelectedRegId(null);
    setRejectMode(false);
    setDocRequestMode(false);
  };

  const registeredList = useMemo(
    () => registrations.filter((r) => r.status === 'APPROVED'),
    [registrations]
  );
  const pendingList = useMemo(
    () =>
      registrations.filter(
        (r) => r.status === 'PENDING_VERIFICATION' || r.status === 'DOCUMENT_REQUESTED'
      ),
    [registrations]
  );
  const rejectedList = useMemo(
    () => registrations.filter((r) => r.status === 'REJECTED'),
    [registrations]
  );

  const activeList = useMemo(() => {
    if (activeTab === 'REGISTERED') return registeredList;
    if (activeTab === 'PENDING') return pendingList;
    if (activeTab === 'REJECTED') return rejectedList;
    return [];
  }, [activeTab, registeredList, pendingList, rejectedList]);

  // Group by State
  const stateGroups = useMemo(() => {
    const map = new Map<string, RegisteredPharmacyRecord[]>();
    activeList.forEach((item) => {
      const st = (item.state || 'Other').trim();
      const arr = map.get(st) || [];
      arr.push(item);
      map.set(st, arr);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [activeList]);

  // Group by District within selectedState
  const districtGroups = useMemo(() => {
    if (!selectedState) return [];
    const map = new Map<string, RegisteredPharmacyRecord[]>();
    activeList
      .filter((r) => (r.state || 'Other').trim() === selectedState)
      .forEach((item) => {
        const dist = (item.district || item.city || 'Other').trim();
        const arr = map.get(dist) || [];
        arr.push(item);
        map.set(dist, arr);
      });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [activeList, selectedState]);

  const districtPharmacies = useMemo(() => {
    if (!selectedState || !selectedDistrict) return [];
    return activeList.filter(
      (r) =>
        (r.state || 'Other').trim() === selectedState &&
        (r.district || r.city || 'Other').trim() === selectedDistrict
    );
  }, [activeList, selectedState, selectedDistrict]);

  const selectedPharmacy = useMemo(
    () => registrations.find((r) => r.id === selectedRegId) || null,
    [registrations, selectedRegId]
  );

  const handleApprove = async (reg: RegisteredPharmacyRecord) => {
    setActionBusy(true);
    try {
      await mednivoApi.approvePharmacyRegistration(reg.id, {
        staffName,
        planTier: reg.planTier,
      });
      onShowToast(`${reg.pharmacyName} approved & live on MedNivo!`);
      setSelectedRegId(null);
      setRejectMode(false);
      setDocRequestMode(false);
      await loadRegistrations();
    } catch (err: any) {
      onShowToast(err?.message || 'Approval failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (reg: RegisteredPharmacyRecord) => {
    if (!rejectReason.trim()) {
      onShowToast('Please enter a rejection reason.');
      return;
    }
    setActionBusy(true);
    try {
      await mednivoApi.rejectPharmacyRegistration(reg.id, {
        reason: rejectReason.trim(),
        staffName,
      });
      onShowToast(`${reg.pharmacyName} moved to Rejected Pharmacies.`);
      setRejectReason('');
      setRejectMode(false);
      setSelectedRegId(null);
      await loadRegistrations();
    } catch (err: any) {
      onShowToast(err?.message || 'Rejection failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequestDocument = async (reg: RegisteredPharmacyRecord) => {
    if (!requestedDocName.trim()) {
      onShowToast('Please specify the required document.');
      return;
    }
    setActionBusy(true);
    try {
      await mednivoApi.requestPharmacyDocument(reg.id, {
        documentName: requestedDocName.trim(),
        note: requestedDocNote.trim() || undefined,
        staffName: `${staffName} (MedNivo Onboarding Team)`,
      });
      onShowToast(`Document request sent to ${reg.pharmacyName}.`);
      setDocRequestMode(false);
      setRequestedDocNote('');
      await loadRegistrations();
    } catch (err: any) {
      onShowToast(err?.message || 'Could not send document request.');
    } finally {
      setActionBusy(false);
    }
  };

  const isPharmacyDrilldownTab =
    activeTab === 'REGISTERED' || activeTab === 'PENDING' || activeTab === 'REJECTED';

  return (
    <div className="space-y-5">
      {/* 4 Major Responsive Dashboard Cards in a 2x2 Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => switchTab('REGISTERED')}
          className={`text-left p-5 rounded-3xl border transition-all cursor-pointer shadow-xs ${
            activeTab === 'REGISTERED'
              ? 'bg-gradient-to-br from-purple-600 to-violet-700 text-white border-purple-600 shadow-lg shadow-purple-500/25'
              : 'bg-white border-purple-100 hover:border-purple-300 hover:shadow-md text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                activeTab === 'REGISTERED'
                  ? 'bg-white/20 text-white'
                  : 'bg-purple-100 text-purple-700'
              }`}
            >
              <Building2 className="w-6 h-6" />
            </span>
            <span
              className={`text-3xl font-black tracking-tight ${
                activeTab === 'REGISTERED' ? 'text-white' : 'text-purple-700'
              }`}
            >
              {registeredList.length}
            </span>
          </div>
          <div className="mt-4 font-black text-base">Registered Pharmacies</div>
          <div
            className={`text-xs mt-1 ${
              activeTab === 'REGISTERED' ? 'text-purple-100' : 'text-slate-500'
            }`}
          >
            State → District → Store Operations &amp; Plan Details
          </div>
        </button>

        <button
          type="button"
          onClick={() => switchTab('PENDING')}
          className={`text-left p-5 rounded-3xl border transition-all cursor-pointer shadow-xs ${
            activeTab === 'PENDING'
              ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white border-amber-500 shadow-lg shadow-amber-500/25'
              : 'bg-white border-purple-100 hover:border-amber-300 hover:shadow-md text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                activeTab === 'PENDING'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              <Clock className="w-6 h-6" />
            </span>
            <span
              className={`text-3xl font-black tracking-tight ${
                activeTab === 'PENDING' ? 'text-white' : 'text-amber-600'
              }`}
            >
              {pendingList.length}
            </span>
          </div>
          <div className="mt-4 font-black text-base">Pending Approval Pharmacies</div>
          <div
            className={`text-xs mt-1 ${
              activeTab === 'PENDING' ? 'text-amber-50' : 'text-slate-500'
            }`}
          >
            Validation Score • Approve / Reject / Ask Document
          </div>
        </button>

        <button
          type="button"
          onClick={() => switchTab('CUSTOMER_ISSUES')}
          className={`text-left p-5 rounded-3xl border transition-all cursor-pointer shadow-xs ${
            activeTab === 'CUSTOMER_ISSUES'
              ? 'bg-gradient-to-br from-cyan-600 to-sky-600 text-white border-cyan-600 shadow-lg shadow-cyan-500/25'
              : 'bg-white border-purple-100 hover:border-cyan-300 hover:shadow-md text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                activeTab === 'CUSTOMER_ISSUES'
                  ? 'bg-white/20 text-white'
                  : 'bg-cyan-100 text-cyan-700'
              }`}
            >
              <Headphones className="w-6 h-6" />
            </span>
            <span
              className={`text-3xl font-black tracking-tight ${
                activeTab === 'CUSTOMER_ISSUES' ? 'text-white' : 'text-cyan-700'
              }`}
            >
              {customerIssuesCount}
            </span>
          </div>
          <div className="mt-4 font-black text-base">Problem &amp; Issues (Customers)</div>
          <div
            className={`text-xs mt-1 ${
              activeTab === 'CUSTOMER_ISSUES' ? 'text-cyan-50' : 'text-slate-500'
            }`}
          >
            Mobile App &amp; Patient Website Support Tickets
          </div>
        </button>

        <button
          type="button"
          onClick={() => switchTab('PHARMACY_ISSUES')}
          className={`text-left p-5 rounded-3xl border transition-all cursor-pointer shadow-xs ${
            activeTab === 'PHARMACY_ISSUES'
              ? 'bg-gradient-to-br from-rose-600 to-pink-600 text-white border-rose-600 shadow-lg shadow-rose-500/25'
              : 'bg-white border-purple-100 hover:border-rose-300 hover:shadow-md text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                activeTab === 'PHARMACY_ISSUES'
                  ? 'bg-white/20 text-white'
                  : 'bg-rose-100 text-rose-700'
              }`}
            >
              <AlertTriangle className="w-6 h-6" />
            </span>
            <span
              className={`text-3xl font-black tracking-tight ${
                activeTab === 'PHARMACY_ISSUES' ? 'text-white' : 'text-rose-600'
              }`}
            >
              {pharmacyIssuesCount}
            </span>
          </div>
          <div className="mt-4 font-black text-base">Problem &amp; Issues (Pharmacies)</div>
          <div
            className={`text-xs mt-1 ${
              activeTab === 'PHARMACY_ISSUES' ? 'text-rose-50' : 'text-slate-500'
            }`}
          >
            PharmaOS POS &amp; Partner Store Support Tickets
          </div>
        </button>
      </div>

      {/* Secondary Staff Operations Bar (Rejected Pharmacies + Refresh) */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-purple-100 rounded-2xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchTab('REJECTED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer transition ${
              activeTab === 'REJECTED'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Rejected Pharmacies ({rejectedList.length})</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => void loadRegistrations()}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-bold flex items-center space-x-1.5 hover:bg-purple-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync Live Database</span>
        </button>
      </div>

      {/* Drill-down Panel for Registered / Pending / Rejected Pharmacies */}
      {!isPharmacyDrilldownTab && issuesContent}
      {isPharmacyDrilldownTab && (
        <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
          {/* Header + Breadcrumb */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-50 pb-3">
            <div>
              <h2 className="text-base font-black text-slate-900">
                {activeTab === 'REGISTERED'
                  ? 'Registered Pharmacies Directory'
                  : activeTab === 'PENDING'
                    ? 'Pending Approval Pharmacy Requests'
                    : 'Rejected Pharmacies Archive'}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedState(null);
                    setSelectedDistrict(null);
                    setSelectedRegId(null);
                  }}
                  className="font-bold text-purple-700 hover:underline cursor-pointer"
                >
                  All States ({stateGroups.length})
                </button>
                {selectedState && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDistrict(null);
                        setSelectedRegId(null);
                      }}
                      className="font-bold text-purple-700 hover:underline cursor-pointer"
                    >
                      {selectedState}
                    </button>
                  </>
                )}
                {selectedDistrict && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <button
                      type="button"
                      onClick={() => setSelectedRegId(null)}
                      className="font-bold text-purple-700 hover:underline cursor-pointer"
                    >
                      {selectedDistrict}
                    </button>
                  </>
                )}
                {selectedPharmacy && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span className="font-bold text-slate-900">
                      {selectedPharmacy.pharmacyName}
                    </span>
                  </>
                )}
              </div>
            </div>

            {(selectedState || selectedDistrict || selectedPharmacy) && (
              <button
                type="button"
                onClick={() => {
                  if (selectedPharmacy) {
                    setSelectedRegId(null);
                    setRejectMode(false);
                    setDocRequestMode(false);
                  } else if (selectedDistrict) {
                    setSelectedDistrict(null);
                  } else {
                    setSelectedState(null);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-bold inline-flex items-center space-x-1.5 self-start cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-10 text-center text-xs font-semibold text-slate-500">
              Loading live pharmacy records from PostgreSQL...
            </div>
          ) : activeList.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <div className="text-sm font-black text-slate-700">
                No pharmacies in this category yet
              </div>
              <p className="text-xs text-slate-500">
                {activeTab === 'PENDING'
                  ? 'New pharmacy registrations submitted from the Pharmacy Website will appear here.'
                  : activeTab === 'REGISTERED'
                    ? 'Approve pending pharmacy requests to see them here by State and District.'
                    : 'Rejected pharmacy applications with reasons will appear here.'}
              </p>
            </div>
          ) : selectedPharmacy ? (
            /* LEVEL 4: PARTICULAR PHARMACY DETAIL & ACTIONS */
            <div className="space-y-5">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF8FF] border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-600 text-white font-mono text-[11px] font-black">
                      {selectedPharmacy.id}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                        selectedPharmacy.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : selectedPharmacy.status === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : selectedPharmacy.status === 'DOCUMENT_REQUESTED'
                              ? 'bg-cyan-100 text-cyan-800'
                              : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {selectedPharmacy.status}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
                    {selectedPharmacy.pharmacyName}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Owner: <strong>{selectedPharmacy.ownerName}</strong> • {selectedPharmacy.mobileNumber}
                    {selectedPharmacy.email ? ` • ${selectedPharmacy.email}` : ''}
                  </p>
                </div>

                <div
                  className={`px-4 py-3 rounded-2xl border text-center shrink-0 ${
                    selectedPharmacy.validationScore >= 80
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : selectedPharmacy.validationScore >= 50
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <div className="text-[10px] font-extrabold uppercase tracking-wider">
                    Validation Score
                  </div>
                  <div className="text-2xl font-black">
                    {selectedPharmacy.validationScore}/100
                  </div>
                </div>
              </div>

              {/* Operational Stats for Approved Pharmacies */}
              {selectedPharmacy.status === 'APPROVED' && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-100">
                    <div className="flex items-center space-x-1.5 text-[11px] font-bold text-purple-700">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Joined MedNivo</span>
                    </div>
                    <div className="text-sm font-black text-slate-900 mt-1">
                      {new Date(
                        selectedPharmacy.approvedAt || selectedPharmacy.createdAt
                      ).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-100">
                    <div className="flex items-center space-x-1.5 text-[11px] font-bold text-purple-700">
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Active Plan</span>
                    </div>
                    <div className="text-sm font-black text-slate-900 mt-1">
                      {selectedPharmacy.planTier}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                    <div className="flex items-center space-x-1.5 text-[11px] font-bold text-emerald-700">
                      <Truck className="w-3.5 h-3.5" />
                      <span>Deliveries / Orders</span>
                    </div>
                    <div className="text-sm font-black text-slate-900 mt-1">
                      {selectedPharmacy.deliveriesCount || 0} / {selectedPharmacy.ordersCount || 0}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-cyan-50/70 border border-cyan-100">
                    <div className="flex items-center space-x-1.5 text-[11px] font-bold text-cyan-700">
                      <Package className="w-3.5 h-3.5" />
                      <span>Active Stock Batches</span>
                    </div>
                    <div className="text-sm font-black text-slate-900 mt-1">
                      {selectedPharmacy.activeProductsCount || 0} batches
                    </div>
                  </div>
                </div>
              )}

              {/* Store & Compliance Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl border border-slate-200 space-y-1.5">
                  <div className="font-black text-slate-800 uppercase text-[10px]">
                    Store Location &amp; Hours
                  </div>
                  <div className="text-slate-700">{selectedPharmacy.location}</div>
                  <div className="text-slate-600">
                    {selectedPharmacy.district || selectedPharmacy.city}, {selectedPharmacy.city},{' '}
                    {selectedPharmacy.state} - {selectedPharmacy.pincode}
                  </div>
                  <div className="text-slate-500">
                    Hours: {selectedPharmacy.openingHours || '08:00 AM - 10:00 PM'} •{' '}
                    {selectedPharmacy.deliverySupported ? 'Home Delivery Enabled' : 'Counter Pickup Only'}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl border border-slate-200 space-y-1.5">
                  <div className="font-black text-slate-800 uppercase text-[10px]">
                    Licenses &amp; Tax Details
                  </div>
                  <div className="text-slate-700">
                    Drug / Medical License:{' '}
                    <strong className="font-mono">{selectedPharmacy.drugLicenseNumber}</strong>
                  </div>
                  <div className="text-slate-700">
                    GSTIN: <strong className="font-mono">{selectedPharmacy.gstNumber}</strong>
                  </div>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <span className="text-slate-600 truncate">
                      Document: {selectedPharmacy.licenseDocumentName || 'Not uploaded'}
                    </span>
                    {selectedPharmacy.licenseDocumentData && (
                      <a
                        href={selectedPharmacy.licenseDocumentData}
                        download={selectedPharmacy.licenseDocumentName || `${selectedPharmacy.id}-license`}
                        className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-700 font-bold inline-flex items-center space-x-1 shrink-0"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Validation Checklist Breakdown (Why score is high/low & what is missing) */}
              {Array.isArray(selectedPharmacy.validationChecklist) && (
                <div className="p-4 rounded-2xl border border-purple-100 bg-white space-y-2.5">
                  <div className="text-xs font-black text-slate-900 flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-600" />
                    <span>Automated Verification Checklist (Score Breakdown)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedPharmacy.validationChecklist.map((chk) => (
                      <div
                        key={chk.key}
                        className={`p-2.5 rounded-xl border text-xs flex items-start space-x-2 ${
                          chk.passed
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : 'bg-rose-50/70 border-rose-200'
                        }`}
                      >
                        {chk.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900">
                            {chk.label} ({chk.points}/{chk.maxPoints})
                          </div>
                          <div className="text-[11px] text-slate-600">{chk.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Existing Document Request or Rejection Banner */}
              {selectedPharmacy.status === 'DOCUMENT_REQUESTED' &&
                selectedPharmacy.requestedDocumentMessage && (
                  <div className="p-3.5 rounded-2xl bg-cyan-50 border border-cyan-200 text-xs text-cyan-900 space-y-1">
                    <div className="font-black">
                      Document Requested: {selectedPharmacy.requestedDocument}
                    </div>
                    <div>{selectedPharmacy.requestedDocumentMessage}</div>
                  </div>
                )}

              {selectedPharmacy.status === 'REJECTED' && selectedPharmacy.rejectionReason && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                  <div className="font-black">
                    Rejection Reason (by {selectedPharmacy.reviewedByStaffName || 'MedNivo Staff'})
                  </div>
                  <div>{selectedPharmacy.rejectionReason}</div>
                </div>
              )}

              {/* Staff Action Controls for Pending / Document Requested Pharmacies */}
              {(selectedPharmacy.status === 'PENDING_VERIFICATION' ||
                selectedPharmacy.status === 'DOCUMENT_REQUESTED') && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleApprove(selectedPharmacy)}
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve Pharmacy</span>
                    </button>

                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => {
                        setDocRequestMode((v) => !v);
                        setRejectMode(false);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Ask Pharmacy for Document</span>
                    </button>

                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => {
                        setRejectMode((v) => !v);
                        setDocRequestMode(false);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject Pharmacy</span>
                    </button>
                  </div>

                  {docRequestMode && (
                    <div className="p-3.5 rounded-xl bg-white border border-purple-200 space-y-2.5">
                      <div className="text-xs font-black text-purple-900">
                        Request Missing / Updated Document from {selectedPharmacy.pharmacyName}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={requestedDocName}
                          onChange={(e) => setRequestedDocName(e.target.value)}
                          placeholder="e.g. Form 20 / 21 Drug License or GST Certificate"
                          className="px-3 py-2 rounded-xl border border-purple-200 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={requestedDocNote}
                          onChange={(e) => setRequestedDocNote(e.target.value)}
                          placeholder="Optional note for pharmacy owner..."
                          className="px-3 py-2 rounded-xl border border-purple-200 text-xs font-semibold"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void handleRequestDocument(selectedPharmacy)}
                        className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold inline-flex items-center space-x-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Document Request</span>
                      </button>
                    </div>
                  )}

                  {rejectMode && (
                    <div className="p-3.5 rounded-xl bg-white border border-rose-200 space-y-2.5">
                      <div className="text-xs font-black text-rose-900">
                        Rejection Reason (will be visible in Rejected Pharmacies)
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="e.g. Invalid GSTIN or expired Drug License..."
                          className="flex-1 px-3 py-2 rounded-xl border border-rose-200 text-xs font-semibold"
                        />
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleReject(selectedPharmacy)}
                          className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Confirm Rejection
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : selectedDistrict ? (
            /* LEVEL 3: PHARMACIES IN SELECTED DISTRICT */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {districtPharmacies.map((reg) => (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setSelectedRegId(reg.id)}
                  className="text-left p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 transition cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-black text-purple-700">
                        {reg.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          reg.validationScore >= 80
                            ? 'bg-emerald-100 text-emerald-700'
                            : reg.validationScore >= 50
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        Score: {reg.validationScore}/100
                      </span>
                    </div>
                    <div className="text-sm font-black text-slate-900 truncate mt-1">
                      {reg.pharmacyName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {reg.ownerName} • {reg.city} • {reg.status}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-purple-600 shrink-0" />
                </button>
              ))}
            </div>
          ) : selectedState ? (
            /* LEVEL 2: DISTRICTS IN SELECTED STATE */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {districtGroups.map(([district, items]) => (
                <button
                  key={district}
                  type="button"
                  onClick={() => setSelectedDistrict(district)}
                  className="text-left p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 transition cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-purple-700">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>District</span>
                    </div>
                    <div className="text-base font-black text-slate-900 mt-0.5">{district}</div>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-sm font-black text-purple-700">
                    {items.length}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            /* LEVEL 1: STATES */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {stateGroups.map(([stateName, items]) => (
                <button
                  key={stateName}
                  type="button"
                  onClick={() => setSelectedState(stateName)}
                  className="text-left p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 transition cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-purple-700">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>State</span>
                    </div>
                    <div className="text-base font-black text-slate-900 mt-0.5">{stateName}</div>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-sm font-black text-purple-700">
                    {items.length}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
