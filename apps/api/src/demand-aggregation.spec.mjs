import test from 'node:test';
import assert from 'node:assert/strict';
import { DemandAggregationService, resolveAreaCluster } from './demand-aggregation.service.ts';

test('Duplicate Detection & Demand Merging: Multiple requests from same user for same medicine merge cleanly', () => {
  const service = new DemandAggregationService();

  // Initial request for 1 unit with WITHIN_3_DAYS urgency
  const { request: req1, isDuplicateMerged: dup1 } = service.createDemandRequest({
    userId: 'user_test_99',
    patientAlias: 'Bauji',
    medicineId: 'med_009', // Dolo 650
    medicineName: 'Dolo 650',
    quantityNeeded: 1,
    urgency: 'WITHIN_3_DAYS',
    userPincode: '380015',
    notificationChannel: 'WHATSAPP'
  });

  assert.equal(dup1, false);
  assert.equal(req1.quantityNeeded, 1);
  assert.equal(req1.status, 'SEARCHING_RADAR');

  // Second duplicate request for same medicine with higher urgency (IMMEDIATE_24H) and 2 units
  const { request: req2, isDuplicateMerged: dup2 } = service.createDemandRequest({
    userId: 'user_test_99',
    patientAlias: 'Bauji',
    medicineId: 'med_009',
    medicineName: 'Dolo 650',
    quantityNeeded: 2,
    urgency: 'IMMEDIATE_24H',
    userPincode: '380015',
    notificationChannel: 'WHATSAPP'
  });

  assert.equal(dup2, true, 'Duplicate request must be flagged as merged');
  assert.equal(req2.id, req1.id, 'Should keep same request ID');
  assert.equal(req2.quantityNeeded, 3, 'Quantities should be summed (1 + 2 = 3)');
  assert.equal(req2.urgency, 'IMMEDIATE_24H', 'Urgency should be escalated to IMMEDIATE_24H');
});

test('Wider Availability Search: Expanding radar perimeter increases coverage radius', () => {
  const service = new DemandAggregationService();
  const seed = service.getRequest('dem_seed_002');
  assert.ok(seed);
  assert.equal(seed.searchRadiusKm, 5);

  // Widen search to 15km
  const widened = service.widenAvailabilitySearch(seed.id, 15);
  assert.equal(widened.searchRadiusKm, 15);
  assert.ok(widened.pharmacyConfirmations.length >= 1, 'Should find matching pharmacies in wider perimeter');
  assert.equal(widened.status, 'STOCK_LOCATED');
});

test('Rule Enforcement: Notifications must NOT promise availability until pharmacy confirmation', () => {
  const service = new DemandAggregationService();
  const seed = service.getRequest('dem_seed_002');
  assert.ok(seed);

  // While in SEARCHING_RADAR status, backInStockNotified must remain false
  assert.equal(seed.backInStockNotified, false);

  // Attempting to confirm with 0 units must throw an error
  assert.throws(
    () => service.confirmPharmacyRestock(seed.id, 'branch_01', 'Apollo Vastrapur', 'Vastrapur', 0),
    /Cannot confirm restock with 0 available units/
  );

  // Confirming physical stock of 3 units
  const result = service.confirmPharmacyRestock(
    seed.id,
    'branch_01',
    'Apollo Pharmacy - Vastrapur',
    'Vastrapur',
    3,
    0.8
  );

  assert.equal(result.notificationDispatched, true);
  assert.equal(result.request.backInStockNotified, true);
  assert.equal(result.request.status, 'RESTOCKED');
  assert.ok(result.notificationMessage);
  assert.match(result.notificationMessage, /physically verified & in-stock at Apollo Pharmacy/);
  assert.match(result.notificationMessage, /3 units reserved/);
});

test('Privacy Preservation & k-Anonymity Threshold: Small cohorts (< k) are strictly withheld from exports', () => {
  const service = new DemandAggregationService();

  // In seed data:
  // - med_022 in "Ahmedabad West": 3 requests (users 01, 02, 03) -> Meets k=3!
  // - med_026 in "Ahmedabad Central": 1 request (user 04) -> Under k=3!
  // - med_036 in "Ahmedabad West": 1 request -> Under k=3!

  const k3Export = service.exportAggregatedDemand(3);
  assert.equal(k3Export.kThresholdApplied, 3);
  assert.ok(k3Export.suppressedCohortsCount >= 1, 'Cohorts with fewer than 3 requests must be suppressed');

  // Verify eligible cohorts all meet threshold
  for (const cohort of k3Export.eligibleCohorts) {
    assert.ok(
      cohort.totalDemandCount >= 3,
      `Cohort for ${cohort.medicineName} has count ${cohort.totalDemandCount}, which violates k=3 threshold!`
    );
  }

  // If threshold is lowered to k=1, suppressed cohorts become eligible
  const k1Export = service.exportAggregatedDemand(1);
  assert.equal(k1Export.suppressedCohortsCount, 0);
  assert.ok(k1Export.eligibleCohorts.length > k3Export.eligibleCohorts.length);
});

test('Zero PII Leak Guarantee: Aggregated demand exports contain NO patient identity, prescriptions or phone numbers', () => {
  const service = new DemandAggregationService();
  const exported = service.exportAggregatedDemand(1); // Export all cohorts to inspect all fields

  const forbiddenKeys = [
    'userId',
    'patientAlias',
    'patientName',
    'name',
    'phone',
    'phoneNumber',
    'emergencyContactMasked',
    'prescription',
    'prescriptionFile',
    'prescriptionId',
    'address',
    'flatBuilding',
    'streetArea',
    'exactCoordinates',
    'searchQuery',
    'searchHistory'
  ];

  for (const cohort of exported.eligibleCohorts) {
    const keys = Object.keys(cohort);

    // 1. None of the forbidden PII keys must exist in the object
    for (const forbidden of forbiddenKeys) {
      assert.equal(
        keys.includes(forbidden),
        false,
        `SECURITY VIOLATION: Exported cohort contains forbidden PII property: "${forbidden}"`
      );
    }

    // 2. String representation must not contain sensitive seed names
    const jsonStr = JSON.stringify(cohort);
    assert.doesNotMatch(jsonStr, /user_patient_01/);
    assert.doesNotMatch(jsonStr, /Bauji/);
    assert.doesNotMatch(jsonStr, /Aarav/);
    assert.doesNotMatch(jsonStr, /Ananya/);
    assert.doesNotMatch(jsonStr, /Chirag/);
    assert.doesNotMatch(jsonStr, /Neha/);

    // 3. Pincode must be generalized / binned to prefix format (e.g. "3800xx")
    assert.match(cohort.pincodePrefix, /^\d{4}xx$/, 'Pincode must be binned with xx masking');
    assert.equal(/^\d{6}$/.test(cohort.pincodePrefix), false, 'Must not be a raw 6-digit numeric pincode');
  }
});
