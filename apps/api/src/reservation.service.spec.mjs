import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ReservationService } from './reservation.service.ts';

describe('MedNivo Module 6: Smart Reserve & Cryptographic QR Verification Service', () => {
  const service = new ReservationService('test-secret-salt-key-2026');

  // Baseline setup
  service.setInventoryBaseline('branch_01', 'med_001', 10, 0); // 10 Augmentin units

  test('Full State Machine: Draft -> Requested -> Confirmed -> Ready -> Dispensed', () => {
    // 1. Create Draft
    const draft = service.createDraft({
      userId: 'user_dev_01',
      patientAlias: 'Dev / Parent Care',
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
        quantity: 2,
        unitPriceInr: 198.50,
        mrpInr: 201.20,
      }],
    });

    assert.equal(draft.status, 'DRAFT');
    assert.equal(draft.qrToken, null);

    // 2. Submit -> REQUESTED ("Awaiting pharmacy")
    const submitted = service.submitReservation(draft.id);
    assert.equal(submitted.status, 'REQUESTED');
    assert.match(submitted.statusMessage, /Awaiting physical counter confirmation/i);
    assert.equal(submitted.qrToken, null, 'QR code must NOT be issued in REQUESTED state');

    // 3. Pharmacy Accept -> CONFIRMED (60m Hold Lock)
    const confirmed = service.pharmacyAcceptReservation(submitted.id);
    assert.equal(confirmed.status, 'CONFIRMED');
    assert.ok(confirmed.holdExpiresAt);
    assert.ok(confirmed.qrToken);
    assert.equal(confirmed.items[0].acceptedQuantity, 2);

    // Stock check: 2 allocated out of 10
    const inv = service.getInventory('branch_01', 'med_001');
    assert.equal(inv.allocated, 2);
    assert.equal(inv.available, 8);

    // 4. Pharmacy Pack & Mark Ready -> READY_FOR_PICKUP
    const ready = service.pharmacyMarkReady(confirmed.id);
    assert.equal(ready.status, 'READY_FOR_PICKUP');

    // 5. Counter Scan & Redeem
    const scanResult = service.verifyAndRedeemQrToken(ready.qrToken.tokenPayload, 'branch_01');
    assert.equal(scanResult.success, true);
    assert.equal(scanResult.code, 'REDEEMED_SUCCESS');
    assert.equal(scanResult.reservation.status, 'DISPENSED');

    // Permanent stock reduction check
    const postDispenseInv = service.getInventory('branch_01', 'med_001');
    assert.equal(postDispenseInv.total, 8, 'Total inventory must be decremented by 2');
    assert.equal(postDispenseInv.allocated, 0, 'Allocated hold must be cleared');
  });

  test('Double-Allocation Guard: Concurrent reservation requests cannot exceed available stock', () => {
    // Reset baseline: 5 units remaining
    service.setInventoryBaseline('branch_02', 'med_001', 5, 0);

    // Reservation A requests 4 units
    const resA = service.createDraft({
      userId: 'user_A',
      patientAlias: 'Patient A',
      branchId: 'branch_02',
      pharmacyName: 'MedPlus Navrangpura',
      pharmacyAddress: 'Stadium Commerce Complex, CG Road',
      pharmacyPhoneMasked: '+91 98250 XXXXX',
      items: [{
        productId: 'med_001',
        medicineName: 'Augmentin 625 Duo',
        genericComposition: 'Amoxicillin + Clavulanic Acid',
        strength: '500mg/125mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 10',
        quantity: 4,
        unitPriceInr: 195.00,
        mrpInr: 201.20,
      }],
    });
    service.submitReservation(resA.id);
    service.pharmacyAcceptReservation(resA.id);

    // Inventory now: total 5, allocated 4, available 1
    assert.equal(service.getInventory('branch_02', 'med_001').available, 1);

    // Reservation B requests 3 units concurrently
    const resB = service.createDraft({
      userId: 'user_B',
      patientAlias: 'Patient B',
      branchId: 'branch_02',
      pharmacyName: 'MedPlus Navrangpura',
      pharmacyAddress: 'Stadium Commerce Complex, CG Road',
      pharmacyPhoneMasked: '+91 98250 XXXXX',
      items: [{
        productId: 'med_001',
        medicineName: 'Augmentin 625 Duo',
        genericComposition: 'Amoxicillin + Clavulanic Acid',
        strength: '500mg/125mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 10',
        quantity: 3,
        unitPriceInr: 195.00,
        mrpInr: 201.20,
      }],
    });
    service.submitReservation(resB.id);

    // Pharmacy tries to accept B: only 1 unit is available -> PARTIALLY_ACCEPTED with 1 unit
    const acceptedB = service.pharmacyAcceptReservation(resB.id);
    assert.equal(acceptedB.status, 'PARTIALLY_ACCEPTED');
    assert.equal(acceptedB.items[0].acceptedQuantity, 1, 'Double allocation prevented! Only 1 unit allocated');

    // Total allocated is now 4 + 1 = 5, available = 0
    assert.equal(service.getInventory('branch_02', 'med_001').available, 0);

    // Reservation C requests 1 unit when available = 0 -> REJECTED
    const resC = service.createDraft({
      userId: 'user_C',
      patientAlias: 'Patient C',
      branchId: 'branch_02',
      pharmacyName: 'MedPlus Navrangpura',
      pharmacyAddress: 'Stadium Commerce Complex, CG Road',
      pharmacyPhoneMasked: '+91 98250 XXXXX',
      items: [{
        productId: 'med_001',
        medicineName: 'Augmentin 625 Duo',
        genericComposition: 'Amoxicillin + Clavulanic Acid',
        strength: '500mg/125mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 10',
        quantity: 1,
        unitPriceInr: 195.00,
        mrpInr: 201.20,
      }],
    });
    service.submitReservation(resC.id);
    const rejectedC = service.pharmacyAcceptReservation(resC.id);
    assert.equal(rejectedC.status, 'REJECTED');
  });

  test('Cancellation Stock Release: Cancelling reservation immediately frees locked stock', () => {
    service.setInventoryBaseline('branch_03', 'med_009', 10, 0);

    const res = service.createDraft({
      userId: 'user_cancel',
      patientAlias: 'Cancel Test',
      branchId: 'branch_03',
      pharmacyName: 'Sanjivani Chemist',
      pharmacyAddress: 'Satellite',
      pharmacyPhoneMasked: '+91 98791 XXXXX',
      items: [{
        productId: 'med_009',
        medicineName: 'Dolo 650',
        genericComposition: 'Paracetamol',
        strength: '650mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 15',
        quantity: 4,
        unitPriceInr: 30.50,
        mrpInr: 34.00,
      }],
    });
    service.submitReservation(res.id);
    service.pharmacyAcceptReservation(res.id);

    assert.equal(service.getInventory('branch_03', 'med_009').allocated, 4);

    // Patient cancels
    service.cancelReservation(res.id, 'Change of doctor prescription');
    assert.equal(res.status, 'CANCELLED');

    // Stock released back to 0 allocated
    assert.equal(service.getInventory('branch_03', 'med_009').allocated, 0);
    assert.equal(service.getInventory('branch_03', 'med_009').available, 10);
  });

  test('Hold Expiry Sweeper: Automatically releases stock when 60-min deadline passes', () => {
    service.setInventoryBaseline('branch_04', 'med_015', 8, 0);

    const res = service.createDraft({
      userId: 'user_expiry',
      patientAlias: 'Expiry Test',
      branchId: 'branch_04',
      pharmacyName: 'Noble Chemist',
      pharmacyAddress: 'Vastrapur',
      pharmacyPhoneMasked: '+91 99252 XXXXX',
      items: [{
        productId: 'med_015',
        medicineName: 'Telma 40',
        genericComposition: 'Telmisartan',
        strength: '40mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 15',
        quantity: 3,
        unitPriceInr: 135.00,
        mrpInr: 145.00,
      }],
    });
    service.submitReservation(res.id);
    service.pharmacyAcceptReservation(res.id, undefined, 60); // 60 min hold

    assert.equal(service.getInventory('branch_04', 'med_015').allocated, 3);

    // Simulate 65 minutes later
    const futureTime = new Date(Date.now() + 65 * 60 * 1000);
    const expiredList = service.sweepExpiredHolds(futureTime);

    assert.ok(expiredList.some(r => r.id === res.id));
    assert.equal(res.status, 'EXPIRED');

    // Stock released
    assert.equal(service.getInventory('branch_04', 'med_015').allocated, 0);
    assert.equal(service.getInventory('branch_04', 'med_015').available, 8);
  });

  test('Cryptographic QR Security: Replay attack, tampering, and wrong branch rejection', () => {
    service.setInventoryBaseline('branch_05', 'med_001', 10, 0);

    const res = service.createDraft({
      userId: 'user_crypto',
      patientAlias: 'Security Test',
      branchId: 'branch_05',
      pharmacyName: 'Wellness Forever 24x7',
      pharmacyAddress: 'Paldi',
      pharmacyPhoneMasked: '+91 98980 XXXXX',
      items: [{
        productId: 'med_001',
        medicineName: 'Augmentin 625 Duo',
        genericComposition: 'Amoxicillin + Clavulanic Acid',
        strength: '500mg/125mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 10',
        quantity: 1,
        unitPriceInr: 201.20,
        mrpInr: 201.20,
      }],
    });
    service.submitReservation(res.id);
    service.pharmacyAcceptReservation(res.id);
    service.pharmacyMarkReady(res.id);

    const validQrString = res.qrToken.tokenPayload;

    // Test 1: Tampered Token (Invalid Signature)
    const tampered = validQrString.slice(0, -4) + 'abcd';
    const tamperResult = service.verifyAndRedeemQrToken(tampered, 'branch_05');
    assert.equal(tamperResult.success, false);
    assert.equal(tamperResult.code, 'INVALID_SIGNATURE');

    // Test 2: Wrong Branch Scan (Branch Mismatch)
    const wrongBranchResult = service.verifyAndRedeemQrToken(validQrString, 'branch_99_different');
    assert.equal(wrongBranchResult.success, false);
    assert.equal(wrongBranchResult.code, 'BRANCH_MISMATCH');

    // Test 3: Valid Scan Succeeds
    const firstScan = service.verifyAndRedeemQrToken(validQrString, 'branch_05');
    assert.equal(firstScan.success, true);
    assert.equal(firstScan.code, 'REDEEMED_SUCCESS');

    // Test 4: REPLAY ATTACK (Scanning same token second time fails!)
    const replayScan = service.verifyAndRedeemQrToken(validQrString, 'branch_05');
    assert.equal(replayScan.success, false);
    assert.equal(replayScan.code, 'ALREADY_REDEEMED');
    assert.match(replayScan.message, /already redeemed/i);
  });

  test('Extension Request: Extends hold deadline once and blocks multiple attempts', () => {
    service.setInventoryBaseline('branch_06', 'med_001', 10, 0);

    const res = service.createDraft({
      userId: 'user_ext',
      patientAlias: 'Extension Test',
      branchId: 'branch_06',
      pharmacyName: 'Krishna Medicos',
      pharmacyAddress: 'Maninagar',
      pharmacyPhoneMasked: '+91 98240 XXXXX',
      items: [{
        productId: 'med_001',
        medicineName: 'Augmentin 625 Duo',
        genericComposition: 'Amoxicillin + Clavulanic Acid',
        strength: '500mg/125mg',
        dosageForm: 'TABLET',
        packSize: 'Strip of 10',
        quantity: 1,
        unitPriceInr: 198.50,
        mrpInr: 201.20,
      }],
    });
    service.submitReservation(res.id);
    service.pharmacyAcceptReservation(res.id);

    const initialExpiry = new Date(res.holdExpiresAt).getTime();

    // Request extension (+30 mins)
    service.requestExtension(res.id, 30);
    const newExpiry = new Date(res.holdExpiresAt).getTime();
    assert.equal(newExpiry - initialExpiry, 30 * 60 * 1000);
    assert.equal(res.extensionCount, 1);

    // 2nd Extension attempt must throw
    assert.throws(() => {
      service.requestExtension(res.id, 30);
    }, /Maximum of 1 hold extension/i);
  });
});
