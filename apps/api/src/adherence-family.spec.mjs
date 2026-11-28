import test from 'node:test';
import assert from 'node:assert/strict';
import { AdherenceFamilyService } from './adherence-family.service.ts';

test('Family Circle: Pre-seeded profiles, profile switcher & senior accessibility', () => {
  const service = new AdherenceFamilyService();
  const profiles = service.getProfiles();

  assert.equal(profiles.length, 4, 'Should have 4 pre-seeded family members');
  const bauji = profiles.find(p => p.id === 'profile_bauji');
  assert.ok(bauji, 'Bauji (Senior Father) must exist');
  assert.equal(bauji.birthYear, 1954);
  assert.equal(bauji.avatarColor, 'amber');
  assert.equal(bauji.readAloudEnabled, true, 'Senior accessibility: read aloud should be enabled for Bauji');

  // Test adding a new family member
  const newMember = service.addProfile({
    name: 'Dada Ji',
    relationship: 'GRANDPARENT',
    honorific: 'Dada Ji',
    avatarColor: 'purple',
    avatarEmoji: '👴',
    birthYear: 1934,
    isPrimaryUser: false,
    chronicConditions: ['Arthritis'],
    caregiverManaged: true,
    reminderChannel: 'NOTIFICATION',
    readAloudEnabled: true
  });

  assert.ok(newMember.id);
  assert.equal(service.getProfiles().length, 5);
});

test('Rule Enforcement: Instructions must be user-entered or prescription-derived, NEVER AI-invented', () => {
  const service = new AdherenceFamilyService();

  // 1. Should succeed with user-entered instruction
  const validUserItem = service.addMedicineToCabinet('profile_bauji', {
    brandName: 'Shelcal 500',
    genericComposition: 'Calcium + Vit D3',
    strength: '500mg',
    dosageForm: 'TABLET',
    source: 'MANUAL_ENTERED',
    instructionOrigin: 'USER_ENTERED',
    foodTiming: 'AFTER_FOOD',
    userCustomNotes: 'Entered by son Aarav after consulting family doctor',
    dosingSchedule: [{ slot: 'MORNING', timeString: '09:00 AM', doseUnits: 1, label: '1 tab' }],
    totalPackSize: 30
  });
  assert.ok(validUserItem.id);
  assert.equal(validUserItem.instructionOrigin, 'USER_ENTERED');

  // 2. Should succeed with prescription-derived instruction
  const validRxItem = service.addMedicineToCabinet('profile_bauji', {
    brandName: 'Dolo 650',
    genericComposition: 'Paracetamol',
    strength: '650mg',
    dosageForm: 'TABLET',
    source: 'PRESCRIPTION_DERIVED',
    prescriptionId: 'rx_seed_001',
    instructionOrigin: 'PRESCRIPTION_EXTRACTED',
    foodTiming: 'AFTER_FOOD',
    userCustomNotes: 'Extracted from Dr. Shah prescription review',
    dosingSchedule: [{ slot: 'AFTERNOON', timeString: '02:00 PM', doseUnits: 1, label: '1 tab' }],
    totalPackSize: 15
  });
  assert.ok(validRxItem.id);
  assert.equal(validRxItem.instructionOrigin, 'PRESCRIPTION_EXTRACTED');

  // 3. Should reject AI-invented instructions
  assert.throws(() => {
    service.addMedicineToCabinet('profile_bauji', {
      brandName: 'Unverified Drug',
      genericComposition: 'Unknown',
      strength: '10mg',
      dosageForm: 'TABLET',
      source: 'MANUAL_ENTERED',
      instructionOrigin: 'AI_SYNTHESIZED_HALLUCINATED',
      foodTiming: 'NO_RESTRICTION',
      dosingSchedule: [{ slot: 'MORNING', timeString: '08:00 AM', doseUnits: 1, label: '1 tab' }],
      totalPackSize: 10
    });
  }, /Instructions must be user-entered or prescription-derived/);
});

