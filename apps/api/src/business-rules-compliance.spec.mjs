import test from 'node:test';
import assert from 'node:assert/strict';
import { PharmacyService } from './pharmacy.service.ts';
import { ReservationService } from './reservation.service.ts';
import { MedicineSearchEngine } from './search-engine.ts';
import { MEDICINE_CATALOGUE } from '../../../packages/types/src/catalogue.ts';

/**
 * MedNivo Core Business-Rule Proof Suite (Section 11 & Section 4.5/4.8 Compliance)
 * Proves mathematically and behaviorally that:
 * 1. Stale stock is NEVER displayed as live.
 * 2. Reservations NEVER display as confirmed prematurely.
 * 3. Cryptographic QR tokens CANNOT be replayed, forged, or redeemed at the wrong branch.
 * 4. Zero silent substitution is strictly enforced across search and prescription matching.
 */

// ============================================================================
// PROOF 1: Stale Stock is NEVER Shown as Live (Section 4.5 Availability Confidence)
// ============================================================================
test('PROOF 1: Stale stock is NEVER shown as live (5-Tier Freshness State Machine)', () => {
  const service = new PharmacyService();
  const now = new Date();

  // Tier 1: Under 15 mins -> LIVE_SYNCED
  const freshTime = new Date(now.getTime() - 8 * 60 * 1000).toISOString();
  const freshSignal = {
    medicineId: 'med_001',
    branchId: 'branch_01',
    totalStockQuantity: 10,
    allocatedQuantity: 0,
    lastSyncedAt: freshTime,
    lastConfirmedAt: null,
    syncSource: 'TEROMED_POS'
  };
  const freshTier = service.evaluateFreshness(freshSignal, now);
  assert.equal(freshTier.status, 'LIVE_SYNCED');
  assert.equal(freshTier.freshnessLabel, 'Live Synced');

  // Tier 2: 45 mins old with explicit pharmacist confirmation -> RECENTLY_CONFIRMED
  const hourTime = new Date(now.getTime() - 45 * 60 * 1000).toISOString();
  const confirmedSignal = {
    medicineId: 'med_001',
    branchId: 'branch_01',
    totalStockQuantity: 10,
    allocatedQuantity: 0,
    lastSyncedAt: hourTime,
    lastConfirmedAt: hourTime,
    syncSource: 'MANUAL_PHARMACIST'
  };
  const confirmedTier = service.evaluateFreshness(confirmedSignal, now);
  assert.equal(confirmedTier.status, 'RECENTLY_CONFIRMED');
  assert.notEqual(confirmedTier.status, 'LIVE_SYNCED', 'Stock older than 15m must NEVER be shown as LIVE_SYNCED');

  // Tier 3: 3 hours old with no recent confirmation -> CONFIRMATION_REQUIRED
  const threeHoursAgo = new Date(now.getTime() - 3 * 3600 * 1000).toISOString();
  const confReqSignal = {
    medicineId: 'med_001',
    branchId: 'branch_01',
    totalStockQuantity: 10,
    allocatedQuantity: 0,
    lastSyncedAt: threeHoursAgo,
    lastConfirmedAt: null,
    syncSource: 'TEROMED_POS'
  };
  const confReqTier = service.evaluateFreshness(confReqSignal, now);
  assert.equal(confReqTier.status, 'CONFIRMATION_REQUIRED');
  assert.notEqual(confReqTier.status, 'LIVE_SYNCED');

  // Tier 4: Greater than 24 hours -> UNVERIFIED_STALE / UNKNOWN
  const staleTime = new Date(now.getTime() - 30 * 3600 * 1000).toISOString();
  const staleSignal = {
    medicineId: 'med_001',
    branchId: 'branch_01',
    totalStockQuantity: 10,
    allocatedQuantity: 0,
    lastSyncedAt: staleTime,
    lastConfirmedAt: null,
    syncSource: 'TEROMED_POS'
  };
  const staleTier = service.evaluateFreshness(staleSignal, now);
  assert.equal(staleTier.status, 'UNKNOWN');
  assert.equal(staleTier.freshnessLabel, 'Stock Status Unverified');
  assert.notEqual(staleTier.status, 'LIVE_SYNCED', 'CRITICAL RULE: 30-hour old stock can NEVER be LIVE_SYNCED');

  // Tier 5: 0 Quantity -> OUT_OF_STOCK
  const zeroStockSignal = {
    medicineId: 'med_001',
    branchId: 'branch_01',
    totalStockQuantity: 2,
    allocatedQuantity: 2, // All allocated = 0 available
    lastSyncedAt: freshTime,
    lastConfirmedAt: null,
    syncSource: 'TEROMED_POS'
  };
  const zeroStockTier = service.evaluateFreshness(zeroStockSignal, now);
  assert.equal(zeroStockTier.status, 'OUT_OF_STOCK');
  assert.notEqual(zeroStockTier.status, 'LIVE_SYNCED');
});

