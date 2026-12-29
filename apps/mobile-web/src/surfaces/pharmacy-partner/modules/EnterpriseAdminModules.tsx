import React, { useState } from 'react';
import {
  Users,
  Building2,
  Bell,
  Settings,
  ShieldCheck,
  Plug,
  Lock,
  CreditCard,
  HelpCircle,
  Globe,
  CheckCircle2,
  Plus,
  Download,
  RefreshCw,
  UserPlus,
  X,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  ArrowLeft,
  Edit3,
  Receipt,
} from 'lucide-react';
import { SupportedLanguage } from '@mednivo/types';
import {
  AuditLogEntry,
  FranchiseRequestItem,
  toIsoDateKey,
  PharmaModuleId,
  PharmaNotificationItem,
  PharmaSettingsState,
  PharmacyBranchRecord,
  SalesInvoiceRecord,
  StaffMemberRecord,
  StaffRoleId,
  SupportTicketItem,
} from '../pharmaOsTypes';
import { ROLE_MATRIX } from '../pharmaOsData';

interface EnterpriseAdminModulesProps {
  activeView:
    | 'staff'
    | 'branches'
    | 'notifications'
    | 'settings'
    | 'compliance'
    | 'integrations'
    | 'security'
    | 'subscription'
    | 'support'
    | 'super-admin'
    | 'access-matrix';
  staff: StaffMemberRecord[];
  branches: PharmacyBranchRecord[];
  invoices?: SalesInvoiceRecord[];
  notifications: PharmaNotificationItem[];
  settings: PharmaSettingsState;
  auditLogs: AuditLogEntry[];
  tickets: SupportTicketItem[];
  activeRole: StaffRoleId;
  onChangeRole: (role: StaffRoleId) => void;
  onAddStaff: (s: StaffMemberRecord) => void;
  onToggleStaffStatus: (id: string) => void;
  onAddBranch: (b: PharmacyBranchRecord) => void;
  onToggleBranchMedRoute: (id: string) => void;
  onMarkAllNotifRead: () => void;
  onNavigate: (mod: PharmaModuleId) => void;
  onSaveSettings: (s: PharmaSettingsState) => void;
  onCreateTicket: (t: SupportTicketItem) => void;
  onShowToast: (msg: string) => void;
}

