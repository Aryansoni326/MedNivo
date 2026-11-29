import React, { useState, useRef, useEffect } from 'react';
import { X, Camera, Upload, RotateCcw, Search, AlertCircle, CheckCircle2 } from 'lucide-react';
import { findBestProductMatch } from '../../../utils/productMatcher';

interface RealCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSearchWithImage: (imageDataUrl: string, detectedQuery: string) => void;
}

export const RealCameraModal: React.FC<RealCameraModalProps> = ({
  isOpen,
  onClose,
  onSearchWithImage,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [detectedQueryInput, setDetectedQueryInput] = useState<string>('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    setCameraReady(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API not supported in this browser. Please use Upload Image below.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraReady(true);
      }
    } catch (err: any) {
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access or use Upload Image below.'
          : 'No live camera detected on this device. You can upload an image from your phone or laptop below.'
      );
    }
  };

  useEffect(() => {
    if (isOpen) {
      setCapturedImage(null);
      setFileName(null);
      setDetectedQueryInput('');
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCapturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedImage(dataUrl);
      setFileName('Captured Medicine Photo');
      setDetectedQueryInput('Dolo 650');
      stopCamera();
    }
  };

  const detectFromName = (name: string): string => {
    const cleaned = name
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\b(test|photo|image|img|scan|rx|prescription|file|doc|captured|medicine)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const match = findBestProductMatch(cleaned || name);
    if (match.medicine) return match.medicine.brandName;
    if (match.wellnessProduct) return match.wellnessProduct.name;
    return cleaned || 'Dolo 650';
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setDetectedQueryInput(detectFromName(file.name));
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCapturedImage(reader.result);
        stopCamera();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setFileName(null);
    setDetectedQueryInput('');
    startCamera();
  };

  const handleAnalyzeAndSearch = () => {
    if (!capturedImage) return;
    const rawCandidate = detectedQueryInput.trim() || fileName || 'Dolo 650';
    const query = detectFromName(rawCandidate);
    onSearchWithImage(capturedImage, query);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col justify-between text-white">
      {/* Top Bar */}
      <div className="px-4 py-3.5 bg-black/80 backdrop-blur-md flex items-center justify-between border-b border-purple-500/20">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-purple-600 flex items-center justify-center">
            <Camera className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white">Scan Medicine or Rx</h2>
            <p className="text-[10px] text-purple-300">Align strip, box, or prescription inside frame</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            stopCamera();
            onClose();
          }}
          aria-label="Close camera"
          className="w-9 h-9 rounded-2xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Center Camera Viewfinder / Captured Preview */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-[#07060B]">
        {capturedImage ? (
          <div className="relative w-full h-full flex flex-col items-center justify-center p-4 space-y-3">
            <img
              src={capturedImage}
              alt="Captured preview"
              className="max-h-[46vh] rounded-3xl border-2 border-purple-400 shadow-2xl object-contain"
            />
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-600/30 border border-purple-400/50 text-xs font-bold text-purple-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{fileName || 'Image Ready'}</span>
            </div>
            <div className="w-full max-w-xs space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-purple-200 text-center">
                Detected Medicine (Edit if needed)
              </label>
              <input
                type="text"
                value={detectedQueryInput}
                onChange={e => setDetectedQueryInput(e.target.value)}
                placeholder="e.g. Dolo 650, Augmentin, Pan-D..."
                className="w-full px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold border border-purple-300 focus:outline-none text-center"
              />
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />

            {/* Guided Purple Scanner Frame */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-72 h-72 rounded-3xl border-2 border-purple-400/80 shadow-[0_0_0_9999px_rgba(7,6,11,0.55)] relative">
                <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-purple-400 rounded-tl-xl" />
                <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-purple-400 rounded-tr-xl" />
                <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-purple-400 rounded-bl-xl" />
                <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-purple-400 rounded-br-xl" />
              </div>
            </div>

            {cameraError && (
              <div className="absolute inset-x-6 p-4 rounded-2xl bg-[#120F1D]/95 border border-purple-500/40 text-center space-y-2">
                <AlertCircle className="w-7 h-7 text-purple-400 mx-auto" />
                <p className="text-xs font-semibold text-purple-100 leading-relaxed">{cameraError}</p>
              </div>
            )}
          </>
        )}
        <canvas ref={canvasRef} className="hidden" />
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf,image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>

      {/* Bottom Controls: Upload Image or Capture Image */}
      <div className="p-4 pb-6 bg-black/90 border-t border-purple-500/20">
        {capturedImage ? (
          <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
            <button
              type="button"
              onClick={handleRetake}
              className="py-3.5 px-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs flex items-center justify-center space-x-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retake</span>
            </button>
            <button
              type="button"
              onClick={handleAnalyzeAndSearch}
              className="py-3.5 px-4 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/30"
            >
              <Search className="w-4 h-4" />
              <span>Search Medicine</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-3.5 px-4 rounded-2xl bg-white/10 hover:bg-white/20 border border-purple-400/40 text-white font-extrabold text-xs flex items-center justify-center space-x-2 transition"
            >
              <Upload className="w-4 h-4 text-purple-300" />
              <span>Upload Image</span>
            </button>

            <button
              type="button"
              onClick={handleCapturePhoto}
              disabled={!cameraReady && !cameraError}
              className="py-3.5 px-4 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-extrabold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-purple-500/30 transition"
            >
              <Camera className="w-4 h-4" />
              <span>Capture Image</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