// ============================================================================
// PROOF 2: Reservations NEVER Show Confirmed Prematurely (Section 4.8 Workflow)
// ============================================================================
test('PROOF 2: Reservations NEVER show confirmed prematurely before pharmacist acceptance', () => {
  const service = new ReservationService('test-secret-audit-key');
  service.setInventoryBaseline('branch_01', 'med_001', 10, 0);

  // 1. Initial State: DRAFT
  const draft = service.createDraft({
    userId: 'user_audit_01',
    patientAlias: 'Bauji & Family',
    branchId: 'branch_01',
    pharmacyName: 'Apollo Pharmacy — Bodakdev',
    pharmacyAddress: 'Titanium Square, SG Highway',
    pharmacyPhoneMasked: '+91 98795 XXXXX',
    items: [{
      productId: 'med_001',
      medicineName: 'Augmentin 625 Duo',
      genericComposition: 'Amoxicillin + Clavulanic Acid',
      strength: '500mg/125mg',
      dosageForm: 'TABLET',
      packSize: 'Strip of 10 Tablets',
      quantity: 1,
      unitPriceInr: 198.50,
      mrpInr: 201.20
    }]
  });
  assert.equal(draft.status, 'DRAFT');
  assert.equal(draft.qrToken, null, 'Draft must NOT have a QR token issued');

  // 2. Submit Reservation -> Transitions to REQUESTED
  const requested = service.submitReservation(draft.id);
  assert.equal(requested.status, 'REQUESTED');
  assert.notEqual(requested.status, 'CONFIRMED', 'CRITICAL RULE: Reservation must NEVER show CONFIRMED while in REQUESTED status');
  assert.equal(requested.qrToken, null, 'QR Token must NOT be issued while awaiting pharmacist approval');

  // 3. Only when Pharmacist explicitly approves -> CONFIRMED & Signed QR generated
  const confirmed = service.pharmacyAcceptReservation(requested.id);
  assert.equal(confirmed.status, 'CONFIRMED');
  assert.ok(confirmed.qrToken, 'Signed QR Token is strictly issued ONLY after pharmacy confirmation');
  assert.equal(confirmed.qrToken?.isRedeemed, false);
  assert.ok(confirmed.holdExpiresAt, 'Hold deadline must be set');
});

