import type {
  MedicineProduct,
  SearchSuggestionItem,
  GroupedSuggestions,
  SearchFilters,
  SortOption,
  ComparisonAnalysis,
  ComparisonComparisonItem,
} from '../../../packages/types/src/medicine.ts';
import { MEDICINE_CATALOGUE } from '../../../packages/types/src/catalogue.ts';

// --- Script Transliteration Maps ---

const GUJARATI_CHAR_MAP: Record<string, string> = {
  'ક': 'k', 'ખ': 'kh', 'ગ': 'g', 'ઘ': 'gh', 'ચ': 'ch', 'છ': 'chh', 'જ': 'j', 'ઝ': 'z',
  'ટ': 't', 'ઠ': 'th', 'ડ': 'd', 'ઢ': 'dh', 'ણ': 'n', 'ત': 't', 'થ': 'th', 'દ': 'd',
  'ધ': 'dh', 'ન': 'n', 'પ': 'p', 'ફ': 'f', 'બ': 'b', 'ભ': 'bh', 'મ': 'm', 'ય': 'y',
  'ર': 'r', 'લ': 'l', 'વ': 'v', 'શ': 'sh', 'ષ': 'sh', 'સ': 's', 'હ': 'h', 'ળ': 'l',
  'ા': 'a', 'િ': 'i', 'ી': 'i', 'ુ': 'u', 'ૂ': 'u', 'ે': 'e', 'ૈ': 'ai', 'ો': 'o',
  'ૌ': 'au', 'ં': 'n', '્': '', 'અ': 'a', 'આ': 'aa', 'ઇ': 'i', 'ઈ': 'i', 'ઉ': 'u',
  'ઊ': 'u', 'એ': 'e', 'ઐ': 'ai', 'ઓ': 'o', 'ઔ': 'au',
  '૦': '0', '૧': '1', '૨': '2', '૩': '3', '૪': '4', '૫': '5', '૬': '6', '૭': '7', '૮': '8', '૯': '9',
};

const DEVANAGARI_CHAR_MAP: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'z',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd',
  'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y',
  'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'ai', 'ो': 'o',
  'ौ': 'au', 'ं': 'n', '्': '', 'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'i', 'उ': 'u',
  'ऊ': 'u', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

export function transliterateToLatin(text: string): string {
  let result = '';
  for (const char of text) {
    if (GUJARATI_CHAR_MAP[char]) {
      result += GUJARATI_CHAR_MAP[char];
    } else if (DEVANAGARI_CHAR_MAP[char]) {
      result += DEVANAGARI_CHAR_MAP[char];
    } else {
      result += char;
    }
  }
  return result.toLowerCase();
}

/** Normalize phonetic variants produced by speech-to-text across EN/HI/GU */
export function normalizePhoneticLatin(latinText: string): string {
  let s = latinText.toLowerCase().trim();
  s = s
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ph/g, 'f')
    .replace(/v/g, 'v')
    .replace(/fivar/g, 'fever')
    .replace(/fiver/g, 'fever')
    .replace(/hedek/g, 'headache')
    .replace(/dayabitis/g, 'diabetes')
    .replace(/daibitis/g, 'diabetes')
    .replace(/shugar/g, 'sugar')
    .replace(/stamach|stamak/g, 'stomach')
    .replace(/esiditi/g, 'acidity')
    .replace(/alarji/g, 'allergy')
    .replace(/asthama/g, 'asthma')
    .replace(/thayroid|thairoid/g, 'thyroid')
    .replace(/ogmentin|ogamentin|augmenten/g, 'augmentin')
    .replace(/klavam/g, 'clavam')
    .replace(/telma/g, 'telma')
    .replace(/paindis|pendi/g, 'pan d');
  return s;
}

// --- Damerau-Levenshtein Distance & String Similarity ---

export function computeLevenshteinDistance(a: string, b: string): number {
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;

  const matrix: number[][] = [];
  for (let i = 0; i <= al; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= bl; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,       // deletion
        matrix[i][j - 1] + 1,       // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );

      // Transposition
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + cost);
      }
    }
  }

  return matrix[al][bl];
}

export function computeSimilarityScore(source: string, target: string): number {
  const s = source.toLowerCase().trim();
  const t = target.toLowerCase().trim();
  if (!s || !t) return 0;
  if (s === t) return 1.0;
  if (s.length >= 3 && (t.startsWith(s) || s.startsWith(t))) {
    return 0.9;
  }
  if (s.length >= 4 && (t.includes(s) || s.includes(t))) {
    return 0.85;
  }

  const maxLen = Math.max(s.length, t.length);
  if (maxLen === 0) return 1.0;
  const dist = computeLevenshteinDistance(s, t);
  return Math.max(0, 1 - dist / maxLen);
}

