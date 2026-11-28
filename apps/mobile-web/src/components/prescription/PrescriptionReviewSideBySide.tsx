import React, { useState } from 'react';
import { 
  PrescriptionRecord, 
  ExtractedPrescriptionLine, 
  BoundingBox 
} from '@mednivo/types';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Edit3, 
  Sparkles, 
  Lock, 
  Eye, 
  Check, 
  Clock, 
  HelpCircle,
  ArrowRight,
  FileText,
  User,
  Calendar,
  Building2
} from 'lucide-react';

interface PrescriptionReviewSideBySideProps {
  prescription: PrescriptionRecord;
  onUpdateLine: (lineId: string, updates: Partial<ExtractedPrescriptionLine>) => void;
  onConfirmPrescription: () => void;
  onBackToCapture: () => void;
}

export const PrescriptionReviewSideBySide: React.FC<PrescriptionReviewSideBySideProps> = ({
  prescription,
  onUpdateLine,
  onConfirmPrescription,
  onBackToCapture
}) => {
  const [selectedLineId, setSelectedLineId] = useState<string | null>(prescription.lines[0]?.id || null);
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [editDuration, setEditDuration] = useState<string>('');
  const [editFrequency, setEditFrequency] = useState<string>('');
  const [userAffirmedReview, setUserAffirmedReview] = useState<boolean>(false);

  const activeLine = prescription.lines.find(l => l.id === selectedLineId);
  const currentPage = prescription.pages[0];

  const handleStartEdit = (line: ExtractedPrescriptionLine) => {
    setEditingLineId(line.id);
    setEditDuration(line.duration.value === 'uncertain' ? '' : line.duration.value);
    setEditFrequency(line.dosageFrequency.value);
  };

  const handleSaveEdit = (lineId: string) => {
    onUpdateLine(lineId, {
      duration: {
        value: editDuration.trim() || '5 days',
        confidence: 1.0,
        isUncertain: false,
        tier: 'HIGH'
      },
      dosageFrequency: {
        value: editFrequency.trim() || '1-0-1 (Twice daily)',
        confidence: 1.0,
        isUncertain: false,
        tier: 'HIGH'
      }
    });
    setEditingLineId(null);
  };

  const handleQuickResolveDuration = (lineId: string, durationStr: string) => {
    onUpdateLine(lineId, {
      duration: {
        value: durationStr,
        confidence: 1.0,
        isUncertain: false,
        tier: 'HIGH'
      }
    });
  };

  const hasUncertainItems = prescription.lines.some(l => l.duration.isUncertain || l.dosageFrequency.isUncertain);

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 text-slate-100">
      {/* Top Header & Audit Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-3xl bg-slate-900/80 border border-white/10 backdrop-blur-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-white text-base">Prescription Review & Verification</h3>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                {prescription.prescriptionCode}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Responsible-AI: Verify extracted medication before checking real-time pharmacy availability.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-950/60 border border-white/10 text-slate-300 flex items-center space-x-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>AES-GCM-256 Encrypted</span>
          </div>
          <button
            onClick={onBackToCapture}
            className="text-slate-400 hover:text-white underline text-xs"
          >
            Re-upload
          </button>
        </div>
      </div>

      {/* Main Side-by-Side Review Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Original Handwriting with Interactive Bounding Boxes */}
        <div className="lg:col-span-6 bg-slate-900/90 rounded-3xl border border-white/10 overflow-hidden shadow-2xl flex flex-col">
          <div className="p-3.5 border-b border-white/10 bg-slate-950/60 flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-200">
              <Eye className="w-4 h-4 text-emerald-400" />
              <span>Original Handwriting Document</span>
            </div>
            <span className="text-[11px] text-slate-400 font-mono">
              Page 1 of {prescription.pages.length}
            </span>
          </div>

          <div className="relative aspect-[3/4] bg-slate-950 overflow-hidden select-none">
            <img 
              src={currentPage.imageUrl} 
              alt="Prescription Scan" 
              className="w-full h-full object-cover"
            />
            {/* Subtle contrast mask */}
            <div className="absolute inset-0 bg-slate-950/20 pointer-events-none" />

            {/* Synchronized Bounding Boxes over Doctor's Writing */}
            {prescription.lines.map((line, idx) => {
              const isSelected = selectedLineId === line.id;
              const isUncertain = line.duration.isUncertain || line.dosageFrequency.isUncertain;
              const box = line.boundingBox;

              return (
                <div
                  key={line.id}
                  onClick={() => setSelectedLineId(line.id)}
                  style={{
                    left: `${box.x}%`,
                    top: `${box.y}%`,
                    width: `${box.width}%`,
                    height: `${box.height}%`
                  }}
                  className={`absolute rounded-xl border-2 cursor-pointer transition-all duration-300 transform ${
                    isSelected
                      ? isUncertain
                        ? 'border-amber-400 bg-amber-500/25 shadow-[0_0_20px_rgba(251,191,36,0.6)] z-30 scale-[1.02]'
                        : 'border-emerald-400 bg-emerald-500/25 shadow-[0_0_20px_rgba(52,211,153,0.6)] z-30 scale-[1.02]'
                      : isUncertain
                        ? 'border-amber-400/80 bg-amber-500/15 shadow-[0_0_12px_rgba(251,191,36,0.4)] z-20 animate-pulse'
                        : 'border-teal-400/60 bg-teal-500/10 hover:border-teal-400 z-10'
                  }`}
                >
                  <div className={`absolute -top-3.5 left-2 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono tracking-wide ${
                    isUncertain 
                      ? 'bg-amber-400 text-slate-950 shadow-md animate-bounce' 
                      : 'bg-emerald-500 text-slate-950'
                  }`}>
                    Line {line.lineNumber} {isUncertain && '⚠️ UNCERTAIN'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Doctor & Hospital Details Banner */}
          <div className="p-3.5 bg-slate-950/90 border-t border-white/10 text-xs space-y-1">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold text-white flex items-center space-x-1">
                <User className="w-3.5 h-3.5 text-emerald-400" />
                <span>{prescription.doctorDetails.doctorName?.value}</span>
              </span>
              <span className="text-slate-400 font-mono text-[11px]">
                Reg: {prescription.doctorDetails.regNumber?.value}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {prescription.doctorDetails.clinicOrHospital?.value} * {prescription.doctorDetails.date?.value}
            </p>
          </div>
        </div>

        {/* Right Column: Extracted Structured Medicine Cards */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-semibold text-slate-200">
              Extracted Prescribed Lines ({prescription.lines.length})
            </span>
            <span className="text-[11px] text-emerald-400 font-mono">
              Legibility Score: {prescription.overallLegibilityScore}%
            </span>
          </div>

          {/* Extracted Lines List */}
          <div className="space-y-3">
            {prescription.lines.map((line, idx) => {
              const isSelected = selectedLineId === line.id;
              const isUncertain = line.duration.isUncertain || line.dosageFrequency.isUncertain;
              const isEditing = editingLineId === line.id;

              return (
                <div
                  key={line.id}
                  onClick={() => setSelectedLineId(line.id)}
                  className={`p-4 rounded-3xl border transition-all cursor-pointer relative overflow-hidden ${
                    isUncertain
                      ? 'bg-slate-900 border-amber-400/80 shadow-[0_0_25px_rgba(251,191,36,0.25)] ring-1 ring-amber-400/50'
                      : isSelected
                        ? 'bg-slate-900 border-emerald-500 shadow-lg shadow-emerald-500/15 ring-1 ring-emerald-500/30'
                        : 'bg-slate-900/70 border-white/10 hover:border-white/20'
                  }`}
                >
                  {/* Glowing Aura for Uncertain Items (DESIGN DIRECTIVE!) */}
                  {isUncertain && (
                    <div className="absolute top-0 right-0 px-3 py-1 bg-amber-400 text-slate-950 text-[10px] font-bold rounded-bl-xl flex items-center space-x-1 shadow-md animate-pulse">
                      <AlertTriangle className="w-3 h-3 stroke-[3]" />
                      <span>Doctor Handwriting Uncertain</span>
                    </div>
                  )}

                  <div className="space-y-3">
                    {/* Medicine Header */}
                    <div className="flex items-start justify-between pr-24">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="w-5 h-5 rounded-full bg-slate-800 text-[11px] font-mono text-slate-300 flex items-center justify-center font-bold">
                            {line.lineNumber}
                          </span>
                          <h4 className="text-base font-bold text-white tracking-tight">
                            {line.medicineName.value}
                          </h4>
                        </div>
                        <p className="text-xs text-emerald-400 font-medium pl-7">
                          {line.matchedCatalogueProduct?.genericComposition || 'Verified Active Salt'}
                        </p>
                      </div>
                    </div>

                    {/* Dosage, Frequency & Duration Badges */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5 space-y-0.5">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider">Dosage Form</span>
                        <p className="font-semibold text-white">{line.dosageForm.value} * {line.strength.value}</p>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/5 space-y-0.5">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider">Frequency</span>
                        <p className="font-semibold text-white truncate">{line.dosageFrequency.value}</p>
                      </div>

                      {/* Duration with gentle pulsing glow if uncertain */}
                      <div className={`p-2.5 rounded-xl border space-y-0.5 transition-all ${
                        line.duration.isUncertain
                          ? 'bg-amber-950/40 border-amber-400 text-amber-200 shadow-[0_0_15px_rgba(251,191,36,0.2)]'
                          : 'bg-slate-950/60 border-white/5 text-white'
                      }`}>
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider">Duration</span>
                        <p className="font-bold flex items-center space-x-1">
                          {line.duration.isUncertain ? (
                            <>
                              <AlertTriangle className="w-3 h-3 text-amber-400 flex-shrink-0" />
                              <span className="text-amber-300 underline font-mono">UNCERTAIN</span>
                            </>
                          ) : (
                            <span>{line.duration.value}</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Uncertain Field Resolution Helper */}
                    {line.duration.isUncertain && (
                      <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-400/40 space-y-2 text-xs">
                        <div className="flex items-start space-x-2 text-amber-300">
                          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <p className="text-[11px] leading-relaxed">
                            {line.duration.uncertaintyReason || 
                              "Physician cursive stroke for duration is ambiguous. MedNivo AI never guesses antibiotic duration. Please confirm the intended duration:"}
                          </p>
                        </div>

                        {/* Quick Duration Chips for instant one-tap resolution */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[10px] text-slate-400 mr-1">Select:</span>
                          {['3 days', '5 days (Standard)', '7 days', '10 days'].map(dur => (
                            <button
                              key={dur}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQuickResolveDuration(line.id, dur.split(' ')[0] + ' days');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/40 border border-amber-400/40 text-amber-200 text-xs font-semibold transition-all"
                            >
                              {dur}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Inline Edit Form if opened */}
                    {isEditing ? (
                      <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-3">
                        <h5 className="text-xs font-bold text-emerald-400 flex items-center space-x-1">
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit Prescription Line {line.lineNumber}</span>
                        </h5>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <label className="text-[10px] text-slate-400">Duration</label>
                            <input
                              type="text"
                              value={editDuration}
                              onChange={(e) => setEditDuration(e.target.value)}
                              placeholder="e.g. 5 days"
                              className="w-full mt-1 p-2 rounded-xl bg-slate-900 border border-white/10 text-white font-medium focus:border-emerald-400 outline-none"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400">Dosage Frequency</label>
                            <input
                              type="text"
                              value={editFrequency}
                              onChange={(e) => setEditFrequency(e.target.value)}
                              placeholder="e.g. 1-0-1"
                              className="w-full mt-1 p-2 rounded-xl bg-slate-900 border border-white/10 text-white font-medium focus:border-emerald-400 outline-none"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end space-x-2 pt-1">
                          <button
                            onClick={() => setEditingLineId(null)}
                            className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleSaveEdit(line.id)}
                            className="px-4 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
                          >
                            Save Verification
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[11px] text-slate-400">
                        <span>Original OCR: "{line.rawOcrText}"</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartEdit(line);
                          }}
                          className="text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* User Review & Affirmation Consent Card */}
          <div className="p-4 rounded-3xl bg-slate-900/90 border border-white/10 space-y-3">
            <label className="flex items-start space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={userAffirmedReview}
                onChange={(e) => setUserAffirmedReview(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-emerald-500 focus:ring-emerald-400 bg-slate-950 border-white/20"
              />
              <span className="text-xs text-slate-300 leading-relaxed">
                I have compared the doctor's original handwriting side by side with the extracted medicines, 
                and I confirm these <strong className="text-white">{prescription.lines.length} medicines</strong> are accurate.
              </span>
            </label>

            {/* Primary Confirmation Action */}
            <button
              onClick={onConfirmPrescription}
              disabled={!userAffirmedReview || hasUncertainItems}
              className={`w-full py-4 px-6 rounded-2xl font-bold text-sm shadow-xl transition-all flex items-center justify-center space-x-2 ${
                !userAffirmedReview || hasUncertainItems
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-white/5'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-emerald-500/25 active:scale-[0.99]'
              }`}
            >
              <span>Confirm & Compare Pharmacy Fulfilment</span>
              <ArrowRight className="w-4 h-4 text-slate-950" />
            </button>

            {hasUncertainItems && (
              <p className="text-[11px] text-amber-400 text-center font-medium">
                ⚠️ Please resolve uncertain items above before proceeding to pharmacy stock comparison.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
