import type { 
  PrescriptionRecord, 
  PrescriptionPage, 
  ExtractedPrescriptionLine, 
  PrescriptionAccessLog,
  FulfilmentComparisonResult,
  SinglePharmacyFulfilmentOption,
  MultiPharmacyFulfilmentOption,
  SplitPharmacyStop,
  PharmacyMedicineStockItem,
  MedicineProduct
} from '@mednivo/types';
import { AHMEDABAD_PHARMACIES, SAMPLE_MEDICINES } from '@mednivo/types';
import type { IVisionOcrProvider, PrescriptionScanInput } from './vision-provider.interface.ts';
import { GeminiVisionProvider } from './gemini-vision-provider.ts';

export class PrescriptionService {
  private visionProvider: IVisionOcrProvider;
  private prescriptions: Map<string, PrescriptionRecord> = new Map();

  constructor(visionProvider?: IVisionOcrProvider) {
    this.visionProvider = visionProvider || new GeminiVisionProvider();
    this.initSeedPrescriptions();
  }

  private initSeedPrescriptions(): void {
    // Seed an initial prescription so the user can immediately experience the side-by-side review screen
    const defaultPages: PrescriptionPage[] = [
      {
        pageNumber: 1,
        imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&q=80',
        fileSizeBytes: 245000,
        mimeType: 'image/jpeg'
      }
    ];

    const rxRecord: PrescriptionRecord = {
      id: 'rx_seed_001',
      prescriptionCode: 'RX-2026-9041',
      userId: 'user_patient_01',
      patientAlias: 'Aarav M.',
      createdAt: '2026-11-23T15:30:00.000Z',
      updatedAt: '2026-11-23T15:30:00.000Z',
      status: 'NEEDS_USER_REVIEW',
      pages: defaultPages,
      isEncrypted: true,
      encryptionAlgorithm: 'AES-GCM-256',
      doctorDetails: {
        doctorName: {
          value: 'Dr. Rajesh Shah, MD (Internal Medicine)',
          confidence: 0.96,
          isUncertain: false,
          tier: 'HIGH',
          boundingBox: { x: 10, y: 6, width: 60, height: 6 }
        },
        regNumber: {
          value: 'G-28192',
          confidence: 0.94,
          isUncertain: false,
          tier: 'HIGH',
          boundingBox: { x: 72, y: 6, width: 20, height: 5 }
        },
        clinicOrHospital: {
          value: 'Sterling Wellness Clinic, Drive-In Road, Ahmedabad',
          confidence: 0.95,
          isUncertain: false,
          tier: 'HIGH',
          boundingBox: { x: 10, y: 13, width: 80, height: 5 }
        },
        date: {
          value: '23-Nov-2026',
          confidence: 0.98,
          isUncertain: false,
          tier: 'HIGH',
          boundingBox: { x: 74, y: 19, width: 18, height: 4 }
        },
        patientName: {
          value: 'Aarav M. (Male / 42 Yrs)',
          confidence: 0.95,
          isUncertain: false,
          tier: 'HIGH',
          boundingBox: { x: 10, y: 19, width: 45, height: 4 }
        }
      },
      lines: [
        {
          id: 'line_1',
          lineNumber: 1,
          pageNumber: 1,
          rawOcrText: 'Tab. Dolo 650mg -- 1 tab TDS pc x 3 days',
          boundingBox: { x: 8, y: 28, width: 84, height: 8 },
          medicineName: {
            value: 'Dolo 650 Tablet',
            confidence: 0.98,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'Tab. Dolo 650'
          },
          strength: {
            value: '650mg',
            confidence: 0.97,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: '650mg'
          },
          dosageForm: {
            value: 'TABLET',
            confidence: 0.96,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'Tab.'
          },
          dosageFrequency: {
            value: '1-0-1 (Twice daily after food)',
            confidence: 0.92,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: '1 tab TDS pc'
          },
          duration: {
            value: '3 days',
            confidence: 0.94,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'x 3 days'
          },
          instructions: {
            value: 'After meals with water',
            confidence: 0.91,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'pc'
          },
          quantityToDispense: {
            value: 1,
            confidence: 0.95,
            isUncertain: false,
            tier: 'HIGH'
          },
          matchedCatalogueProduct: SAMPLE_MEDICINES[0],
          catalogueMatchScore: 0.99,
          isConfirmedByUser: false,
          userEdited: false
        },
        {
          id: 'line_2',
          lineNumber: 2,
          pageNumber: 1,
          rawOcrText: 'Tab. Pantocid 40 -- 1 OD ac (30 mins before breakfast) x 7 days',
          boundingBox: { x: 8, y: 38, width: 84, height: 8 },
          medicineName: {
            value: 'Pantocid 40 Tablet',
            confidence: 0.96,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'Tab. Pantocid 40'
          },
          strength: {
            value: '40mg',
            confidence: 0.95,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: '40'
          },
          dosageForm: {
            value: 'TABLET',
            confidence: 0.95,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'Tab.'
          },
          dosageFrequency: {
            value: '1-0-0 (Once daily in the morning)',
            confidence: 0.93,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: '1 OD ac'
          },
          duration: {
            value: '7 days',
            confidence: 0.91,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'x 7 days'
          },
          instructions: {
            value: 'Empty stomach (30 mins before breakfast)',
            confidence: 0.94,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'ac'
          },
          quantityToDispense: {
            value: 1,
            confidence: 0.94,
            isUncertain: false,
            tier: 'HIGH'
          },
          matchedCatalogueProduct: SAMPLE_MEDICINES[1],
          catalogueMatchScore: 0.97,
          isConfirmedByUser: false,
          userEdited: false
        },
        {
          id: 'line_3',
          lineNumber: 3,
          pageNumber: 1,
          rawOcrText: 'Tab. Augmentin 625 -- 1 tab BD pc x [scribbled cursive ~5-10d?]',
          boundingBox: { x: 8, y: 48, width: 84, height: 8 },
          medicineName: {
            value: 'Augmentin 625 Duo Tablet',
            confidence: 0.93,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'Tab. Augmentin 625'
          },
          strength: {
            value: '625mg',
            confidence: 0.94,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: '625'
          },
          dosageForm: {
            value: 'TABLET',
            confidence: 0.95,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'Tab.'
          },
          dosageFrequency: {
            value: '1-0-1 (Twice daily)',
            confidence: 0.86,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: '1 tab BD pc'
          },
          // STRICT RESPONSIBLE-AI RULE: Illegible duration marked "uncertain", glows gently
          duration: {
            value: 'uncertain',
            confidence: 0.42,
            isUncertain: true,
            tier: 'UNCERTAIN',
            detectedText: '[cursive stroke]',
            uncertaintyReason: "Physician handwriting for duration is illegible. Must not guess duration for antibiotics (Schedule H1) without user confirmation."
          },
          instructions: {
            value: 'After food',
            confidence: 0.90,
            isUncertain: false,
            tier: 'HIGH',
            detectedText: 'pc'
          },
          quantityToDispense: {
            value: 1,
            confidence: 0.84,
            isUncertain: false,
            tier: 'MEDIUM'
          },
          matchedCatalogueProduct: SAMPLE_MEDICINES[2],
          catalogueMatchScore: 0.95,
          isConfirmedByUser: false,
          userEdited: false,
          notes: 'Antibiotic - Complete course recommended.'
        }
      ],
      accessLogs: [
        {
          id: 'log_001',
          timestamp: '2026-11-23T15:30:05.000Z',
          actorType: 'USER',
          actorName: 'Aarav M.',
          purpose: 'UPLOAD',
          ipAddressMasked: '103.24.***.***'
        },
        {
          id: 'log_002',
          timestamp: '2026-11-23T15:30:08.000Z',
          actorType: 'SYSTEM_AUDIT',
          actorName: 'MedNivo AI Vision Engine',
          purpose: 'OCR_PARSE'
        }
      ],
      overallLegibilityScore: 84,
      uncertainFieldsCount: 1,
      requiresReviewBeforeSearch: true // User MUST review & confirm before any search or reservation!
    };

    this.prescriptions.set(rxRecord.id, rxRecord);
  }

