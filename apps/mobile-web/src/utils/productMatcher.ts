import { MEDICINE_CATALOGUE, MedicineProduct } from '@mednivo/types';
import {
  MedicineSearchEngine,
  transliterateToLatin,
  normalizePhoneticLatin,
} from '../../../api/src/search-engine';
import { ALL_CATALOG_PRODUCTS, WELLNESS_PRODUCTS, WellnessProduct } from '../data/wellnessCatalog';

export interface ProductMatchResult {
  normalizedQuery: string;
  medicine?: MedicineProduct;
  wellnessProduct?: WellnessProduct;
  source?: 'medicine-catalogue' | 'wellness-catalog' | 'backend';
}

export interface ConcernMatchResult {
  isConcern: true;
  concernId: string;
  concernLabel: string;
  products: WellnessProduct[];
}

const searchEngine = new MedicineSearchEngine(MEDICINE_CATALOGUE);

// Cross-language symptom/concern vocabulary -> normalized English keywords matched against backend MEDICINE_CATALOGUE
const MULTILINGUAL_SYMPTOM_LEXICON: Array<{
  concernId: string;
  concernLabel: string;
  spokenTerms: string[];
  backendTags: string[];
  subCategoryIds: string[];
}> = [
  {
    concernId: 'pain',
    concernLabel: 'Pain Relief & Fever',
    spokenTerms: [
      'fever', 'high fever', 'temperature', 'pyrexia', 'pain', 'body ache', 'body pain',
      'toothache', 'muscle pain', 'joint pain', 'back pain', 'sprain', 'inflammation',
      'bukhar', 'bukhaar', 'tez bukhar', 'dard', 'badan dard', 'jism dard', 'dant dard', 'kamar dard',
      'tav', 'taav', 'dukhavo', 'sharir dukhavo', 'feverish', 'fivar', 'fiver', 'pain relief',
      'बुखार', 'तेज बुखार', 'दर्द', 'बदन दर्द', 'दांत दर्द', 'कमर दर्द', 'मांसपेशियों',
      'તાવ', 'દુખાવો', 'શરીરનો દુખાવો', 'દાંતનો દુખાવો', 'કમર દુખાવો', 'ફીવર', 'પેન',
    ],
    backendTags: ['fever', 'pain', 'antipyretic', 'analgesic', 'nsaid', 'anti-inflammatory', 'headache', 'paracetamol', 'acetaminophen'],
    subCategoryIds: ['pain-fever'],
  },
  {
    concernId: 'migraine',
    concernLabel: 'Migraine & Neurology',
    spokenTerms: [
      'migraine', 'headache', 'head ache', 'sar dard', 'sir dard', 'sirdard', 'matha dukhavo', 'mathano dukhavo', 'hedek',
      'सिर दर्द', 'सिरदर्द', 'माइग्रेन', 'માથાનો દુખાવો', 'માથું દુખે', 'માઇગ્રેન', 'હેડેક',
    ],
    backendTags: ['headache', 'migraine', 'pain', 'antipyretic', 'analgesic'],
    subCategoryIds: ['pain-fever'],
  },
  {
    concernId: 'diabetes',
    concernLabel: 'Diabetes Care',
    spokenTerms: [
      'diabetes', 'diabetic', 'sugar', 'blood sugar', 'insulin', 'madhumeh', 'dayabitis', 'shugar',
      'डायबिटीज', 'शुगर', 'मधुमेह', 'ब्लड शुगर', 'इंसुलिन',
      'ડાયાબિટીસ', 'સુગર', 'મધુમેહ', 'બ્લડ સુગર', 'ઇન્સ્યુલિન',
    ],
    backendTags: ['diabetes', 'sugar', 'antidiabetic', 'insulin', 'metformin', 'glucose', 'glycemic'],
    subCategoryIds: ['diabetes'],
  },
  {
    concernId: 'heart',
    concernLabel: 'Heart & Blood Pressure',
    spokenTerms: [
      'heart', 'blood pressure', 'bp', 'high bp', 'hypertension', 'cholesterol', 'cardiac', 'chest pain',
      'dil', 'raktchap', 'hriday', 'दिल', 'बीपी', 'रक्तचाप', 'कोलेस्ट्रॉल', 'हृदय',
      'હૃદય', 'બીપી', 'રક્તચાપ', 'કોલેસ્ટ્રોલ', 'દિલ',
    ],
    backendTags: ['heart', 'bp', 'blood pressure', 'cholesterol', 'antihypertensive', 'statin', 'cardiac', 'antiplatelet', 'anticoagulant'],
    subCategoryIds: ['cardiac-bp'],
  },
  {
    concernId: 'stomach',
    concernLabel: 'Stomach & Digestion',
    spokenTerms: [
      'stomach', 'acidity', 'gas', 'indigestion', 'gastric', 'acid reflux', 'heartburn', 'bloating', 'stomach pain', 'ulcer',
      'pet', 'pet dard', 'gas', 'acidity', 'esiditi', 'stamach',
      'पेट', 'गैस', 'एसिडिटी', 'अपच', 'खट्टी डकार', 'पेट दर्द',
      'પેટ', 'ગેસ', 'એસિડિટી', 'અપચો', 'પેટ દુખે', 'પેટનો દુખાવો', 'સ્ટમક',
    ],
    backendTags: ['stomach', 'acidity', 'gastric', 'proton pump', 'antacid', 'reflux', 'ulcer', 'gerd', 'abdominal'],
    subCategoryIds: ['gastric'],
  },
  {
    concernId: 'respiratory',
    concernLabel: 'Respiratory & Asthma',
    spokenTerms: [
      'cold', 'cough', 'asthma', 'allergy', 'sneezing', 'runny nose', 'running nose', 'sinus', 'breathing', 'wheezing', 'sore throat',
      'sardi', 'khansi', 'zukam', 'dama', 'alarji', 'sans', 'chhink', 'kaf',
      'सर्दी', 'खांसी', 'जुकाम', 'दमा', 'एलर्जी', 'सांस', 'छींक', 'नाक',
      'શરદી', 'ઉધરસ', 'દમ', 'એલર્જી', 'શ્વાસ', 'છીંક', 'કફ', 'કોલ્ડ',
    ],
    backendTags: ['cold', 'cough', 'asthma', 'allergy', 'antiallergic', 'antihistamine', 'nasal', 'respiratory', 'corticosteroid', 'beta-2'],
    subCategoryIds: ['respiratory'],
  },
  {
    concernId: 'infection',
    concernLabel: 'Infection & Antibiotics',
    spokenTerms: [
      'infection', 'bacterial', 'antibiotic', 'antibiotics', 'throat infection', 'chest infection', 'uti', 'ear infection',
      'sankraman', 'infekshan', 'संक्रमण', 'इन्फेक्शन', 'एंटीबायोटिक',
      'ચેપ', 'ઇન્ફેક્શન', 'એન્ટીબાયોટિક',
    ],
    backendTags: ['infection', 'antibiotic', 'antibacterial', 'penicillin', 'macrolide', 'cephalosporin', 'fluoroquinolone', 'bacterial'],
    subCategoryIds: ['antibiotics'],
  },
  {
    concernId: 'thyroid',
    concernLabel: 'Thyroid & Hormones',
    spokenTerms: [
      'thyroid', 'hypothyroid', 'hyperthyroid', 'tsh', 'hormone', 'thayroid',
      'थायराइड', 'थायरॉइड', 'हार्मोन', 'થાઈરોઈડ', 'થાયરોઇડ',
    ],
    backendTags: ['thyroid', 'hormone', 'levothyroxine'],
    subCategoryIds: ['thyroid'],
  },
  {
    concernId: 'vitamins',
    concernLabel: 'Vitamins & Immunity',
    spokenTerms: [
      'vitamin', 'vitamins', 'calcium', 'immunity', 'weakness', 'supplement', 'b12', 'd3', 'zinc', 'energy', 'nutrition',
      'kamzori', 'nabalai', 'takath',
      'विटामिन', 'कैल्शियम', 'कमजोरी', 'इम्यूनिटी', 'ताकत',
      'વિટામિન', 'કેલ્શિયમ', 'નબળાઈ', 'ઇમ્યુનિટી', 'શક્તિ',
    ],
    backendTags: ['vitamin', 'calcium', 'antioxidant', 'nutritional', 'supplement', 'mineral'],
    subCategoryIds: ['vitamins'],
  },
  {
    concernId: 'skin',
    concernLabel: 'Skin & Dermatology',
    spokenTerms: [
      'skin', 'acne', 'pimple', 'rash', 'sunscreen', 'derma', 'cleanser', 'soap', 'face wash',
      'त्वचा', 'मुहांसे', 'दाने', 'रैश', 'सनस्क्रीन', 'साबुन',
      'ત્વચા', 'ખીલ', 'દાણા', 'સનસ્ક્રીન', 'સાબુ',
    ],
    backendTags: ['skin', 'cleanser', 'sunscreen', 'derma', 'soap'],
    subCategoryIds: [],
  },
  {
    concernId: 'baby',
    concernLabel: 'Baby & Pediatric Care',
    spokenTerms: [
      'baby', 'infant', 'child', 'pediatric', 'diaper', 'newborn', 'kids',
      'बच्चा', 'शिशु', 'बेबी', 'डायपर', 'બાળક', 'બેબી', 'શિશુ', 'ડાયપર',
    ],
    backendTags: ['baby', 'infant', 'pediatric', 'diaper'],
    subCategoryIds: [],
  },
  {
    concernId: 'joints',
    concernLabel: 'Bones, Joints & Ortho',
    spokenTerms: [
      'joint', 'knee', 'bone', 'arthritis', 'ortho', 'muscle',
      'जोड़ों', 'घुटना', 'हड्डी', 'गठिया', 'સાંધા', 'ઘૂંટણ', 'હાડકું',
    ],
    backendTags: ['joint', 'bone', 'calcium', 'nsaid', 'anti-inflammatory', 'pain'],
    subCategoryIds: [],
  },
];

