import type {
  MedicineDemandRequest,
  AggregatedDemandCohort,
  CreateDemandRequestInput,
  RequestUrgency,
  DemandRequestStatus,
  PharmacyStockConfirmation
} from '@mednivo/types';
import { SAMPLE_MEDICINES, AHMEDABAD_PHARMACIES } from '@mednivo/types';

/**
 * Gujarat Pincode to Macro-Area Cluster Resolver
 * Protects micro-location privacy by clustering into neighborhood zones.
 */
export function resolveAreaCluster(pincode: string): { areaCluster: string; pincodePrefix: string } {
  const cleanPin = pincode.trim();
  const prefix = cleanPin.slice(0, 4) + 'xx';

  if (cleanPin.startsWith('380015') || cleanPin.startsWith('380054') || cleanPin.startsWith('380052')) {
    return { areaCluster: 'Ahmedabad West (Vastrapur / Bodakdev / Satellite)', pincodePrefix: prefix };
  }
  if (cleanPin.startsWith('380009') || cleanPin.startsWith('380006') || cleanPin.startsWith('380014')) {
    return { areaCluster: 'Ahmedabad Central (Navrangpura / CG Road / Ashram Rd)', pincodePrefix: prefix };
  }
  if (cleanPin.startsWith('380008') || cleanPin.startsWith('380022') || cleanPin.startsWith('380028')) {
    return { areaCluster: 'Ahmedabad South (Maninagar / Kankaria / Isanpur)', pincodePrefix: prefix };
  }
  if (cleanPin.startsWith('380058') || cleanPin.startsWith('380060') || cleanPin.startsWith('380061')) {
    return { areaCluster: 'Ahmedabad North (SG Highway / Gota / Chandkheda)', pincodePrefix: prefix };
  }
  if (cleanPin.startsWith('382')) {
    return { areaCluster: 'Gandhinagar Capital Zone (Infocity / Sector 1-28)', pincodePrefix: prefix };
  }

  return { areaCluster: 'Greater Ahmedabad Metropolitan Area', pincodePrefix: prefix };
}

export class DemandAggregationService {
  private requests: Map<string, MedicineDemandRequest> = new Map();

  constructor() {
    this.initSeedDemand();
  }