export const EnterpriseAdminModules: React.FC<EnterpriseAdminModulesProps> = ({
  activeView,
  staff,
  branches,
  invoices = [],
  notifications,
  settings,
  auditLogs,
  tickets,
  activeRole,
  onChangeRole,
  onAddStaff,
  onToggleStaffStatus,
  onAddBranch,
  onToggleBranchMedRoute,
  onMarkAllNotifRead,
  onNavigate,
  onSaveSettings,
  onCreateTicket,
  onShowToast,
}) => {
  const [staffForm, setStaffForm] = useState({
    employeeId: '',
    name: '',
    mobile: '',
    email: '',
    billingPassword: '',
    role: 'BILLING_STAFF' as StaffRoleId,
    branchId: branches[0]?.id || '',
    photoUrl: '',
    regNo: '',
  });
  const [staffCardTab, setStaffCardTab] = useState<'ALL' | 'ADD'>('ALL');
  const [staffBranchFilter, setStaffBranchFilter] = useState<string>('ALL');
  const [selectedStaffMember, setSelectedStaffMember] = useState<StaffMemberRecord | null>(null);
  const [branchForm, setBranchForm] = useState({
    id: '',
    type: 'BRANCH' as 'BRANCH' | 'FRANCHISE',
    name: '',
    address: '',
    district: '',
    state: '',
    pincode: '',
    gps: '23.0300, 72.5600',
    manager: '',
    phone: '',
    email: '',
  });
  const [branchCardTab, setBranchCardTab] = useState<'ALL' | 'ADD' | 'REQUESTS'>('ALL');
  const [branchSelectedState, setBranchSelectedState] = useState<string | null>(null);
  const [branchSelectedDistrict, setBranchSelectedDistrict] = useState<string | null>(null);
  const [selectedBranchDetail, setSelectedBranchDetail] = useState<PharmacyBranchRecord | null>(null);
  const [branchSalesPeriod, setBranchSalesPeriod] = useState<'TODAY' | 'WEEK' | 'MONTH' | 'YEAR'>('TODAY');
  const [franchiseRequests] = useState<FranchiseRequestItem[]>([]);
  const [opsSettings, setOpsSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('mednivo_owner_ops_settings');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      // Owner Admin Security
      ownerIdleTimeoutMins: 30,
      dailyWhatsAppDigest: true,
      requirePinForHighDiscount: true,
      // Pharmacy Software (POS)
      strictFefoDispensing: true,
      allowSplitPayments: true,
      autoPrintReceipt: false,
      // Staff Controls
      requireStaffPosLogin: true,
      allowStaffPriceEdit: false,
      allowStaffRefunds: false,
      maxStaffDiscountPct: 10,
      // Branches & Franchise
      allowInterBranchTransfer: true,
      autoSyncBranchesToDiscover: true,
      shareCentralCatalog: true,
      defaultBranchHours: '08:00 AM - 10:00 PM',
    };
  });
  const [ownerNewPassword, setOwnerNewPassword] = useState('');
  const [localSettings, setLocalSettings] = useState<PharmaSettingsState>(settings);
  const [ticketForm, setTicketForm] = useState({ subject: '', priority: 'MEDIUM' as SupportTicketItem['priority'] });
  const [selectedPlan, setSelectedPlan] = useState<'FREE_TRIAL' | 'STARTER' | 'GROWTH' | 'PRO'>('GROWTH');
  const [notifPrefs, setNotifPrefs] = useState({ whatsapp: true, sms: true, email: true, inApp: true });

  if (activeView === 'staff') {
    const visibleStaff =
      branches.length > 1 && staffBranchFilter !== 'ALL'
        ? staff.filter(s => s.branchId === staffBranchFilter)
        : staff;

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Users className="w-5 h-5 text-purple-600" />
            <span>Staff &amp; Employee Management</span>
          </h1>
          <p className="text-xs text-slate-500">
            Create new staff with Employee ID, assign roles &amp; branches, and inspect employee profiles
          </p>
        </div>

        {/* 2 Cards: Add Staff & All Staff */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => {
              setStaffCardTab('ADD');
              setSelectedStaffMember(null);
            }}
            className={`text-left p-5 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              staffCardTab === 'ADD'
                ? 'bg-purple-600 border-purple-600 text-white shadow-md'
                : 'bg-white border-purple-200 hover:border-purple-400 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                  staffCardTab === 'ADD' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700'
                }`}
              >
                <UserPlus className="w-5 h-5" />
              </span>
              <span className={`text-xs font-extrabold ${staffCardTab === 'ADD' ? 'text-purple-100' : 'text-purple-600'}`}>
                New Employee
              </span>
            </div>
            <div className="text-base font-black">Add Staff</div>
            <div className={`text-xs ${staffCardTab === 'ADD' ? 'text-purple-100' : 'text-slate-500'}`}>
              Create staff with Emp ID, name, role &amp; contact
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStaffCardTab('ALL')}
            className={`text-left p-5 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              staffCardTab === 'ALL'
                ? 'bg-purple-600 border-purple-600 text-white shadow-md'
                : 'bg-white border-purple-100 hover:border-purple-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                  staffCardTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700'
                }`}
              >
                <Users className="w-5 h-5" />
              </span>
              <span className="text-2xl font-black">{staff.length}</span>
            </div>
            <div className="text-base font-black">All Staff</div>
            <div className={`text-xs ${staffCardTab === 'ALL' ? 'text-purple-100' : 'text-slate-500'}`}>
              View employees by branch &amp; inspect details
            </div>
          </button>
        </div>

        {/* ADD STAFF FORM */}
        {staffCardTab === 'ADD' && (
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!staffForm.name.trim() || !staffForm.employeeId.trim() || !staffForm.mobile.trim() || !staffForm.email.trim() || staffForm.billingPassword.length < 6) {
                onShowToast('Please enter Emp ID, Name, Mobile, Billing Email, and Password (min 6 chars).');
                return;
              }
              const targetBranch =
                branches.find(b => b.id === staffForm.branchId) || branches[0];
              onAddStaff({
                id: `st_${Date.now()}`,
                employeeId: staffForm.employeeId.trim(),
                name: staffForm.name.trim(),
                mobile: staffForm.mobile.trim(),
                email: staffForm.email.trim().toLowerCase(),
                billingPassword: staffForm.billingPassword,
                role: staffForm.role,
                branchId: targetBranch?.id,
                branchName: targetBranch?.name,
                photoUrl: staffForm.photoUrl || undefined,
                pharmacistRegNo: staffForm.regNo.trim() || undefined,
                isActive: true,
                attendanceToday: 'PRESENT',
                lastLogin: 'Never logged in yet',
                salesHandledToday: 0,
                loginLogs: [],
              });
              setStaffForm({
                employeeId: '',
                name: '',
                mobile: '',
                email: '',
                billingPassword: '',
                role: 'BILLING_STAFF',
                branchId: branches[0]?.id || '',
                photoUrl: '',
                regNo: '',
              });
              setStaffCardTab('ALL');
            }}
            className="p-5 rounded-3xl bg-white border border-purple-200 space-y-4 shadow-2xs"
          >
            <h2 className="text-sm font-black text-slate-900">Create New Staff Member</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Employee ID (Emp ID) *</label>
                <input
                  required
                  placeholder="e.g. EMP-101"
                  value={staffForm.employeeId}
                  onChange={e => setStaffForm(p => ({ ...p, employeeId: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Staff Name *</label>
                <input
                  required
                  placeholder="Full Name"
                  value={staffForm.name}
                  onChange={e => setStaffForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Staff Role *</label>
                <select
                  value={staffForm.role}
                  onChange={e => setStaffForm(p => ({ ...p, role: e.target.value as StaffRoleId }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                >
                  {ROLE_MATRIX.filter(r => r.role !== 'SUPER_ADMIN').map(r => (
                    <option key={r.role} value={r.role}>{r.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Mobile Number *</label>
                <input
                  required
                  placeholder="+91 98765 43210"
                  value={staffForm.mobile}
                  onChange={e => setStaffForm(p => ({ ...p, mobile: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Billing Software Login Email *</label>
                <input
                  type="email"
                  required
                  placeholder="staff@pharmacy.com"
                  value={staffForm.email}
                  onChange={e => setStaffForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Billing Software Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Min 6 characters"
                  value={staffForm.billingPassword}
                  onChange={e => setStaffForm(p => ({ ...p, billingPassword: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              {branches.length > 1 && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Assign Branch *</label>
                  <select
                    value={staffForm.branchId}
                    onChange={e => setStaffForm(p => ({ ...p, branchId: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                  >
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Pharmacist Reg No (Optional)</label>
                <input
                  placeholder="If Registered Pharmacist"
                  value={staffForm.regNo}
                  onChange={e => setStaffForm(p => ({ ...p, regNo: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Employee Photo (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setStaffForm(p => ({
                        ...p,
                        photoUrl: typeof reader.result === 'string' ? reader.result : '',
                      }));
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="w-full px-3 py-1.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-[11px]"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
                + Create Staff Member
              </button>
            </div>
          </form>
        )}

        {/* ALL STAFF SECTION (1x3 GRID + BRANCH FILTER IF > 1 BRANCH + DETAIL PANEL) */}
        {staffCardTab === 'ALL' && (
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-50 pb-3">
              <div>
                <h2 className="text-sm font-black text-slate-900">
                  All Staff ({visibleStaff.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Click any employee card to view full details
                </p>
              </div>
              {branches.length > 1 && (
                <select
                  value={staffBranchFilter}
                  onChange={e => setStaffBranchFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-purple-800"
                >
                  <option value="ALL">All Branches ({branches.length})</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              )}
            </div>

            {visibleStaff.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-semibold">
                No staff added yet. Click &ldquo;Add Staff&rdquo; above to create your first employee.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleStaff.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedStaffMember(s)}
                    className={`text-left p-4 rounded-3xl border transition cursor-pointer flex items-center space-x-3.5 ${
                      selectedStaffMember?.id === s.id
                        ? 'bg-purple-50 border-purple-400 shadow-sm'
                        : 'bg-[#FAF8FF] border-purple-100 hover:border-purple-300'
                    }`}
                  >
                    {s.photoUrl ? (
                      <img
                        src={s.photoUrl}
                        alt={s.name}
                        className="w-14 h-14 rounded-2xl object-cover border border-purple-200 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-purple-600 text-white flex items-center justify-center text-lg font-black shrink-0">
                        {s.name
                          .split(' ')
                          .map(n => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-black text-slate-900 truncate">{s.name}</div>
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                        {s.role.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Selected Employee Full Detail Card */}
            {selectedStaffMember && (
              <div className="mt-4 p-5 rounded-3xl bg-white border-2 border-purple-300 space-y-4 shadow-md">
                <div className="flex items-start justify-between gap-3 border-b border-purple-100 pb-3">
                  <div className="flex items-center space-x-3.5">
                    {selectedStaffMember.photoUrl ? (
                      <img
                        src={selectedStaffMember.photoUrl}
                        alt={selectedStaffMember.name}
                        className="w-16 h-16 rounded-2xl object-cover border border-purple-200"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-purple-600 text-white flex items-center justify-center text-xl font-black">
                        {selectedStaffMember.name
                          .split(' ')
                          .map(n => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-black text-slate-900">
                          {selectedStaffMember.name}
                        </h3>
                        {selectedStaffMember.employeeId && (
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-600 text-white font-mono text-[10px] font-black">
                            {selectedStaffMember.employeeId}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-purple-700 mt-0.5">
                        {selectedStaffMember.role.replace(/_/g, ' ')}
                        {selectedStaffMember.branchName ? ` • ${selectedStaffMember.branchName}` : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedStaffMember(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100">
                    <div className="text-[10px] font-bold text-slate-500 flex items-center space-x-1">
                      <Phone className="w-3 h-3" />
                      <span>Mobile</span>
                    </div>
                    <div className="font-black text-slate-900 mt-0.5">{selectedStaffMember.mobile}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100">
                    <div className="text-[10px] font-bold text-slate-500 flex items-center space-x-1">
                      <Mail className="w-3 h-3" />
                      <span>Email</span>
                    </div>
                    <div className="font-black text-slate-900 mt-0.5 truncate">
                      {selectedStaffMember.email || 'Not provided'}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100">
                    <div className="text-[10px] font-bold text-slate-500">Attendance &amp; Sales Today</div>
                    <div className="font-black text-emerald-700 mt-0.5">
                      {selectedStaffMember.attendanceToday} • ₹{selectedStaffMember.salesHandledToday}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-bold text-slate-500">Status</div>
                      <div className="font-black text-slate-900 mt-0.5">
                        {selectedStaffMember.isActive ? 'ACTIVE' : 'DEACTIVATED'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleStaffStatus(selectedStaffMember.id);
                        setSelectedStaffMember(prev =>
                          prev ? { ...prev, isActive: !prev.isActive } : null
                        );
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                        selectedStaffMember.isActive
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {selectedStaffMember.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>

                {/* Billing Credentials & Login / Logout Activity Logs */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs pt-1">
                  <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-1">
                    <div className="text-[10px] font-black uppercase text-purple-700">
                      Pharmacy Billing Software Credential
                    </div>
                    <div className="text-slate-700">
                      Login Email: <strong>{selectedStaffMember.email || 'Not configured'}</strong>
                    </div>
                    <div className="text-slate-600">
                      Password:{' '}
                      <span className="font-mono font-bold text-emerald-700">
                        {selectedStaffMember.billingPassword ? 'Configured (Active)' : 'Not set'}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Last Login: {selectedStaffMember.lastLogin}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-2">
                    <div className="text-[10px] font-black uppercase text-purple-700">
                      Login &amp; Logout Activity Logs ({selectedStaffMember.loginLogs?.length || 0})
                    </div>
                    {!selectedStaffMember.loginLogs || selectedStaffMember.loginLogs.length === 0 ? (
                      <div className="text-[11px] text-slate-500">
                        No login or logout activity recorded yet.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                        {selectedStaffMember.loginLogs.map(log => (
                          <div
                            key={log.id}
                            className="px-2.5 py-1.5 rounded-xl bg-white border border-purple-100 flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                log.action === 'LOGIN'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {log.action}
                            </span>
                            <span className="text-slate-600 truncate">{log.portal}</span>
                            <span className="font-mono text-[10px] text-slate-500 shrink-0">
                              {log.timestamp}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (activeView === 'branches') {
    const branchStateGroups = Array.from(
      branches.reduce((map, br) => {
        const st = (br.state || 'Gujarat').trim();
        const arr = map.get(st) || [];
        arr.push(br);
        map.set(st, arr);
        return map;
      }, new Map<string, PharmacyBranchRecord[]>())
    );

    const branchDistrictGroups = branchSelectedState
      ? Array.from(
          branches
            .filter(b => (b.state || 'Gujarat').trim() === branchSelectedState)
            .reduce((map, br) => {
              const dist = (br.district || 'Ahmedabad').trim();
              const arr = map.get(dist) || [];
              arr.push(br);
              map.set(dist, arr);
              return map;
            }, new Map<string, PharmacyBranchRecord[]>())
        )
      : [];

    const visibleDistrictBranches =
      branchSelectedState && branchSelectedDistrict
        ? branches.filter(
            b =>
              (b.state || 'Gujarat').trim() === branchSelectedState &&
              (b.district || 'Ahmedabad').trim() === branchSelectedDistrict
          )
        : [];

    // Compute selected branch staff, sales, and activity logs
    const activeBranchObj = selectedBranchDetail
      ? branches.find(b => b.id === selectedBranchDetail.id) || selectedBranchDetail
      : null;

    const branchStaffList = activeBranchObj
      ? staff.filter(s => !s.branchId || s.branchId === activeBranchObj.id)
      : [];

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);
    const yearStr = todayStr.slice(0, 4);
    const weekAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

    const validInvoices = invoices.filter(i => i.status !== 'CANCELLED');
    const branchFilteredSales = validInvoices
      .filter(inv => {
        const dk = toIsoDateKey(inv.date);
        if (branchSalesPeriod === 'TODAY') return dk === todayStr;
        if (branchSalesPeriod === 'WEEK') {
          const t = new Date(dk).getTime();
          return Number.isFinite(t) ? t >= weekAgoMs : true;
        }
        if (branchSalesPeriod === 'MONTH') return dk.startsWith(monthStr);
        return dk.startsWith(yearStr);
      })
      .reduce((s, i) => s + i.grandTotal, 0);

    const branchActivityLogs = [
      ...branchStaffList.flatMap(s =>
        (s.loginLogs || []).map(l => ({
          id: l.id,
          actor: s.name,
          action: l.action,
          detail: l.portal,
          timestamp: l.timestamp,
        }))
      ),
      ...validInvoices.map(inv => ({
        id: `bill_${inv.id}`,
        actor: inv.customerName || 'Counter Staff',
        action: 'BILL_GENERATED' as const,
        detail: `${inv.invoiceNumber} • ₹${inv.grandTotal} (${inv.paymentMode})`,
        timestamp: `${inv.date} ${inv.time || ''}`.trim(),
      })),
    ];

    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Building2 className="w-5 h-5 text-purple-600" />
            <span>Branches &amp; Franchise Network</span>
          </h1>
          <p className="text-xs text-slate-500">
            Add or edit branches &amp; franchises, review incoming franchise requests, and inspect state/district branch sales &amp; staff logs
          </p>
        </div>

        {/* 3 Main Cards (1x3 Grid): Add Franchise/Branch, Franchise Requests, All Branches */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => {
              setBranchForm({
                id: '',
                type: 'BRANCH',
                name: '',
                address: '',
                district: '',
                state: '',
                pincode: '',
                gps: '23.0300, 72.5600',
                manager: '',
                phone: '',
                email: '',
              });
              setBranchCardTab('ADD');
              setSelectedBranchDetail(null);
            }}
            className={`text-left p-5 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              branchCardTab === 'ADD'
                ? 'bg-purple-600 border-purple-600 text-white shadow-md'
                : 'bg-white border-purple-200 hover:border-purple-400 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${branchCardTab === 'ADD' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700'}`}>
                <Plus className="w-5 h-5" />
              </span>
              <span className={`text-xs font-extrabold ${branchCardTab === 'ADD' ? 'text-purple-100' : 'text-purple-600'}`}>
                New Store
              </span>
            </div>
            <div className="text-base font-black">Add Franchise / Branch</div>
            <div className={`text-xs ${branchCardTab === 'ADD' ? 'text-purple-100' : 'text-slate-500'}`}>
              Create or edit branch &amp; franchise details
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setBranchCardTab('REQUESTS');
              setSelectedBranchDetail(null);
            }}
            className={`text-left p-5 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              branchCardTab === 'REQUESTS'
                ? 'bg-amber-500 border-amber-500 text-white shadow-md'
                : 'bg-white border-purple-100 hover:border-amber-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${branchCardTab === 'REQUESTS' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'}`}>
                <Users className="w-5 h-5" />
              </span>
              <span className="text-2xl font-black">{franchiseRequests.length}</span>
            </div>
            <div className="text-base font-black">Franchise Requests</div>
            <div className={`text-xs ${branchCardTab === 'REQUESTS' ? 'text-amber-50' : 'text-slate-500'}`}>
              Analyze inquiries &amp; direct contact applicants
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setBranchCardTab('ALL');
              setBranchSelectedState(null);
              setBranchSelectedDistrict(null);
              setSelectedBranchDetail(null);
            }}
            className={`text-left p-5 rounded-3xl border transition cursor-pointer shadow-2xs space-y-2 ${
              branchCardTab === 'ALL'
                ? 'bg-purple-600 border-purple-600 text-white shadow-md'
                : 'bg-white border-purple-100 hover:border-purple-300 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${branchCardTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700'}`}>
                <Building2 className="w-5 h-5" />
              </span>
              <span className="text-2xl font-black">{branches.length}</span>
            </div>
            <div className="text-base font-black">All Branches</div>
            <div className={`text-xs ${branchCardTab === 'ALL' ? 'text-purple-100' : 'text-slate-500'}`}>
              State → District → Branch sales &amp; logs
            </div>
          </button>
        </div>

        {/* PANEL 1: ADD / EDIT FRANCHISE OR BRANCH FORM */}
        {branchCardTab === 'ADD' && (
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!branchForm.name.trim() || !branchForm.manager.trim() || !branchForm.phone.trim() || !branchForm.address.trim()) {
                onShowToast('Please fill Franchise/Branch Name, Owner/Manager, Mobile, and Location.');
                return;
              }
              onAddBranch({
                id: branchForm.id || `br_${Date.now()}`,
                type: branchForm.type,
                name: branchForm.name.trim(),
                address: branchForm.address.trim(),
                district: branchForm.district.trim() || 'Ahmedabad',
                state: branchForm.state.trim() || 'Gujarat',
                pincode: branchForm.pincode.trim() || '380009',
                gps: branchForm.gps,
                phone: branchForm.phone.trim(),
                email: branchForm.email.trim() || undefined,
                manager: branchForm.manager.trim(),
                staffCount: 0,
                stockCount: 0,
                todaySales: 0,
                monthlySales: 0,
                medRouteEnabled: true,
                isActive: true,
              });
              setBranchCardTab('ALL');
            }}
            className="p-5 rounded-3xl bg-white border border-purple-200 space-y-4 shadow-2xs"
          >
            <h2 className="text-sm font-black text-slate-900">
              {branchForm.id ? `Edit ${branchForm.name}` : 'Add New Franchise or Branch'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Type *</label>
                <select
                  value={branchForm.type}
                  onChange={e => setBranchForm(p => ({ ...p, type: e.target.value as 'BRANCH' | 'FRANCHISE' }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                >
                  <option value="BRANCH">Company Branch</option>
                  <option value="FRANCHISE">Franchise Partner</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Franchise / Branch Name *</label>
                <input
                  required
                  placeholder="e.g. Mahajan Pharma - Satellite"
                  value={branchForm.name}
                  onChange={e => setBranchForm(p => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Owner / Partner / Manager *</label>
                <input
                  required
                  placeholder="Full Name"
                  value={branchForm.manager}
                  onChange={e => setBranchForm(p => ({ ...p, manager: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Contact Mobile *</label>
                <input
                  required
                  placeholder="+91 98765 43210"
                  value={branchForm.phone}
                  onChange={e => setBranchForm(p => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Contact Email</label>
                <input
                  type="email"
                  placeholder="branch@pharmacy.com"
                  value={branchForm.email}
                  onChange={e => setBranchForm(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Full Location / Address *</label>
                <input
                  required
                  placeholder="Shop No, Street, Landmark"
                  value={branchForm.address}
                  onChange={e => setBranchForm(p => ({ ...p, address: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">District *</label>
                <input
                  required
                  placeholder="e.g. Ahmedabad"
                  value={branchForm.district}
                  onChange={e => setBranchForm(p => ({ ...p, district: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">State *</label>
                <input
                  required
                  placeholder="e.g. Gujarat"
                  value={branchForm.state}
                  onChange={e => setBranchForm(p => ({ ...p, state: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-1">Pincode &amp; GPS</label>
                <input
                  placeholder="380009"
                  value={branchForm.pincode}
                  onChange={e => setBranchForm(p => ({ ...p, pincode: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
                {branchForm.id ? 'Save Branch Changes' : '+ Create Branch / Franchise'}
              </button>
            </div>
          </form>
        )}

        {/* PANEL 2: FRANCHISE REQUESTS */}
        {branchCardTab === 'REQUESTS' && (
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
            <h2 className="text-sm font-black text-slate-900">
              Incoming Franchise Requests ({franchiseRequests.length})
            </h2>
            {franchiseRequests.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-semibold">
                No franchise requests received yet. When applicants submit franchise inquiries, their details and direct Call / Email buttons will appear here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {franchiseRequests.map(req => (
                  <div key={req.id} className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <strong className="text-sm text-slate-900">{req.applicantName}</strong>
                      <span className="text-[10px] font-bold text-purple-700">{req.investmentBudget}</span>
                    </div>
                    <div className="text-slate-600">
                      {req.district}, {req.state} • {req.experienceNote}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <a href={`tel:${req.phone}`} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold inline-flex items-center space-x-1">
                        <Phone className="w-3 h-3" />
                        <span>Call {req.phone}</span>
                      </a>
                      <a href={`mailto:${req.email}`} className="px-3 py-1.5 rounded-xl bg-purple-600 text-white font-bold inline-flex items-center space-x-1">
                        <Mail className="w-3 h-3" />
                        <span>Email</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PANEL 3: ALL BRANCHES (STATE -> DISTRICT -> BRANCH -> BRANCH OPERATIONS DETAIL) */}
        {branchCardTab === 'ALL' && (
          <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-purple-50 pb-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => {
                    setBranchSelectedState(null);
                    setBranchSelectedDistrict(null);
                    setSelectedBranchDetail(null);
                  }}
                  className="font-bold text-purple-700 hover:underline cursor-pointer"
                >
                  All States ({branchStateGroups.length})
                </button>
                {branchSelectedState && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <button
                      type="button"
                      onClick={() => {
                        setBranchSelectedDistrict(null);
                        setSelectedBranchDetail(null);
                      }}
                      className="font-bold text-purple-700 hover:underline cursor-pointer"
                    >
                      {branchSelectedState}
                    </button>
                  </>
                )}
                {branchSelectedDistrict && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <button
                      type="button"
                      onClick={() => setSelectedBranchDetail(null)}
                      className="font-bold text-purple-700 hover:underline cursor-pointer"
                    >
                      {branchSelectedDistrict}
                    </button>
                  </>
                )}
                {activeBranchObj && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5" />
                    <span className="font-bold text-slate-900">{activeBranchObj.name}</span>
                  </>
                )}
              </div>
              {(branchSelectedState || branchSelectedDistrict || activeBranchObj) && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeBranchObj) setSelectedBranchDetail(null);
                    else if (branchSelectedDistrict) setBranchSelectedDistrict(null);
                    else setBranchSelectedState(null);
                  }}
                  className="px-3 py-1 rounded-xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-bold inline-flex items-center space-x-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              )}
            </div>

            {branches.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-semibold">
                No branches or franchises added yet.
              </div>
            ) : activeBranchObj ? (
              /* LEVEL 4: PARTICULAR BRANCH DETAIL (STAFF, SALES WITH FILTERS, ACTIVITY LOGS) */
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-black">
                        {activeBranchObj.type || 'BRANCH'}
                      </span>
                      <h3 className="text-base font-black text-slate-900">{activeBranchObj.name}</h3>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Manager: <strong>{activeBranchObj.manager}</strong> • {activeBranchObj.phone} • {activeBranchObj.address}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBranchForm({
                          id: activeBranchObj.id,
                          type: activeBranchObj.type || 'BRANCH',
                          name: activeBranchObj.name,
                          address: activeBranchObj.address,
                          district: activeBranchObj.district || 'Ahmedabad',
                          state: activeBranchObj.state || 'Gujarat',
                          pincode: activeBranchObj.pincode || '380009',
                          gps: activeBranchObj.gps,
                          manager: activeBranchObj.manager,
                          phone: activeBranchObj.phone,
                          email: activeBranchObj.email || '',
                        });
                        setBranchCardTab('ADD');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-purple-100 text-purple-700 text-xs font-extrabold inline-flex items-center space-x-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Branch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBranchMedRoute(activeBranchObj.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                        activeBranchObj.medRouteEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {activeBranchObj.medRouteEnabled ? 'MedRoute Active' : 'MedRoute Paused'}
                    </button>
                  </div>
                </div>

                {/* Branch Staff + Total Sales with Day/Week/Month/Year Filter */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl border border-purple-100 bg-white space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800">Branch Staff</span>
                      <span className="text-xl font-black text-purple-700">{branchStaffList.length}</span>
                    </div>
                    {branchStaffList.length === 0 ? (
                      <p className="text-[11px] text-slate-500">No staff assigned to this branch yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {branchStaffList.map(st => (
                          <span key={st.id} className="px-2.5 py-1 rounded-xl bg-[#FAF8FF] border border-purple-100 text-[11px] font-bold text-slate-800">
                            {st.name} ({st.role.replace(/_/g, ' ')})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl border border-purple-100 bg-white space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-800">Branch Total Sales</span>
                      <div className="flex items-center gap-1">
                        {(['TODAY', 'WEEK', 'MONTH', 'YEAR'] as const).map(f => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setBranchSalesPeriod(f)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                              branchSalesPeriod === f
                                ? 'bg-purple-600 text-white'
                                : 'bg-purple-50 text-purple-700'
                            }`}
                          >
                            {f === 'TODAY' ? 'Today' : f === 'WEEK' ? 'Week' : f === 'MONTH' ? 'Month' : 'Year'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="text-2xl font-black text-emerald-700">
                      ₹{branchFilteredSales.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Branch Staff Activity Logs (Login, Logout, Bill Generations) */}
                <div className="p-4 rounded-2xl border border-purple-100 bg-white space-y-2.5">
                  <div className="text-xs font-black text-slate-900 flex items-center space-x-1.5">
                    <Receipt className="w-4 h-4 text-purple-600" />
                    <span>Staff Activity Logs (Login, Logout &amp; Bill Generations) ({branchActivityLogs.length})</span>
                  </div>
                  {branchActivityLogs.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3 text-center">
                      No login, logout, or bill generation logs recorded for this branch yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto">
                      {branchActivityLogs.map(log => (
                        <div key={log.id} className="p-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                log.action === 'LOGIN'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : log.action === 'LOGOUT'
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-purple-100 text-purple-700'
                              }`}
                            >
                              {log.action}
                            </span>
                            <strong>{log.actor}</strong>
                            <span className="text-slate-600">{log.detail}</span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-500">{log.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : branchSelectedDistrict ? (
              /* LEVEL 3: BRANCHES IN SELECTED DISTRICT */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleDistrictBranches.map(b => (
                  <div key={b.id} className="p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 transition flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedBranchDetail(b)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                          {b.type || 'BRANCH'}
                        </span>
                        <span className="text-sm font-black text-slate-900 truncate">{b.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {b.manager} • {b.address}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBranchForm({
                          id: b.id,
                          type: b.type || 'BRANCH',
                          name: b.name,
                          address: b.address,
                          district: b.district || 'Ahmedabad',
                          state: b.state || 'Gujarat',
                          pincode: b.pincode || '380009',
                          gps: b.gps,
                          manager: b.manager,
                          phone: b.phone,
                          email: b.email || '',
                        });
                        setBranchCardTab('ADD');
                      }}
                      className="p-2 rounded-xl bg-white border border-purple-200 text-purple-700 cursor-pointer shrink-0"
                      title="Edit Branch"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : branchSelectedState ? (
              /* LEVEL 2: DISTRICTS IN SELECTED STATE */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {branchDistrictGroups.map(([dist, items]) => (
                  <button
                    key={dist}
                    type="button"
                    onClick={() => setBranchSelectedDistrict(dist)}
                    className="text-left p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 transition cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center space-x-1 text-xs font-bold text-purple-700">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>District</span>
                      </div>
                      <div className="text-base font-black text-slate-900 mt-0.5">{dist}</div>
                    </div>
                    <div className="px-3 py-1 rounded-xl bg-white border border-purple-200 text-sm font-black text-purple-700">
                      {items.length}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              /* LEVEL 1: STATES */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {branchStateGroups.map(([st, items]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBranchSelectedState(st)}
                    className="text-left p-4 rounded-2xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 transition cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center space-x-1 text-xs font-bold text-purple-700">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>State</span>
                      </div>
                      <div className="text-base font-black text-slate-900 mt-0.5">{st}</div>
                    </div>
                    <div className="px-3 py-1 rounded-xl bg-white border border-purple-200 text-sm font-black text-purple-700">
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
  }

  if (activeView === 'notifications') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Bell className="w-5 h-5 text-purple-600" />
              <span>Notification Hub &amp; Channel Preferences</span>
            </h1>
            <p className="text-xs text-slate-500">Orders, MedRoute missions, reservations, expiry, low-stock, supplier payments &amp; staff alerts</p>
          </div>
          <button type="button" onClick={onMarkAllNotifRead} className="px-4 py-2 rounded-2xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
            Mark All Read
          </button>
        </div>

        <div className="p-4 rounded-3xl bg-white border border-purple-100 flex flex-wrap gap-4 text-xs font-bold shadow-2xs">
          {(['inApp', 'whatsapp', 'sms', 'email'] as const).map(ch => (
            <label key={ch} className="flex items-center space-x-2 cursor-pointer">
              <input type="checkbox" checked={notifPrefs[ch]} onChange={() => setNotifPrefs(p => ({ ...p, [ch]: !p[ch] }))} />
              <span className="uppercase">{ch} Alerts</span>
            </label>
          ))}
        </div>

        <div className="space-y-2.5">
          {notifications.map(n => (
            <div key={n.id} className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${n.read ? 'bg-white border-purple-100' : 'bg-purple-50/60 border-purple-300'}`}>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-black">{n.category}</span>
                  <span className="text-xs font-black text-slate-900">{n.title}</span>
                  <span className="text-[10px] text-slate-400">• {n.channel} • {n.time}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">{n.detail}</p>
              </div>
              <button type="button" onClick={() => onNavigate(n.targetModule)} className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer shrink-0">
                Open Module
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeView === 'settings') {
    return (
      <form
        onSubmit={e => {
          e.preventDefault();
          try {
            localStorage.setItem('mednivo_owner_ops_settings', JSON.stringify(opsSettings));
            if (ownerNewPassword.trim().length >= 6) {
              const branchKey = branches[0]?.id || localStorage.getItem('mednivo_active_tenant_branch');
              if (branchKey) {
                localStorage.setItem(`mednivo_tenant_pwd_${branchKey}`, ownerNewPassword.trim());
              }
              setOwnerNewPassword('');
            }
          } catch {
            // ignore
          }
          onSaveSettings(localSettings);
          onShowToast('All Owner, Pharmacy Software, Staff & Branch settings saved!');
        }}
        className="space-y-5"
      >
        <div className="p-5 rounded-3xl bg-white border border-purple-100 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div>
            <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Settings className="w-5 h-5 text-purple-600" />
              <span>Owner, Pharmacy Software, Staff &amp; Branch Settings</span>
            </h1>
            <p className="text-xs text-slate-500">
              Centralized governance for Owner Admin security, POS billing rules, staff permissions &amp; multi-branch sync
            </p>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer shadow-xs">
            Save All Settings
          </button>
        </div>

        {/* 1. Owner Admin & Security Controls */}
        <div className="p-5 rounded-3xl bg-white border border-purple-100 space-y-4 shadow-2xs">
          <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
            <Lock className="w-4 h-4 text-purple-600" />
            <span>Owner Admin &amp; Security Controls</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Update Owner Admin Password</label>
              <input
                type="password"
                minLength={6}
                placeholder="New password (min 6 chars)"
                value={ownerNewPassword}
                onChange={e => setOwnerNewPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Owner Session Idle Timeout</label>
              <select
                value={opsSettings.ownerIdleTimeoutMins}
                onChange={e => setOpsSettings((p: any) => ({ ...p, ownerIdleTimeoutMins: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
              >
                <option value={15}>15 Minutes</option>
                <option value={30}>30 Minutes</option>
                <option value={60}>60 Minutes</option>
              </select>
            </div>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={opsSettings.dailyWhatsAppDigest}
                  onChange={e => setOpsSettings((p: any) => ({ ...p, dailyWhatsAppDigest: e.target.checked }))}
                  className="accent-purple-600"
                />
                <span className="font-bold text-slate-700">Daily Sales &amp; Low-Stock Digest</span>
              </label>
            </div>
          </div>
        </div>

        {/* 2. Pharmacy Billing Software (POS) & Tax Settings */}
        <div className="p-5 rounded-3xl bg-white border border-purple-100 space-y-4 shadow-2xs">
          <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
            <Receipt className="w-4 h-4 text-purple-600" />
            <span>Pharmacy Billing Software (POS) &amp; Tax Rules</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div><label className="block text-[11px] font-bold text-slate-500 mb-1">Invoice Prefix</label><input value={localSettings.invoicePrefix} onChange={e => setLocalSettings(p => ({ ...p, invoicePrefix: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono font-bold" /></div>
            <div><label className="block text-[11px] font-bold text-slate-500 mb-1">Default GST (%)</label><input type="number" value={localSettings.defaultGstPct} onChange={e => setLocalSettings(p => ({ ...p, defaultGstPct: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold" /></div>
            <div><label className="block text-[11px] font-bold text-slate-500 mb-1">Default Discount (%)</label><input type="number" value={localSettings.defaultDiscountPct} onChange={e => setLocalSettings(p => ({ ...p, defaultDiscountPct: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold" /></div>
            <div><label className="block text-[11px] font-bold text-slate-500 mb-1">Printer Width</label><select value={localSettings.thermalPrinterWidth} onChange={e => setLocalSettings(p => ({ ...p, thermalPrinterWidth: e.target.value as any }))} className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"><option value="80mm">Thermal 80mm</option><option value="58mm">Thermal 58mm</option><option value="A4">A4 Laser</option></select></div>
            <div><label className="block text-[11px] font-bold text-slate-500 mb-1">Expiry Alert Window (Days)</label><input type="number" value={localSettings.expiryAlertDays} onChange={e => setLocalSettings(p => ({ ...p, expiryAlertDays: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold" /></div>
            <div><label className="block text-[11px] font-bold text-slate-500 mb-1">Reservation Hold (Minutes)</label><input type="number" value={localSettings.reservationHoldMinutes} onChange={e => setLocalSettings(p => ({ ...p, reservationHoldMinutes: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold" /></div>
            <div><label className="block text-[11px] font-bold text-slate-500 mb-1">Interface Language</label><select value={localSettings.language} onChange={e => setLocalSettings(p => ({ ...p, language: e.target.value as SupportedLanguage }))} className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"><option value="en">English (EN)</option><option value="hi">हिंदी (Hindi)</option><option value="gu">ગુજરાતી (Gujarati)</option></select></div>
            <div className="flex flex-col justify-end">
              <label className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={opsSettings.strictFefoDispensing}
                  onChange={e => setOpsSettings((p: any) => ({ ...p, strictFefoDispensing: e.target.checked }))}
                  className="accent-purple-600"
                />
                <span className="font-bold text-slate-700">Strict FEFO &amp; Expiry Block</span>
              </label>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
              <input type="checkbox" checked={opsSettings.allowSplitPayments} onChange={e => setOpsSettings((p: any) => ({ ...p, allowSplitPayments: e.target.checked }))} className="accent-purple-600" />
              <span className="font-bold text-slate-700">Allow Cash + UPI + Card Split Payments on Counter</span>
            </label>
            <label className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
              <input type="checkbox" checked={opsSettings.autoPrintReceipt} onChange={e => setOpsSettings((p: any) => ({ ...p, autoPrintReceipt: e.target.checked }))} className="accent-purple-600" />
              <span className="font-bold text-slate-700">Auto-Print Thermal Receipt on Bill Completion</span>
            </label>
          </div>
        </div>

        {/* 3. Staff & Counter Permissions */}
        <div className="p-5 rounded-3xl bg-white border border-purple-100 space-y-4 shadow-2xs">
          <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
            <Users className="w-4 h-4 text-purple-600" />
            <span>Staff &amp; Employee Access Controls</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
              <input type="checkbox" checked={opsSettings.requireStaffPosLogin} onChange={e => setOpsSettings((p: any) => ({ ...p, requireStaffPosLogin: e.target.checked }))} className="accent-purple-600" />
              <span className="font-bold text-slate-700">Require Staff Login/Logout Logs</span>
            </label>
            <label className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
              <input type="checkbox" checked={opsSettings.allowStaffPriceEdit} onChange={e => setOpsSettings((p: any) => ({ ...p, allowStaffPriceEdit: e.target.checked }))} className="accent-purple-600" />
              <span className="font-bold text-slate-700">Allow Staff to Edit Item Prices</span>
            </label>
            <label className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
              <input type="checkbox" checked={opsSettings.allowStaffRefunds} onChange={e => setOpsSettings((p: any) => ({ ...p, allowStaffRefunds: e.target.checked }))} className="accent-purple-600" />
              <span className="font-bold text-slate-700">Allow Staff Counter Refunds</span>
            </label>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Max Staff Discount (%)</label>
              <input
                type="number"
                min={0}
                max={50}
                value={opsSettings.maxStaffDiscountPct}
                onChange={e => setOpsSettings((p: any) => ({ ...p, maxStaffDiscountPct: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
              />
            </div>
          </div>
        </div>

        {/* 4. Branches & Franchise Network Controls */}
        <div className="p-5 rounded-3xl bg-white border border-purple-100 space-y-4 shadow-2xs">
          <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2 border-b border-purple-50 pb-2.5">
            <Building2 className="w-4 h-4 text-purple-600" />
            <span>Branches &amp; Franchise Network Controls</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
              <input type="checkbox" checked={opsSettings.allowInterBranchTransfer} onChange={e => setOpsSettings((p: any) => ({ ...p, allowInterBranchTransfer: e.target.checked }))} className="accent-purple-600" />
              <span className="font-bold text-slate-700">Inter-Branch Stock Transfers</span>
            </label>
            <label className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
              <input type="checkbox" checked={opsSettings.autoSyncBranchesToDiscover} onChange={e => setOpsSettings((p: any) => ({ ...p, autoSyncBranchesToDiscover: e.target.checked }))} className="accent-purple-600" />
              <span className="font-bold text-slate-700">Sync Branches to MedNivo App</span>
            </label>
            <label className="flex items-center space-x-2 px-3 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-100 cursor-pointer">
              <input type="checkbox" checked={opsSettings.shareCentralCatalog} onChange={e => setOpsSettings((p: any) => ({ ...p, shareCentralCatalog: e.target.checked }))} className="accent-purple-600" />
              <span className="font-bold text-slate-700">Share Central Product Catalog</span>
            </label>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Default Branch Hours</label>
              <input
                value={opsSettings.defaultBranchHours}
                onChange={e => setOpsSettings((p: any) => ({ ...p, defaultBranchHours: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-bold"
              />
            </div>
          </div>
        </div>
      </form>
    );
  }

  if (activeView === 'compliance' || activeView === 'security') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            {activeView === 'compliance' ? <ShieldCheck className="w-5 h-5 text-emerald-600" /> : <Lock className="w-5 h-5 text-purple-600" />}
            <span>{activeView === 'compliance' ? 'Pharmacy Verification, Drug Compliance & Batch Traceability' : 'Security, RBAC Tenant Isolation & Audit Trails'}</span>
          </h1>
          <p className="text-xs text-slate-500">
            Schedule H/H1/X blocking, dispensing records, recall management, AES-256 Rx encryption, MFA &amp; immutable audit trails
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-3xl bg-white border border-purple-100"><span className="text-xs font-extrabold text-emerald-700">✓ Drug Licence &amp; RPh Verified</span><p className="text-[11px] text-slate-500 mt-1">Form 20/21 + GSPC Pharmacist credentials active</p></div>
          <div className="p-4 rounded-3xl bg-white border border-purple-100"><span className="text-xs font-extrabold text-purple-700">✓ Schedule H / H1 / X Guards</span><p className="text-[11px] text-slate-500 mt-1">Restricted medicines blocked without Rx verification</p></div>
          <div className="p-4 rounded-3xl bg-white border border-purple-100"><span className="text-xs font-extrabold text-slate-900">✓ Tenant Isolation &amp; TLS 1.3</span><p className="text-[11px] text-slate-500 mt-1">Zero cross-pharmacy business record leakage</p></div>
        </div>

        <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900">Immutable Audit Logs</h2>
            <button type="button" onClick={() => onShowToast('Audit trail exported cleanly')} className="text-xs font-extrabold text-purple-600 flex items-center space-x-1 cursor-pointer">
              <Download className="w-3.5 h-3.5" />
              <span>Export Audit</span>
            </button>
          </div>
          {auditLogs.map(log => (
            <div key={log.id} className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div><strong className="text-purple-700">[{log.module}]</strong> <strong>{log.action}</strong> - {log.detail}</div>
              <span className="text-[10px] font-mono text-slate-500">{log.actor} • {log.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeView === 'integrations') {
    const connectors = [
      { name: 'MedRoute Real-Time API', status: 'Connected', detail: 'Shared DB sync across Mobile App, Website & POS' },
      { name: 'Marg ERP / Existing POS Adapter', status: 'Ready', detail: 'Subject to available POS bridge interface' },
      { name: 'CSV / Excel Bulk Stock Sync', status: 'Active', detail: 'Automated SKU & batch import/export' },
      { name: 'Thermal Printer & Barcode Scanner', status: 'Connected', detail: '80mm ESC/POS & USB/HID EAN-13' },
      { name: 'UPI / Payment Gateway & GST Tally', status: 'Connected', detail: 'Razorpay UPI + GSTR-1/2B export' },
      { name: 'WhatsApp Business, SMS & Email', status: 'Active', detail: 'Customer pickup QR & refill reminders' },
    ];
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <Plug className="w-5 h-5 text-purple-600" />
            <span>API, POS Bridges &amp; Third-Party Integrations</span>
          </h1>
          <p className="text-xs text-slate-500">MedRoute API, Marg adapter, hardware scanners, GST accounting, WhatsApp Business &amp; webhook health</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {connectors.map(c => (
            <div key={c.name} className="p-5 rounded-3xl bg-white border border-purple-100 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">{c.name}</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">{c.status}</span>
              </div>
              <p className="text-xs text-slate-500">{c.detail}</p>
              <button type="button" onClick={() => onShowToast(`Tested ${c.name} webhook successfully`)} className="px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-extrabold flex items-center space-x-1 cursor-pointer">
                <RefreshCw className="w-3 h-3" />
                <span>Test Sync</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeView === 'subscription') {
    const plans = [
      { id: 'FREE_TRIAL' as const, name: 'Free Trial', price: '₹0 / 30d', limits: '1 Branch • 2 Staff • MedRoute Basic' },
      { id: 'STARTER' as const, name: 'Starter', price: '₹799 / mo', limits: '1 Branch • 5 Staff • POS + Expiry' },
      { id: 'GROWTH' as const, name: 'Growth', price: '₹1,499 / mo', limits: '3 Branches • 15 Staff • AI Assistant + OCR' },
      { id: 'PRO' as const, name: 'Pro Enterprise', price: '₹2,999 / mo', limits: 'Unlimited Branches • P2P + API Webhooks' },
    ];
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <CreditCard className="w-5 h-5 text-purple-600" />
            <span>PharmaOS SaaS Subscription &amp; Billing</span>
          </h1>
          <p className="text-xs text-slate-500">Manage Starter / Growth / Pro plan upgrades, branch &amp; user limits, renewal invoices &amp; payment history</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map(p => (
            <div key={p.id} className={`p-5 rounded-3xl border space-y-3 ${selectedPlan === p.id ? 'bg-purple-600 text-white border-purple-600' : 'bg-white border-purple-100'}`}>
              <div className="text-sm font-black">{p.name}</div>
              <div className="text-2xl font-black">{p.price}</div>
              <p className={`text-xs ${selectedPlan === p.id ? 'text-purple-100' : 'text-slate-500'}`}>{p.limits}</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedPlan(p.id);
                  onShowToast(`Switched subscription plan to ${p.name}`);
                }}
                className={`w-full py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                  selectedPlan === p.id ? 'bg-white text-purple-700' : 'bg-purple-50 text-purple-700'
                }`}
              >
                {selectedPlan === p.id ? 'Current Active Plan ✓' : 'Select Plan'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeView === 'support') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
          <h1 className="text-lg font-black text-slate-900 flex items-center space-x-2">
            <HelpCircle className="w-5 h-5 text-purple-600" />
            <span>Help Center, Onboarding Guides &amp; Support Tickets</span>
          </h1>
          <p className="text-xs text-slate-500">User guides, FAQs, system status (99.98% uptime), bug reports &amp; priority pharmacy technical support</p>
        </div>
        <form
          onSubmit={e => {
            e.preventDefault();
            if (!ticketForm.subject.trim()) return;
            onCreateTicket({
              id: `TKT-${Math.floor(205 + Math.random() * 700)}`,
              subject: ticketForm.subject.trim(),
              priority: ticketForm.priority,
              status: 'OPEN',
              createdAt: '2026-11-29',
            });
            setTicketForm({ subject: '', priority: 'MEDIUM' });
          }}
          className="p-4 rounded-3xl bg-white border border-purple-100 flex flex-wrap items-center gap-2.5 shadow-2xs"
        >
          <input required placeholder="Describe support issue or onboarding request..." value={ticketForm.subject} onChange={e => setTicketForm(p => ({ ...p, subject: e.target.value }))} className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
          <select value={ticketForm.priority} onChange={e => setTicketForm(p => ({ ...p, priority: e.target.value as any }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold">
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">+ Create Ticket</button>
        </form>
        <div className="space-y-2.5">
          {tickets.map(t => (
            <div key={t.id} className="p-4 rounded-2xl bg-white border border-purple-100 flex items-center justify-between text-xs shadow-2xs">
              <div><strong className="font-mono text-purple-700">{t.id}</strong> - <strong>{t.subject}</strong> <span className="text-slate-400">({t.createdAt})</span></div>
              <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">{t.priority} • {t.status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeView === 'super-admin') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-3xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-purple-500/30 text-purple-200 text-[10px] font-extrabold uppercase">MedRoute Platform Owner Console</span>
            <h1 className="text-lg font-black mt-1 flex items-center space-x-2">
              <Globe className="w-5 h-5 text-purple-300" />
              <span>Super Admin Network Governance Dashboard</span>
            </h1>
            <p className="text-xs text-slate-300">Platform-wide pharmacies, verification queue, catalogue sync, missions, commissions &amp; API health</p>
          </div>
          <span className="px-3 py-1.5 rounded-2xl bg-emerald-500/20 text-emerald-300 text-xs font-extrabold">
            API Uptime: 99.98%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Registered Pharmacies', val: '1,248', sub: '1,180 Verified • 42 Pending • 26 Suspended' },
            { label: 'Active Branches', val: String(branches.length + 1420), sub: 'Across Gujarat & India' },
            { label: 'Platform Missions', val: '48,920', sub: '96.4% Fulfilment Rate' },
            { label: 'Active Reservations', val: '312', sub: 'Commission: 0% Direct Pickup' },
          ].map(card => (
            <div key={card.label} className="p-4 rounded-3xl bg-white border border-purple-100 space-y-1 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500">{card.label}</span>
              <div className="text-2xl font-black text-slate-900">{card.val}</div>
              <div className="text-[10px] font-semibold text-purple-600">{card.sub}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------------- ACCESS MATRIX ----------------
  return (
    <div className="space-y-5">
      <div className="p-5 rounded-3xl bg-white border border-purple-100 shadow-2xs">
        <h1 className="text-lg font-black text-slate-900">
          Complete Role-Based Dashboard Access Matrix (Active: {activeRole.replace('_', ' ')})
        </h1>
        <p className="text-xs text-slate-500">Click any role below to preview its operational responsibilities and sidebar scope</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ROLE_MATRIX.map(r => {
          const isCurrent = activeRole === r.role;
          return (
            <button
              key={r.role}
              type="button"
              onClick={() => onChangeRole(r.role)}
              className={`p-4 rounded-3xl border text-left transition cursor-pointer flex items-start justify-between gap-3 ${
                isCurrent ? 'bg-purple-600 text-white border-purple-600 shadow-md' : 'bg-white border-purple-100 hover:border-purple-300'
              }`}
            >
              <div>
                <div className="text-sm font-black">{r.title}</div>
                <p className={`text-xs mt-1 ${isCurrent ? 'text-purple-100' : 'text-slate-600'}`}>{r.responsibilities}</p>
                <div className={`text-[10px] font-bold mt-2 ${isCurrent ? 'text-purple-200' : 'text-purple-600'}`}>
                  Scope: {r.allowedModules}
                </div>
              </div>
              {isCurrent && <CheckCircle2 className="w-5 h-5 shrink-0 text-white" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