/**
 * Filter backend MEDICINE_CATALOGUE + wellness catalog for a given concernId.
 * All medicine relevance comes from MEDICINE_CATALOGUE fields (therapeuticCategory, searchKeywords, description, subCategory).
 */
export function getBackendProductsForConcern(
  concernId: string,
  extraKeywords: string[] = [],
  wellnessCategoryIds: string[] = []
): WellnessProduct[] {
  const lexiconEntry = MULTILINGUAL_SYMPTOM_LEXICON.find(e => e.concernId === concernId);
  const backendTags = Array.from(
    new Set([...(lexiconEntry?.backendTags || []), ...extraKeywords.map(k => k.toLowerCase())])
  );
  const subIds = lexiconEntry?.subCategoryIds || [];

  const matchedMedIds = new Set<string>();
  for (const med of MEDICINE_CATALOGUE) {
    const medCorpus = [
      med.therapeuticCategory,
      med.description,
      med.genericComposition,
      ...(med.searchKeywords || []),
    ]
      .join(' ')
      .toLowerCase();

    if (backendTags.some(tag => tag.length >= 2 && medCorpus.includes(tag))) {
      matchedMedIds.add(med.id);
    }
  }

  return ALL_CATALOG_PRODUCTS.filter(prod => {
    if (matchedMedIds.has(prod.id)) return true;
    if (prod.medicineSubCategoryId && subIds.includes(prod.medicineSubCategoryId)) return true;
    // Match non-medicine wellness categories only (avoid pulling ALL medicines when wellnessCategoryIds includes 'medicine')
    if (prod.categoryId !== 'medicine' && wellnessCategoryIds.includes(prod.categoryId)) return true;
    const haystack = `${prod.name} ${prod.brand} ${prod.description} ${prod.medicineSubCategoryName || ''} ${prod.categoryName}`.toLowerCase();
    return backendTags.some(tag => tag.length >= 3 && haystack.includes(tag));
  });
}