const SEARCH_STOP_WORDS = new Set([
  'want', 'need', 'have', 'give', 'show', 'find', 'search', 'look', 'looking',
  'buy', 'order', 'please', 'medicine', 'medicines', 'tablet', 'tablets',
  'capsule', 'capsules', 'syrup', 'pill', 'pills', 'with', 'from', 'for', 'the',
]);

// --- Search Engine Class ---

export class MedicineSearchEngine {
  private catalogue: MedicineProduct[];

  constructor(catalogue: MedicineProduct[] = MEDICINE_CATALOGUE) {
    this.catalogue = catalogue;
  }

  public search(
    rawQuery: string,
    filters?: SearchFilters,
    sort: SortOption = 'RELEVANCE'
  ): {
    results: MedicineProduct[];
    suggestions: GroupedSuggestions;
    queryTimeMs: number;
    normalizedQuery: string;
  } {
    const startTime = performance.now();
    const query = rawQuery.trim();

    if (!query) {
      let filtered = [...this.catalogue];
      if (filters) filtered = this.applyFilters(filtered, filters);
      filtered = this.applySort(filtered, sort);
      return {
        results: filtered,
        suggestions: { exactMatches: [], compositionMatches: [], alternatives: [], totalCount: 0 },
        queryTimeMs: Math.round((performance.now() - startTime) * 100) / 100,
        normalizedQuery: '',
      };
    }

    const latinQuery = normalizePhoneticLatin(transliterateToLatin(query));
    const rawTokens = latinQuery.split(/\s+/).filter(Boolean);
    const meaningfulTokens = rawTokens.filter(t => t.length >= 2 && !SEARCH_STOP_WORDS.has(t));
    const queryTokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;

    const scoredItems: Array<{
      medicine: MedicineProduct;
      score: number;
      type: 'EXACT' | 'COMPOSITION' | 'ALTERNATIVE';
      matchField: 'brand' | 'generic' | 'strength' | 'barcode' | 'manufacturer';
      matchedText: string;
    }> = [];

    // Evaluate each medicine in catalog
    for (const med of this.catalogue) {
      const brandLatin = normalizePhoneticLatin(transliterateToLatin(med.brandName));
      const brandHiLatin = med.brandNameHi ? normalizePhoneticLatin(transliterateToLatin(med.brandNameHi)) : '';
      const brandGuLatin = med.brandNameGu ? normalizePhoneticLatin(transliterateToLatin(med.brandNameGu)) : '';
      const genericLatin = normalizePhoneticLatin(transliterateToLatin(med.genericComposition));
      const mfgLatin = transliterateToLatin(med.manufacturer);
      const keywordsText = [
        ...(med.searchKeywords || []),
        med.therapeuticCategory,
        med.description,
      ]
        .join(' ')
        .toLowerCase();

      let bestScore = 0;
      let bestType: 'EXACT' | 'COMPOSITION' | 'ALTERNATIVE' = 'EXACT';
      let bestField: 'brand' | 'generic' | 'strength' | 'barcode' | 'manufacturer' = 'brand';
      let matchedText = med.brandName;

      // 1. Exact Barcode Match
      if (med.barcode && (med.barcode === query || med.barcode.includes(query))) {
        bestScore = 1.0;
        bestType = 'EXACT';
        bestField = 'barcode';
        matchedText = med.barcode;
      }

      // 2. Brand Name Match (EN, HI, GU) & Transliterations
      const brandSim = Math.max(
        computeSimilarityScore(latinQuery, brandLatin),
        brandHiLatin ? computeSimilarityScore(latinQuery, brandHiLatin) : 0,
        brandGuLatin ? computeSimilarityScore(latinQuery, brandGuLatin) : 0,
        ...(med.transliterations || []).map(t =>
          computeSimilarityScore(latinQuery, normalizePhoneticLatin(transliterateToLatin(t)))
        )
      );

      if (brandLatin === latinQuery) {
        bestScore = 1.0;
        bestType = 'EXACT';
        bestField = 'brand';
        matchedText = med.brandName;
      } else if (
        latinQuery.length >= 3 &&
        (brandLatin.startsWith(latinQuery) || latinQuery.startsWith(brandLatin))
      ) {
        bestScore = Math.max(bestScore, 0.98);
        bestType = 'EXACT';
        bestField = 'brand';
        matchedText = med.brandName;
      } else if (brandSim > bestScore) {
        bestScore = brandSim;
        bestType = 'EXACT';
        bestField = 'brand';
        matchedText = med.brandName;
      }

      // Check non-numeric sub-token brand matches (e.g. "Dolo" in "Dolo 650")
      for (const tok of queryTokens) {
        if (tok.length >= 3 && !/^\d+$/.test(tok) && brandLatin.includes(tok)) {
          bestScore = Math.max(bestScore, 0.90);
          bestType = 'EXACT';
          bestField = 'brand';
          matchedText = med.brandName;
        }
      }

      // Multi-token coverage calculation: Medicines matching more query words rank higher
      const matchedTokensCount = queryTokens.filter(
        tok => brandLatin.includes(tok) || genericLatin.includes(tok)
      ).length;
      const coverageRatio = matchedTokensCount / queryTokens.length;

      // Penalize partial-token matches when multiple query tokens exist
      if (queryTokens.length > 1) {
        bestScore = bestScore * (0.5 + 0.5 * coverageRatio);
        if (coverageRatio === 1.0 && (brandLatin.includes(queryTokens[0]) || genericLatin.includes(queryTokens[0]))) {
          bestScore = Math.max(bestScore, 0.95);
        }
      }

      // 3. Generic / Salt Composition Match
      const genericSim = computeSimilarityScore(latinQuery, genericLatin);
      if (genericSim > 0.65 && genericSim > bestScore * 0.9) {
        if (genericSim > bestScore) {
          bestScore = genericSim;
          bestType = 'COMPOSITION';
          bestField = 'generic';
          matchedText = med.genericComposition;
        }
      }

      // Check individual salts (only meaningful tokens >= 4 chars to avoid spurious short-substring hits)
      const saltTokens = genericLatin.split(/[\s+,()]+/).filter(s => s.length >= 4);
      for (const salt of saltTokens) {
        for (const qTok of queryTokens) {
          if (qTok.length < 4 || SEARCH_STOP_WORDS.has(qTok)) continue;
          const sim = computeSimilarityScore(qTok, salt);
          if (sim >= 0.78) {
            const compositeScore = 0.82 + sim * 0.1;
            if (compositeScore > bestScore) {
              bestScore = compositeScore;
              bestType = 'COMPOSITION';
              bestField = 'generic';
              matchedText = med.genericComposition;
            }
          }
        }
      }

      // 4. Strength match booster (e.g. "650", "625", "40")
      if (latinQuery.includes(med.strength.toLowerCase().replace('mg', ''))) {
        bestScore = Math.min(1.0, bestScore + 0.08);
      }

      // 5. Manufacturer match
      const mfgSim = computeSimilarityScore(latinQuery, mfgLatin);
      if (mfgSim >= 0.8 && bestScore < 0.75) {
        bestScore = mfgSim * 0.8;
        bestType = 'EXACT';
        bestField = 'manufacturer';
        matchedText = med.manufacturer;
      }

      // 6. Backend searchKeywords & therapeuticCategory matching
      for (const qTok of queryTokens) {
        if (qTok.length >= 3 && keywordsText.includes(qTok)) {
          const kwScore = 0.72;
          if (kwScore > bestScore) {
            bestScore = kwScore;
            bestType = 'COMPOSITION';
            bestField = 'generic';
            matchedText = med.therapeuticCategory;
          }
        }
      }

      if (bestScore >= 0.45) {
        scoredItems.push({
          medicine: med,
          score: bestScore,
          type: bestType,
          matchField: bestField,
          matchedText,
        });
      }
    }

    // Sort by descending score
    scoredItems.sort((a, b) => b.score - a.score);

    // Grouping
    const exactMatches: SearchSuggestionItem[] = [];
    const compositionMatches: SearchSuggestionItem[] = [];
    const alternatives: SearchSuggestionItem[] = [];

    // Identify top composition for alternative suggestions
    const topMatch = scoredItems[0];
    const targetSalt = topMatch ? topMatch.medicine.genericComposition : '';

    for (const item of scoredItems) {
      const suggestion: SearchSuggestionItem = {
        medicine: item.medicine,
        type: item.type,
        matchField: item.matchField,
        matchedText: item.matchedText,
        similarityScore: item.score,
      };

      if (item.type === 'EXACT') {
        exactMatches.push(suggestion);
      } else if (item.type === 'COMPOSITION') {
        compositionMatches.push(suggestion);
      }

      // Collect therapeutic alternatives (same salt, different brand)
      if (
        targetSalt &&
        item.medicine.genericComposition.toLowerCase() === targetSalt.toLowerCase() &&
        item.medicine.id !== topMatch?.medicine.id
      ) {
        alternatives.push({
          ...suggestion,
          type: 'ALTERNATIVE',
        });
      }
    }

    // Prepare final results list
    let finalMedicines = scoredItems.map(i => i.medicine);

    // Filter
    if (filters) {
      finalMedicines = this.applyFilters(finalMedicines, filters);
    }

    // Sort
    finalMedicines = this.applySort(finalMedicines, sort);

    const queryTimeMs = Math.round((performance.now() - startTime) * 100) / 100;

    return {
      results: finalMedicines,
      suggestions: {
        exactMatches: exactMatches.slice(0, 5),
        compositionMatches: compositionMatches.slice(0, 5),
        alternatives: alternatives.slice(0, 4),
        totalCount: scoredItems.length,
      },
      queryTimeMs,
      normalizedQuery: latinQuery,
    };
  }