test('Refill Ring: Supply remaining calculation & low-stock assistance trigger', () => {
  const service = new AdherenceFamilyService();
  const baujiMeds = service.getCabinetItems('profile_bauji');

  // Glycomet has 4 pills remaining with 1 pill daily -> 4 days remaining <= 5 days threshold -> needsRefill: true!
  const glycomet = baujiMeds.find(m => m.brandName.includes('Glycomet'));
  assert.ok(glycomet);
  assert.equal(glycomet.supply.daysRemaining, 4);
  assert.equal(glycomet.supply.needsRefill, true, 'Refill ring must show alert status when supply <= 5 days');

  // Telma has 18 pills remaining -> needsRefill: false
  const telma = baujiMeds.find(m => m.brandName.includes('Telma'));
  assert.ok(telma);
  assert.equal(telma.supply.daysRemaining, 18);
  assert.equal(telma.supply.needsRefill, false);
});

test('Daily Timeline & Dose Logging: Pill decrement & positive celebration without guilt-tripping', () => {
  const service = new AdherenceFamilyService();
  const timeline = service.getDailyTimeline('profile_bauji');

  assert.ok(timeline.length >= 2, 'Should have morning and night scheduled doses');
  const morningDose = timeline.find(e => e.slot === 'MORNING');
  assert.ok(morningDose);

  // Check initial Telma pill count
  const telmaBefore = service.getCabinetItem('profile_bauji', morningDose.cabinetItemId);
  const initialPills = telmaBefore.supply.currentPillsRemaining;

  // Log dose as TAKEN
  const updatedEvent = service.logDoseEvent('profile_bauji', morningDose.id, 'TAKEN', 'Bauji (Self)');
  assert.equal(updatedEvent.status, 'TAKEN');
  assert.equal(updatedEvent.loggedBy, 'Bauji (Self)');

  // Verify pill count was decremented
  const telmaAfter = service.getCabinetItem('profile_bauji', morningDose.cabinetItemId);
  assert.equal(telmaAfter.supply.currentPillsRemaining, initialPills - 1, 'Pill count must decrement by dose units');

  // Adherence streak check: Zero guilt-tripping message
  const streak = service.getAdherenceStreak('profile_bauji');
  assert.ok(streak.currentStreakDays >= 1);
  assert.ok(!streak.celebrationMessage.toLowerCase().includes('failed') && !streak.celebrationMessage.toLowerCase().includes('bad'));
  assert.ok(streak.celebrationMessage.includes('🌟') || streak.celebrationMessage.includes('Great') || streak.celebrationMessage.includes('care'));
});

test('Caregiver Granular Consent, Immediate Revocation & Access Audit Trail', () => {
  const service = new AdherenceFamilyService();
  const caregivers = service.getCaregivers('profile_bauji');

  assert.equal(caregivers.length, 1);
  const primaryCaregiver = caregivers[0];
  assert.equal(primaryCaregiver.status, 'ACTIVE');
  assert.ok(primaryCaregiver.permissions.includes('VIEW_MEDICINES'));
  assert.ok(primaryCaregiver.permissions.includes('LOG_DOSES'));
  assert.ok(primaryCaregiver.permissions.includes('ORDER_REFILLS'));

  // Verify access audit log records caregiver action
  const auditLogs = service.getAccessAuditLogs('profile_bauji');
  assert.ok(auditLogs.length >= 2, 'Access audit logs must be recorded');
  assert.ok(auditLogs[0].ipMasked, 'IP address must be masked for privacy');

  // Test Immediate Revocation
  const revoked = service.revokeCaregiverAccess('profile_bauji', primaryCaregiver.id);
  assert.equal(revoked.status, 'REVOKED');
  assert.equal(revoked.permissions.length, 0, 'Permissions must be stripped immediately upon revocation');
  assert.ok(revoked.revokedAt, 'Revocation timestamp must be captured');

  // Verify revocation was logged in the immutable audit trail
  const latestLog = service.getAccessAuditLogs('profile_bauji')[0];
  assert.ok(latestLog.details.includes('revoked'));
});

test('Rule Enforcement: Reminder text must not imply medical advice', () => {
  const service = new AdherenceFamilyService();
  const notifs = service.getNotifications('profile_bauji');

  notifs.forEach(n => {
    // Medical advice phrases that are strictly forbidden
    assert.ok(!n.body.toLowerCase().includes('to cure'), 'Must not claim cure');
    assert.ok(!n.body.toLowerCase().includes('doctor advises that you must'), 'Must not fabricate doctor clinical mandates');
    assert.ok(!n.body.toLowerCase().includes('to lower your bp'), 'Must not imply diagnostic effect');
    assert.ok(n.body.includes('remaining') || n.body.includes('scheduled') || n.body.includes('streak') || n.body.includes('access'));
  });
});
