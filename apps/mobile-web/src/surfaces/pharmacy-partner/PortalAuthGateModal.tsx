import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, KeyRound, ArrowRight, ArrowLeft, Store } from 'lucide-react';
import { RegisteredPharmacyTenant } from '../../services/mednivoSaasDb';
import { mednivoApi } from '../../api-client/mednivoApi';
import { forceSyncSaasDbNow } from '../../services/mednivoSaasDb';
import { TwinSquareLoader } from '../../shared/components/TwinSquareLoader';

export type MedNivoPortalType =
  | 'POS_SOFTWARE'
  | 'OWNER_ADMIN'
  | 'SUPER_STAFF_ADMIN'
  | 'SUPER_ADMIN';

export const PORTAL_CREDENTIALS: Record<
  MedNivoPortalType,
  {
    routePath: string;
    label: string;
    subtitle: string;
    usernames: string[];
    defaultUser: string;
    defaultPass: string;
    audience: string;
  }
> = {
  POS_SOFTWARE: {
    routePath: '/',
    label: 'Pharmacy Software (POS Billing)',
    subtitle: 'Counter Billing & Professional GST Invoice Printing',
    usernames: ['MedNivo POS Counter', 'MedNivo POS', 'pos'],
    defaultUser: 'MedNivo POS Counter',
    defaultPass: 'MedNivo@123',
    audience: 'Pharmacy Counter POS',
  },
  OWNER_ADMIN: {
    routePath: '/OwnerAdmin',
    label: 'MedNivo Owner Admin',
    subtitle: 'Complete Pharmacy Management: Stocks, Medicines, Purchases, MedRoute, Staff & GST Returns',
    usernames: ['MedNivo Owner Admin', 'MedNivo OwnerAdmin', 'owneradmin'],
    defaultUser: 'MedNivo Owner Admin',
    defaultPass: 'MedNivo@123',
    audience: 'Registered Pharmacy SaaS Portal',
  },
  SUPER_STAFF_ADMIN: {
    routePath: '/SuperStaffAdmin',
    label: 'MedNivo Super Staff Admin',
    subtitle: 'Pharmacy Approvals, Encrypted Profile Ops & Omni-Channel Support Desk',
    usernames: ['MedNivo SuperStaff Admin', 'MedNivo SuperStaffAdmin', 'superstaff'],
    defaultUser: 'MedNivo SuperStaff Admin',
    defaultPass: 'MedNivo@Staff2027',
    audience: 'MedNivo Operations Team',
  },
  SUPER_ADMIN: {
    routePath: '/SuperAdmin',
    label: 'MedNivo Super Admin',
    subtitle: 'Founder Executive Console • Open/Closed Pharmacies, Users & Live Revenue',
    usernames: ['MedNivo Super Admin', 'MedNivo SuperAdmin', 'superadmin'],
    defaultUser: 'MedNivo Super Admin',
    defaultPass: 'MedNivo@1030',
    audience: 'MedNivo Founder Only',
  },
};

export function resolvePortalFromPath(pathname: string): MedNivoPortalType {
  const clean = (pathname.toLowerCase().replace(/\/+$/, '') || '/').replace(/-/g, '');
  if (clean === '/superadmin') return 'SUPER_ADMIN';
  if (clean === '/superstaffadmin') return 'SUPER_STAFF_ADMIN';
  if (clean === '/owneradmin') return 'OWNER_ADMIN';
  return 'POS_SOFTWARE';
}

export interface NewPharmacyRegistrationPayload {
  pharmacyName: string;
  ownerName: string;
  city: string;
  address: string;
  phone: string;
  gstin: string;
  drugLicenseForm20: string;
  drugLicenseForm21: string;
  password: string;
}

interface PortalLoginScreenProps {
  portal: MedNivoPortalType;
  tenants?: RegisteredPharmacyTenant[];
  onAuthenticated: (portal: MedNivoPortalType, branchId?: string, staffId?: string) => void;
  onRegisterPharmacy?: (payload: NewPharmacyRegistrationPayload) => string;
  onBackToPos?: () => void;
}