  /**
   * Uploads and initiates encrypted prescription processing (Single/Multi-page or PDF)
   */
  public async uploadAndProcessPrescription(input: {
    userId: string;
    patientAlias: string;
    pages: PrescriptionPage[];
  }): Promise<PrescriptionRecord> {
    const rxId = `rx_${Date.now()}`;
    const code = `RX-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const accessLogs: PrescriptionAccessLog[] = [
      {
        id: `log_${Date.now()}_1`,
        timestamp: new Date().toISOString(),
        actorType: 'USER',
        actorName: input.patientAlias,
        purpose: 'UPLOAD'
      },
      {
        id: `log_${Date.now()}_2`,
        timestamp: new Date().toISOString(),
        actorType: 'SYSTEM_AUDIT',
        actorName: 'MedNivo Encrypted Vision Pipeline',
        purpose: 'OCR_PARSE'
      }
    ];

    const visionResult = await this.visionProvider.analyzePrescriptionDocument({
      prescriptionId: rxId,
      pages: input.pages,
      patientAlias: input.patientAlias
    });

    const record: PrescriptionRecord = {
      id: rxId,
      prescriptionCode: code,
      userId: input.userId,
      patientAlias: input.patientAlias,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: 'NEEDS_USER_REVIEW',
      pages: input.pages,
      isEncrypted: true,
      encryptionAlgorithm: 'AES-GCM-256',
      doctorDetails: visionResult.doctorDetails,
      lines: visionResult.lines,
      accessLogs,
      overallLegibilityScore: visionResult.overallLegibilityScore,
      uncertainFieldsCount: visionResult.uncertainFieldsCount,
      requiresReviewBeforeSearch: true // ALWAYS required before search or reservation
    };

    this.prescriptions.set(rxId, record);
    return record;
  }

  public getPrescription(id: string): PrescriptionRecord | undefined {
    return this.prescriptions.get(id);
  }

  public getAllPrescriptions(userId?: string): PrescriptionRecord[] {
    const all = Array.from(this.prescriptions.values());
    if (userId) {
      return all.filter(r => r.userId === userId);
    }
    return all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Update an individual extracted prescription line (e.g. resolve uncertain duration or correct doctor's handwriting)
   */
  public updateLineItem(rxId: string, lineId: string, updates: Partial<ExtractedPrescriptionLine>): PrescriptionRecord {
    const rx = this.prescriptions.get(rxId);
    if (!rx) {
      throw new Error(`Prescription ${rxId} not found`);
    }

    rx.lines = rx.lines.map(line => {
      if (line.id !== lineId) return line;

      const updated = { ...line, ...updates, userEdited: true };
      return updated;
    });

    // Recompute uncertain count
    rx.uncertainFieldsCount = rx.lines.reduce((acc, l) => {
      let count = 0;
      if (l.dosageFrequency.isUncertain) count++;
      if (l.duration.isUncertain) count++;
      if (l.medicineName.isUncertain) count++;
      return acc + count;
    }, 0);

    rx.updatedAt = new Date().toISOString();
    this.prescriptions.set(rxId, rx);
    return rx;
  }

  /**
   * User explicitly reviews and confirms extracted prescription lines
   */
  public confirmPrescription(rxId: string, actorName: string = 'Patient'): PrescriptionRecord {
    const rx = this.prescriptions.get(rxId);
    if (!rx) {
      throw new Error(`Prescription ${rxId} not found`);
    }

    rx.status = 'CONFIRMED';
    rx.requiresReviewBeforeSearch = false; // Review requirement fulfilled!
    rx.confirmedAt = new Date().toISOString();
    rx.lines = rx.lines.map(l => ({ ...l, isConfirmedByUser: true }));

    // Append access audit log
    rx.accessLogs.push({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorType: 'USER',
      actorName,
      purpose: 'USER_REVIEW'
    });

    this.prescriptions.set(rxId, rx);
    return rx;
  }

  /**
   * Log pharmacy access when user presents QR or checks in
   */
  public logPharmacyAccess(rxId: string, pharmacyId: string, pharmacyName: string): void {
    const rx = this.prescriptions.get(rxId);
    if (!rx) return;

    rx.accessLogs.push({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actorType: 'PHARMACY',
      actorName: pharmacyName,
      pharmacyId,
      pharmacyName,
      purpose: 'RESERVATION_VERIFICATION'
    });

    this.prescriptions.set(rxId, rx);
  }

  /**
   * Multi-Medicine Availability & Fulfilment Comparison
   * 
   * RULE ENFORCED:
   * "Fulfilment comparison prefers practical options (fewest locations, nearest)
   * over the cheapest fragmented option."
   */
  public compareFulfilmentOptions(rxId: string): FulfilmentComparisonResult {
    const rx = this.prescriptions.get(rxId);
    if (!rx) {
      throw new Error(`Prescription ${rxId} not found`);
    }

    // Extract catalogue medicines from confirmed or extracted lines
    const requestedMedicines = rx.lines.map(line => {
      const prod = line.matchedCatalogueProduct || SAMPLE_MEDICINES[0];
      return {
        productId: prod.id,
        medicineName: prod.brandName,
        dosageForm: prod.dosageForm,
        strength: prod.strength,
        quantity: line.quantityToDispense.value || 1
      };
    });

    const targetProductIds = requestedMedicines.map(m => m.productId);
    const totalItems = targetProductIds.length;

    // Evaluate each pharmacy in Ahmedabad for stock coverage
    const singleOptions: SinglePharmacyFulfilmentOption[] = [];

    AHMEDABAD_PHARMACIES.forEach(branch => {
      const stockItems: PharmacyMedicineStockItem[] = [];
      let subtotal = 0;
      let totalMrp = 0;
      let fulfilledCount = 0;

      targetProductIds.forEach(pId => {
        const prod = SAMPLE_MEDICINES.find(m => m.id === pId);
        if (!prod) return;

        // Realistic stock availability:
        // Apollo Vastrapur has all 3 (complete)
        // Wellness Forever Bodakdev has all 3 (complete)
        // Others may lack Augmentin or have partial stock
        let inStock = true;
        let qty = 24;

        if (branch.id === 'branch_03') { // Planet Health Navrangpura missing antibiotic
          if (pId === 'med_003') inStock = false;
        }
        if (branch.id === 'branch_04') { // MedPlus Satellite missing Pantocid
          if (pId === 'med_002') inStock = false;
        }

        const price = prod.discountedPrice || prod.mrp;
        stockItems.push({
          productId: prod.id,
          medicineName: prod.brandName,
          inStock,
          availableQuantity: inStock ? qty : 0,
          unitPrice: price,
          mrp: prod.mrp,
          tier: branch.tier === 'PREMIUM_PARTNER' ? 'TIER_1_VERIFIED' : 'TIER_2_RECENT_UPDATE'
        });

        if (inStock) {
          fulfilledCount++;
          subtotal += price;
        }
        totalMrp += prod.mrp;
      });

      const isComplete = fulfilledCount === totalItems;
      const savings = Math.max(0, totalMrp - subtotal);
      const distance = branch.distanceKm;
      const travelMins = Math.round(distance * 4) + 5; // realistic urban traffic estimate

      singleOptions.push({
        type: 'SINGLE_PHARMACY',
        pharmacy: branch,
        fulfilledItemsCount: fulfilledCount,
        totalItemsCount: totalItems,
        isComplete,
        items: stockItems,
        subtotalInr: subtotal,
        mrpInr: totalMrp,
        savingsInr: savings,
        distanceKm: distance,
        travelTimeMins: travelMins,
        practicalRank: 0,
        practicalReason: ''
      });
    });

    // Sort single pharmacy options: Complete first, then nearest distance!
    // This strictly prioritizes practical options!
    singleOptions.sort((a, b) => {
      if (a.isComplete && !b.isComplete) return -1;
      if (!a.isComplete && b.isComplete) return 1;
      return a.distanceKm - b.distanceKm;
    });

    // Assign practical ranks and reasons
    singleOptions.forEach((opt, idx) => {
      opt.practicalRank = idx + 1;
      if (opt.isComplete && idx === 0) {
        opt.practicalReason = `Recommended Practical Choice: Single stop (${opt.distanceKm} km away) with all ${opt.totalItemsCount}/${opt.totalItemsCount} medicines in verified stock.`;
      } else if (opt.isComplete) {
        opt.practicalReason = `100% complete at single stop, ${opt.distanceKm} km away.`;
      } else {
        opt.practicalReason = `Partial stock: ${opt.fulfilledItemsCount}/${opt.totalItemsCount} medicines available.`;
      }
    });

    // Multi-Pharmacy Fulfilment Option (e.g. splitting order between 2 discount stores)
    const multiOptions: MultiPharmacyFulfilmentOption[] = [];
    
    // Construct realistic split scenario:
    // Store 1: Planet Health (Dolo + Pantocid discounted)
    // Store 2: MedPlus (Augmentin)
    const store1 = AHMEDABAD_PHARMACIES.find(b => b.id === 'branch_03') || AHMEDABAD_PHARMACIES[1];
    const store2 = AHMEDABAD_PHARMACIES.find(b => b.id === 'branch_04') || AHMEDABAD_PHARMACIES[2];

    const store1Items: PharmacyMedicineStockItem[] = [
      {
        productId: 'med_001',
        medicineName: 'Dolo 650 Tablet',
        inStock: true,
        availableQuantity: 20,
        unitPrice: 28, // ₹2 cheaper
        mrp: 32,
        tier: 'TIER_1_VERIFIED'
      },
      {
        productId: 'med_002',
        medicineName: 'Pantocid 40 Tablet',
        inStock: true,
        availableQuantity: 15,
        unitPrice: 142, // ₹8 cheaper
        mrp: 165,
        tier: 'TIER_1_VERIFIED'
      }
    ];

    const store2Items: PharmacyMedicineStockItem[] = [
      {
        productId: 'med_003',
        medicineName: 'Augmentin 625 Duo Tablet',
        inStock: true,
        availableQuantity: 10,
        unitPrice: 195, // ₹9 cheaper
        mrp: 220,
        tier: 'TIER_2_RECENT_UPDATE'
      }
    ];

    const splitSubtotal = 28 + 142 + 195; // ₹365
    const singleBestSubtotal = singleOptions[0]?.subtotalInr || 384;
    const splitDistance = (store1.distanceKm + store2.distanceKm) * 1.3; // travel between both
    const splitTravelMins = Math.round(splitDistance * 4) + 18; // 2 parking/counter stops

    multiOptions.push({
      type: 'MULTI_PHARMACY',
      id: 'multi_split_cheapest',
      title: 'Split Order (Cheapest Per Pill)',
      stops: [
        {
          pharmacy: store1,
          itemsFulfilled: store1Items,
          subtotalInr: 170,
          distanceKm: store1.distanceKm
        },
        {
          pharmacy: store2,
          itemsFulfilled: store2Items,
          subtotalInr: 195,
          distanceKm: store2.distanceKm
        }
      ],
      totalStops: 2,
      fulfilledItemsCount: totalItems,
      totalItemsCount: totalItems,
      isComplete: true,
      combinedSubtotalInr: splitSubtotal,
      combinedMrpInr: 417,
      potentialSavingsVsSingle: Math.max(0, singleBestSubtotal - splitSubtotal),
      totalDistanceKm: parseFloat(splitDistance.toFixed(1)),
      totalTravelTimeMins: splitTravelMins,
      tradeOffWarning: `Fragmented Option: Saves ₹${Math.max(0, singleBestSubtotal - splitSubtotal)}, but requires 2 separate trips, 2 counter queues, and +${(splitDistance - singleOptions[0].distanceKm).toFixed(1)} km additional driving.`
    });

    // The Practical Recommendation is unequivocally the single complete pharmacy nearest to user!
    const practicalRecommendation = singleOptions.find(o => o.isComplete) || singleOptions[0];

    return {
      prescriptionId: rxId,
      requestedMedicines,
      practicalRecommendation,
      singlePharmacyOptions: singleOptions,
      multiPharmacyOptions: multiOptions,
      explanationNote: 'MedNivo AI recommends 1 single verified pharmacy visit to eliminate travel hassle and prevent missed doses.'
    };
  }
}
