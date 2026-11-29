import { MEDICINE_CATALOGUE } from '@mednivo/types';

export interface IndianLanguageOption {
  code: string;
  name: string;
  nativeName: string;
  region: string;
}

export const INDIAN_REGIONAL_LANGUAGES: IndianLanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', region: 'Pan-India' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'Gujarat' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', region: 'North & Central India' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', region: 'Andhra & Telangana' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', region: 'Tamil Nadu' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', region: 'Maharashtra' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', region: 'West Bengal' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'Karnataka' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', region: 'Kerala' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'Punjab' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', region: 'Odisha' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', region: 'Assam' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', region: 'Pan-India' },
];

// Preserves original English text for every DOM text node & input placeholder
const originalTextMap = new WeakMap<Text, string>();
const originalPlaceholderMap = new WeakMap<HTMLInputElement, string>();

// Reverse map so even if React recreates a DOM node while translated, we can always recover original English
const translatedToOriginalMap = new Map<string, string>();

// In-memory + localStorage translation cache: `${lang}::${text}` -> translatedText
const memoryCache = new Map<string, string>();
const STORAGE_KEY = 'mednivo_i18n_cache_v3';

// Seed local instant dictionary from backend MEDICINE_CATALOGUE so brand names, compositions, and strengths NEVER remain untranslated in HI/GU
for (const med of MEDICINE_CATALOGUE) {
  const fullEn = `${med.brandName} (${med.strength})`;
  if (med.brandNameHi) {
    memoryCache.set(`hi::${med.brandName}`, med.brandNameHi);
    memoryCache.set(`hi::${fullEn}`, `${med.brandNameHi} (${med.strength})`);
    translatedToOriginalMap.set(med.brandNameHi, med.brandName);
    translatedToOriginalMap.set(`${med.brandNameHi} (${med.strength})`, fullEn);
  }
  if (med.brandNameGu) {
    memoryCache.set(`gu::${med.brandName}`, med.brandNameGu);
    memoryCache.set(`gu::${fullEn}`, `${med.brandNameGu} (${med.strength})`);
    translatedToOriginalMap.set(med.brandNameGu, med.brandName);
    translatedToOriginalMap.set(`${med.brandNameGu} (${med.strength})`, fullEn);
  }
  if (med.genericCompositionHi) {
    memoryCache.set(`hi::${med.genericComposition}`, med.genericCompositionHi);
    translatedToOriginalMap.set(med.genericCompositionHi, med.genericComposition);
  }
  if (med.genericCompositionGu) {
    memoryCache.set(`gu::${med.genericComposition}`, med.genericCompositionGu);
    translatedToOriginalMap.set(med.genericCompositionGu, med.genericComposition);
  }
}

try {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      Object.entries(parsed).forEach(([k, v]) => {
        if (typeof v === 'string') {
          memoryCache.set(k, v);
          const sepIdx = k.indexOf('::');
          if (sepIdx !== -1) {
            const orig = k.slice(sepIdx + 2);
            translatedToOriginalMap.set(v, orig);
          }
        }
      });
    }
  }
} catch {
  // Ignore storage errors
}

function persistCache() {
  try {
    if (typeof localStorage !== 'undefined' && memoryCache.size < 3000) {
      const obj: Record<string, string> = {};
      memoryCache.forEach((v, k) => {
        obj[k] = v;
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    }
  } catch {
    // Ignore storage errors
  }
}

async function fetchSingleTranslation(text: string, targetLang: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return text;
    const data = await res.json();
    const translated = (data[0] || []).map((seg: any) => seg[0] || '').join('').trim();
    return translated || text;
  } catch {
    return text;
  }
}

async function fetchTranslationBatch(texts: string[], targetLang: string): Promise<string[]> {
  if (targetLang === 'en' || texts.length === 0) return texts;

  // Use newline-delimited batching; Google Translate preserves \n line breaks reliably
  const joined = texts.map(t => t.replace(/\n+/g, ' ')).join('\n');

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(joined)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const fullTranslated = (data[0] || []).map((seg: any) => seg[0] || '').join('');
      const lines = fullTranslated.split('\n').map((s: string) => s.trim());
      if (lines.length === texts.length) {
        return lines;
      }
    }
  } catch {
    // Fall through to parallel individual fallback
  }

  // Parallel individual fallback (still finishes < 1.8s)
  return Promise.all(texts.map(t => fetchSingleTranslation(t, targetLang)));
}

function shouldSkipText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length < 2) return true;
  if (/^[₹$€£+\-.,0-9%★•\s/|]+$/.test(trimmed)) return true;
  return false;
}

function getOriginalText(textNode: Text): string {
  const currentVal = textNode.nodeValue || '';
  const trimmedCurrent = currentVal.trim();

  // If this node's current text is a known translation, resolve back to its true English original
  const knownOrig = translatedToOriginalMap.get(trimmedCurrent);
  if (knownOrig) {
    const leading = currentVal.match(/^\s*/)?.[0] || '';
    const trailing = currentVal.match(/\s*$/)?.[0] || '';
    const restored = `${leading}${knownOrig}${trailing}`;
    originalTextMap.set(textNode, restored);
    return restored;
  }

  if (!originalTextMap.has(textNode)) {
    originalTextMap.set(textNode, currentVal);
  }
  return originalTextMap.get(textNode) || currentVal;
}