  // --- Filtering & Sorting ---

  private applyFilters(medicines: MedicineProduct[], filters: SearchFilters): MedicineProduct[] {
    return medicines.filter(med => {
      if (filters.dosageForms && filters.dosageForms.length > 0) {
        if (!filters.dosageForms.includes(med.dosageForm)) return false;
      }
      if (filters.rxRequired !== undefined) {
        if (med.rxRequired !== filters.rxRequired) return false;
      }
      if (filters.schedule && filters.schedule.length > 0) {
        if (!filters.schedule.includes(med.schedule)) return false;
      }
      if (filters.minPrice !== undefined && med.mrp < filters.minPrice) {
        return false;
      }
      if (filters.maxPrice !== undefined && med.mrp > filters.maxPrice) {
        return false;
      }
      if (filters.manufacturer && filters.manufacturer.length > 0) {
        if (!filters.manufacturer.some(m => med.manufacturer.toLowerCase().includes(m.toLowerCase()))) {
          return false;
        }
      }
      return true;
    });
  }

  private applySort(medicines: MedicineProduct[], sort: SortOption): MedicineProduct[] {
    const list = [...medicines];
    switch (sort) {
      case 'PRICE_ASC':
        return list.sort((a, b) => (a.discountedPrice || a.mrp) - (b.discountedPrice || b.mrp));
      case 'PRICE_DESC':
        return list.sort((a, b) => (b.discountedPrice || b.mrp) - (a.discountedPrice || a.mrp));
      case 'NAME_ASC':
        return list.sort((a, b) => a.brandName.localeCompare(b.brandName));
      case 'RELEVANCE':
      default:
        return list;
    }
  }