/**
 * Resolve any spoken symptom/concern phrase across EN/HI/GU/transliteration to matching products
 * strictly backed by MEDICINE_CATALOGUE + ALL_CATALOG_PRODUCTS.
 */
export function findMedicinesByConcern(rawQuery: string): ConcernMatchResult | null {
  const qLower = rawQuery.toLowerCase().trim();
  const qLatin = normalizePhoneticLatin(transliterateToLatin(rawQuery)).trim();
  const queryCombined = `${qLower} ${qLatin}`;

  // 1. Check multilingual symptom lexicon mapped to backend tags
  for (const entry of MULTILINGUAL_SYMPTOM_LEXICON) {
    const hasMatch = entry.spokenTerms.some(term => {
      const tLow = term.toLowerCase();
      const tLatin = normalizePhoneticLatin(transliterateToLatin(tLow));
      return (
        queryCombined.includes(tLow) ||
        (tLatin.length >= 3 && qLatin.includes(tLatin))
      );
    });
    if (!hasMatch) continue;

    const products = getBackendProductsForConcern(entry.concernId);
    if (products.length > 0) {
      return {
        isConcern: true,
        concernId: entry.concernId,
        concernLabel: entry.concernLabel,
        products,
      };
    }
  }

  // 2. Fallback: query backend MEDICINE_CATALOGUE searchKeywords / therapeuticCategory directly via MedicineSearchEngine
  const engineRes = searchEngine.search(rawQuery);
  if (engineRes.results.length > 1) {
    const matchedIds = new Set(engineRes.results.map(m => m.id));
    const products = ALL_CATALOG_PRODUCTS.filter(p => matchedIds.has(p.id));
    if (products.length > 0) {
      return {
        isConcern: true,
        concernId: 'pain',
        concernLabel: engineRes.results[0].therapeuticCategory,
        products,
      };
    }
  }

  return null;
}

