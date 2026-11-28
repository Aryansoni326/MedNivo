import test from 'node:test';
import assert from 'node:assert/strict';
import { supportService } from './support.service.ts';

test('SupportService - Lock-screen notification privacy masking', () => {
  const result = supportService.getNotifications('default');
  assert.equal(result.privacyMaskingActive, true, 'Privacy masking must default to true under DPDP Act');

  for (const notif of result.notifications) {
    // Verified source attribution must always exist
    assert.ok(notif.sourceVerification, 'Notification must contain source attribution');
    assert.ok(notif.sourceVerification.length > 5, 'Source attribution must be meaningful');

    // Lock-screen preview must be present
    assert.ok(notif.lockScreenText, 'Lock screen preview text must be provided');

    // If category is medication/stock/refill related, lock screen text must NOT expose specific chemical/brand names like Augmentin, Metformin, Telmisartan
    if (notif.category === 'RESERVATION_UPDATE') {
      assert.ok(!notif.lockScreenText.includes('Augmentin'), 'Lock-screen text must never reveal medicine names');
    }
    if (notif.category === 'STOCK_ALERT') {
      assert.ok(!notif.lockScreenText.includes('Metformin'), 'Lock-screen text must never reveal drug name in stock alerts');
    }
    if (notif.category === 'REFILL_REMINDER') {
      assert.ok(!notif.lockScreenText.includes('Telmisartan'), 'Lock-screen text must never reveal prescription chemical in refill alerts');
    }
  }
});

test('SupportService - Notification category filtering via preferences', () => {
  supportService.updatePreferences('user-1', {
    stockAlerts: false,
    reservationUpdates: true
  });

  const prefs = supportService.getPreferences('user-1');
  assert.equal(prefs.stockAlerts, false);
  assert.equal(prefs.reservationUpdates, true);

  const result = supportService.getNotifications('user-1');
  const hasStockAlert = result.notifications.some(n => n.category === 'STOCK_ALERT');
  assert.equal(hasStockAlert, false, 'Stock alerts should be filtered when preference is disabled');
});

test('SupportService - Support ticket creation and retrieval', () => {
  const ticket = supportService.createSupportTicket({
    category: 'STOCK_MISMATCH',
    subject: 'Price mismatch at counter',
    description: 'Billed ₹220 instead of MRP ₹204.50',
    pharmacyId: 'apollo-navrangpura',
    pharmacyName: 'Apollo Pharmacy — Navrangpura'
  });

  assert.ok(ticket.id.startsWith('TKT-'));
  assert.equal(ticket.status, 'OPEN');
  assert.equal(ticket.pharmacyName, 'Apollo Pharmacy — Navrangpura');

  const tickets = supportService.getSupportTickets('default');
  const found = tickets.find(t => t.id === ticket.id);
  assert.ok(found, 'Created ticket must be retrievable');
});

test('SupportService - Incorrect information reporting', () => {
  const report = supportService.reportIssue({
    pharmacyId: 'apollo-navrangpura',
    pharmacyName: 'Apollo Pharmacy — Navrangpura',
    medicineName: 'Augmentin 625 Duo',
    reportedPrice: 220,
    expectedPrice: 204.5,
    issueType: 'WRONG_PRICE',
    details: 'Price was higher than verified LiveStock record'
  });

  assert.ok(report.id.startsWith('ISSUE-'));
  assert.equal(report.issueType, 'WRONG_PRICE');
  assert.equal(report.status, 'SUBMITTED');

  const allReports = supportService.getIssueReports();
  assert.ok(allReports.some(r => r.id === report.id));
});

test('SupportService - User feedback submission', () => {
  const feedback = supportService.submitFeedback({
    rating: 5,
    category: 'STOCK_ACCURACY',
    comment: 'Saved 2 hours of traveling across Ahmedabad. Exact stock was waiting at the counter.'
  });

  assert.equal(feedback.rating, 5);
  assert.equal(feedback.category, 'STOCK_ACCURACY');
});

test('SupportService - DPDP Act 2023 portable data export & erasure request', () => {
  const exportPayload = supportService.exportData('default');
  assert.ok(exportPayload.exportId.startsWith('DPDP-EXP-'));
  assert.ok(exportPayload.privacyComplianceNotice.includes('DPDP Act'));
  assert.ok(exportPayload.historicalOrdersCount >= 1);

  const erasure = supportService.requestAccountErasure('default');
  assert.equal(erasure.status, 'SCHEDULED');
  assert.equal(erasure.coolingOffDays, 30);
  assert.ok(erasure.notice.includes('DPDP Act 2023'));
});
