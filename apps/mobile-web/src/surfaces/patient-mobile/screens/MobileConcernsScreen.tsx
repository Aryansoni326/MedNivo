import React, { useState } from 'react';
import { ArrowLeft, Search, Plus, Heart, Mic } from 'lucide-react';
import { WellnessProduct, getLocalizedProduct } from '../../../data/wellnessCatalog';
import {
  getAllConsumerStockedProducts,
  useMedNivoSaasDb,
} from '../../../services/mednivoSaasDb';

export interface MedicalConcernItem {
  id: string;
  label: string;
  subtitle: string;
  imageUrl: string;
  keywords: string[];
  categoryIds: string[];
}

export const ALL_MEDICAL_CONCERNS: MedicalConcernItem[] = [
  {
    id: 'diabetes',
    label: 'Diabetes Care',
    subtitle: 'Insulin, Metformin & Glucometers',
    imageUrl: 'https://images.unsplash.com/photo-1593491205049-7f032d28cf5c?auto=format&fit=crop&w=400&q=80',
    keywords: [
      'diabet', 'sugar', 'glycomet', 'metformin', 'glimepiride', 'amaryl', 'gluconorm',
      'insulin', 'glargine', 'sitagliptin', 'janumet', 'vildagliptin', 'galvus',
      'dapagliflozin', 'forxiga', 'empagliflozin', 'jardiance', 'gliclazide',
      'pioglitazone', 'voglibose', 'teneligliptin', 'glucometer', 'accu-chek',
    ],
    categoryIds: ['medicine'],
  },
  {
    id: 'heart',
    label: 'Heart & Blood Pressure',
    subtitle: 'Cardiac, BP & Cholesterol Care',
    imageUrl: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=400&q=80',
    keywords: [
      'heart', 'bp', 'telma', 'telmisartan', 'amlodipine', 'amlogard', 'stamlo',
      'losartan', 'ramipril', 'atenolol', 'metoprolol', 'betaloc', 'bisoprolol',
      'atorvastatin', 'rosuvastatin', 'ecosprin', 'clopilet', 'clopidogrel',
      'aspirin', 'cardiac', 'clexane', 'hypertension', 'cholesterol',
    ],
    categoryIds: ['medicine', 'healthcare'],
  },
  {
    id: 'stomach',
    label: 'Stomach & Digestion',
    subtitle: 'Acidity, Antacids & Probiotics',
    imageUrl: 'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?auto=format&fit=crop&w=400&q=80',
    keywords: [
      'stomach', 'gastric', 'pan ', 'pan-', 'pan40', 'pantoprazole', 'omeprazole',
      'rabeprazole', 'esomeprazole', 'domperidone', 'ondansetron', 'acidity',
      'digene', 'gelusil', 'eno', 'reflux', 'probiotic', 'econorm', 'cremaffin',
      'dulcoflex', 'loperamide', 'rantac',
    ],
    categoryIds: ['medicine'],
  },
  {
    id: 'pain',
    label: 'Pain Relief & Fever',
    subtitle: 'Tablets, Sprays & Muscle Care',
    imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=400&q=80',
    keywords: [
      'pain', 'fever', 'dolo', 'paracetamol', 'crocin', 'calpol', 'volini',
      'combiflam', 'kombiflam', 'ibuprofen', 'diclofenac', 'voveran', 'zerodol',
      'aceclofenac', 'nimesulide', 'naproxen', 'nsaid',
    ],
    categoryIds: ['medicine', 'healthcare'],
  },
  {
    id: 'vitamins',
    label: 'Vitamins & Immunity',
    subtitle: 'Calcium, D3, B12 & Multivitamins',
    imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80',
    keywords: ['vitamin', 'shelcal', 'calcium', 'zinc', 'immunity', 'supplement', 'bournvita'],
    categoryIds: ['nutrition'],
  },
  {
    id: 'skin',
    label: 'Skin & Dermatology',
    subtitle: 'Cleansers, Sunscreen & Derma Care',
    imageUrl: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=400&q=80',
    keywords: ['skin', 'cetaphil', 'cleanser', 'sunscreen', 'cream', 'serum', 'derma'],
    categoryIds: ['skin-care', 'personal-care', 'beauty-care'],
  },
  {
    id: 'baby',
    label: 'Baby & Pediatric Care',
    subtitle: 'Diapers, Lotions & Pediatric Drops',
    imageUrl: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=400&q=80',
    keywords: ['baby', 'infant', 'diaper', 'pampers', 'pediatric'],
    categoryIds: ['baby-care'],
  },
  {
    id: 'ayurveda',
    label: 'Ayurveda & Herbal',
    subtitle: 'Classical Tonics & Chyawanprash',
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80',
    keywords: ['ayurved', 'herbal', 'chyawanprash', 'liv', 'ashwagandha'],
    categoryIds: ['ayurveda'],
  },
  {
    id: 'respiratory',
    label: 'Respiratory & Asthma',
    subtitle: 'Inhalers, Cough & Nebulizers',
    imageUrl: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&w=400&q=80',
    keywords: [
      'asthma', 'montair', 'montelukast', 'inhaler', 'cough', 'allegra',
      'fexofenadine', 'levocetirizine', 'cetirizine', 'allergy', 'nasal',
      'respirat', 'ascoril', 'benadryl', 'grilinctus', 'asthalin', 'budecort', 'foracort',
    ],
    categoryIds: ['medicine'],
  },
  {
    id: 'infection',
    label: 'Infection & Antibiotics',
    subtitle: 'Prescribed Antibacterials & Rx',
    imageUrl: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=400&q=80',
    keywords: [
      'augmentin', 'moxikind', 'clavam', 'amoxicillin', 'clavulan', 'azithral',
      'azee', 'azithromycin', 'ciplox', 'ciprofloxacin', 'ofloxacin', 'cefixime',
      'taxim', 'cefuroxime', 'doxycycline', 'metronidazole', 'flagyl', 'antibiotic', 'antibacterial',
    ],
    categoryIds: ['medicine'],
  },
  {
    id: 'thyroid',
    label: 'Thyroid & Hormones',
    subtitle: 'Thyroxine & Endocrine Support',
    imageUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80',
    keywords: ['thyro', 'thyronorm', 'hormone'],
    categoryIds: ['medicine'],
  },
  {
    id: 'liver',
    label: 'Liver & Hepatic Care',
    subtitle: 'Hepatoprotective Formulations',
    imageUrl: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=400&q=80',
    keywords: ['liver', 'hepatic', 'liv', 'ayurveda'],
    categoryIds: ['ayurveda', 'medicine'],
  },
  {
    id: 'kidney',
    label: 'Kidney & Urology',
    subtitle: 'Renal, Hydration & Stone Support',
    imageUrl: 'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?auto=format&fit=crop&w=400&q=80',
    keywords: ['kidney', 'renal', 'electrolyte', 'ors'],
    categoryIds: ['fitness', 'medicine'],
  },
  {
    id: 'joints',
    label: 'Bones, Joints & Ortho',
    subtitle: 'Supports, Calcium & Arthritis Gel',
    imageUrl: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=400&q=80',
    keywords: ['joint', 'calcium', 'shelcal', 'bone', 'knee', 'ortho'],
    categoryIds: ['nutrition', 'fitness', 'healthcare'],
  },
  {
    id: 'migraine',
    label: 'Migraine & Neurology',
    subtitle: 'Headache, Nerve & Stress Relief',
    imageUrl: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?auto=format&fit=crop&w=400&q=80',
    keywords: ['headache', 'migraine', 'paracetamol', 'dolo', 'crocin'],
    categoryIds: ['medicine'],
  },
  {
    id: 'womens-care',
    label: "Women's Care & Maternal",
    subtitle: 'Iron, Hygiene & Wellness Essentials',
    imageUrl: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=400&q=80',
    keywords: ['women', 'iron', 'folic', 'hygiene'],
    categoryIds: ['womens-care'],
  },
  {
    id: 'mens-care',
    label: "Men's Care & Vitality",
    subtitle: 'Grooming, Vitality & Daily Care',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=400&q=80',
    keywords: ['men', 'beard', 'shave', 'vitality'],
    categoryIds: ['mens-care'],
  },
  {
    id: 'hair-care',
    label: 'Hair & Scalp Care',
    subtitle: 'Anti-Hairfall, Serums & Shampoos',
    imageUrl: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=400&q=80',
    keywords: ['hair', 'shampoo', 'scalp', 'biotin'],
    categoryIds: ['hair-care'],
  },
  {
    id: 'eye-ent',
    label: 'Eye, Ear & Throat (ENT)',
    subtitle: 'Drops, Gargles & Nasal Sprays',
    imageUrl: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&w=400&q=80',
    keywords: ['eye', 'ear', 'nasal', 'allegra', 'throat'],
    categoryIds: ['healthcare', 'medicine'],
  },
  {
    id: 'dental',
    label: 'Dental & Oral Care',
    subtitle: 'Gum Care, Mouthwash & Relief Gels',
    imageUrl: 'https://images.unsplash.com/photo-1606811841689-23dfddce3e95?auto=format&fit=crop&w=400&q=80',
    keywords: ['dental', 'oral', 'soap', 'hygiene', 'personal'],
    categoryIds: ['personal-care'],
  },
  {
    id: 'first-aid',
    label: 'First Aid & Wound Care',
    subtitle: 'Bandages, Antiseptics & Thermometers',
    imageUrl: 'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=400&q=80',
    keywords: ['first aid', 'device', 'bandage', 'antiseptic', 'thermometer'],
    categoryIds: ['healthcare'],
  },
  {
    id: 'fitness',
    label: 'Fitness & Hydration',
    subtitle: 'Protein, Electrolytes & Recovery',
    imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=400&q=80',
    keywords: ['protein', 'electrolyte', 'fitness', 'gym'],
    categoryIds: ['fitness', 'nutrition'],
  },
];

