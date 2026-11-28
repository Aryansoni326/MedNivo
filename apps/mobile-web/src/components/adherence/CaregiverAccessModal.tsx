import React, { useState } from 'react';
import { 
  CaregiverRelationship, 
  CaregiverPermission, 
  CaregiverAccessLog 
} from '@mednivo/types';
import { 
  ShieldCheck, 
  UserCheck, 
  UserX, 
  Lock, 
  X, 
  Check, 
  Clock, 
  AlertTriangle, 
  UserPlus, 
  Trash2,
  FileText
} from 'lucide-react';

interface CaregiverAccessModalProps {
  targetProfileName: string;
  caregivers: CaregiverRelationship[];
  auditLogs: CaregiverAccessLog[];
  onUpdatePermissions: (relId: string, perms: CaregiverPermission[]) => void;
  onRevokeAccess: (relId: string) => void;
  onInviteCaregiver: (invite: {
    caregiverName: string;
    caregiverPhone: string;
    relationshipLabel: string;
    permissions: CaregiverPermission[];
  }) => void;
  onClose: () => void;
}

export const CaregiverAccessModal: React.FC<CaregiverAccessModalProps> = ({
  targetProfileName,
  caregivers,
  auditLogs,
  onUpdatePermissions,
  onRevokeAccess,
  onInviteCaregiver,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'caregivers' | 'invite' | 'audit'>('caregivers');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLabel, setNewLabel] = useState('Daughter / Family Nurse');
  const [selectedPerms, setSelectedPerms] = useState<CaregiverPermission[]>([
    'VIEW_MEDICINES',
    'LOG_DOSES',
    'ORDER_REFILLS'
  ]);

  const allPermissions: { key: CaregiverPermission; title: string; desc: string }[] = [
    {
      key: 'VIEW_MEDICINES',
      title: 'View Cabinet & Daily Timetable',
      desc: 'Can see active medicines, daily schedule, and refill status.'
    },
    {
      key: 'LOG_DOSES',
      title: 'Mark Doses as Taken',
      desc: 'Can record doses on behalf of the elder when caring in person.'
    },
    {
      key: 'MANAGE_REMINDERS',
      title: 'Manage Dose Timings',
      desc: 'Can adjust reminder time slots when daily routine shifts.'
    },
    {
      key: 'ORDER_REFILLS',
      title: 'Order & Reserve Pharmacy Refills',
      desc: 'Can reserve low-stock medication at local verified Gujarat pharmacies.'
    },
    {
      key: 'RECEIVE_MISSED_ALERTS',
      title: 'Receive Missed Dose Alerts',
      desc: 'Receive immediate courteous notification if scheduled dose is 60m overdue.'
    }
  ];

  const handleTogglePerm = (perm: CaregiverPermission) => {
    if (selectedPerms.includes(perm)) {
      setSelectedPerms(selectedPerms.filter(p => p !== perm));
    } else {
      setSelectedPerms([...selectedPerms, perm]);
    }
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) {
      alert('Please provide caregiver name and phone number');
      return;
    }
    onInviteCaregiver({
      caregiverName: newName.trim(),
      caregiverPhone: newPhone.trim(),
      relationshipLabel: newLabel.trim(),
      permissions: selectedPerms
    });
    setNewName('');
    setNewPhone('');
    setActiveTab('caregivers');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/10 rounded-3xl max-w-lg w-full max-h-[88vh] overflow-hidden flex flex-col text-slate-100 shadow-2xl animate-scaleUp">
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Caregiver Permissions & Consent</h3>
              <p className="text-xs text-slate-400">Managing care for {targetProfileName}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1.5 bg-slate-950 border-b border-white/10 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('caregivers')}
            className={`flex-1 py-2 rounded-xl transition-all ${
              activeTab === 'caregivers' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Active Caregivers ({caregivers.filter(c => c.status === 'ACTIVE').length})
          </button>
          <button
            onClick={() => setActiveTab('invite')}
            className={`flex-1 py-2 rounded-xl transition-all ${
              activeTab === 'invite' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            + Link Caregiver
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`flex-1 py-2 rounded-xl transition-all ${
              activeTab === 'audit' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-white'
            }`}
          >
            Audit Log ({auditLogs.length})
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {activeTab === 'caregivers' && (
            <div className="space-y-3">
              {caregivers.length === 0 ? (
                <div className="py-10 text-center text-slate-400 space-y-2">
                  <UserX className="w-8 h-8 mx-auto text-slate-600" />
                  <p className="font-medium">No caregivers currently linked.</p>
                  <p className="text-[11px] text-slate-500">You have full autonomous control over your cabinet.</p>
                </div>
              ) : (
                caregivers.map(cg => {
                  const isActive = cg.status === 'ACTIVE';

                  return (
                    <div
                      key={cg.id}
                      className={`p-4 rounded-2xl border space-y-3 transition-all ${
                        isActive
                          ? 'bg-slate-950/60 border-purple-500/30 shadow-md'
                          : 'bg-slate-950/30 border-white/5 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-0.5">
                          <div className="flex items-center space-x-2">
                            <h4 className="font-bold text-white text-sm">{cg.caregiverName}</h4>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                            }`}>
                              {cg.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">{cg.relationshipLabel} * {cg.caregiverPhone}</p>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Consent: {cg.consentVersion} (Granted {new Date(cg.grantedAt).toLocaleDateString()})
                          </span>
                        </div>

                        {isActive && (
                          <button
                            onClick={() => {
                              if (confirm(`Immediately revoke caregiving access for ${cg.caregiverName}? All permissions will be stripped at once.`)) {
                                onRevokeAccess(cg.id);
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/30 text-rose-300 font-bold text-xs transition-all flex items-center space-x-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Revoke Access</span>
                          </button>
                        )}
                      </div>

                      {/* Granular Permissions List */}
                      {isActive && (
                        <div className="pt-2 border-t border-white/5 space-y-1.5">
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                            Granular Permissions:
                          </span>
                          <div className="grid grid-cols-1 gap-1">
                            {allPermissions.map(p => {
                              const hasPerm = cg.permissions.includes(p.key);
                              return (
                                <div 
                                  key={p.key}
                                  className="flex items-center justify-between text-[11px] py-0.5 text-slate-300"
                                >
                                  <span>{p.title}</span>
                                  <span className={hasPerm ? 'text-emerald-400 font-bold' : 'text-slate-600'}>
                                    {hasPerm ? '✓ Enabled' : '- Disabled'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'invite' && (
            <form onSubmit={handleSendInvite} className="space-y-3.5">
              <div className="p-3.5 rounded-2xl bg-purple-950/20 border border-purple-500/30 text-purple-200 space-y-1 text-xs">
                <p className="font-bold">Granular, Consent-Based Caregiving</p>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Caregivers can only view and act on permissions you explicitly check. 
                  Access can be immediately revoked at any time with zero retention.
                </p>
              </div>

              <div>
                <label className="text-[11px] text-slate-400">Caregiver Full Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Aarav Mehta (Son)"
                  className="w-full mt-1 p-2.5 rounded-xl bg-slate-950 border border-white/10 text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400">Phone Number (For verification & alerts)</label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full mt-1 p-2.5 rounded-xl bg-slate-950 border border-white/10 text-white outline-none font-mono"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="text-[11px] text-slate-400 font-bold">Select Granular Permissions</label>
                <div className="space-y-2">
                  {allPermissions.map(p => {
                    const isChecked = selectedPerms.includes(p.key);
                    return (
                      <label 
                        key={p.key}
                        onClick={() => handleTogglePerm(p.key)}
                        className={`p-3 rounded-xl border flex items-start space-x-2.5 cursor-pointer transition-all ${
                          isChecked 
                            ? 'bg-purple-950/30 border-purple-500 text-white' 
                            : 'bg-slate-950/50 border-white/10 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          readOnly
                          className="mt-0.5 w-4 h-4 rounded text-purple-500 focus:ring-purple-400 bg-slate-950 border-white/20"
                        />
                        <div className="space-y-0.5">
                          <p className="font-bold text-xs">{p.title}</p>
                          <p className="text-[10px] text-slate-400">{p.desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-bold text-sm shadow-xl hover:brightness-110 transition-all flex items-center justify-center space-x-1.5"
                style={{ minHeight: '52px' }}
              >
                <UserPlus className="w-4 h-4" />
                <span>Link Caregiver with Consent</span>
              </button>
            </form>
          )}

          {activeTab === 'audit' && (
            <div className="space-y-2">
              <div className="flex items-center space-x-1.5 text-xs text-slate-300 font-bold mb-1">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Immutable Caregiver Access Audit Trail</span>
              </div>

              {auditLogs.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">No caregiver access recorded yet.</div>
              ) : (
                auditLogs.map(log => (
                  <div 
                    key={log.id}
                    className="p-3 rounded-xl bg-slate-950/60 border border-white/5 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{log.caregiverName}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {new Date(log.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-slate-300">{log.details}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-500">
                      <span className="font-mono">{log.action}</span>
                      <span>IP: {log.ipMasked || '103.24.***.***'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-white/10 bg-slate-950/80">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-semibold text-xs hover:bg-slate-700 transition-all"
          >
            Close Caregiver Manager
          </button>
        </div>
      </div>
    </div>
  );
};
