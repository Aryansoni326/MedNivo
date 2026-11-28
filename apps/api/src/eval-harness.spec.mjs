import test from 'node:test';
import assert from 'node:assert/strict';
import { EvalHarness } from './eval-harness.ts';
import { ScannerService } from './scanner.service.ts';
import { PrescriptionService } from './prescription.service.ts';

test('Evaluation Harness: Extraction Accuracy & Responsible-AI Safeguards', async () => {
  const harness = new EvalHarness();
  const report = await harness.runEvaluation();

  console.log('\n--- MedNivo Medical Vision & OCR Evaluation Report ---');
  console.log(`Total Samples Tested: ${report.totalSamplesTested}`);
  console.log(`Medicine Extraction Accuracy: ${report.medicineExtractionAccuracy}%`);
  console.log(`Field Confidence Calibration: ${report.fieldConfidenceCalibration}%`);
  console.log(`Illegible Safeguard Recall (Never Guess): ${report.illegibleFieldSafeguardRecall}%`);
  console.log(`Hallucination Rate: ${report.hallucinationRate}%`);
  console.log(`Practical Fulfilment Preference: ${report.practicalFulfilmentPreferenceRate}%`);
  console.log('Sample Breakdown:');
  report.sampleResults.forEach(r => {
    console.log(` - [${r.passed ? 'PASS' : 'FAIL'}] ${r.sampleId}: ${r.notes}`);
  });
  console.log('-----------------------------------------------------\n');

  // Assertions based on product rules
  assert.equal(report.hallucinationRate, 0, 'Hallucination rate must be 0% for illegible text');
  assert.equal(report.illegibleFieldSafeguardRecall, 100, 'Must have 100% recall on marking illegible text as uncertain');
  assert.ok(report.medicineExtractionAccuracy >= 95, 'Extraction accuracy must be >= 95%');
  assert.equal(report.practicalFulfilmentPreferenceRate, 100, 'Must prefer practical 1-stop options');
});

test('ScannerService: Live quality feedback & barcode detection', async () => {
  const scanner = new ScannerService();

  // Test live quality evaluator
  const goodQuality = scanner.evaluateLiveFrame({ brightness: 150, contrast: 70, motionDelta: 8 });
  assert.equal(goodQuality.isAcceptable, true);
  assert.ok(goodQuality.blurScore >= 80);

  const motionQuality = scanner.evaluateLiveFrame({ brightness: 150, contrast: 70, motionDelta: 55 });
  assert.equal(motionQuality.isAcceptable, false);
  assert.ok(motionQuality.hints.some(h => h.includes('motion') || h.includes('steady')));

  // Test package scanning
  const result = await scanner.scanPackage({
    imageUriOrBase64: 'https://example.com/dolo-pack.jpg',
    mode: 'PACKAGE_STRIP'
  });

  assert.equal(result.overallTier, 'HIGH');
  assert.equal(result.brandName?.value, 'Dolo 650');
  assert.ok(result.barcode?.value);
  assert.ok(result.detectedDetections.length >= 4);

  // Test scan history
  const history = scanner.getScanHistory();
  assert.ok(history.length >= 1);
  assert.equal(history[0].medicineName, 'Dolo 650');
});

test('PrescriptionService: Review requirement & Fulfilment Ranking', async () => {
  const rxService = new PrescriptionService();

  // Initial seed prescription
  const rx = rxService.getPrescription('rx_seed_001');
  assert.ok(rx);
  assert.equal(rx.requiresReviewBeforeSearch, true, 'User MUST review before search or reservation');
  assert.equal(rx.isEncrypted, true, 'Prescription must be encrypted');
  assert.ok(rx.accessLogs.length >= 2, 'Access audit logs must be recorded');

  // Verify uncertain field
  const uncertainLine = rx.lines.find(l => l.duration.isUncertain);
  assert.ok(uncertainLine, 'Illegible line must be flagged uncertain');
  assert.equal(uncertainLine.duration.value, 'uncertain');
  assert.ok(uncertainLine.duration.confidence < 0.60);

  // Update line to resolve uncertainty
  rxService.updateLineItem(rx.id, uncertainLine.id, {
    duration: {
      value: '5 days',
      confidence: 1.0,
      isUncertain: false,
      tier: 'HIGH'
    }
  });

  const updatedRx = rxService.getPrescription(rx.id);
  const resolvedLine = updatedRx.lines.find(l => l.id === uncertainLine.id);
  assert.equal(resolvedLine.duration.value, '5 days');
  assert.equal(resolvedLine.duration.isUncertain, false);

  // User confirms prescription
  rxService.confirmPrescription(rx.id, 'Aarav M.');
  const confirmedRx = rxService.getPrescription(rx.id);
  assert.equal(confirmedRx.status, 'CONFIRMED');
  assert.equal(confirmedRx.requiresReviewBeforeSearch, false);

  // Compare fulfilment options
  const comparison = rxService.compareFulfilmentOptions(rx.id);
  assert.ok(comparison.practicalRecommendation);
  assert.equal(comparison.practicalRecommendation.type, 'SINGLE_PHARMACY');
  assert.equal((comparison.practicalRecommendation).totalItemsCount, (comparison.practicalRecommendation).fulfilledItemsCount);
  assert.ok(comparison.multiPharmacyOptions.length >= 1);
  assert.ok(comparison.multiPharmacyOptions[0].tradeOffWarning.includes('separate trips') || comparison.multiPharmacyOptions[0].tradeOffWarning.includes('stops'));
});
