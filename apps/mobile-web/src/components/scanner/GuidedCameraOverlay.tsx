import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  Flashlight, 
  RotateCcw, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  Barcode, 
  Layers, 
  Upload, 
  Eye,
  Info
} from 'lucide-react';
import { ScanMode, ImageQualityMetrics } from '@mednivo/types';

interface GuidedCameraOverlayProps {
  mode: ScanMode;
  onModeChange: (mode: ScanMode) => void;
  onCapture: (imageUri: string) => void;
  isScanning: boolean;
  quality: ImageQualityMetrics;
  onSampleSelect: (sampleKey: 'dolo' | 'augmentin' | 'pantocid' | 'barcode' | 'degraded') => void;
  selectedSampleKey?: string;
}

export const GuidedCameraOverlay: React.FC<GuidedCameraOverlayProps> = ({
  mode,
  onModeChange,
  onCapture,
  isScanning,
  quality,
  onSampleSelect,
  selectedSampleKey = 'dolo'
}) => {
  const [torchOn, setTorchOn] = useState(false);
  const [usingRealCamera, setUsingRealCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sampleImages: Record<string, { title: string; subtitle: string; url: string }> = {
    dolo: {
      title: 'Dolo 650 Blister Foil',
      subtitle: 'Paracetamol IP 650mg * Micro Labs',
      url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&q=80'
    },
    augmentin: {
      title: 'Augmentin 625 Strip',
      subtitle: 'Amoxicillin + Clavulanic * GSK',
      url: 'https://images.unsplash.com/photo-1576073719676-aa955fcabf24?w=800&q=80'
    },
    pantocid: {
      title: 'Pantocid 40 Pack',
      subtitle: 'Pantoprazole 40mg * Sun Pharma',
      url: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=800&q=80'
    },
    barcode: {
      title: 'EAN-13 Barcode',
      subtitle: '8901117001099 * Micro Labs',
      url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&q=80&barcode=8901117001099'
    },
    degraded: {
      title: 'Motion Blur & Glare',
      subtitle: 'Quality Alert Test',
      url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=800&q=80&blur=true&glare=true'
    }
  };

  const currentSample = sampleImages[selectedSampleKey] || sampleImages.dolo;

  const startRealCamera = async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setUsingRealCamera(true);
      }
    } catch (err: any) {
      console.warn('Camera access denied or unavailable, staying on interactive optical preview', err);
      setCameraError('Camera unavailable on this device. Using high-fidelity synthetic optical simulator.');
      setUsingRealCamera(false);
    }
  };

  const stopRealCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setUsingRealCamera(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onCapture(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden flex flex-col justify-between select-none">
      {/* Background Visualizer (Camera stream or realistic optical preview) */}
      <div className="absolute inset-0 z-0">
        {usingRealCamera ? (
          <video 
            ref={videoRef} 
            className="w-full h-full object-cover" 
            playsInline 
            muted 
          />
        ) : (
          <div className="relative w-full h-full">
            <img 
              src={currentSample.url} 
              alt="Medicine preview" 
              className={`w-full h-full object-cover transition-all duration-700 ${
                selectedSampleKey === 'degraded' ? 'blur-sm brightness-125' : ''
              } ${isScanning ? 'scale-105' : 'scale-100'}`}
            />
            {/* Dark atmospheric vignette */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-transparent to-slate-950/90 pointer-events-none" />
          </div>
        )}

        {/* Torch Simulation Glow */}
        {torchOn && (
          <div className="absolute inset-0 bg-amber-100/10 mix-blend-overlay pointer-events-none" />
        )}
      </div>

      {/* Top Header & Quality HUD */}
      <div className="relative z-20 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-emerald-500/30 text-xs text-white">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold tracking-wide">MedNivo Vision AI 2.0</span>
            <span className="text-slate-400">|</span>
            <span className="text-emerald-300 font-mono">Gemini Vision</span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setTorchOn(!torchOn)}
              className={`p-2 rounded-full backdrop-blur-md border transition-all ${
                torchOn 
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-lg shadow-amber-400/30' 
                  : 'bg-slate-900/70 text-white border-white/10 hover:bg-slate-800'
              }`}
              title="Toggle Flashlight"
            >
              <Flashlight className="w-4 h-4" />
            </button>

            <button
              onClick={usingRealCamera ? stopRealCamera : startRealCamera}
              className={`px-2.5 py-1.5 rounded-full text-xs font-medium backdrop-blur-md border transition-all flex items-center space-x-1 ${
                usingRealCamera
                  ? 'bg-emerald-500 text-white border-emerald-400'
                  : 'bg-slate-900/70 text-slate-200 border-white/10 hover:bg-slate-800'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{usingRealCamera ? 'Live Lens' : 'Simulator'}</span>
            </button>
          </div>
        </div>

        {/* Live Quality Assessment Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Blur Indicator */}
          <div className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center space-x-1.5 backdrop-blur-md border transition-all ${
            quality.blurScore >= 60 
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/30' 
              : 'bg-rose-950/80 text-rose-300 border-rose-500/50 animate-bounce'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${quality.blurScore >= 60 ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            <span>{quality.blurScore >= 60 ? 'Sharp Focus' : 'Blurry: Hold Still'}</span>
          </div>

          {/* Lighting Indicator */}
          <div className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center space-x-1.5 backdrop-blur-md border transition-all ${
            quality.lightingScore >= 60 
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/30' 
              : 'bg-amber-950/80 text-amber-300 border-amber-500/50'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${quality.lightingScore >= 60 ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span>{quality.lightingScore >= 60 ? 'Optimal Light' : 'Dim Lighting'}</span>
          </div>

          {/* Glare Indicator */}
          <div className={`px-2.5 py-1 rounded-full text-xs font-medium flex items-center space-x-1.5 backdrop-blur-md border transition-all ${
            quality.glareScore >= 60 
              ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/30' 
              : 'bg-rose-950/80 text-rose-300 border-rose-500/50'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${quality.glareScore >= 60 ? 'bg-emerald-400' : 'bg-rose-400'}`} />
            <span>{quality.glareScore >= 60 ? 'No Glare' : 'Glare: Tilt Phone'}</span>
          </div>
        </div>

        {/* Live Assistant Hint Pill */}
        {quality.hints.length > 0 && (
          <div className="bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 text-xs text-slate-200 flex items-center space-x-2 animate-fadeIn">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
            <span className="truncate">{quality.hints[0]}</span>
          </div>
        )}
      </div>

      {/* Central Viewfinder Targeting Box (THE MAGIC OVERLAY) */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-6">
        <div className={`relative w-full max-w-sm aspect-[4/3] rounded-3xl transition-all duration-500 border-2 ${
          quality.isAcceptable 
            ? 'border-emerald-500/40 shadow-[0_0_50px_rgba(16,185,129,0.15)]' 
            : 'border-rose-500/40 shadow-[0_0_50px_rgba(244,63,94,0.15)]'
        }`}>
          {/* 4 Glowing Corner Target Brackets */}
          <div className="absolute -top-1 -left-1 w-7 h-7 border-t-4 border-l-4 border-emerald-400 rounded-tl-2xl shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
          <div className="absolute -top-1 -right-1 w-7 h-7 border-t-4 border-r-4 border-emerald-400 rounded-tr-2xl shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
          <div className="absolute -bottom-1 -left-1 w-7 h-7 border-b-4 border-l-4 border-emerald-400 rounded-bl-2xl shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
          <div className="absolute -bottom-1 -right-1 w-7 h-7 border-b-4 border-r-4 border-emerald-400 rounded-br-2xl shadow-[0_0_15px_rgba(52,211,153,0.8)]" />

          {/* Center Target Reticle Crosshair */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
            <div className="w-8 h-8 rounded-full border border-dashed border-emerald-300/80 flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
            </div>
          </div>

          {/* Laser Scanning Bar Animation */}
          {isScanning && (
            <div className="absolute inset-x-2 top-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_20px_rgba(6,182,212,1)] animate-scanLine pointer-events-none z-30" />
          )}

          {/* Mode watermark guidance inside reticle */}
          <div className="absolute bottom-3 inset-x-0 flex justify-center pointer-events-none">
            <div className="bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-full text-[11px] text-slate-300 border border-white/10 flex items-center space-x-1.5">
              {mode === 'BARCODE_ONLY' ? (
                <>
                  <Barcode className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Align EAN-13 barcode inside box</span>
                </>
              ) : (
                <>
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Fit blister foil or medicine box inside box</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Control Dock */}
      <div className="relative z-20 p-5 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent space-y-4">
        {/* Sample Switcher Pills (Interactive Demo Presets) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="flex items-center space-x-1">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span>Interactive Scenarios</span>
            </span>
            <span className="text-[11px] text-slate-500">Tap to simulate</span>
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => onSampleSelect('dolo')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                selectedSampleKey === 'dolo'
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              💊 Dolo 650 (Strip)
            </button>

            <button
              onClick={() => onSampleSelect('augmentin')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                selectedSampleKey === 'augmentin'
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              🛡️ Augmentin 625 Duo
            </button>

            <button
              onClick={() => onSampleSelect('pantocid')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                selectedSampleKey === 'pantocid'
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              🧪 Pantocid 40
            </button>

            <button
              onClick={() => onSampleSelect('barcode')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                selectedSampleKey === 'barcode'
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              🏷️ Barcode Only
            </button>

            <button
              onClick={() => onSampleSelect('degraded')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                selectedSampleKey === 'degraded'
                  ? 'bg-rose-500 text-white border-rose-400 shadow-md shadow-rose-500/20'
                  : 'bg-slate-900/80 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              ⚠️ Glare & Blur Alert
            </button>
          </div>
        </div>

        {/* Scan Mode Switcher (Medicine Pack vs Barcode) */}
        <div className="grid grid-cols-2 p-1 bg-slate-900/90 rounded-2xl border border-white/10">
          <button
            onClick={() => onModeChange('PACKAGE_STRIP')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all ${
              mode === 'PACKAGE_STRIP'
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Foil Strip / Box</span>
          </button>

          <button
            onClick={() => onModeChange('BARCODE_ONLY')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all ${
              mode === 'BARCODE_ONLY'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/25'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Barcode className="w-4 h-4" />
            <span>Barcode Scan</span>
          </button>
        </div>

        {/* Shutter Capture Button Row */}
        <div className="flex items-center justify-around pt-1">
          {/* Gallery / File Upload */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-3.5 rounded-full bg-slate-900/80 border border-white/10 text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            title="Upload Photo from Device"
          >
            <Upload className="w-5 h-5" />
          </button>
          <input 
            ref={fileInputRef} 
            type="file" 
            accept="image/*" 
            className="hidden" 
            onChange={handleFileUpload}
          />

          {/* Main Shutter Button */}
          <button
            onClick={() => onCapture(currentSample.url)}
            disabled={isScanning}
            className={`relative p-1 rounded-full transition-all transform active:scale-95 ${
              isScanning ? 'opacity-80' : 'hover:scale-105'
            }`}
          >
            <div className="w-20 h-20 rounded-full border-4 border-emerald-400/80 flex items-center justify-center p-1.5 shadow-[0_0_25px_rgba(52,211,153,0.5)] bg-slate-950/60 backdrop-blur-sm">
              <div className={`w-full h-full rounded-full transition-all flex items-center justify-center ${
                isScanning 
                  ? 'bg-cyan-400 animate-spin' 
                  : 'bg-gradient-to-tr from-emerald-500 to-teal-400'
              }`}>
                {isScanning ? (
                  <Sparkles className="w-6 h-6 text-slate-950 animate-pulse" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-white shadow-md" />
                )}
              </div>
            </div>
          </button>

          {/* Retake / Reset */}
          <button
            onClick={() => onSampleSelect('dolo')}
            className="p-3.5 rounded-full bg-slate-900/80 border border-white/10 text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            title="Reset Sample"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
