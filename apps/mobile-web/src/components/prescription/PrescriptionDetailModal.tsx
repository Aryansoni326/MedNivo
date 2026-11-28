import React from 'react';
import { PrescriptionRecord } from '@mednivo/types';
import { 
  ShieldCheck, 
  Lock, 
  FileText, 
  Calendar, 
  Clock, 
  X, 
  User, 
  Building2, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';

interface PrescriptionDetailModalProps {
  prescription: PrescriptionRecord;
  onClose: () => void;
}

export const PrescriptionDetailModal: React.FC<PrescriptionDetailModalProps> = ({
  prescription,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/10 rounded-3xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col text-slate-100 shadow-2xl animate-scaleUp">
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm">Prescription Security & Audit Detail</h3>
              <p className="text-[10px] text-slate-400 font-mono">{prescription.prescriptionCode}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Status & Doctor Details */}
          <div className="p-3.5 rounded-2xl bg-slate-950/50 border border-white/5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Prescribing Physician</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                {prescription.status}
              </span>
            </div>
            <p className="font-bold text-white text-sm">
              {prescription.doctorDetails.doctorName?.value || 'Dr. Rajesh Shah, MD'}
            </p>
            <p className="text-slate-400 text-[11px]">
              {prescription.doctorDetails.clinicOrHospital?.value} * Reg: {prescription.doctorDetails.regNumber?.value}
            </p>
          </div>

          {/* Encryption & Sovereignty Guarantee */}
          <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 space-y-1.5 text-emerald-300">
            <div className="flex items-center space-x-1.5 font-bold text-emerald-400">
              <Lock className="w-3.5 h-3.5" />
              <span>Cryptographic Storage Guarantee</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Prescription image stored encrypted via <strong>AES-GCM-256</strong>. 
              Zero medical records are sold, traded, or shared with third-party advertisers. 
              Data shared strictly with verified dispensing pharmacists upon token presentation.
            </p>
          </div>

          {/* Prescribed Medicines Summary */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider">
              Verified Prescribed Medications ({prescription.lines.length})
            </h4>
            <div className="space-y-1.5">
              {prescription.lines.map(line => (
                <div 
                  key={line.id}
                  className="p-2.5 rounded-xl bg-slate-950/40 border border-white/5 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-white">{line.medicineName.value}</p>
                    <span className="text-[10px] text-slate-400">
                      {line.dosageFrequency.value} * {line.duration.value}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400">
                    {Math.round(line.medicineName.confidence * 100)}% verified
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Cryptographic Access Audit Logs */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center space-x-1.5 text-xs font-bold text-white">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Immutable Access Audit Log ({prescription.accessLogs.length} Events)</span>
            </div>

            <div className="space-y-1.5">
              {prescription.accessLogs.map(log => (
                <div 
                  key={log.id}
                  className="p-2.5 rounded-xl bg-slate-950/40 border border-white/5 text-[11px] space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{log.actorName}</span>
                    <span className="font-mono text-[10px] text-slate-500">
                      {new Date(log.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400 text-[10px]">
                    <span>Purpose: {log.purpose}</span>
                    <span className="font-mono">{log.actorType}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-white/10 bg-slate-950/80">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-semibold text-xs hover:bg-slate-700 transition-all"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