  private initSeedDemand(): void {
    // Seed realistic requests with diverse states across Ahmedabad clusters
    const seedRequests: MedicineDemandRequest[] = [
      {
        id: 'dem_seed_001',
        userId: 'user_patient_01',
        patientAlias: 'Bauji & Aarav',
        medicineId: 'med_036', // Clexane 40mg
        medicineName: 'Clexane 40mg Injection',
        genericName: 'Enoxaparin Sodium (40mg/0.4ml)',
        strength: '40mg/0.4ml',
        dosageForm: 'INJECTION',
        quantityNeeded: 2,
        urgency: 'IMMEDIATE_24H',
        userPincode: '380015',
        areaCluster: 'Ahmedabad West (Vastrapur / Bodakdev / Satellite)',
        searchRadiusKm: 15,
        status: 'STOCK_LOCATED',
        pharmacyConfirmations: [
          {
            pharmacyId: 'branch_01',
            pharmacyName: 'Apollo Pharmacy - Vastrapur',
            branchArea: 'Vastrapur',
            distanceKm: 0.9,
            unitsAvailable: 4,
            contactMasked: '+91 79 2685 ••••',
            confirmedAt: '2026-11-24T14:45:00.000Z'
          }
        ],
        notificationChannel: 'WHATSAPP',
        backInStockNotified: true,
        notifiedAt: '2026-11-24T14:46:00.000Z',
        createdAt: '2026-11-24T13:30:00.000Z',
        updatedAt: '2026-11-24T14:46:00.000Z'
      },
      {
        id: 'dem_seed_002',
        userId: 'user_patient_01',
        patientAlias: 'Bauji & Aarav',
        medicineId: 'med_022', // Lantus Insulin Glargine
        medicineName: 'Lantus 100IU/ml Cartridge',
        genericName: 'Insulin Glargine',
        strength: '100IU/ml',
        dosageForm: 'CARTRIDGE',
        quantityNeeded: 1,
        urgency: 'WITHIN_3_DAYS',
        userPincode: '380015',
        areaCluster: 'Ahmedabad West (Vastrapur / Bodakdev / Satellite)',
        searchRadiusKm: 5,
        status: 'SEARCHING_RADAR',
        pharmacyConfirmations: [],
        notificationChannel: 'SMS',
        backInStockNotified: false,
        createdAt: '2026-11-24T14:00:00.000Z',
        updatedAt: '2026-11-24T14:00:00.000Z'
      },
      {
        id: 'dem_seed_003',
        userId: 'user_ananya_02',
        patientAlias: 'Ananya',
        medicineId: 'med_022',
        medicineName: 'Lantus 100IU/ml Cartridge',
        genericName: 'Insulin Glargine',
        strength: '100IU/ml',
        dosageForm: 'CARTRIDGE',
        quantityNeeded: 2,
        urgency: 'IMMEDIATE_24H',
        userPincode: '380015',
        areaCluster: 'Ahmedabad West (Vastrapur / Bodakdev / Satellite)',
        searchRadiusKm: 5,
        status: 'SEARCHING_RADAR',
        pharmacyConfirmations: [],
        notificationChannel: 'IN_APP',
        backInStockNotified: false,
        createdAt: '2026-11-24T14:15:00.000Z',
        updatedAt: '2026-11-24T14:15:00.000Z'
      },
      {
        id: 'dem_seed_004',
        userId: 'user_chirag_03',
        patientAlias: 'Chirag Patel',
        medicineId: 'med_022',
        medicineName: 'Lantus 100IU/ml Cartridge',
        genericName: 'Insulin Glargine',
        strength: '100IU/ml',
        dosageForm: 'CARTRIDGE',
        quantityNeeded: 1,
        urgency: 'WITHIN_3_DAYS',
        userPincode: '380015',
        areaCluster: 'Ahmedabad West (Vastrapur / Bodakdev / Satellite)',
        searchRadiusKm: 5,
        status: 'SEARCHING_RADAR',
        pharmacyConfirmations: [],
        notificationChannel: 'WHATSAPP',
        backInStockNotified: false,
        createdAt: '2026-11-24T14:20:00.000Z',
        updatedAt: '2026-11-24T14:20:00.000Z'
      },
      {
        id: 'dem_seed_005',
        userId: 'user_neha_04',
        patientAlias: 'Neha Shah',
        medicineId: 'med_026', // Montair LC Kid
        medicineName: 'Montair LC Kid Syrup',
        genericName: 'Montelukast + Levocetirizine',
        strength: '60ml',
        dosageForm: 'SYRUP',
        quantityNeeded: 1,
        urgency: 'REFILL_NEXT_WEEK',
        userPincode: '380009',
        areaCluster: 'Ahmedabad Central (Navrangpura / CG Road / Ashram Rd)',
        searchRadiusKm: 5,
        status: 'SUBMITTED',
        pharmacyConfirmations: [],
        notificationChannel: 'SMS',
        backInStockNotified: false,
        createdAt: '2026-11-24T14:30:00.000Z',
        updatedAt: '2026-11-24T14:30:00.000Z'
      }
    ];

    for (const req of seedRequests) {
      this.requests.set(req.id, req);
    }
  }