  // --- Comparison Analyzer ---

  public analyzeComparison(products: MedicineProduct[]): ComparisonAnalysis {
    if (products.length === 0) {
      return {
        items: [],
        sameSalt: true,
        sameStrength: true,
        sameFormulation: true,
        warnings: [],
      };
    }

    const items: ComparisonComparisonItem[] = products.map(p => ({
      product: p,
      normalizedPricePerUnit: Math.round(((p.discountedPrice || p.mrp) / Math.max(1, p.unitsPerPack)) * 100) / 100,
    }));

    const first = products[0];
    const sameSalt = products.every(
      p => p.genericComposition.toLowerCase() === first.genericComposition.toLowerCase()
    );
    const sameStrength = products.every(
      p => p.strength.toLowerCase() === first.strength.toLowerCase()
    );
    const sameFormulation = products.every(
      p => p.dosageForm === first.dosageForm
    );

    const warnings: string[] = [];

    if (!sameSalt) {
      warnings.push(
        'CRITICAL SAFETY WARNING: Selected medicines contain different active salt compositions. They cannot be substituted.'
      );
    }
    if (!sameStrength) {
      warnings.push(
        'DOSAGE WARNING: Differing strengths detected. Changing strength without doctor approval may cause subtherapeutic effect or toxicity.'
      );
    }
    if (!sameFormulation) {
      warnings.push(
        'FORMULATION WARNING: Different dosage formulations (e.g. tablet vs syrup/capsule). Absorption rates and release mechanisms differ.'
      );
    }

    // Price comparison logic (only valid if same salt & same strength)
    let priceDiffPercent: number | undefined;
    let cheapestProductId: string | undefined;

    if (items.length >= 2 && sameSalt && sameStrength) {
      const sortedByUnit = [...items].sort((a, b) => a.normalizedPricePerUnit - b.normalizedPricePerUnit);
      cheapestProductId = sortedByUnit[0].product.id;
      const cheapestPrice = sortedByUnit[0].normalizedPricePerUnit;
      const highestPrice = sortedByUnit[sortedByUnit.length - 1].normalizedPricePerUnit;
      if (highestPrice > 0) {
        priceDiffPercent = Math.round(((highestPrice - cheapestPrice) / highestPrice) * 100);
      }
    }

    return {
      items,
      sameSalt,
      sameStrength,
      sameFormulation,
      warnings,
      priceDiffPercent,
      cheapestProductId,
    };
  }
}

export const searchService = new MedicineSearchEngine();
