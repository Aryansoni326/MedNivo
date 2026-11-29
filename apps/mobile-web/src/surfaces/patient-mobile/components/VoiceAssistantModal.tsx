import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, X, Sparkles, ArrowRight, Globe, RotateCcw, ArrowLeft, AlertCircle, ShieldAlert } from 'lucide-react';
import { MedicineProduct } from '@mednivo/types';
import { WellnessProduct } from '../../../data/wellnessCatalog';
import {
  findBestProductMatch,
  findProductAcrossAppAndBackend,
  normalizeVoiceSearchQuery,
  findMedicinesByConcern,
  ConcernMatchResult,
} from '../../../utils/productMatcher';

export interface VoiceIntentResult {
  transcript: string;
  action: 'product' | 'search' | 'upload-rx' | 'nearby' | 'request' | 'category' | 'concern-products';
  query?: string;
  categoryId?: string;
  matchedMedicine?: MedicineProduct;
  matchedWellnessProduct?: WellnessProduct;
  concernResult?: ConcernMatchResult;
}

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultLangCode: string;
  onExecuteIntent: (result: VoiceIntentResult) => void;
}

const VOICE_LANGUAGES = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'हिंदी (Hindi)' },
  { code: 'gu-IN', label: 'ગુજરાતી (Gujarati)' },
  { code: 'mr-IN', label: 'मराठी (Marathi)' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml-IN', label: 'മലയാളം (Malayalam)' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'or-IN', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'as-IN', label: 'অসমীয়া (Assamese)' },
  { code: 'ur-IN', label: 'اردو (Urdu)' },
];

const QUICK_MULTILINGUAL_PHRASES = [
  { label: 'I want sunscreen', text: 'I want sunscreen' },
  { label: 'Dolo 650 (EN)', text: 'Search Dolo 650 tablet' },
  { label: 'मुझे बुखार है (HI)', text: 'मुझे बुखार है' },
  { label: 'માથું દુખે છે (GU)', text: 'માથું દુખે છે' },
  { label: 'નજીકની ફાર્મસી (GU)', text: 'નજીકની ફાર્મસી બતાવો' },
  { label: 'Upload Rx (EN)', text: 'Upload prescription photo' },
];

