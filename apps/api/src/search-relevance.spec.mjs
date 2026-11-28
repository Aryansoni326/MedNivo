import { describe, it } from 'node:test';
import assert from 'node:assert';
import { MedicineSearchEngine } from './search-engine.ts';
import { MEDICINE_CATALOGUE } from '../../../packages/types/src/catalogue.ts';

const RELEVANCE_TEST_SUITE = [
  // 1-10: Exact Brand Queries
  { query: 'Augmentin', expectedMedicineId: 'med_001', category: 'EXACT_BRAND' },
  { query: 'Dolo 650', expectedMedicineId: 'med_009', category: 'EXACT_BRAND' },
  { query: 'Telma 40', expectedMedicineId: 'med_015', category: 'EXACT_BRAND' },
  { query: 'Pan 40', expectedMedicineId: 'med_023', category: 'EXACT_BRAND' },
  { query: 'Glycomet 500', expectedMedicineId: 'med_019', category: 'EXACT_BRAND' },
  { query: 'Azithral 500', expectedMedicineId: 'med_004', category: 'EXACT_BRAND' },
  { query: 'Montair LC', expectedMedicineId: 'med_026', category: 'EXACT_BRAND' },
  { query: 'Thyronorm 50', expectedMedicineId: 'med_029', category: 'EXACT_BRAND' },
  { query: 'Shelcal 500', expectedMedicineId: 'med_033', category: 'EXACT_BRAND' },
  { query: 'Clexane', expectedMedicineId: 'med_036', category: 'EXACT_BRAND' },

  // 11-20: Typos & Misspellings (Tolerance)
  { query: 'ogmentin', expectedMedicineId: 'med_001', category: 'TYPO_MISSPELLING' },
  { query: 'dollo 650', expectedMedicineId: 'med_009', category: 'TYPO_MISSPELLING' },
  { query: 'telmaa', expectedMedicineId: 'med_015', category: 'TYPO_MISSPELLING' },
  { query: 'paracetmol', expectedMedicineId: 'med_009', category: 'TYPO_MISSPELLING' },
  { query: 'amoxilin', expectedMedicineId: 'med_001', category: 'TYPO_MISSPELLING' },
  { query: 'metfomin', expectedMedicineId: 'med_019', category: 'TYPO_MISSPELLING' },
  { query: 'pantoprazol', expectedMedicineId: 'med_023', category: 'TYPO_MISSPELLING' },
  { query: 'thyronrm', expectedMedicineId: 'med_029', category: 'TYPO_MISSPELLING' },
  { query: 'alegra', expectedMedicineId: 'med_027', category: 'TYPO_MISSPELLING' },
  { query: 'kombiflam', expectedMedicineId: 'med_012', category: 'TYPO_MISSPELLING' },

  // 21-28: Generic Salt Compositions
  { query: 'Paracetamol', expectedMedicineId: 'med_009', category: 'GENERIC_SALT' },
  { query: 'Amoxicillin Clavulanic', expectedMedicineId: 'med_001', category: 'GENERIC_SALT' },
  { query: 'Telmisartan', expectedMedicineId: 'med_015', category: 'GENERIC_SALT' },
  { query: 'Metformin', expectedMedicineId: 'med_019', category: 'GENERIC_SALT' },
  { query: 'Pantoprazole', expectedMedicineId: 'med_023', category: 'GENERIC_SALT' },
  { query: 'Azithromycin', expectedMedicineId: 'med_004', category: 'GENERIC_SALT' },
  { query: 'Rosuvastatin', expectedMedicineId: 'med_031', category: 'GENERIC_SALT' },
  { query: 'Insulin Glargine', expectedMedicineId: 'med_022', category: 'GENERIC_SALT' },

  // 29-35: Vernacular Gujarati Script & Transliteration
  { query: 'પેરાસીટામોલ', expectedMedicineId: 'med_009', category: 'GUJARATI_SCRIPT' },
  { query: 'ડોલો', expectedMedicineId: 'med_009', category: 'GUJARATI_SCRIPT' },
  { query: 'ઓગમેન્ટિન', expectedMedicineId: 'med_001', category: 'GUJARATI_SCRIPT' },
  { query: 'ટેલ્મા', expectedMedicineId: 'med_015', category: 'GUJARATI_SCRIPT' },
  { query: 'પેન 40', expectedMedicineId: 'med_023', category: 'GUJARATI_SCRIPT' },
  { query: 'ઇન્સ્યુલિન', expectedMedicineId: 'med_022', category: 'GUJARATI_SCRIPT' },
  { query: 'થાયરોનોર્મ', expectedMedicineId: 'med_029', category: 'GUJARATI_SCRIPT' },

  // 36-40: Vernacular Hindi Script
  { query: 'पैरासिटामोल', expectedMedicineId: 'med_009', category: 'HINDI_SCRIPT' },
  { query: 'डोलो 650', expectedMedicineId: 'med_009', category: 'HINDI_SCRIPT' },
  { query: 'ऑगमेंटिन', expectedMedicineId: 'med_001', category: 'HINDI_SCRIPT' },
  { query: 'पैन 40', expectedMedicineId: 'med_023', category: 'HINDI_SCRIPT' },
  { query: 'टेल्मा 40', expectedMedicineId: 'med_015', category: 'HINDI_SCRIPT' },

  // 41-44: Exact Barcode & Specific Strengths
  { query: '8901117001015', expectedMedicineId: 'med_001', category: 'BARCODE' },
  { query: '8901117001099', expectedMedicineId: 'med_009', category: 'BARCODE' },
  { query: 'Telma 80', expectedMedicineId: 'med_016', category: 'STRENGTH_SPECIFIC' },
  { query: 'Glycomet 1000', expectedMedicineId: 'med_020', category: 'STRENGTH_SPECIFIC' },
];

