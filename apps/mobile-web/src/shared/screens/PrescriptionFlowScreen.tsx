import React, { useState, useEffect } from 'react';
import { 
  PrescriptionRecord, 
  PrescriptionPage, 
  ExtractedPrescriptionLine, 
  FulfilmentComparisonResult,
  SinglePharmacyFulfilmentOption,
  MultiPharmacyFulfilmentOption
} from '@mednivo/types';
import { PrescriptionService } from '../../../../api/src/prescription.service';
import { PrescriptionCaptureStep } from '../../components/prescription/PrescriptionCaptureStep';
import { PrescriptionReviewSideBySide } from '../../components/prescription/PrescriptionReviewSideBySide';
import { FulfilmentComparisonStep } from '../../components/prescription/FulfilmentComparisonStep';
import { PrescriptionDetailModal } from '../../components/prescription/PrescriptionDetailModal';
import { 
  ArrowLeft, 
  History, 
  ShieldCheck, 
  Sparkles, 
  FileText, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';

interface PrescriptionFlowScreenProps {
  onBack: () => void;
  onProceedToReservation?: (params: {
    branchId: string;
    pharmacyName: string;
    pharmacyAddress: string;
    items: any[];
  }) => void;
  initialStep?: 'capture' | 'review' | 'fulfilment';
}

const prescriptionService = new PrescriptionService();

export const PrescriptionFlowScreen: React.FC<PrescriptionFlowScreenProps> = ({
  onBack,
  onProceedToReservation,
  initialStep = 'review' // Default to review with seed prescription so user immediately sees the magical side-by-side!
}) => {
  const [currentStep, setCurrentStep] = useState<'capture' | 'review' | 'fulfilment'>(initialStep);
  const [activePrescription, setActivePrescription] = useState<PrescriptionRecord | null>(
    prescriptionService.getPrescription('rx_seed_001') || null
  );
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processingStage, setProcessingStage] = useState<string>('');
  const [comparisonResult, setComparisonResult] = useState<FulfilmentComparisonResult | null>(null);
  const [selectedForDetail, setSelectedForDetail] = useState<PrescriptionRecord | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [allPrescriptions, setAllPrescriptions] = useState<PrescriptionRecord[]>(
    prescriptionService.getAllPrescriptions()
  );

  const handleProcessPrescription = async (
    pages: PrescriptionPage[], 
    presetType: 'adult' | 'pediatric' | 'custom'
  ) => {
    setIsProcessing(true);
    setProcessingStage('Reviewing document lighting & legibility...');
    await new Promise(r => setTimeout(r, 450));

    setProcessingStage('Gemini Multimodal OCR extracting clinical lines...');
    await new Promise(r => setTimeout(r, 650));

    setProcessingStage('Running Responsible-AI safeguards (flagging ambiguous handwriting)...');
    await new Promise(r => setTimeout(r, 500));

    const rx = await prescriptionService.uploadAndProcessPrescription({
      userId: 'user_patient_01',
      patientAlias: presetType === 'pediatric' ? 'Aarav (Child)' : 'Aarav M.',
      pages
    });

    setActivePrescription(rx);
    setAllPrescriptions(prescriptionService.getAllPrescriptions());
    setIsProcessing(false);
    setProcessingStage('');
    setCurrentStep('review');
  };

  const handleUpdateLine = (lineId: string, updates: Partial<ExtractedPrescriptionLine>) => {
    if (!activePrescription) return;
    const updated = prescriptionService.updateLineItem(activePrescription.id, lineId, updates);
    setActivePrescription({ ...updated });
  };

  const handleConfirmPrescription = () => {
    if (!activePrescription) return;

    // Enforce Rule: User MUST review and confirm before any search or reservation
    const confirmed = prescriptionService.confirmPrescription(activePrescription.id, activePrescription.patientAlias);
    setActivePrescription({ ...confirmed });

    // Generate Fulfilment Comparison Result
    const comparison = prescriptionService.compareFulfilmentOptions(confirmed.id);
    setComparisonResult(comparison);
    setCurrentStep('fulfilment');
  };

  const handleSelectFulfilmentOption = (option: SinglePharmacyFulfilmentOption | MultiPharmacyFulfilmentOption) => {
    if (!activePrescription) return;

    if (option.type === 'SINGLE_PHARMACY') {
      const items = option.items.map(i => ({
        productId: i.productId,
        medicineName: i.medicineName,
        genericComposition: '',
        strength: '',
        dosageForm: 'TABLET',
        packSize: 'Standard Strip',
        quantity: 1,
        unitPriceInr: i.unitPrice,
        mrpInr: i.mrp
      }));

      // Log pharmacy access
      prescriptionService.logPharmacyAccess(activePrescription.id, option.pharmacy.id, option.pharmacy.name);

      if (onProceedToReservation) {
        onProceedToReservation({
          branchId: option.pharmacy.id,
          pharmacyName: option.pharmacy.name,
          pharmacyAddress: option.pharmacy.address,
          items
        });
      }
    } else {
      // Split order: reserve at primary stop
      const primaryStop = option.stops[0];
      const items = primaryStop.itemsFulfilled.map(i => ({
        productId: i.productId,
        medicineName: i.medicineName,
        genericComposition: '',
        strength: '',
        dosageForm: 'TABLET',
        packSize: 'Standard Strip',
        quantity: 1,
        unitPriceInr: i.unitPrice,
        mrpInr: i.mrp
      }));

      if (onProceedToReservation) {
        onProceedToReservation({
          branchId: primaryStop.pharmacy.id,
          pharmacyName: primaryStop.pharmacy.name,
          pharmacyAddress: primaryStop.pharmacy.address,
          items
        });
      }
    }
  };

  return (
    <div className="min-h-full bg-slate-950 text-slate-100 flex flex-col font-sans select-none pb-12">
      {/* Top Navbar */}
      <div className="sticky top-0 z-40 bg-slate-950/85 backdrop-blur-md border-b border-white/10 p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button
            onClick={() => {
              if (currentStep === 'fulfilment') setCurrentStep('review');
              else if (currentStep === 'review') setCurrentStep('capture');
              else onBack();
            }}
            className="p-2.5 rounded-2xl bg-slate-900 border border-white/10 text-white hover:bg-slate-800 transition-all shadow-md"
            title="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          {/* Stepper Pill Indicator */}
          <div className="flex items-center space-x-2 bg-slate-900/90 px-3.5 py-1.5 rounded-full border border-white/10 text-xs">
            <span className={`w-2 h-2 rounded-full ${currentStep === 'capture' ? 'bg-emerald-400 animate-pulse' : 'bg-emerald-500'}`} />
            <span className={`font-semibold ${currentStep === 'capture' ? 'text-white' : 'text-slate-400'}`}>1. Capture</span>
            <span className="text-slate-600">›</span>

            <span className={`w-2 h-2 rounded-full ${currentStep === 'review' ? 'bg-emerald-400 animate-pulse' : currentStep === 'fulfilment' ? 'bg-emerald-500' : 'bg-slate-700'}`} />
            <span className={`font-semibold ${currentStep === 'review' ? 'text-white' : 'text-slate-400'}`}>2. Review & Confirm</span>
            <span className="text-slate-600">›</span>

            <span className={`w-2 h-2 rounded-full ${currentStep === 'fulfilment' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-700'}`} />
            <span className={`font-semibold ${currentStep === 'fulfilment' ? 'text-white' : 'text-slate-400'}`}>3. Fulfilment</span>
          </div>

          <button
            onClick={() => setShowHistoryModal(true)}
            className="p-2.5 rounded-2xl bg-slate-900 border border-white/10 text-white hover:bg-slate-800 transition-all shadow-md flex items-center space-x-1.5 text-xs font-semibold"
            title="Prescription History"
          >
            <History className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Rx History</span>
          </button>
        </div>
      </div>

      {/* Main Flow Content */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">
        {currentStep === 'capture' && (
          <PrescriptionCaptureStep
            onProcessPrescription={handleProcessPrescription}
            isProcessing={isProcessing}
            processingStage={processingStage}
          />
        )}

        {currentStep === 'review' && activePrescription && (
          <PrescriptionReviewSideBySide
            prescription={activePrescription}
            onUpdateLine={handleUpdateLine}
            onConfirmPrescription={handleConfirmPrescription}
            onBackToCapture={() => setCurrentStep('capture')}
          />
        )}

        {currentStep === 'fulfilment' && comparisonResult && (
          <FulfilmentComparisonStep
            comparison={comparisonResult}
            onSelectOption={handleSelectFulfilmentOption}
            onBackToReview={() => setCurrentStep('review')}
          />
        )}
      </div>

      {/* Prescription Detail & Audit Log Modal */}
      {selectedForDetail && (
        <PrescriptionDetailModal
          prescription={selectedForDetail}
          onClose={() => setSelectedForDetail(null)}
        />
      )}

      {/* Prescription History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 rounded-3xl max-w-lg w-full max-h-[80vh] overflow-hidden flex flex-col text-slate-100 shadow-2xl animate-scaleUp">
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center space-x-2">
                <History className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-white text-base">Prescription Vault</h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-300">
                  {allPrescriptions.length}
                </span>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3">
              {allPrescriptions.map(rx => (
                <div
                  key={rx.id}
                  onClick={() => {
                    setActivePrescription(rx);
                    setShowHistoryModal(false);
                    setCurrentStep('review');
                  }}
                  className="p-3.5 rounded-2xl bg-slate-950/40 border border-white/5 hover:border-emerald-500/30 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-white text-sm group-hover:text-emerald-400 transition-colors">
                        {rx.prescriptionCode}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        rx.status === 'CONFIRMED' 
                          ? 'bg-emerald-500/20 text-emerald-400' 
                          : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {rx.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {rx.doctorDetails.doctorName?.value || 'Dr. Rajesh Shah, MD'}
                    </p>
                    <div className="flex items-center space-x-2 text-[10px] text-slate-500">
                      <span>{rx.lines.length} medicines</span>
                      <span>*</span>
                      <span>{new Date(rx.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedForDetail(rx);
                    }}
                    className="p-2 rounded-xl bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 transition-all text-xs"
                    title="Audit Log"
                  >
                    Audit
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
