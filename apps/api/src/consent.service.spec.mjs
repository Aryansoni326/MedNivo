import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ConsentService } from './consent.service.ts';

describe('ConsentService (DPDP 2023 Compliance)', () => {
  it('should record granular consent purposes and query permissions accurately', () => {
    const service = new ConsentService();
    const userId = 'usr_patient_gujarat_01';

    const recordRes = service.recordConsents({
      userId,
      version: 'v1.0.0',
      purposes: [
        { purpose: 'MEDICINE_SEARCH_PROXIMITY', granted: true },
        { purpose: 'PRESCRIPTION_OCR_ANALYSIS', granted: true },
        { purpose: 'ANONYMIZED_DEMAND_INTELLIGENCE', granted: false },
      ],
      ipHash: 'hash_test_node',
    });

    assert.strictEqual(recordRes.success, true);
    assert.strictEqual(recordRes.recordedCount, 3);

    // Verification
    assert.strictEqual(service.isPurposePermitted(userId, 'MEDICINE_SEARCH_PROXIMITY'), true);
    assert.strictEqual(service.isPurposePermitted(userId, 'PRESCRIPTION_OCR_ANALYSIS'), true);
    assert.strictEqual(service.isPurposePermitted(userId, 'ANONYMIZED_DEMAND_INTELLIGENCE'), false);
    assert.strictEqual(service.isPurposePermitted(userId, 'UNKNOWN_PURPOSE'), false);
  });

  it('should respect consent revocation / update', () => {
    const service = new ConsentService();
    const userId = 'usr_patient_gujarat_02';

    // Initial grant
    service.recordConsents({
      userId,
      version: 'v1.0.0',
      purposes: [{ purpose: 'PRESCRIPTION_OCR_ANALYSIS', granted: true }],
    });
    assert.strictEqual(service.isPurposePermitted(userId, 'PRESCRIPTION_OCR_ANALYSIS'), true);

    // User revokes in profile settings
    service.recordConsents({
      userId,
      version: 'v1.0.0',
      purposes: [{ purpose: 'PRESCRIPTION_OCR_ANALYSIS', granted: false }],
    });
    assert.strictEqual(service.isPurposePermitted(userId, 'PRESCRIPTION_OCR_ANALYSIS'), false);
  });
});
