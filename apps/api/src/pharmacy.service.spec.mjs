import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { PharmacyService, DEFAULT_FRESHNESS_CONFIG } from './pharmacy.service.ts';
import { MockTeroMedAdapter } from './teromed-adapter.ts';

describe('MedNivo Module 5: Pharmacy & LiveStock Geospatial Service', () => {
  const adapter = new MockTeroMedAdapter(0); // 0ms latency for fast unit tests
  const service = new PharmacyService(adapter);

  test('calculateDistanceKm computes accurate Haversine distance in Gujarat', () => {
    // Navrangpura (23.0365, 72.5611) to Bodakdev (23.0373, 72.5119) ~ 5.0 km
    const dist = service.calculateDistanceKm(23.0365, 72.5611, 23.0373, 72.5119);
    assert.ok(dist >= 4.8 && dist <= 5.3, `Distance should be ~5.0km, got ${dist}`);

    // Same point should be 0km
    const same = service.calculateDistanceKm(23.0365, 72.5611, 23.0365, 72.5611);
    assert.equal(same, 0);
  });

  test('evaluateFreshness strictly follows 5-tier freshness state machine', () => {
    const now = new Date('2026-11-24T12:00:00Z');
    const m = (mins) => new Date(now.getTime() - mins * 60 * 1000).toISOString();
    const h = (hours) => new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString();

    // 1. OUT_OF_STOCK: stock is 0 even if synced 1 min ago
    const oos = service.evaluateFreshness({
      id: 's1',
      branchId: 'b1',
      productId: 'p1',
      batchNumber: 'BT1',
      expiryDate: '2026-12',
      totalStockQuantity: 5,
      allocatedQuantity: 5, // available = 0
      sellingPriceInr: 200,
      lastSyncedAt: m(1),
      lastConfirmedAt: null,
      confidenceTier: 'OUT_OF_STOCK',
      syncSource: 'TEROMED_POS',
    }, now);
    assert.equal(oos.status, 'OUT_OF_STOCK');
    assert.equal(oos.availableQuantity, 0);

    // 2. LIVE_SYNCED: sync age <= 30 mins
    const live = service.evaluateFreshness({
      id: 's2',
      branchId: 'b1',
      productId: 'p1',
      batchNumber: 'BT1',
      expiryDate: '2026-12',
      totalStockQuantity: 10,
      allocatedQuantity: 1,
      sellingPriceInr: 200,
      lastSyncedAt: m(15), // 15 mins ago
      lastConfirmedAt: null,
      confidenceTier: 'LIVE_SYNCED',
      syncSource: 'TEROMED_POS',
    }, now);
    assert.equal(live.status, 'LIVE_SYNCED');
    assert.equal(live.availableQuantity, 9);
    assert.equal(live.canRequestConfirmation, false);

    // 3. RECENTLY_CONFIRMED: pharmacist checked within 120 mins even if POS sync is 3 hours old
    const confirmed = service.evaluateFreshness({
      id: 's3',
      branchId: 'b1',
      productId: 'p1',
      batchNumber: 'BT1',
      expiryDate: '2026-12',
      totalStockQuantity: 8,
      allocatedQuantity: 0,
      sellingPriceInr: 200,
      lastSyncedAt: h(3),
      lastConfirmedAt: m(45), // 45 mins ago
      confidenceTier: 'RECENTLY_CONFIRMED',
      syncSource: 'PHARMACIST_MANUAL',
    }, now);
    assert.equal(confirmed.status, 'RECENTLY_CONFIRMED');
    assert.equal(confirmed.availableQuantity, 8);
    assert.equal(confirmed.canRequestConfirmation, false);

    // 4. CONFIRMATION_REQUIRED: sync age 30m to 24h with no recent manual confirmation
    const req = service.evaluateFreshness({
      id: 's4',
      branchId: 'b1',
      productId: 'p1',
      batchNumber: 'BT1',
      expiryDate: '2026-12',
      totalStockQuantity: 6,
      allocatedQuantity: 0,
      sellingPriceInr: 200,
      lastSyncedAt: h(4), // 4 hours ago
      lastConfirmedAt: null,
      confidenceTier: 'CONFIRMATION_REQUIRED',
      syncSource: 'TEROMED_POS',
    }, now);
    assert.equal(req.status, 'CONFIRMATION_REQUIRED');
    assert.equal(req.canRequestConfirmation, true);

    // 5. UNKNOWN: sync age > 24 hours
    const unknown = service.evaluateFreshness({
      id: 's5',
      branchId: 'b1',
      productId: 'p1',
      batchNumber: 'BT1',
      expiryDate: '2026-12',
      totalStockQuantity: 12,
      allocatedQuantity: 0,
      sellingPriceInr: 200,
      lastSyncedAt: h(30), // 30 hours ago
      lastConfirmedAt: null,
      confidenceTier: 'UNKNOWN',
      syncSource: 'MANUAL_PORTAL',
    }, now);
    assert.equal(unknown.status, 'UNKNOWN');
    assert.equal(unknown.canRequestConfirmation, false);
  });

  test('requestPharmacistConfirmation action transitions CONFIRMATION_REQUIRED to RECENTLY_CONFIRMED', async () => {
    // Branch 03 (Sanjivani Satellite) is initially CONFIRMATION_REQUIRED for med_001
    const initialList = service.searchNearbyPharmacies(23.0338, 72.5850, { searchMedicineId: 'med_001' });
    const b03Initial = initialList.find(x => x.branch.id === 'branch_03');
    assert.ok(b03Initial);
    assert.equal(b03Initial.availabilityStatus, 'CONFIRMATION_REQUIRED');
    assert.equal(b03Initial.canRequestConfirmation, true);

    // Execute "Ask pharmacy to confirm"
    const response = await service.requestPharmacistConfirmation('branch_03', 'med_001');
    assert.equal(response.success, true);
    assert.equal(response.freshnessStatus, 'RECENTLY_CONFIRMED');

    // Query again - should now be RECENTLY_CONFIRMED
    const updatedList = service.searchNearbyPharmacies(23.0338, 72.5850, { searchMedicineId: 'med_001' });
    const b03Updated = updatedList.find(x => x.branch.id === 'branch_03');
    assert.ok(b03Updated);
    assert.equal(b03Updated.availabilityStatus, 'RECENTLY_CONFIRMED');
    assert.equal(b03Updated.canRequestConfirmation, false);
  });

  test('filters: openNow, coldChainOnly, verifiedOnly, availabilityTier', () => {
    // Current time at 14:00 (afternoon)
    const afternoon = new Date('2026-11-24T14:00:00');
    const all = service.searchNearbyPharmacies(23.0338, 72.5850, { city: 'Ahmedabad' }, 'CLOSEST', afternoon);
    assert.ok(all.length >= 10);

    // Verified only filter
    const verified = service.searchNearbyPharmacies(23.0338, 72.5850, { city: 'Ahmedabad', verifiedOnly: true }, 'CLOSEST', afternoon);
    assert.ok(verified.every(x => x.pharmacy.isVerified));

    // Cold chain only filter
    const coldChain = service.searchNearbyPharmacies(23.0338, 72.5850, { city: 'Ahmedabad', coldChainOnly: true }, 'CLOSEST', afternoon);
    assert.ok(coldChain.every(x => x.branch.hasColdChain));

    // Specific availability tier filter
    const liveOnly = service.searchNearbyPharmacies(23.0338, 72.5850, { availabilityTier: 'LIVE_SYNCED' }, 'CLOSEST', afternoon);
    assert.ok(liveOnly.every(x => x.availabilityStatus === 'LIVE_SYNCED'));
  });

  test('sorting: CLOSEST, AVAILABILITY, PRICE_ASC', () => {
    const userLat = 23.0338;
    const userLon = 72.5850;

    // Closest
    const closest = service.searchNearbyPharmacies(userLat, userLon, { city: 'Ahmedabad' }, 'CLOSEST');
    for (let i = 0; i < closest.length - 1; i++) {
      assert.ok(closest[i].distanceKm <= closest[i + 1].distanceKm, 'Distance must be ascending');
    }

    // Availability tier ordering
    const tierRanks = {
      LIVE_SYNCED: 5,
      RECENTLY_CONFIRMED: 4,
      CONFIRMATION_REQUIRED: 3,
      UNKNOWN: 2,
      OUT_OF_STOCK: 1,
    };
    const byAvailability = service.searchNearbyPharmacies(userLat, userLon, { city: 'Ahmedabad' }, 'AVAILABILITY');
    for (let i = 0; i < byAvailability.length - 1; i++) {
      const rankA = tierRanks[byAvailability[i].availabilityStatus];
      const rankB = tierRanks[byAvailability[i + 1].availabilityStatus];
      assert.ok(rankA >= rankB, 'Availability rank must be non-increasing');
    }

    // Price ascending
    const byPrice = service.searchNearbyPharmacies(userLat, userLon, { city: 'Ahmedabad' }, 'PRICE_ASC');
    for (let i = 0; i < byPrice.length - 1; i++) {
      assert.ok(byPrice[i].sellingPrice <= byPrice[i + 1].sellingPrice + 0.1, 'Price must be ascending');
    }
  });

  test('favourites toggle and filter', () => {
    assert.equal(service.isFavourite('branch_01'), false);
    service.toggleFavourite('branch_01');
    assert.equal(service.isFavourite('branch_01'), true);

    const favList = service.searchNearbyPharmacies(23.0338, 72.5850, { onlyFavourites: true });
    assert.equal(favList.length, 1);
    assert.equal(favList[0].branch.id, 'branch_01');

    service.toggleFavourite('branch_01');
    assert.equal(service.isFavourite('branch_01'), false);
  });

  test('comparePharmacies produces side-by-side analysis with cheapest, closest, and fastest', () => {
    const comp = service.comparePharmacies(['branch_01', 'branch_02', 'branch_05'], 'med_001');
    assert.equal(comp.evaluatedStock.length, 3);
    assert.ok(comp.cheapestBranchId);
    assert.ok(comp.closestBranchId);
    assert.ok(comp.fastestDeliveryBranchId);
  });
});