describe('Healthcare Search Relevance Benchmark (44 Queries)', () => {
  const engine = new MedicineSearchEngine(MEDICINE_CATALOGUE);

  let passedQueries = 0;
  const categoryStats = {};

  for (const tc of RELEVANCE_TEST_SUITE) {
    if (!categoryStats[tc.category]) {
      categoryStats[tc.category] = { total: 0, passed: 0 };
    }
    categoryStats[tc.category].total += 1;

    it(`[${tc.category}] "${tc.query}" should return expected medicine ${tc.expectedMedicineId}`, () => {
      const { results, queryTimeMs } = engine.search(tc.query);
      
      assert.ok(results.length > 0, `Query "${tc.query}" returned 0 results`);
      
      // Top 3 recall check
      const top3Ids = results.slice(0, 3).map(r => r.id);
      const matched = top3Ids.includes(tc.expectedMedicineId);
      
      if (matched) {
        passedQueries += 1;
        categoryStats[tc.category].passed += 1;
      }

      assert.ok(
        matched,
        `Expected ${tc.expectedMedicineId} in top 3 results for query "${tc.query}". Got: [${top3Ids.join(', ')}] (Latency: ${queryTimeMs}ms)`
      );
    });
  }

  it('Overall Benchmark Accuracy Report', () => {
    const accuracyPercent = Math.round((passedQueries / RELEVANCE_TEST_SUITE.length) * 100);
    console.log('\n========================================');
    console.log(`MEDNIVO SEARCH ACCURACY: ${accuracyPercent}% (${passedQueries}/${RELEVANCE_TEST_SUITE.length} passed)`);
    console.log('Category Breakdown:');
    for (const [cat, stat] of Object.entries(categoryStats)) {
      const pct = Math.round((stat.passed / stat.total) * 100);
      console.log(`  - ${cat}: ${pct}% (${stat.passed}/${stat.total})`);
    }
    console.log('========================================\n');

    assert.ok(accuracyPercent >= 95, `Expected accuracy >= 95%, got ${accuracyPercent}%`);
  });
});
