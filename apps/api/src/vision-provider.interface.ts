import { 
  MedicineScanResult, 
  ExtractedPrescriptionLine, 
  PrescriptionPage, 
  PrescriptionDoctorDetails,
  ScanMode
} from '@mednivo/types';

export interface VisionPackageScanInput {
  scanId?: string;
  imageUriOrBase64: string;
  mode: ScanMode;
  clientQualityScore?: number;
}

export interface PrescriptionScanInput {
  prescriptionId?: string;
  pages: PrescriptionPage[];
  patientAlias: string;
}

export interface PrescriptionAnalysisResult {
  prescriptionId: string;
  doctorDetails: PrescriptionDoctorDetails;
  lines: ExtractedPrescriptionLine[];
  overallLegibilityScore: number;
  uncertainFieldsCount: number;
  providerMetadata: {
    modelName: string;
    latencyMs: number;
    promptVersion: string;
    temperature: number;
  };
}

export interface IVisionOcrProvider {
  readonly name: string;
  analyzeMedicinePackage(input: VisionPackageScanInput): Promise<MedicineScanResult>;
  analyzePrescriptionDocument(input: PrescriptionScanInput): Promise<PrescriptionAnalysisResult>;
}