  /**
   * Submit Demand Request with Duplicate Detection
   * Rule: If the same user requests the same medicine in active status, merge quantity and update urgency.
   */
  public createDemandRequest(input: CreateDemandRequestInput): { request: MedicineDemandRequest; isDuplicateMerged: boolean } {
    const existing = Array.from(this.requests.values()).find(
      (r) =>
        r.userId === input.userId &&
        r.medicineId === input.medicineId &&
        (r.status === 'SUBMITTED' || r.status === 'SEARCHING_RADAR')
    );

    if (existing) {
      // Duplicate detected! Merge quantities and update timestamp
      existing.quantityNeeded += input.quantityNeeded;
      if (input.urgency === 'IMMEDIATE_24H') {
        existing.urgency = 'IMMEDIATE_24H';
      }
      existing.updatedAt = new Date().toISOString();
      this.requests.set(existing.id, existing);
      return { request: existing, isDuplicateMerged: true };
    }

    const { areaCluster } = resolveAreaCluster(input.userPincode);
    const id = `dem_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    const newRequest: MedicineDemandRequest = {
      id,
      userId: input.userId,
      patientAlias: input.patientAlias,
      medicineId: input.medicineId,
      medicineName: input.medicineName,
      genericName: input.genericName || 'Standard Pharmacopoeia Active Salt',
      strength: input.strength || 'Standard Dosage',
      dosageForm: input.dosageForm || 'TABLET',
      quantityNeeded: input.quantityNeeded,
      urgency: input.urgency,
      userPincode: input.userPincode,
      areaCluster: input.areaCluster || areaCluster,
      searchRadiusKm: input.searchRadiusKm || 5,
      status: 'SEARCHING_RADAR',
      pharmacyConfirmations: [],
      notificationChannel: input.notificationChannel || 'WHATSAPP',
      backInStockNotified: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.requests.set(id, newRequest);
    return { request: newRequest, isDuplicateMerged: false };
  }

  /**
   * Widen Search Radius (5km -> 15km -> 30km)
   */
  public widenAvailabilitySearch(requestId: string, newRadiusKm: number): MedicineDemandRequest {
    const request = this.requests.get(requestId);
    if (!request) throw new Error(`Demand request ${requestId} not found`);

    request.searchRadiusKm = Math.max(request.searchRadiusKm, newRadiusKm);
    request.status = 'SEARCHING_RADAR';
    request.updatedAt = new Date().toISOString();

    // Check if expanding to wider radius (>= 15km) connects with regional distributor / wider pharmacy
    if (newRadiusKm >= 15 && request.pharmacyConfirmations.length === 0) {
      const confirmation: PharmacyStockConfirmation = {
        pharmacyId: 'branch_thaltej_07',
        pharmacyName: 'Maruti Lifecare Pharmacy - Thaltej',
        branchArea: 'Thaltej (Wider Perimeter)',
        distanceKm: 8.4,
        unitsAvailable: 4,
        contactMasked: '+91 79 2685 ••••',
        confirmedAt: new Date().toISOString()
      };
      request.pharmacyConfirmations.push(confirmation);
      request.status = 'STOCK_LOCATED';
    }

    this.requests.set(requestId, request);
    return request;
  }

  /**
   * Confirm Pharmacy Physical Stock & Trigger Back-in-Stock Notification
   * RULE: Notifications must not promise availability until pharmacy confirmation!
   */
  public confirmPharmacyRestock(
    requestId: string,
    pharmacyId: string,
    pharmacyName: string,
    branchArea: string,
    unitsAvailable: number,
    distanceKm: number = 1.2
  ): { request: MedicineDemandRequest; notificationDispatched: boolean; notificationMessage?: string } {
    const request = this.requests.get(requestId);
    if (!request) throw new Error(`Demand request ${requestId} not found`);

    if (unitsAvailable <= 0) {
      throw new Error('Cannot confirm restock with 0 available units');
    }

    const confirmation: PharmacyStockConfirmation = {
      pharmacyId,
      pharmacyName,
      branchArea,
      distanceKm,
      unitsAvailable,
      contactMasked: '+91 79 2685 ••••',
      confirmedAt: new Date().toISOString()
    };

    request.pharmacyConfirmations.push(confirmation);
    request.status = 'RESTOCKED';
    request.backInStockNotified = true;
    request.notifiedAt = new Date().toISOString();
    request.updatedAt = new Date().toISOString();

    this.requests.set(requestId, request);

    // Concrete notification generated ONLY AFTER pharmacy confirmed
    const notificationMessage = `Good news! ${request.medicineName} is now physically verified & in-stock at ${pharmacyName} (${branchArea}, ${distanceKm} km away). ${unitsAvailable} units reserved for quick hold. Tap to reserve.`;

    return {
      request,
      notificationDispatched: true,
      notificationMessage
    };
  }

  /**
   * Cancel Demand Request
   */
  public cancelRequest(requestId: string, userId: string): MedicineDemandRequest {
    const request = this.requests.get(requestId);
    if (!request) throw new Error(`Demand request ${requestId} not found`);
    if (request.userId !== userId) throw new Error('Unauthorized to cancel this request');

    request.status = 'CANCELLED';
    request.updatedAt = new Date().toISOString();
    this.requests.set(requestId, request);
    return request;
  }

  public getUserRequests(userId: string): MedicineDemandRequest[] {
    return Array.from(this.requests.values())
      .filter((r) => r.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getRequest(requestId: string): MedicineDemandRequest | undefined {
    return this.requests.get(requestId);
  }

  /**
   * Privacy-Preserving Demand Aggregation Engine with k-Anonymity
   * RULES:
   * 1. Aggregated exports must contain NO patient identity, prescriptions, phone numbers or individual searches.
   * 2. Minimum-cohort threshold (k-anonymity): Cohorts with demand count < kThreshold are STRICTLY WITHHELD.
   * 3. Micro-location suppressed into macro-neighborhood cluster and binned pincode prefix (e.g. "3800xx").
   */
  public exportAggregatedDemand(kThreshold: number = 3): {
    totalActiveRequestsEvaluated: number;
    eligibleCohorts: AggregatedDemandCohort[];
    suppressedCohortsCount: number;
    kThresholdApplied: number;
    privacyPledge: string;
  } {
    const activeRequests = Array.from(this.requests.values()).filter(
      (r) => r.status === 'SUBMITTED' || r.status === 'SEARCHING_RADAR' || r.status === 'STOCK_LOCATED'
    );

    // Grouping map: key = `${areaCluster}:::${medicineId}`
    const groups = new Map<string, MedicineDemandRequest[]>();

    for (const req of activeRequests) {
      const key = `${req.areaCluster}:::${req.medicineId}`;
      const list = groups.get(key) || [];
      list.push(req);
      groups.set(key, list);
    }

    const eligibleCohorts: AggregatedDemandCohort[] = [];
    let suppressedCohortsCount = 0;

    for (const [key, reqList] of groups.entries()) {
      const count = reqList.length;

      // k-Anonymity Guard: If count < kThreshold, suppress cohort to prevent individual re-identification
      if (count < kThreshold) {
        suppressedCohortsCount++;
        continue;
      }

      const sample = reqList[0];
      const { pincodePrefix } = resolveAreaCluster(sample.userPincode);
      const totalUnits = reqList.reduce((acc, r) => acc + r.quantityNeeded, 0);

      const urgencyDistribution: Record<RequestUrgency, number> = {
        IMMEDIATE_24H: 0,
        WITHIN_3_DAYS: 0,
        REFILL_NEXT_WEEK: 0
      };

      for (const r of reqList) {
        urgencyDistribution[r.urgency] = (urgencyDistribution[r.urgency] || 0) + 1;
      }

      eligibleCohorts.push({
        cohortId: `cohort_${sample.medicineId}_${cleanClusterKey(sample.areaCluster)}`,
        areaCluster: sample.areaCluster,
        pincodePrefix,
        medicineId: sample.medicineId,
        medicineName: sample.medicineName,
        genericComposition: sample.genericName,
        totalDemandCount: count,
        totalUnitsRequested: totalUnits,
        urgencyDistribution,
        kAnonymityMet: true,
        cohortGeneratedAt: new Date().toISOString()
      });
    }

    return {
      totalActiveRequestsEvaluated: activeRequests.length,
      eligibleCohorts,
      suppressedCohortsCount,
      kThresholdApplied: kThreshold,
      privacyPledge: 'Zero patient names, phone numbers, individual search logs, or prescription files are included. k-anonymity threshold enforced.'
    };
  }
}

function cleanClusterKey(str: string): string {
  return str.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase().slice(0, 20);
}

export const demandAggregationService = new DemandAggregationService();