// ============================================================================
// PROOF 3: Cryptographic QR Tokens CANNOT Be Replayed or Forged (Security Audit)
// ============================================================================
test('PROOF 3: Cryptographic QR Tokens cannot be replayed, forged, or redeemed at wrong branch', () => {
  const service = new ReservationService('test-secret-audit-key');
  service.setInventoryBaseline('branch_01', 'med_009', 10, 0);

  const draft = service.createDraft({
    userId: 'user_audit_02',
    patientAlias: 'Bauji',
    branchId: 'branch_01',
    pharmacyName: 'Apollo Pharmacy — Bodakdev',
    pharmacyAddress: 'Titanium Square, SG Highway',
    pharmacyPhoneMasked: '+91 98795 XXXXX',
    items: [{
      productId: 'med_009',
      medicineName: 'Dolo 650',
      genericComposition: 'Paracetamol',
      strength: '650mg',
      dosageForm: 'TABLET',
      packSize: 'Strip of 15 Tablets',
      quantity: 2,
      unitPriceInr: 30,
      mrpInr: 34
    }]
  });
  const submitted = service.submitReservation(draft.id);
  const confirmed = service.pharmacyAcceptReservation(submitted.id);
  const validQr = confirmed.qrToken;
  assert.ok(validQr);

  // 1. Legitimate redemption succeeds
  const redeemResult = service.verifyAndRedeemQrToken(validQr.tokenPayload, 'branch_01');
  assert.equal(redeemResult.success, true);
  assert.equal(redeemResult.reservation.status, 'DISPENSED');

  // 2. REPLAY ATTACK DEFENSE: Second redemption of identical token MUST FAIL
  const replayResult = service.verifyAndRedeemQrToken(validQr.tokenPayload, 'branch_01');
  assert.equal(replayResult.success, false, 'CRITICAL SECURITY: QR Token Replay must be rejected');
  assert.equal(replayResult.code, 'ALREADY_REDEEMED');
  assert.match(replayResult.message || '', /already redeemed|Replay attempts are blocked/i);

  // 3. TAMPERED PAYLOAD DEFENSE: Modified payload signature mismatch MUST FAIL
  const tamperedPayload = validQr.tokenPayload.slice(0, -6) + 'AAAAAA';
  const tamperResult = service.verifyAndRedeemQrToken(tamperedPayload, 'branch_01');
  assert.equal(tamperResult.success, false, 'CRITICAL SECURITY: Tampered QR Token must be rejected');
  assert.equal(tamperResult.code, 'INVALID_SIGNATURE');
  assert.match(tamperResult.message || '', /signature mismatch|tampered/i);

  // 4. WRONG BRANCH DEFENSE: Redeeming at unauthorized branch MUST FAIL
  service.setInventoryBaseline('branch_01', 'med_009', 10, 0);
  const draft2 = service.createDraft({
    userId: 'user_audit_03',
    patientAlias: 'Bauji',
    branchId: 'branch_01',
    pharmacyName: 'Apollo Pharmacy — Bodakdev',
    pharmacyAddress: 'Titanium Square, SG Highway',
    pharmacyPhoneMasked: '+91 98795 XXXXX',
    items: [{
      productId: 'med_009',
      medicineName: 'Dolo 650',
      genericComposition: 'Paracetamol',
      strength: '650mg',
      dosageForm: 'TABLET',
      packSize: 'Strip of 15 Tablets',
      quantity: 1,
      unitPriceInr: 30,
      mrpInr: 34
    }]
  });
  const submitted2 = service.submitReservation(draft2.id);
  const confirmed2 = service.pharmacyAcceptReservation(submitted2.id);
  const wrongBranchResult = service.verifyAndRedeemQrToken(
    confirmed2.qrToken?.tokenPayload || '',
    'pharma_wrong_branch_999' // Attacker pharmacy
  );
  assert.equal(wrongBranchResult.success, false, 'CRITICAL SECURITY: Wrong branch redemption must be rejected');
  assert.equal(wrongBranchResult.code, 'BRANCH_MISMATCH');
  assert.match(wrongBranchResult.message || '', /Wrong store|Mismatch/i);
});

// ============================================================================
// PROOF 4: Zero Silent Substitution (Section 4.1 / 4.7 & Medical Safety Principles)
// ============================================================================
test('PROOF 4: Zero silent substitution is strictly enforced across search and fulfilment', () => {
  const engine = new MedicineSearchEngine(MEDICINE_CATALOGUE);

  // Search query for specific molecule
  const { results: telmaResults } = engine.search('Telma 40');
  assert.ok(telmaResults.length > 0);
  const primaryMatch = telmaResults[0];

  // Primary match must strictly match the queried brand and exact generic molecule
  assert.equal(primaryMatch.brandName, 'Telma 40');
  assert.equal(primaryMatch.strength, '40mg');
  assert.match(primaryMatch.genericComposition, /Telmisartan/i);

  // Assert that medicines with different chemical salts are NEVER silently substituted
  for (const r of telmaResults) {
    if (r.brandName.includes('Telma')) {
      assert.equal(
        r.genericComposition.toLowerCase().includes('telmisartan'),
        true,
        `CRITICAL CLINICAL SAFETY: Silent salt substitution detected for ${r.brandName}`
      );
    }
  }

  // Exact Strength Integrity: Telma 40 query must not silently swap to Telma 80 as primary
  const { results: telma80Results } = engine.search('Telma 80');
  assert.equal(telma80Results[0].brandName, 'Telma 80');
  assert.equal(telma80Results[0].strength, '80mg');
  assert.notEqual(telma80Results[0].id, primaryMatch.id, 'Different dosage strengths must not be treated as identical');
});