export const PortalLoginScreen: React.FC<PortalLoginScreenProps> = ({
  portal,
  tenants = [],
  onAuthenticated,
  onRegisterPharmacy,
  onBackToPos,
}) => {
  const cfg = PORTAL_CREDENTIALS[portal];
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Pharmacy SaaS Registration state (for Owner Admin)
  const [regForm, setRegForm] = useState<NewPharmacyRegistrationPayload>({
    pharmacyName: '',
    ownerName: '',
    city: 'Ahmedabad',
    address: '',
    phone: '',
    gstin: '',
    drugLicenseForm20: '',
    drugLicenseForm21: '',
    password: '',
  });

  useEffect(() => {
    setMode('LOGIN');
    setUsername('');
    setPassword('');
    setError(null);
  }, [portal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    const u = username.trim().toLowerCase();

    try {
      // 1. Pharmacy Software (Staff OR Owner Admin credentials)
      if (portal === 'POS_SOFTWARE') {
        const targetBranch = tenants[0]?.branchId || localStorage.getItem('mednivo_active_tenant_branch') || 'no_approved_pharmacy';
        let emailMatched = false;

        try {
          const raw = localStorage.getItem(`mednivo_staff_accounts_${targetBranch}`);
          if (raw) {
            const staffList = JSON.parse(raw) as Array<{
              id: string;
              email?: string;
              billingPassword?: string;
              isActive?: boolean;
            }>;
            const staffByEmail = staffList.find(
              s => s.isActive !== false && s.email && s.email.trim().toLowerCase() === u
            );
            if (staffByEmail) {
              emailMatched = true;
              if (staffByEmail.billingPassword === password) {
                onAuthenticated(portal, targetBranch, staffByEmail.id);
                return;
              }
            }
          }
        } catch {
          // ignore parse errors
        }

        try {
          const localOwnerEmail = (localStorage.getItem(`mednivo_tenant_email_${targetBranch}`) || '').toLowerCase();
          const localOwnerPwd = localStorage.getItem(`mednivo_tenant_pwd_${targetBranch}`) || '';
          if (localOwnerEmail && localOwnerEmail === u) {
            emailMatched = true;
            if (localOwnerPwd && localOwnerPwd === password) {
              onAuthenticated(portal, targetBranch, 'OWNER_STAFF');
              return;
            }
          }
        } catch {
          // ignore
        }

        if (u.includes('@')) {
          try {
            const res = await mednivoApi.ownerLogin({ email: u, password });
            if (res?.verified) {
              await forceSyncSaasDbNow();
              onAuthenticated(portal, res.pharmacyId, 'OWNER_STAFF');
              return;
            }
          } catch (err: any) {
            const msg = String(err?.message || '');
            if (msg.toLowerCase().includes('incorrect password') || err?.status === 401) {
              setError('Incorrect password. Please check your password and try again.');
              return;
            }
            if (msg.toLowerCase().includes('failed to fetch')) {
              setError('Unable to reach server right now. Please ensure the MedNivo API server is running and try again.');
              return;
            }
          }
        }

        setError(
          emailMatched
            ? 'Incorrect password. Please check your password and try again.'
            : 'Invalid staff or Owner Admin email. No account found for this pharmacy.'
        );
        return;
      }

      // 2. Owner Admin (Local Tenant OR PostgreSQL Owner Login)
      if (portal === 'OWNER_ADMIN') {
        let matchedAnyEmailOrTenant = false;
        const matchedTenant = tenants.find(t => {
          let customEmail = '';
          try {
            customEmail = (localStorage.getItem(`mednivo_tenant_email_${t.branchId}`) || '').toLowerCase();
          } catch {
            // ignore
          }
          return (
            t.branchId.toLowerCase() === u ||
            t.pharmacyName.toLowerCase() === u ||
            t.gstin.toLowerCase() === u ||
            (customEmail !== '' && customEmail === u)
          );
        });

        if (matchedTenant) {
          matchedAnyEmailOrTenant = true;
          let tenantPwd = '';
          try {
            tenantPwd = localStorage.getItem(`mednivo_tenant_pwd_${matchedTenant.branchId}`) || '';
          } catch {
            // ignore
          }
          if (tenantPwd && password === tenantPwd) {
            onAuthenticated(portal, matchedTenant.branchId);
            return;
          }
        }

        if (u.includes('@')) {
          try {
            const res = await mednivoApi.ownerLogin({ email: u, password });
            if (res?.verified) {
              try {
                localStorage.setItem(`mednivo_tenant_email_${res.pharmacyId}`, u);
                localStorage.setItem(`mednivo_tenant_pwd_${res.pharmacyId}`, password);
                localStorage.setItem('mednivo_active_tenant_branch', res.pharmacyId);
              } catch {
                // ignore
              }
              await forceSyncSaasDbNow();
              onAuthenticated(portal, res.pharmacyId);
              return;
            }
          } catch (err: any) {
            const msg = String(err?.message || '');
            if (msg.toLowerCase().includes('incorrect password') || err?.status === 401) {
              setError('Incorrect password. Please check your password and try again.');
              return;
            }
            if (msg.toLowerCase().includes('not registered') || err?.status === 404) {
              setError('Email not found. You have not registered your pharmacy yet.');
              return;
            }
            if (msg.toLowerCase().includes('failed to fetch')) {
              setError('Unable to reach server right now. Please ensure the MedNivo API server is running and try again.');
              return;
            }
          }
        }

        const validDefaultUser = cfg.usernames.some(allowed => allowed.toLowerCase() === u);
        if (validDefaultUser) {
          matchedAnyEmailOrTenant = true;
          if (password === cfg.defaultPass) {
            onAuthenticated(portal, tenants[0]?.branchId || 'branch_01');
            return;
          }
        }

        setError(
          matchedAnyEmailOrTenant
            ? 'Incorrect password. Please check your password and try again.'
            : 'Email / Pharmacy ID not found. Please check your email or register your pharmacy.'
        );
        return;
      }

      // 3. Super Staff Admin / Super Admin
      const validUser = cfg.usernames.some(allowed => allowed.toLowerCase() === u);
      let expectedPass = cfg.defaultPass;
      try {
        const savedPwd = localStorage.getItem(`mednivo_portal_pwd_${portal}`);
        if (savedPwd) expectedPass = savedPwd;
      } catch {
        // ignore
      }
      if (!validUser) {
        setError('Invalid username. No admin account found with that username.');
      } else if (password !== expectedPass) {
        setError('Incorrect password. Please check your password and try again.');
      } else {
        onAuthenticated(portal, tenants[0]?.branchId || 'branch_01');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRegisterPharmacy) return;
    const valid8 =
      regForm.password.length >= 8 &&
      /^[A-Za-z0-9]+$/.test(regForm.password) &&
      /[A-Za-z]/.test(regForm.password) &&
      /[0-9]/.test(regForm.password);
    if (!valid8) {
      setError('Password must be at least 8 alphanumeric characters (letters + numbers).');
      return;
    }
    const newBranchId = onRegisterPharmacy(regForm);
    onAuthenticated('OWNER_ADMIN', newBranchId);
  };

  return (
    <div className="min-h-screen bg-[#FAF8FF] flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md rounded-3xl bg-white border border-purple-200 shadow-2xl shadow-purple-500/10 overflow-hidden">
        <div className="px-6 py-5 bg-[#FAF8FF] border-b border-purple-100 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <img src="/mednivo-logo.png" alt="MedNivo" className="h-10 w-auto object-contain" />
            <div>
              <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-black uppercase">
                {cfg.audience}
              </span>
              <h1 className="text-base font-black text-slate-900 mt-0.5">
                {mode === 'REGISTER' ? 'Register Pharmacy on MedNivo' : cfg.label}
              </h1>
            </div>
          </div>
          {onBackToPos && (
            <button
              type="button"
              onClick={onBackToPos}
              className="p-2 rounded-xl hover:bg-purple-100 text-purple-700 cursor-pointer"
              title="Back to Pharmacy POS"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {mode === 'LOGIN' ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <p className="text-xs text-slate-500">{cfg.subtitle}</p>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {portal === 'POS_SOFTWARE'
                  ? 'Staff / Owner Email'
                  : portal === 'OWNER_ADMIN'
                    ? 'Owner Email / Pharmacy ID'
                    : 'Username'}
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder={
                  portal === 'POS_SOFTWARE'
                    ? 'Enter staff or owner email'
                    : portal === 'OWNER_ADMIN'
                      ? 'Enter owner email or pharmacy ID'
                      : 'Enter username'
                }
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Password</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-purple-500 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  placeholder="Enter portal password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            {(portal === 'SUPER_ADMIN' || portal === 'SUPER_STAFF_ADMIN') && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800 flex items-start space-x-2">
                <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  Zero-Knowledge Privacy Enforced: Pharmacy financials and individual consumer data remain AES-256 encrypted.
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 disabled:opacity-80 text-white text-xs font-extrabold flex items-center justify-center space-x-2 shadow-sm cursor-pointer"
            >
              {isSubmitting ? (
                <TwinSquareLoader size="sm" light label={`Signing in to ${cfg.label}...`} />
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Sign In to {cfg.label}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {portal === 'OWNER_ADMIN' && onRegisterPharmacy && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode('REGISTER');
                }}
                className="w-full py-2.5 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-purple-700 text-xs font-extrabold flex items-center justify-center space-x-1.5 hover:bg-purple-50 cursor-pointer"
              >
                <Store className="w-4 h-4" />
                <span>New Pharmacy? Register on MedNivo SaaS →</span>
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="p-6 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input required placeholder="Pharmacy Trade Name *" value={regForm.pharmacyName} onChange={e => setRegForm(p => ({ ...p, pharmacyName: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input required placeholder="Owner / Reg. Pharmacist *" value={regForm.ownerName} onChange={e => setRegForm(p => ({ ...p, ownerName: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input required placeholder="Phone *" value={regForm.phone} onChange={e => setRegForm(p => ({ ...p, phone: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input required placeholder="City *" value={regForm.city} onChange={e => setRegForm(p => ({ ...p, city: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input required placeholder="GSTIN *" value={regForm.gstin} onChange={e => setRegForm(p => ({ ...p, gstin: e.target.value.toUpperCase() }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
              <input required placeholder="Full Store Address *" value={regForm.address} onChange={e => setRegForm(p => ({ ...p, address: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
              <input required placeholder="Drug Licence Form 20 *" value={regForm.drugLicenseForm20} onChange={e => setRegForm(p => ({ ...p, drugLicenseForm20: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
              <input required placeholder="Drug Licence Form 21 *" value={regForm.drugLicenseForm21} onChange={e => setRegForm(p => ({ ...p, drugLicenseForm21: e.target.value }))} className="px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 font-mono text-xs font-bold" />
              <input required type="password" placeholder="Owner Password (8+ Alphanumeric) *" value={regForm.password} onChange={e => setRegForm(p => ({ ...p, password: e.target.value }))} className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold" />
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            <button type="submit" className="w-full py-2.5 rounded-2xl bg-purple-600 text-white text-xs font-extrabold cursor-pointer">
              Register Pharmacy &amp; Open Owner Admin →
            </button>
            <button type="button" onClick={() => setMode('LOGIN')} className="w-full py-2 text-xs font-bold text-slate-500 hover:text-purple-700 cursor-pointer">
              ← Back to Owner Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
