import type { 
  MedicineScanResult, 
  ScanHistoryItem, 
  ScanMode, 
  ImageQualityMetrics,
  ConfidenceTier,
  MedicineProduct
} from '@mednivo/types';
import { SAMPLE_MEDICINES } from '@mednivo/types';
import type { IVisionOcrProvider, VisionPackageScanInput } from './vision-provider.interface.ts';
import { GeminiVisionProvider } from './gemini-vision-provider.ts';

export class ScannerService {
  private visionProvider: IVisionOcrProvider;
  private scanHistory: ScanHistoryItem[] = [];

  constructor(visionProvider?: IVisionOcrProvider) {
    this.visionProvider = visionProvider || new GeminiVisionProvider();
    this.initSeedHistory();
  }

  private initSeedHistory(): void {
    this.scanHistory = [
      {
        id: 'hist_001',
        timestamp: '2026-11-23T18:42:00.000Z',
        medicineName: 'Dolo 650 Tablet',
        genericComposition: 'Paracetamol (650mg)',
        dosageForm: 'TABLET',
        strength: '650mg',
        thumbnailUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=300&q=80',
        confidenceTier: 'HIGH',
        overallConfidence: 0.98,
        matchedProductId: 'med_001',
        verifiedByUser: true
      },
      {
        id: 'hist_002',
        timestamp: '2026-11-22T10:15:00.000Z',
        medicineName: 'Pantocid 40 Tablet',
        genericComposition: 'Pantoprazole (40mg)',
        dosageForm: 'TABLET',
        strength: '40mg',
        thumbnailUrl: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=300&q=80',
        confidenceTier: 'HIGH',
        overallConfidence: 0.94,
        matchedProductId: 'med_002',
        verifiedByUser: true
      },
      {
        id: 'hist_003',
        timestamp: '2026-11-20T14:30:00.000Z',
        medicineName: 'Augmentin 625 Duo Tablet',
        genericComposition: 'Amoxycillin (500mg) + Clavulanic Acid (125mg)',
        dosageForm: 'TABLET',
        strength: '625mg',
        thumbnailUrl: 'https://images.unsplash.com/photo-1576073719676-aa955fcabf24?w=300&q=80',
        confidenceTier: 'HIGH',
        overallConfidence: 0.96,
        matchedProductId: 'med_003',
        verifiedByUser: true
      }
    ];
  }

  /**
   * Evaluates live image feed quality for real-time camera viewfinder feedback
   */
  public evaluateLiveFrame(metrics: {
    brightness?: number; // 0 to 255
    contrast?: number;   // 0 to 100
    motionDelta?: number; // 0 to 100
    hasBarcodePattern?: boolean;
  }): ImageQualityMetrics {
    const hints: string[] = [];
    const brightness = metrics.brightness ?? 140;
    const contrast = metrics.contrast ?? 65;
    const motionDelta = metrics.motionDelta ?? 10;
    const hasBarcode = metrics.hasBarcodePattern ?? false;

    // Blur from motion
    let blurScore = 95;
    if (motionDelta > 40) {
      blurScore = 35;
      hints.push('Hold steady: camera motion detected');
    } else if (motionDelta > 20) {
      blurScore = 65;
      hints.push('Keep still for sharper text');
    }

    // Glare & lighting
    let lightingScore = 90;
    let glareScore = 92;

    if (brightness < 60) {
      lightingScore = 40;
      hints.push('Too dark: turn on flashlight or move to light');
    } else if (brightness > 230) {
      glareScore = 38;
      hints.push('Surface glare: tilt phone slightly to deflect reflection');
    }

    if (contrast < 30) {
      hints.push('Low contrast: center the medicine foil inside the frame');
    }

    if (hasBarcode) {
      hints.push('Barcode detected in viewfinder');
    }

    if (hints.length === 0) {
      hints.push('Perfect focus & lighting! Ready to scan');
    }

    const overallScore = Math.round((blurScore * 0.4) + (lightingScore * 0.3) + (glareScore * 0.3));
    const isAcceptable = overallScore >= 60 && blurScore >= 50 && lightingScore >= 50 && glareScore >= 50;

    return {
      isAcceptable,
      overallScore,
      blurScore,
      glareScore,
      lightingScore,
      alignmentScore: 92,
      hints
    };
  }

  /**
   * Scans a medicine blister pack, bottle, or barcode
   */
  public async scanPackage(input: VisionPackageScanInput): Promise<MedicineScanResult> {
    const result = await this.visionProvider.analyzeMedicinePackage(input);

    // Save to scan history if high or medium confidence
    if (result.matchedProduct) {
      this.addHistoryItem({
        id: `scan_${Date.now()}`,
        timestamp: new Date().toISOString(),
        medicineName: result.matchedProduct.brandName,
        genericComposition: result.matchedProduct.genericComposition,
        dosageForm: result.matchedProduct.dosageForm,
        strength: result.matchedProduct.strength,
        thumbnailUrl: input.imageUriOrBase64 || 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=300&q=80',
        confidenceTier: result.overallTier,
        overallConfidence: result.overallConfidence,
        matchedProductId: result.matchedProduct.id,
        verifiedByUser: false
      });
    }

    return result;
  }

  public getScanHistory(): ScanHistoryItem[] {
    return [...this.scanHistory];
  }

  public addHistoryItem(item: ScanHistoryItem): void {
    // Avoid duplicate at top
    if (this.scanHistory.length > 0 && this.scanHistory[0].matchedProductId === item.matchedProductId) {
      return;
    }
    this.scanHistory.unshift(item);
    if (this.scanHistory.length > 20) {
      this.scanHistory.pop();
    }
  }

  public clearHistory(): void {
    this.scanHistory = [];
  }
}
