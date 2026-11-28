import React, { useState, useEffect } from 'react';
import { 
  ScanMode, 
  MedicineScanResult, 
  ScanHistoryItem, 
  MedicineProduct, 
  ImageQualityMetrics,
  ScannedTextDetection
} from '@mednivo/types';
import { ScannerService } from '../../../../api/src/scanner.service';
import { GuidedCameraOverlay } from '../../components/scanner/GuidedCameraOverlay';
import { AnimatedDetectionOverlay } from '../../components/scanner/AnimatedDetectionOverlay';
import { ScanResultCard } from '../../components/scanner/ScanResultCard';
import { ScanHistoryDrawer } from '../../components/scanner/ScanHistoryDrawer';
import { BottomSheet } from '../../components/BottomSheet';
import { 
  ArrowLeft, 
  History, 
  Info, 
  ShieldCheck, 
  Camera, 
  CheckCircle2, 
  Sparkles,
  Layers,
  Barcode
} from 'lucide-react';

interface MedicineScannerScreenProps {
  onBack: () => void;
  onNavigateToSearch?: (medicineQuery: string) => void;
  onNavigateToPharmacies?: (medicineId: string) => void;
}

const scannerService = new ScannerService();

export const MedicineScannerScreen: React.FC<MedicineScannerScreenProps> = ({
  onBack,
  onNavigateToSearch,
  onNavigateToPharmacies
}) => {
  const [scanMode, setScanMode] = useState<ScanMode>('PACKAGE_STRIP');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<MedicineScanResult | null>(null);
  const [selectedSampleKey, setSelectedSampleKey] = useState<'dolo' | 'augmentin' | 'pantocid' | 'barcode' | 'degraded'>('dolo');
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [scanHistory, setScanHistory] = useState<ScanHistoryItem[]>(scannerService.getScanHistory());
  const [activeDetection, setActiveDetection] = useState<ScannedTextDetection | undefined>(undefined);
  const [processingStage, setProcessingStage] = useState<string>('');

  // Live quality assessment state
  const [quality, setQuality] = useState<ImageQualityMetrics>({
    isAcceptable: true,
    overallScore: 92,
    blurScore: 95,
    glareScore: 90,
    lightingScore: 92,
    alignmentScore: 94,
    hints: ['Framing sharp & aligned. Tap capture to scan.']
  });

  const handleSampleSelect = (key: 'dolo' | 'augmentin' | 'pantocid' | 'barcode' | 'degraded') => {
    setSelectedSampleKey(key);
    setScanResult(null);

    // Update quality metrics dynamically based on scenario
    if (key === 'degraded') {
      const degraded = scannerService.evaluateLiveFrame({
        brightness: 245,
        contrast: 25,
        motionDelta: 60
      });
      setQuality(degraded);
    } else if (key === 'barcode') {
      const barcodeQ = scannerService.evaluateLiveFrame({
        brightness: 145,
        contrast: 80,
        hasBarcodePattern: true
      });
      setQuality(barcodeQ);
      setScanMode('BARCODE_ONLY');
    } else {
      const optimal = scannerService.evaluateLiveFrame({
        brightness: 150,
        contrast: 75,
        motionDelta: 10
      });
      setQuality(optimal);
      setScanMode('PACKAGE_STRIP');
    }
  };

  const handleCapture = async (imageUri: string) => {
    setIsScanning(true);
    setScanResult(null);

    // Multi-stage transparency: Never fabricate results while loading!
    setProcessingStage('Analyzing optical clarity & glare...');
    await new Promise(r => setTimeout(r, 450));

    setProcessingStage('Gemini Multimodal Vision OCR extraction...');
    await new Promise(r => setTimeout(r, 650));

    setProcessingStage('Matching MedNivo verified pharmacological catalogue...');
    const result = await scannerService.scanPackage({
      imageUriOrBase64: imageUri,
      mode: scanMode
    });

    await new Promise(r => setTimeout(r, 350));
    setScanResult(result);
    setScanHistory(scannerService.getScanHistory());
    setIsScanning(false);
    setProcessingStage('');
  };

  const handleFindInPharmacies = (medicine: MedicineProduct) => {
    if (onNavigateToPharmacies) {
      onNavigateToPharmacies(medicine.id);
    } else if (onNavigateToSearch) {
      onNavigateToSearch(medicine.brandName);
    }
  };

  const handleSelectHistoryItem = (item: ScanHistoryItem) => {
    setShowHistory(false);
    // Find sample key if matched
    if (item.matchedProductId === 'med_001') {
      handleSampleSelect('augmentin');
    } else if (item.matchedProductId === 'med_024') {
      handleSampleSelect('pantocid');
    } else {
      handleSampleSelect('dolo');
    }
  };

  return (
    <div className="relative w-full h-full bg-slate-950 flex flex-col overflow-hidden font-sans">
      {/* Top Navbar */}
      <div className="absolute top-0 inset-x-0 z-30 p-4 flex items-center justify-between pointer-events-auto">
        <button
          onClick={onBack}
          className="p-2.5 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-white/10 text-white hover:bg-slate-800 transition-all shadow-lg"
          title="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 text-center shadow-lg">
          <h1 className="text-sm font-bold text-white flex items-center space-x-1.5">
            <Camera className="w-4 h-4 text-emerald-400" />
            <span>AI Medicine Scanner</span>
          </h1>
        </div>

        <button
          onClick={() => setShowHistory(true)}
          className="p-2.5 rounded-2xl bg-slate-900/80 backdrop-blur-md border border-white/10 text-white hover:bg-slate-800 transition-all shadow-lg flex items-center space-x-1.5 text-xs font-semibold"
          title="Scan History"
        >
          <History className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline">History</span>
        </button>
      </div>

      {/* Main Viewfinder & Camera Lens */}
      <div className="relative flex-1 w-full h-full">
        <GuidedCameraOverlay
          mode={scanMode}
          onModeChange={setScanMode}
          onCapture={handleCapture}
          isScanning={isScanning}
          quality={quality}
          onSampleSelect={handleSampleSelect}
          selectedSampleKey={selectedSampleKey}
        />

        {/* Animated text-detection overlay tracing what AI reads */}
        {scanResult && scanResult.detectedDetections.length > 0 && (
          <div className="absolute inset-0 z-15 pointer-events-none">
            <AnimatedDetectionOverlay
              detections={scanResult.detectedDetections}
              activeDetectionId={activeDetection?.id}
              onSelectDetection={setActiveDetection}
            />
          </div>
        )}

        {/* Loading Spinner HUD (Never fabricate results while loading!) */}
        {isScanning && (
          <div className="absolute inset-0 z-40 bg-slate-950/75 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
            <div className="relative w-20 h-20 mb-4">
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 animate-ping" />
              <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-emerald-400 border-r-teal-300 animate-spin" />
              <div className="absolute inset-2 rounded-full bg-slate-900 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-emerald-400 animate-pulse" />
              </div>
            </div>

            <h3 className="text-lg font-bold text-white tracking-wide">MedNivo Vision Engine</h3>
            <p className="text-xs text-emerald-300 font-mono mt-1 animate-pulse">
              {processingStage}
            </p>
            <span className="text-[10px] text-slate-400 mt-3">
              Responsible-AI Safeguards Active * Verifying Barcode & Salt
            </span>
          </div>
        )}
      </div>

      {/* Result Bottom Sheet Modal */}
      {scanResult && !isScanning && (
        <div className="absolute inset-x-0 bottom-0 z-40 p-3 max-w-lg mx-auto">
          <ScanResultCard
            result={scanResult}
            onFindInPharmacies={handleFindInPharmacies}
            onRetake={() => setScanResult(null)}
          />
        </div>
      )}

      {/* Scan History Bottom Drawer */}
      {showHistory && (
        <div className="absolute inset-x-0 bottom-0 z-50 p-3 max-w-lg mx-auto">
          <ScanHistoryDrawer
            history={scanHistory}
            onSelectHistoryItem={handleSelectHistoryItem}
            onClearHistory={() => {
              scannerService.clearHistory();
              setScanHistory([]);
            }}
            onClose={() => setShowHistory(false)}
          />
        </div>
      )}
    </div>
  );
};