function getOriginalPlaceholder(inp: HTMLInputElement): string {
  const currentPh = inp.placeholder || '';
  const knownOrig = translatedToOriginalMap.get(currentPh.trim());
  if (knownOrig) {
    originalPlaceholderMap.set(inp, knownOrig);
    return knownOrig;
  }
  if (!originalPlaceholderMap.has(inp)) {
    originalPlaceholderMap.set(inp, currentPh);
  }
  return originalPlaceholderMap.get(inp) || currentPh;
}

// Track active language rather than incrementing on same-language DOM mutations so rotating timers don't cancel in-flight translations
let activeTranslationLang = 'en';
let translationEpoch = 0;

function applyCachedTranslationsToNodes(
  textNodes: Text[],
  inputs: HTMLInputElement[],
  targetLang: string
) {
  textNodes.forEach(tn => {
    const rawOrig = getOriginalText(tn);
    if (targetLang === 'en') {
      if (tn.nodeValue !== rawOrig) tn.nodeValue = rawOrig;
      return;
    }
    const trimmed = rawOrig.trim();
    const translated = memoryCache.get(`${targetLang}::${trimmed}`);
    if (translated) {
      const leadingSpace = rawOrig.match(/^\s*/)?.[0] || '';
      const trailingSpace = rawOrig.match(/\s*$/)?.[0] || '';
      const nextVal = `${leadingSpace}${translated}${trailingSpace}`;
      if (tn.nodeValue !== nextVal) tn.nodeValue = nextVal;
    }
  });

  inputs.forEach(inp => {
    const rawOrig = getOriginalPlaceholder(inp);
    if (targetLang === 'en') {
      if (inp.placeholder !== rawOrig) inp.placeholder = rawOrig;
      return;
    }
    const translated = memoryCache.get(`${targetLang}::${rawOrig.trim()}`);
    if (translated && inp.placeholder !== translated) {
      inp.placeholder = translated;
    }
  });
}

export async function translateEntireAppDom(targetLang: string): Promise<void> {
  if (typeof document === 'undefined') return;
  const root = document.getElementById('root');
  if (!root) return;

  if (activeTranslationLang !== targetLang) {
    activeTranslationLang = targetLang;
    translationEpoch += 1;
  }
  const myEpoch = translationEpoch;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  const textNodes: Text[] = [];
  let node: Node | null;

  while ((node = walker.nextNode())) {
    const textNode = node as Text;
    const parentTag = textNode.parentElement?.tagName;
    if (
      parentTag === 'SCRIPT' ||
      parentTag === 'STYLE' ||
      textNode.parentElement?.closest('[data-no-translate="true"]')
    ) {
      continue;
    }
    const orig = getOriginalText(textNode);
    if (!shouldSkipText(orig)) {
      textNodes.push(textNode);
    }
  }

  const inputs = Array.from(root.querySelectorAll('input[placeholder]')) as HTMLInputElement[];

  // Instant synchronous restoration when switching back to English
  if (targetLang === 'en') {
    applyCachedTranslationsToNodes(textNodes, inputs, 'en');
    return;
  }

  // First pass: apply any already-cached translations immediately (0ms)
  applyCachedTranslationsToNodes(textNodes, inputs, targetLang);

  // Collect unique uncached strings
  const uniqueMissing = new Set<string>();
  textNodes.forEach(tn => {
    const trimmed = getOriginalText(tn).trim();
    if (trimmed && !memoryCache.has(`${targetLang}::${trimmed}`)) {
      uniqueMissing.add(trimmed);
    }
  });
  inputs.forEach(inp => {
    const trimmed = getOriginalPlaceholder(inp).trim();
    if (trimmed && !memoryCache.has(`${targetLang}::${trimmed}`)) {
      uniqueMissing.add(trimmed);
    }
  });

  const missingArr = Array.from(uniqueMissing);
  if (missingArr.length === 0) return;

  // Split into chunks of 35 and fetch ALL chunks in PARALLEL (< 1.8s total!)
  const chunkSize = 35;
  const chunks: string[][] = [];
  for (let i = 0; i < missingArr.length; i += chunkSize) {
    chunks.push(missingArr.slice(i, i + chunkSize));
  }

  await Promise.all(
    chunks.map(async chunk => {
      const translatedChunk = await fetchTranslationBatch(chunk, targetLang);
      if (myEpoch !== translationEpoch) return; // Aborted because user switched language again
      chunk.forEach((orig, idx) => {
        const trans = translatedChunk[idx] || orig;
        memoryCache.set(`${targetLang}::${orig}`, trans);
        if (trans && trans !== orig) {
          translatedToOriginalMap.set(trans, orig);
        }
      });
    })
  );

  if (myEpoch !== translationEpoch) return;
  persistCache();
  applyCachedTranslationsToNodes(textNodes, inputs, targetLang);
}
