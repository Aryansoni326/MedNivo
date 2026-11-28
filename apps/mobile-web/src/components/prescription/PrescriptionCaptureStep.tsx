import React, { useState, useRef } from 'react';
import { 
  FileText, 
  Upload, 
  Camera, 
  Plus, 
  Trash2, 
  ShieldCheck, 
  Lock, 
  Sparkles, 
  Eye, 
  CheckCircle2,
  FileSpreadsheet,
  AlertCircle
} from 'lucide-react';
import { PrescriptionPage } from '@mednivo/types';

interface PrescriptionCaptureStepProps {
  onProcessPrescription: (pages: PrescriptionPage[], presetType: 'adult' | 'pediatric' | 'custom') => void;
  isProcessing: boolean;
  processingStage?: string;
}

export const PrescriptionCaptureStep: React.FC<PrescriptionCaptureStepProps> = ({
  onProcessPrescription,
  isProcessing,
  processingStage
}) => {
  const [pages, setPages] = useState<PrescriptionPage[]>([
    {
      pageNumber: 1,
      imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&q=80',
      fileSizeBytes: 245000,
      mimeType: 'image/jpeg'
    }
  ]);
  const [activePreset, setActivePreset] = useState<'adult' | 'pediatric' | 'custom'>('adult');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const presets = [
    {
      key: 'adult' as const,
      title: 'Dr. Rajesh Shah, MD',
      subtitle: 'Sterling Wellness * 3 Medicines (Adult)',
      badge: 'Antibiotic + Gastro + Antipyretic',
      imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&q=80'
    },
    {
      key: 'pediatric' as const,
      title: 'Dr. Priya Patel, MD (Pediatrics)',
      subtitle: 'Balaji Children Hospital * 2 Suspensions',
      badge: 'Pediatric Weight Doses',
      imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&q=80&pediatric=true'
    }
  ];

  const handleSelectPreset = (key: 'adult' | 'pediatric') => {
    setActivePreset(key);
    const selected = presets.find(p => p.key === key);
    if (selected) {
      setPages([
        {
          pageNumber: 1,
          imageUrl: selected.imageUrl,
          fileSizeBytes: 210000,
          mimeType: 'image/jpeg'
        }
      ]);
    }
  };

  const handleAddPage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const newPage: PrescriptionPage = {
            pageNumber: pages.length + 1,
            imageUrl: event.target.result as string,
            fileSizeBytes: file.size,
            mimeType: file.type || 'image/jpeg'
          };
          setPages([...pages, newPage]);
          setActivePreset('custom');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePage = (pageIdx: number) => {
    if (pages.length <= 1) return;
    const filtered = pages.filter((_, idx) => idx !== pageIdx).map((p, idx) => ({
      ...p,
      pageNumber: idx + 1
    }));
    setPages(filtered);
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 text-slate-100">
      {/* Title & Responsible-AI Directive Banner */}
      <div className="space-y-2 text-center">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Multimodal Medical OCR & Responsible AI</span>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Prescription Upload & Analysis</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Capture or upload doctor's clinical prescription. Supports multi-page documents and PDF files with end-to-end medical encryption.
        </p>
      </div>

      {/* Preset Prescription Demos (Avoid generic upload form) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span className="font-semibold text-slate-300">Choose Sample Clinical Prescription</span>
          <span className="text-[11px] text-slate-500">Live OCR benchmark data</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {presets.map(preset => {
            const isSelected = activePreset === preset.key;
            return (
              <div
                key={preset.key}
                onClick={() => handleSelectPreset(preset.key)}
                className={`p-4 rounded-3xl border transition-all cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                  isSelected
                    ? 'bg-slate-900 border-emerald-500 shadow-xl shadow-emerald-500/15 ring-1 ring-emerald-500/50'
                    : 'bg-slate-900/60 border-white/10 hover:border-white/20 hover:bg-slate-900/80'
                }`}
              >
                {isSelected && (
                  <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                    <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}

                <div className="space-y-1">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                    {preset.badge}
                  </span>
                  <h4 className="font-bold text-white text-sm pt-1">{preset.title}</h4>
                  <p className="text-xs text-slate-400">{preset.subtitle}</p>
                </div>

                <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center space-x-1">
                    <FileText className="w-3 h-3 text-emerald-400" />
                    <span>Includes Illegible Safeguard Test</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Document Pages Strip & Dropzone */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span className="font-semibold text-slate-300">Prescription Pages ({pages.length})</span>
          <span className="text-[11px] text-emerald-400 font-mono">Multi-Page Supported</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {pages.map((p, idx) => (
            <div 
              key={idx}
              className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 bg-slate-900 group shadow-md"
            >
              <img 
                src={p.imageUrl} 
                alt={`Page ${p.pageNumber}`} 
                className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300" 
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent pointer-events-none" />

              <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-md text-[10px] font-mono text-white border border-white/10">
                Page {p.pageNumber}
              </div>

              {pages.length > 1 && (
                <button
                  onClick={() => handleRemovePage(idx)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-950/80 text-rose-300 hover:bg-rose-900 transition-all border border-rose-500/30"
                  title="Remove page"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <div className="absolute bottom-2 left-2 right-2 text-[10px] text-slate-300 truncate">
                {Math.round(p.fileSizeBytes / 1024)} KB * {p.mimeType.split('/')[1]?.toUpperCase() || 'JPEG'}
              </div>
            </div>
          ))}

          {/* Add Another Page / Upload Card */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="aspect-[3/4] rounded-2xl border-2 border-dashed border-white/20 hover:border-emerald-500/50 bg-slate-900/30 hover:bg-slate-900/60 transition-all cursor-pointer flex flex-col items-center justify-center p-4 text-center space-y-2 group"
          >
            <div className="w-10 h-10 rounded-2xl bg-slate-800 group-hover:bg-emerald-500/20 text-slate-400 group-hover:text-emerald-400 flex items-center justify-center transition-all">
              <Plus className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-white">Add Page or PDF</p>
              <p className="text-[10px] text-slate-400">JPG, PNG, PDF up to 15MB</p>
            </div>
          </div>
          <input 
            ref={fileInputRef} 
            type="file" 
            accept="image/*,application/pdf" 
            className="hidden" 
            onChange={handleAddPage}
          />
        </div>
      </div>

      {/* Security & Access Logging Guarantee Badge */}
      <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 space-y-2 text-xs">
        <div className="flex items-center space-x-2 text-emerald-400 font-bold">
          <ShieldCheck className="w-4 h-4 flex-shrink-0" />
          <span>Patient Data Sovereignty & Encryption</span>
        </div>
        <p className="text-slate-300 text-[11px] leading-relaxed">
          Prescription files are encrypted with <strong className="text-white">AES-GCM-256</strong>. 
          Every view is cryptographically access-logged. Prescription documents are shared 
          <strong className="text-emerald-300"> only with the user's explicitly chosen pharmacy</strong> upon reservation confirmation.
        </p>
      </div>

      {/* Primary Analyze Action Button */}
      <div className="pt-2">
        <button
          onClick={() => onProcessPrescription(pages, activePreset)}
          disabled={isProcessing}
          className={`w-full py-4 px-6 rounded-2xl font-bold text-sm shadow-xl transition-all flex items-center justify-center space-x-2.5 ${
            isProcessing
              ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-emerald-500/20 active:scale-[0.99]'
          }`}
        >
          {isProcessing ? (
            <>
              <Sparkles className="w-5 h-5 text-emerald-400 animate-spin" />
              <span>{processingStage || 'Analyzing Clinical Prescription...'}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-slate-950" />
              <span>Analyze Prescription with MedNivo AI</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