const CONVERSATIONAL_FILLERS = [
  'search for', 'search', 'find me', 'find', 'show me details of', 'show me', 'show',
  'give me', 'i want to buy', 'i want', 'i need', 'looking for', 'details of', 'details about',
  'price of', 'order', 'buy', 'please', 'medicine', 'medicines', 'tablet', 'tablets', 'capsule', 'syrup',
  'i have', 'i am having', 'i got', 'i am suffering from', 'suffering from', 'medicine for',
  'remedy for', 'treatment for', 'cure for', 'tablets for', 'syrup for', 'medicine of',
  // HI fillers
  'मुझे', 'चाहिए', 'दिखाओ', 'खोजो', 'दवा', 'बताओ', 'दवाई', 'गोली', 'की दवा', 'के लिए दवा',
  'मेरे को', 'मेरा', 'मेरी', 'है',
  // GU fillers
  'મારે', 'જોઈએ', 'બતાવો', 'શોધો', 'દવા', 'કિંમત', 'દવાઈ', 'ગોળી', 'ની દવા', 'માટે દવા', 'મને', 'છે',
];

// Dynamically derived from backend MEDICINE_CATALOGUE brandName, brandNameHi, brandNameGu, and transliterations
const CATALOGUE_BRAND_SYNONYMS: Array<{ canonical: string; regex: RegExp }> = (() => {
  const result: Array<{ canonical: string; regex: RegExp }> = [];
  for (const med of MEDICINE_CATALOGUE) {
    const patterns: string[] = [med.brandName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')];
    if (med.brandNameHi) patterns.push(med.brandNameHi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (med.brandNameGu) patterns.push(med.brandNameGu.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    for (const t of med.transliterations || []) {
      patterns.push(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    }
    try {
      result.push({ canonical: med.brandName, regex: new RegExp(patterns.join('|'), 'i') });
    } catch {
      // skip invalid regex
    }
  }
  result.push({ canonical: 'Cetaphil', regex: /cetaphil|cleansing bar|face wash|cleanser|soap|सेटाफिल|साबुन|સેટાફિલ|સાબુ/i });
  result.push({ canonical: 'Bournvita', regex: /bournvita|health drink|बोर्नविटा|બોર્નવિટા/i });
  result.push({ canonical: 'La Shield', regex: /la shield|sunscreen|sun screen|uv gel|spf\s*50|सनस्क्रीन|સનસ્ક્રીન/i });
  result.push({ canonical: 'DermaGlow', regex: /dermaglow|makeup kit|make up kit|मेकअप|મેકઅપ/i });
  result.push({ canonical: 'MuscleBlaze', regex: /muscleblaze|whey protein|whey|protein powder|व्हे प्रोटीन|પ્રોટીન/i });
  result.push({ canonical: 'Sebamed Baby', regex: /sebamed|baby lotion|baby wash|बेबी लोशन|બેબી લોશન/i });
  result.push({ canonical: 'Dabur Chyawanprash', regex: /chyawanprash|च्ववनप्राश|च्यवनप्राश|ચ્યવનપ્રાશ/i });
  result.push({ canonical: 'Minimalist', regex: /minimalist|hair growth|hair serum|हेयर सीरम|હેર સીરમ/i });
  return result;
})();

export function normalizeVoiceSearchQuery(rawText: string): string {
  let working = rawText.trim();
  for (const syn of CATALOGUE_BRAND_SYNONYMS) {
    if (syn.regex.test(working)) {
      return syn.canonical;
    }
  }

  for (const filler of CONVERSATIONAL_FILLERS) {
    const escaped = filler.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    working = working.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'gi'), ' ');
  }
  working = working.replace(/\s+/g, ' ').trim();
  return working || rawText.trim();
}

/**
 * Match a specific medicine or wellness product (by brand, localized brand, transliteration, or salt name).
 * Intentionally does NOT match generic symptoms like "fever" so symptom phrases route to concern-level lists.
 */
export function findBestProductMatch(rawQuery: string): ProductMatchResult {
  const cleaned = normalizeVoiceSearchQuery(rawQuery);
  const qLower = cleaned.toLowerCase();
  const qLatin = normalizePhoneticLatin(transliterateToLatin(cleaned)).trim();

  if (cleaned.length >= 2) {
    // 1. Direct exact brand / localized brand / transliteration match in backend MEDICINE_CATALOGUE
    const directMed = MEDICINE_CATALOGUE.find(m => {
      const haystack = [
        m.brandName,
        m.brandNameHi || '',
        m.brandNameGu || '',
        m.genericComposition,
        m.genericCompositionHi || '',
        m.genericCompositionGu || '',
        ...(m.transliterations || []),
      ]
        .join(' ')
        .toLowerCase();
      const haystackLatin = normalizePhoneticLatin(transliterateToLatin(haystack));
      return (
        haystack.includes(qLower) ||
        (qLatin.length >= 3 && haystackLatin.includes(qLatin))
      );
    });

    if (directMed) {
      return {
        normalizedQuery: directMed.brandName,
        medicine: directMed,
        source: 'medicine-catalogue',
      };
    }

    // 2. Direct brand / name / category keyword match in WELLNESS_PRODUCTS BEFORE fuzzy salt matching
    //    (So "sunscreen" / "La Shield" / "soap" / "Bournvita" / "Cetaphil" match wellness products cleanly!)
    const directWellness = WELLNESS_PRODUCTS.find(p => {
      const haystack = [p.name, p.nameHi || '', p.nameGu || '', p.brand, p.categoryName]
        .join(' ')
        .toLowerCase();
      const haystackLatin = normalizePhoneticLatin(transliterateToLatin(haystack));
      return (
        haystack.includes(qLower) ||
        (qLatin.length >= 4 && haystackLatin.includes(qLatin)) ||
        qLower
          .split(/\s+/)
          .filter(t => t.length >= 4 && !['want', 'need', 'have', 'give', 'show', 'find'].includes(t))
          .some(t => haystack.includes(t))
      );
    });

    if (directWellness) {
      return {
        normalizedQuery: directWellness.name,
        wellnessProduct: directWellness,
        source: 'wellness-catalog',
      };
    }

    // 3. Fuzzy search via backend MedicineSearchEngine (strict guard so unrelated queries never false-match)
    const queryWords = qLatin
      .split(/\s+/)
      .filter(t => t.length >= 3 && !['want', 'need', 'have', 'give', 'show', 'find', 'search', 'buy', 'order', 'please', 'for'].includes(t));

    if (queryWords.length > 0) {
      const engineRes = searchEngine.search(cleaned);
      const strongBrandOrSalt =
        engineRes.suggestions.exactMatches[0] || engineRes.suggestions.compositionMatches[0];
      if (strongBrandOrSalt && strongBrandOrSalt.similarityScore >= 0.85) {
        const candidateCorpus = `${strongBrandOrSalt.medicine.brandName} ${strongBrandOrSalt.medicine.genericComposition}`.toLowerCase();
        const hasRealTokenOverlap = queryWords.some(
          w => candidateCorpus.includes(w) || candidateCorpus.split(/\s+/).some(cw => cw.startsWith(w.slice(0, 4)) && w.length >= 4)
        );
        if (hasRealTokenOverlap) {
          return {
            normalizedQuery: strongBrandOrSalt.medicine.brandName,
            medicine: strongBrandOrSalt.medicine,
            source: 'medicine-catalogue',
          };
        }
      }
    }

    // 4. Per-token exact brand match (only when spoken sentence contains a specific medicine name)
    for (const token of queryWords.filter(t => t.length >= 4 && !/^\d+$/.test(t))) {
      const tokenRes = searchEngine.search(token);
      const exactHit = tokenRes.suggestions.exactMatches[0];
      if (exactHit && exactHit.similarityScore >= 0.9) {
        const brandLow = exactHit.medicine.brandName.toLowerCase();
        if (brandLow.includes(token.slice(0, 4))) {
          return {
            normalizedQuery: exactHit.medicine.brandName,
            medicine: exactHit.medicine,
            source: 'medicine-catalogue',
          };
        }
      }
    }
  }

  return {
    normalizedQuery: cleaned,
  };
}

export async function findProductAcrossAppAndBackend(rawQuery: string): Promise<ProductMatchResult> {
  const localMatch = findBestProductMatch(rawQuery);
  if (localMatch.medicine || localMatch.wellnessProduct) {
    return localMatch;
  }

  // Only query HTTP /api endpoint if backend JSON API is actually mounted (avoids 400ms SPA fallback latency)
  if (typeof fetch !== 'undefined' && localMatch.normalizedQuery.length >= 2) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 300);
    try {
      const res = await fetch(
        `/api/medicines/search?q=${encodeURIComponent(localMatch.normalizedQuery)}`,
        { signal: controller.signal }
      );
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        const firstMed: MedicineProduct | undefined = data?.results?.[0] || data?.medicine;
        if (firstMed && firstMed.brandName) {
          return {
            normalizedQuery: firstMed.brandName,
            medicine: firstMed,
            source: 'backend',
          };
        }
      }
    } catch {
      // Static / local fallback cleanly handled
    } finally {
      clearTimeout(timeout);
    }
  }

  return localMatch;
}