export const CONCERN_MEDICINE_PHOTOS: string[] = [
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?auto=format&fit=crop&w=400&q=80',
];

export function getDisplayProductImage(prod: WellnessProduct, idx: number): string {
  const first = prod.images?.[0] || '';
  if (first.startsWith('http')) return first;
  return CONCERN_MEDICINE_PHOTOS[idx % CONCERN_MEDICINE_PHOTOS.length];
}

interface MobileConcernsScreenProps {
  langCode?: string;
  isDesktopSurface?: boolean;
  wishlistIds?: string[];
  onToggleWishlist?: (product: WellnessProduct) => void;
  selectedConcernId: string | null;
  onSelectConcern: (concernId: string | null) => void;
  onBack: () => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
  onViewProduct?: (product: WellnessProduct) => void;
  onOpenRequest: () => void;
  onOpenVoiceSearch?: () => void;
}

export const MobileConcernsScreen: React.FC<MobileConcernsScreenProps> = ({
  langCode = 'en',
  isDesktopSurface = false,
  wishlistIds = [],
  onToggleWishlist,
  selectedConcernId,
  onSelectConcern,
  onBack,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  onOpenRequest,
  onOpenVoiceSearch,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const [search, setSearch] = useState('');
  const liveStockedProducts = getAllConsumerStockedProducts(saasDb);

  const activeConcern = selectedConcernId
    ? ALL_MEDICAL_CONCERNS.find(c => c.id === selectedConcernId) || null
    : null;

  if (!activeConcern) {
    const filteredConcerns = search.trim()
      ? ALL_MEDICAL_CONCERNS.filter(
          c =>
            c.label.toLowerCase().includes(search.toLowerCase()) ||
            c.subtitle.toLowerCase().includes(search.toLowerCase())
        )
      : ALL_MEDICAL_CONCERNS;

    return (
      <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-black text-slate-900">All Health &amp; Medical Concerns</h1>
            <p className="text-[11px] text-purple-600 font-semibold">
              {ALL_MEDICAL_CONCERNS.length} specialized medical concerns - tap any to view medicines
            </p>
          </div>
        </div>

        <div className="flex items-center bg-white border border-purple-200 focus-within:border-purple-500 rounded-2xl px-3.5 py-2.5 gap-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search concern (e.g. Diabetes, Heart, Liver, ENT...)"
            className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
          />
          {onOpenVoiceSearch && (
            <button
              type="button"
              onClick={onOpenVoiceSearch}
              aria-label="Voice Search Medicine"
              title="Search medicine using Voice Search"
              className="p-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-600 shrink-0 cursor-pointer transition"
            >
              <Mic className="w-4 h-4" />
            </button>
          )}
        </div>

        <div
          className={`grid ${
            isDesktopSurface
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
              : 'grid-cols-2 gap-3'
          } pb-4`}
        >
          {filteredConcerns.map(concern => (
            <button
              key={concern.id}
              type="button"
              onClick={() => onSelectConcern(concern.id)}
              className="p-3 sm:p-3.5 rounded-3xl bg-white border border-purple-100 hover:border-purple-400 hover:shadow-md text-left space-y-2.5 shadow-2xs transition cursor-pointer flex flex-col justify-between"
            >
              <div className="aspect-square w-full rounded-2xl overflow-hidden bg-slate-100">
                <img
                  src={concern.imageUrl}
                  alt={concern.label}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black text-slate-900 leading-snug line-clamp-1">{concern.label}</h3>
                <p className="text-[10px] sm:text-[11px] text-slate-500 line-clamp-1 mt-0.5">{concern.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Filter strictly from live medicines/products stocked by registered & verified pharmacies
  const matchedProducts = liveStockedProducts.filter(prod => {
    const haystack = [
      prod.name,
      prod.brand,
      prod.genericSalt,
      prod.description,
      prod.categoryName,
      prod.medicineSubCategoryId || '',
    ]
      .join(' ')
      .toLowerCase();
    const keywordMatch = activeConcern.keywords.some(kw => haystack.includes(kw.toLowerCase()));
    const specificWellnessCatMatch = activeConcern.categoryIds
      .filter(cid => cid !== 'medicine' && cid !== 'healthcare' && cid !== 'nutrition')
      .includes(prod.categoryId);
    return keywordMatch || specificWellnessCatMatch;
  });

  const displayedProducts = matchedProducts.filter(
    prod => {
      if (!search.trim()) return true;
      const loc = getLocalizedProduct(prod, langCode);
      const q = search.toLowerCase();
      return (
        prod.name.toLowerCase().includes(q) ||
        loc.name.toLowerCase().includes(q) ||
        prod.brand.toLowerCase().includes(q)
      );
    }
  );

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={() => onSelectConcern(null)}
          aria-label="Back to concerns"
          className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg font-black text-slate-900 truncate">{activeConcern.label}</h1>
          <p className="text-[11px] text-purple-600 font-semibold truncate">
            {displayedProducts.length} recommended medicines &amp; products
          </p>
        </div>
      </div>

      {/* Concern Hero Strip */}
      <div className="p-3.5 rounded-2xl bg-white border border-purple-200 flex items-center space-x-3 shadow-2xs">
        <img
          src={activeConcern.imageUrl}
          alt={activeConcern.label}
          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-purple-100"
        />
        <div className="min-w-0">
          <div className="text-xs font-black text-slate-900">{activeConcern.label}</div>
          <div className="text-[11px] text-slate-500">{activeConcern.subtitle}</div>
        </div>
      </div>

      <div className="flex items-center bg-white border border-purple-200 rounded-2xl px-3.5 py-2.5 gap-2">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={`Search inside ${activeConcern.label}...`}
          className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
        />
        {onOpenVoiceSearch && (
          <button
            type="button"
            onClick={onOpenVoiceSearch}
            aria-label="Voice Search Medicine"
            title="Search medicine using Voice Search"
            className="p-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-600 shrink-0 cursor-pointer transition"
          >
            <Mic className="w-4 h-4" />
          </button>
        )}
      </div>

      <div
        className={`grid ${
          isDesktopSurface
            ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
            : 'grid-cols-2 gap-3'
        } pb-4`}
      >
        {displayedProducts.map((prod, idx) => {
          const loc = getLocalizedProduct(prod, langCode);
          return (
          <div
            key={prod.id}
            onClick={() => (onViewProduct ? onViewProduct(prod) : onBuyNow(prod))}
            className="rounded-3xl bg-white border border-purple-100 hover:border-purple-300 hover:shadow-md p-3 sm:p-3.5 shadow-2xs flex flex-col justify-between space-y-2.5 cursor-pointer transition"
          >
            <div className="space-y-2">
              <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#FAF8FF] border border-purple-50">
                <img
                  src={getDisplayProductImage(prod, idx)}
                  alt={loc.name}
                  className="w-full h-full object-cover"
                />
                {prod.rxRequired && (
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-[9px] font-black text-rose-600">
                    Rx
                  </span>
                )}
                {onToggleWishlist && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onToggleWishlist(prod);
                    }}
                    aria-label="Toggle wishlist"
                    className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center shadow-2xs transition cursor-pointer ${
                      wishlistIds.includes(prod.id)
                        ? 'bg-purple-600 text-white'
                        : 'bg-white/90 text-purple-600 hover:bg-purple-100'
                    }`}
                  >
                    <Heart className={`w-3 h-3 ${wishlistIds.includes(prod.id) ? 'fill-current' : ''}`} />
                  </button>
                )}
              </div>
              <div>
                <h3
                  data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                  className="text-xs font-black text-slate-900 line-clamp-2 leading-snug"
                >
                  {loc.name}
                </h3>
                <p
                  data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                  className="text-[10px] text-slate-500 mt-0.5"
                >
                  {loc.packSize}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-black text-slate-900">
                <span>₹{prod.price.toFixed(2)}</span>
                <span className="text-[10px] font-bold text-emerald-600">{prod.discountPercent}% OFF</span>
              </div>
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  onAddToCart(prod);
                }}
                className="w-full py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-[11px] flex items-center justify-center space-x-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
          );
        })}
      </div>

      <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-between gap-3">
        <div className="text-xs font-bold text-purple-900">
          Need another brand for {activeConcern.label}?
        </div>
        <button
          type="button"
          onClick={onOpenRequest}
          className="px-3 py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold shrink-0"
        >
          Ask Stores →
        </button>
      </div>
    </div>
  );
};