async function translateSpokenToEnglish(text: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1600);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`;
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

export function interpretMultilingualVoiceCommand(rawText: string): VoiceIntentResult {
  const trimmed = rawText.trim();
  const lower = trimmed.toLowerCase();

  // 1. Upload / Prescription / Camera intent (EN / HI / GU)
  if (
    /prescription|upload|camera|photo|scan|\brx\b|प्रिस्क्रिप्शन|पर्चा|फोटो|अपलोड|પ્રિસ્ક્રિપ્શન|ફોટો|સ્કેન/.test(
      lower
    )
  ) {
    return { transcript: rawText, action: 'upload-rx' };
  }

  // 2. Nearby medical stores intent
  if (
    /nearby|nearest pharmacy|store near|pharmacy near|chemist|map|नजदीक|पास|मेडिकल स्टोर|दुकान|ફાર્મસી|મેડિકલ|નજીક/.test(
      lower
    )
  ) {
    return { transcript: rawText, action: 'nearby' };
  }

  // 3. Request medicine intent (explicit request phrase without a specific product name)
  if (/^(request|send request|मंगवा|आर्डर|રિક્વેસ્ટ)/.test(lower)) {
    return { transcript: rawText, action: 'request' };
  }

  // 4. Match exact or fuzzy medicine/product in App catalogue & backend catalogue first
  const productMatch = findBestProductMatch(trimmed);
  if (productMatch.medicine) {
    return {
      transcript: rawText,
      action: 'product',
      query: productMatch.normalizedQuery,
      matchedMedicine: productMatch.medicine,
    };
  }
  if (productMatch.wellnessProduct) {
    return {
      transcript: rawText,
      action: 'product',
      query: productMatch.normalizedQuery,
      matchedWellnessProduct: productMatch.wellnessProduct,
    };
  }

  // 5. Health concern / problem-based matching ("I have fever", "बुखार", "પેટ દુખે છે")
  //    Driven by MEDICINE_CATALOGUE therapeutic categories and multilingual keywords
  const concernResult = findMedicinesByConcern(trimmed);
  if (concernResult) {
    return {
      transcript: rawText,
      action: 'concern-products',
      query: trimmed,
      concernResult,
    };
  }

  // 6. Health concern / Category fallback when no specific product matched
  const categoryPatterns: Array<{ id: string; regex: RegExp }> = [
    { id: 'medicine', regex: /diabetes|sugar|insulin|डायबिटीज|शुगर|ડાયાબિટીસ/ },
    { id: 'healthcare', regex: /heart|bp|cardiac|दिल|હૃદય/ },
    { id: 'ayurveda', regex: /ayurveda|chyawanprash|आयुर्वेद|આયુર્વેદ/ },
    { id: 'baby-care', regex: /baby|diaper|बच्चे|બેબી/ },
    { id: 'skin-care', regex: /skin|sunscreen|serum|त्वचा|ત્વચા/ },
    { id: 'nutrition', regex: /vitamin|calcium|vitamins|विटामिन|વિટામિન/ },
  ];
  for (const cat of categoryPatterns) {
    if (cat.regex.test(lower)) {
      return { transcript: rawText, action: 'category', categoryId: cat.id, query: trimmed };
    }
  }

  const cleaned = normalizeVoiceSearchQuery(trimmed);
  return { transcript: rawText, action: 'search', query: cleaned || trimmed };
}

function isHealthcareRelevantQuery(...texts: string[]): boolean {
  const combined = texts
    .filter(Boolean)
    .join(' ')
    .trim()
    .toLowerCase();

  if (!combined) return false;

  const healthcareSignals =
    /\b(medicine|medicines|med|meds|drug|drugs|tablet|tablets|tab|capsule|capsules|cap|syrup|suspension|drops|drop|cream|ointment|gel|lotion|serum|spray|inhaler|rotacap|respule|injection|vaccine|powder|sachet|strip|pill|pills|balm|patch|lozenge|gargle|mouthwash|cleanser|sunscreen|moisturizer|soap|shampoo|diaper|bandage|gauze|cotton|sanitizer|thermometer|oximeter|nebulizer|glucometer|syringe|mask|ors|electrolyte|probiotic|multivitamin|vitamin|vitamins|supplement|supplements|protein|calcium|iron|zinc|omega|pharmacy|pharmacist|chemist|medical|clinic|hospital|doctor|physician|nurse|patient|health|healthcare|wellness|ayurveda|ayurvedic|homeopathy|herbal|prescription|rx|diagnosis|treatment|therapy|remedy|cure|relief|dose|dosage|generic|pain|ache|fever|cold|cough|flu|sore|throat|headache|migraine|stomach|tummy|acidity|gas|bloating|indigestion|constipation|diarrhea|loose motion|vomit|vomiting|nausea|allergy|allergic|rash|itch|itching|eczema|acne|pimple|fungal|infection|bacterial|viral|antibiotic|antiseptic|antacid|painkiller|analgesic|diabetes|diabetic|sugar|insulin|bp|blood pressure|hypertension|cholesterol|heart|cardiac|thyroid|asthma|breathing|sinus|ear|eye|dental|tooth|toothache|gum|ulcer|burn|cut|wound|bruise|sprain|swelling|inflammation|arthritis|joint|knee|back|neck|muscle|cramp|period|menstrual|pregnancy|pregnant|baby|infant|pediatric|skin|hair|dandruff|scalp|sleep|insomnia|stress|anxiety|weakness|fatigue|dizziness|vertigo|immunity|dehydration|liver|kidney|urine|uti|piles|dengue|malaria|typhoid|jaundice|covid|disease|illness|sick|ill|symptom|symptoms|unwell|hurt|hurting|suffering|crocin|tylenol|advil|aspirin|vicks|betadine|dettol|volini|moov|eno|digene|gelusil|electral|combiflam|calpol|sinarest|cheston|becosules|zincovit|shelcal|limcee|neurobion|revital|liv52|pudinhara|isabgol|dabur|himalaya|cipla|zydus|paracetamol|ibuprofen|azithromycin|amoxicillin|metformin|atorvastatin|pantoprazole|omeprazole|cetirizine|montelukast)\b|\b\d+\s*(mg|ml|mcg|iu|gm)\b|(cillin|mycin|prazole|statin|dipine|sartan|olol|profen|fenac|cycline|conazole|vir|mab|nib|pam|lam|done|dine|pine|zine|zole|formin|gliptin|parin|oxin|caine|tropin|solone|fibrate|phylline|lukast|tadine|izine)\b|\b(bukhar|dard|khansi|jukam|zukam|sardi|ulti|dast|kabz|pet|sir|sar|gala|kamar|dawai|dava|dawa|goli|ilaj|upchar|tabiyat|bimar|bimari|rog|swasth|aushadhi|tav|dukhavo|udhras|shardi|mathu|galu|sarvar)\b|बुखार|दर्द|खांसी|जुकाम|सर्दी|उल्टी|दस्त|कब्ज|पेट|सिर|गला|दवा|दवाई|गोली|इलाज|बीमार|स्वास्थ्य|तबीयत|તાવ|દુખાવો|ઉધરસ|શરદી|ઉલટી|ઝાડા|કબજિયાત|પેટ|માથું|ગળું|દવા|ગોળી|સારવાર|તબિયત|બીમાર|આરોગ્ય/i;

  if (healthcareSignals.test(combined)) {
    return true;
  }

  // Strip common greetings / conversational chitchat; if nothing remains or only off-topic words remain, mark off-topic
  const strippedGreeting = combined
    .replace(
      /\b(hello|hi|hey|hii|hiii|namaste|namaskar|kem cho|kaise ho|kya haal|how are you|good morning|good afternoon|good evening|good night|thanks|thank you|bye|goodbye|ok|okay|who are you|what is your name|tell me|can you|please|testing|test|mic check)\b/gi,
      ''
    )
    .replace(/[^\p{L}\p{N}]/gu, '')
    .trim();

  if (!strippedGreeting) {
    return false;
  }

  const nonHealthcareTopics =
    /\b(weather|rain|forecast|cricket|football|ipl|score|match|movie|movies|song|songs|music|joke|jokes|story|stories|news|politics|election|capital|president|prime minister|pizza|burger|biryani|food|recipe|restaurant|car|bike|train|flight|hotel|school|college|exam|job|salary|stock|bitcoin|crypto|gold|petrol|game|pubg|youtube|instagram|whatsapp|facebook|time|date|day|calendar|math|calculate|love|friend)\b/i;

  if (nonHealthcareTopics.test(combined)) {
    return false;
  }

  return false;
}

function getSpeechLangForCode(code: string): string {
  const map: Record<string, string> = {
    hi: 'hi-IN',
    gu: 'gu-IN',
    mr: 'mr-IN',
    ta: 'ta-IN',
    te: 'te-IN',
    bn: 'bn-IN',
    kn: 'kn-IN',
    ml: 'ml-IN',
    pa: 'pa-IN',
    or: 'or-IN',
    as: 'as-IN',
    ur: 'ur-IN',
    en: 'en-IN',
  };
  return map[code] || 'en-IN';
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  defaultLangCode,
  onExecuteIntent,
}) => {
  const [speechLang, setSpeechLang] = useState(() => getSpeechLangForCode(defaultLangCode));
  const [status, setStatus] = useState<'listening' | 'error' | 'matched' | 'not-found' | 'off-topic'>('listening');
  const [transcript, setTranscript] = useState('');
  const [manualVoiceText, setManualVoiceText] = useState('');
  const [detectedSummary, setDetectedSummary] = useState('');
  const [notFoundQuery, setNotFoundQuery] = useState('');

  const recognitionRef = useRef<any>(null);
  const statusRef = useRef<'listening' | 'error' | 'matched' | 'not-found' | 'off-topic'>('listening');
  const transcriptRef = useRef('');
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOpenRef = useRef(isOpen);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    setSpeechLang(getSpeechLangForCode(defaultLangCode));
  }, [defaultLangCode]);

  const stopRecognitionAndTimers = () => {
    if (pendingTimerRef.current) {
      clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // ignore abort errors
      }
      recognitionRef.current = null;
    }
    try {
      const androidSpeech = typeof window !== 'undefined' ? (window as any).MedNivoAndroidSpeech : null;
      androidSpeech?.stopListening?.();
    } catch {
      // ignore native speech stop errors
    }
  };

  const executeParsedCommand = async (
    rawTranscript: string,
    candidateTexts: string[],
    delayMs = 450
  ) => {
    let parsed = interpretMultilingualVoiceCommand(candidateTexts[0] || rawTranscript);
    if (parsed.action === 'search') {
      for (const candidate of candidateTexts.slice(1)) {
        const altParsed = interpretMultilingualVoiceCommand(candidate);
        if (altParsed.action !== 'search') {
          parsed = altParsed;
          break;
        }
      }
    }

    let englishTranslated = '';

    // Fast-path obvious greetings/chitchat so user gets instant healthcare guidance
    const isDirectGreeting =
      /^\s*(hello|hi|hey|hii+|namaste|namaskar|kem cho|kaise ho|how are you|good morning|good afternoon|good evening|good night|thanks|thank you|bye|goodbye|ok|okay|who are you|what is your name|test|testing)\s*[!?.]*\s*$/i.test(
        rawTranscript
      );

    if (parsed.action === 'search' && isDirectGreeting) {
      stopRecognitionAndTimers();
      statusRef.current = 'off-topic';
      setStatus('off-topic');
      setNotFoundQuery(rawTranscript);
      setDetectedSummary('Please ask for healthcare-relevant content.');
      return;
    }

    // If still generic search (e.g. spoken in Tamil/Telugu/Bengali/Marathi/Punjabi/etc. or complex sentence), translate to English and re-interpret + query backend catalogue!
    if (parsed.action === 'search') {
      setStatus('matched');
      setDetectedSummary('Understanding your language & checking MedNivo catalogue...');
      englishTranslated = await translateSpokenToEnglish(rawTranscript);
      if (englishTranslated && englishTranslated.toLowerCase() !== rawTranscript.toLowerCase()) {
        const reParsed = interpretMultilingualVoiceCommand(englishTranslated);
        parsed = { ...reParsed, transcript: rawTranscript };
      }

      if (parsed.action === 'search') {
        const backendMatch = await findProductAcrossAppAndBackend(
          parsed.query || englishTranslated || rawTranscript
        );
        if (backendMatch.medicine) {
          parsed = {
            transcript: rawTranscript,
            action: 'product',
            query: backendMatch.medicine.brandName,
            matchedMedicine: backendMatch.medicine,
          };
        } else if (backendMatch.wellnessProduct) {
          parsed = {
            transcript: rawTranscript,
            action: 'product',
            query: backendMatch.wellnessProduct.name,
            matchedWellnessProduct: backendMatch.wellnessProduct,
          };
        }
      }
    }

    stopRecognitionAndTimers();

    // If nothing matched in database/catalogue, distinguish off-topic chatter vs unavailable healthcare product
    if (parsed.action === 'search') {
      if (!isHealthcareRelevantQuery(rawTranscript, englishTranslated)) {
        statusRef.current = 'off-topic';
        setStatus('off-topic');
        setNotFoundQuery(rawTranscript);
        setDetectedSummary('Please ask for healthcare-relevant content.');
        return;
      }

      statusRef.current = 'not-found';
      setStatus('not-found');
      setNotFoundQuery(parsed.query || rawTranscript);
      setDetectedSummary(`"${parsed.query || rawTranscript}" is not available in our product database.`);
      return;
    }

    statusRef.current = 'matched';
    setStatus('matched');

    if (parsed.action === 'upload-rx') {
      setDetectedSummary('Opening Prescription Camera Upload...');
    } else if (parsed.action === 'nearby') {
      setDetectedSummary('Showing Nearby Verified Pharmacies...');
    } else if (parsed.action === 'request') {
      setDetectedSummary('Opening Medicine Request...');
    } else if (parsed.action === 'product' && parsed.matchedMedicine) {
      setDetectedSummary(
        `Found "${parsed.matchedMedicine.brandName}" (${parsed.matchedMedicine.strength}) — opening details...`
      );
    } else if (parsed.action === 'product' && parsed.matchedWellnessProduct) {
      setDetectedSummary(
        `Found "${parsed.matchedWellnessProduct.name}" — opening product details...`
      );
    } else if (parsed.action === 'concern-products' && parsed.concernResult) {
      setDetectedSummary(
        `Found ${parsed.concernResult.products.length} medicines for "${parsed.concernResult.concernLabel}" — showing results...`
      );
    } else if (parsed.action === 'category') {
      setDetectedSummary(`Opening "${parsed.query || rawTranscript}" category...`);
    }

    pendingTimerRef.current = setTimeout(() => {
      if (!isOpenRef.current) return;
      onExecuteIntent(parsed);
      onClose();
    }, delayMs);
  };

  const startListening = () => {
    stopRecognitionAndTimers();
    statusRef.current = 'listening';
    transcriptRef.current = '';
    setStatus('listening');
    setTranscript('');
    setDetectedSummary('');
    setNotFoundQuery('');

    // Check native Android SpeechRecognizer bridge first if running inside MedNivo Android APK
    const androidSpeech = typeof window !== 'undefined' ? (window as any).MedNivoAndroidSpeech : null;
    const SpeechRec =
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

    if (!SpeechRec && androidSpeech && typeof androidSpeech.startListening === 'function') {
      try {
        (window as any).__mednivoOnSpeechResult = (text: string, isFinal: boolean) => {
          const clean = (text || '').trim();
          if (!clean) return;
          transcriptRef.current = clean;
          setTranscript(clean);
          if (isFinal) {
            void executeParsedCommand(clean, [clean], 350);
          }
        };
        (window as any).__mednivoOnSpeechError = () => {
          if (statusRef.current === 'listening') {
            if (transcriptRef.current.trim()) {
              void executeParsedCommand(transcriptRef.current, [transcriptRef.current], 350);
            } else {
              statusRef.current = 'error';
              setStatus('error');
            }
          }
        };
        androidSpeech.startListening(speechLang);
        return;
      } catch {
        statusRef.current = 'error';
        setStatus('error');
        return;
      }
    }

    if (!SpeechRec) {
      statusRef.current = 'error';
      setStatus('error');
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = speechLang;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      recognitionRef.current = recognition;

      recognition.onresult = (event: any) => {
        const lastResult = event.results[event.results.length - 1];
        const text = Array.from(event.results)
          .map((r: any) => r[0]?.transcript || '')
          .join(' ')
          .trim();
        transcriptRef.current = text;
        setTranscript(text);

        if (lastResult?.isFinal && text) {
          const altTexts: string[] = [text];
          if (lastResult.length > 1) {
            for (let i = 1; i < lastResult.length; i++) {
              const alt = lastResult[i]?.transcript?.trim();
              if (alt) altTexts.push(alt);
            }
          }
          void executeParsedCommand(text, altTexts, 400);
        }
      };

      recognition.onerror = () => {
        if (statusRef.current !== 'matched') {
          statusRef.current = 'error';
          setStatus('error');
        }
      };

      recognition.onend = () => {
        if (statusRef.current === 'listening') {
          if (transcriptRef.current.trim()) {
            void executeParsedCommand(transcriptRef.current, [transcriptRef.current], 350);
          } else {
            statusRef.current = 'error';
            setStatus('error');
          }
        }
      };

      recognition.start();
    } catch {
      statusRef.current = 'error';
      setStatus('error');
    }
  };

  useEffect(() => {
    if (isOpen) {
      setManualVoiceText('');
      startListening();
    } else {
      stopRecognitionAndTimers();
    }
    return () => {
      stopRecognitionAndTimers();
    };
  }, [isOpen, speechLang]);

  if (!isOpen) return null;

  const handleRunPhrase = (text: string) => {
    if (!text.trim()) return;
    void executeParsedCommand(text, [text], 220);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-sm rounded-3xl bg-white border border-purple-200 shadow-2xl p-6 space-y-5 relative text-slate-900">
        {/* Back / Close Controls */}
        <button
          type="button"
          onClick={() => {
            stopRecognitionAndTimers();
            onClose();
          }}
          aria-label="Go back"
          className="absolute top-4 left-4 w-8 h-8 rounded-full bg-purple-50 text-purple-700 flex items-center justify-center hover:bg-purple-100 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            stopRecognitionAndTimers();
            onClose();
          }}
          aria-label="Close voice search"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-purple-50 text-purple-700 flex items-center justify-center hover:bg-purple-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="text-center space-y-1 pt-2">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3 h-3" />
            <span>Multilingual Voice Assistant</span>
          </span>
          <h3 className="text-lg font-black text-slate-900">
            Speak in Any Language
          </h3>
          <p className="text-[11px] text-slate-500">
            Ask for medicines, health concerns, or say "I have fever" to find treatment
          </p>
        </div>

        {/* Language Selector */}
        <div className="flex items-center justify-center space-x-2">
          <Globe className="w-3.5 h-3.5 text-purple-600" />
          <select
            value={speechLang}
            onChange={e => setSpeechLang(e.target.value)}
            aria-label="Select voice language"
            className="text-xs font-bold bg-[#FAF8FF] border border-purple-200 rounded-xl px-3 py-1.5 text-purple-800 focus:outline-none"
          >
            {VOICE_LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        {/* Animated Mic State */}
        <div className="flex flex-col items-center justify-center py-3 space-y-3">
          <button
            type="button"
            onClick={startListening}
            aria-label="Start listening"
            className={`relative w-20 h-20 rounded-full flex items-center justify-center transition cursor-pointer ${
              status === 'listening'
                ? 'bg-purple-600 text-white shadow-xl shadow-purple-500/35'
                : status === 'matched'
                  ? 'bg-emerald-500 text-white shadow-xl shadow-emerald-500/30'
                  : status === 'off-topic'
                    ? 'bg-amber-50 text-amber-600 border-2 border-amber-300'
                    : 'bg-rose-50 text-rose-600 border-2 border-rose-300'
            }`}
          >
            {status === 'listening' && (
              <span className="absolute -inset-2 rounded-full border-2 border-purple-400 animate-ping" />
            )}
            {status === 'error' ? (
              <MicOff className="w-8 h-8" />
            ) : status === 'off-topic' ? (
              <ShieldAlert className="w-8 h-8" />
            ) : status === 'not-found' ? (
              <AlertCircle className="w-8 h-8" />
            ) : (
              <Mic className="w-8 h-8" />
            )}
          </button>

          {status === 'listening' && (
            <p className="text-xs font-bold text-purple-700 text-center">
              {transcript ? `"${transcript}"` : 'Listening... Say any medicine, concern, or health problem'}
            </p>
          )}
          {status === 'matched' && (
            <p className="text-xs font-extrabold text-emerald-600 text-center">{detectedSummary}</p>
          )}
          {status === 'off-topic' && (
            <div className="w-full p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2.5">
              <div className="space-y-1">
                <p className="text-xs font-black text-amber-800">
                  Please ask for healthcare-relevant content
                </p>
                <p className="text-[11px] font-semibold text-amber-700">
                  I am your MedNivo healthcare assistant. Please ask about medicines, symptoms, health concerns, prescriptions, or nearby pharmacies.
                </p>
              </div>
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={startListening}
                  className="inline-flex items-center space-x-1 px-3.5 py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold hover:bg-purple-700 transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Try Again</span>
                </button>
              </div>
            </div>
          )}
          {status === 'not-found' && (
            <div className="w-full p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-2.5">
              <div className="space-y-1">
                <p className="text-xs font-black text-rose-700">
                  Product is not available
                </p>
                <p className="text-[11px] font-semibold text-rose-600">
                  &ldquo;{notFoundQuery}&rdquo; is not available in our product database.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={startListening}
                  className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-purple-700 text-[11px] font-extrabold hover:bg-purple-50 transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Try Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onExecuteIntent({
                      transcript: notFoundQuery,
                      action: 'request',
                      query: notFoundQuery,
                    });
                    onClose();
                  }}
                  className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold hover:bg-purple-700 transition cursor-pointer"
                >
                  <span>Request Product</span>
                </button>
              </div>
            </div>
          )}
          {status === 'error' && (
            <div className="text-center space-y-2">
              <p className="text-xs font-bold text-slate-600">
                Microphone unavailable or quiet. Tap to retry or ask below.
              </p>
              <button
                type="button"
                onClick={startListening}
                className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-purple-100 text-purple-700 text-xs font-extrabold hover:bg-purple-200 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Speak again</span>
              </button>
            </div>
          )}
        </div>

        {/* Fallback Voice Command Input & Quick Multilingual Prompts */}
        <div className="space-y-2.5 pt-2 border-t border-purple-100">
          <form
            onSubmit={e => {
              e.preventDefault();
              handleRunPhrase(manualVoiceText);
            }}
            className="flex items-center space-x-2"
          >
            <input
              type="text"
              value={manualVoiceText}
              onChange={e => setManualVoiceText(e.target.value)}
              placeholder='Try "I have fever", "Dolo 650", "પેટ દુખે છે"'
              className="flex-1 px-3 py-2 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-purple-500"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-purple-600 text-white hover:bg-purple-700 transition cursor-pointer"
              aria-label="Run voice command"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_MULTILINGUAL_PHRASES.map(item => (
              <button
                key={item.text}
                type="button"
                onClick={() => handleRunPhrase(item.text)}
                className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-[10px] font-bold text-purple-700 hover:bg-purple-100 transition cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
