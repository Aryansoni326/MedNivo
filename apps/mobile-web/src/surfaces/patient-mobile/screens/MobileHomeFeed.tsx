import React, { useState, useEffect } from 'react';
import {
  Search,
  Mic,
  Camera,
  Store,
  MapPin,
  Plus,
  X,
  ArrowRight,
  QrCode,
  Truck,
  CheckCircle2,
  Heart,
  Radio,
  ShieldCheck,
  PhoneCall,
  Sparkles,
  RefreshCw,
  Utensils,
  Dumbbell,
  Sun,
  CloudRain,
  Pill,
  FileText,
} from 'lucide-react';
import {
  ALL_CATALOG_PRODUCTS,
  MEDICINE_AS_PRODUCTS,
  WELLNESS_PRODUCTS,
  NEARBY_PHARMACIES_DATA,
  WellnessProduct,
  NearbyPharmacyCardData,
  getLocalizedProduct,
} from '../../../data/wellnessCatalog';
import { findBestProductMatch, findMedicinesByConcern } from '../../../utils/productMatcher';
import { getDisplayProductImage } from './MobileConcernsScreen';
import {
  getAllConsumerStockedProducts,
  isSaasDbInitialSyncDone,
  partitionPharmaciesByProximity,
  toConsumerWellnessProduct,
  useMedNivoSaasDb,
} from '../../../services/mednivoSaasDb';
import { TwinSquareLoader } from '../../../shared/components/TwinSquareLoader';

interface MobileHomeFeedProps {
  langCode?: string;
  locationText?: string;
  hideTopSearchBar?: boolean;
  isDesktopSurface?: boolean;
  wishlistIds: string[];
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
  onViewProduct?: (product: WellnessProduct) => void;
  onOpenCameraScan: () => void;
  onOpenVoiceSearch: () => void;
  onOpenRequest: () => void;
  onSelectConcern: (concernId: string) => void;
  onViewAllConcerns: () => void;
  onViewAllCommonMedicines: () => void;
  onSelectPharmacy: (pharmacy: NearbyPharmacyCardData) => void;
  onNavigateNearby: () => void;
  onOpenMedicines?: () => void;
  onOpenDemand?: () => void;
  onOpenHelp?: () => void;
  onOpenMultiList?: () => void;
}

const ROTATING_PLACEHOLDERS = [
  'Search "Dolo 650"',
  'Search "Volini"',
  'Search "Allegra"',
  'Search "Shelcal 500"',
  'Search "Pan-D"',
];

const HOME_CONCERN_TILES = [
  {
    id: 'diabetes',
    label: 'Diabetes',
    imageUrl: 'https://images.unsplash.com/photo-1593491205049-7f032d28cf5c?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'heart',
    label: 'Heart',
    imageUrl: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'stomach',
    label: 'Stomach',
    imageUrl: 'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'pain',
    label: 'Pain relief',
    imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'vitamins',
    label: 'Vitamins',
    imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'skin',
    label: 'Skin',
    imageUrl: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'baby',
    label: 'Baby',
    imageUrl: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=300&q=80',
  },
  {
    id: 'ayurveda',
    label: 'Ayurveda',
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=300&q=80',
  },
];

const APP_FLOW_STEPS = [
  {
    num: '01',
    title: 'Search or Upload Prescription',
    desc: 'Type any medicine, speak in your language, or snap a photo of your prescription or strip.',
    icon: <Search className="w-5 h-5" />,
    tag: 'Search & Scan',
  },
  {
    num: '02',
    title: 'Verified Pharmacies Confirm Live Stock',
    desc: 'Nearby licensed medical stores check physical shelves and reply with exact availability and price.',
    icon: <Store className="w-5 h-5" />,
    tag: 'Real-Time Reply',
  },
  {
    num: '03',
    title: 'Lock with Smart Reserve QR',
    desc: 'Hold your confirmed medicine for 60 minutes with a single-use QR so your trip is never wasted.',
    icon: <QrCode className="w-5 h-5" />,
    tag: '60m Guaranteed Hold',
  },
  {
    num: '04',
    title: 'Counter Pickup or 45-Min Delivery',
    desc: 'Walk in for zero-wait QR counter pickup or get cold-chain express delivery to your doorstep.',
    icon: <Truck className="w-5 h-5" />,
    tag: 'Delivered Fast',
  },
];

const HEALTH_GUIDANCE_CATEGORIES = [
  { id: 'all', label: 'All Topics' },
  { id: 'heart', label: 'Heart Related' },
  { id: 'fat', label: 'Fat & Weight Loss' },
  { id: 'diet', label: 'Diet Plan' },
  { id: 'diabetes', label: 'Diabetes & Sugar' },
  { id: 'fitness', label: 'Fitness & Stamina' },
  { id: 'immunity', label: 'Immunity & Season' },
  { id: 'sleep', label: 'Sleep & Stress' },
] as const;

const HEALTH_TIPS_POOL = [
  {
    topicId: 'heart',
    category: 'Heart Related',
    badge: '❤️ Heart Care',
    title: 'Cut Hidden Sodium & Swap in Potassium Foods',
    tip: 'Include banana, spinach, oats, and roasted unsalted seeds while limiting packaged snacks to support healthy blood pressure and cholesterol.',
    actions: [
      'Limit table salt & pickles; season meals with lemon, garlic & herbs',
      'Walk 25–30 minutes briskly 5 days a week to strengthen cardiac endurance',
      'Choose walnuts, flaxseed, or mustard/olive oil over deep-fried snacks',
    ],
    bg: 'from-rose-50 to-pink-50/70',
    border: 'border-rose-200',
    tagColor: 'bg-rose-100 text-rose-800',
    icon: <Heart className="w-4 h-4 text-rose-600" />,
  },
  {
    topicId: 'heart',
    category: 'Heart Related',
    badge: '❤️ Heart Care',
    title: 'Track Resting Pulse & Evening BP Consistently',
    tip: 'Sit calmly for 5 minutes before checking blood pressure at home and pair every evening walk with deep breathing.',
    actions: [
      'Take morning/evening BP at the same time before caffeine or meals',
      'Include 1 bowl of fiber-rich dal or sprouts to manage LDL cholesterol',
      'Avoid lying down immediately after heavy dinner',
    ],
    bg: 'from-rose-50 to-pink-50/70',
    border: 'border-rose-200',
    tagColor: 'bg-rose-100 text-rose-800',
    icon: <Heart className="w-4 h-4 text-rose-600" />,
  },
  {
    topicId: 'fat',
    category: 'Fat & Weight Loss',
    badge: '🔥 Fat Loss Guide',
    title: 'Protein-First Meals & Smart Caloric Deficit',
    tip: 'Start every lunch and dinner with fiber salad + paneer/dal/eggs before rice or roti to reduce fat storage and curb sugar cravings.',
    actions: [
      'Swap sugary tea/cold drinks for jeera water, green tea, or buttermilk',
      'Aim for 8,000+ daily steps alongside 15 minutes of bodyweight resistance',
      'Finish dinner 2.5–3 hours before bedtime for overnight fat oxidation',
    ],
    bg: 'from-orange-50 to-amber-50/70',
    border: 'border-orange-200',
    tagColor: 'bg-orange-100 text-orange-800',
    icon: <Dumbbell className="w-4 h-4 text-orange-600" />,
  },
  {
    topicId: 'fat',
    category: 'Fat & Weight Loss',
    badge: '🔥 Visceral Fat Care',
    title: 'Shrink Belly Fat with Portion & Step Discipline',
    tip: 'Consistent mild calorie deficit (-300 kcal/day) plus high-protein breakfasts beats crash dieting every time.',
    actions: [
      'Eat 20–25g protein at breakfast (moong chilla, paneer, sprouts, or eggs)',
      'Replace refined maida snacks with roasted makhana or chana',
      'Drink 500 ml water 20 minutes before main meals',
    ],
    bg: 'from-orange-50 to-amber-50/70',
    border: 'border-orange-200',
    tagColor: 'bg-orange-100 text-orange-800',
    icon: <Dumbbell className="w-4 h-4 text-orange-600" />,
  },
  {
    topicId: 'diet',
    category: 'Diet Plan',
    badge: '🍽️ Balanced Diet Plan',
    title: 'Follow the 50-25-25 Indian Healthy Thali Rule',
    tip: 'Fill 50% of your plate with cooked & raw vegetables, 25% with dal/paneer/curd/protein, and 25% with millets or multigrain roti.',
    actions: [
      'Morning: Warm water + soaked almonds + protein-rich breakfast',
      'Lunch: Salad bowl first, then dal/sabzi + 1–2 multigrain rotis + curd',
      'Dinner: Light vegetable soup or khichdi with minimal oil',
    ],
    bg: 'from-amber-50 to-orange-50/70',
    border: 'border-amber-200',
    tagColor: 'bg-amber-100 text-amber-800',
    icon: <Utensils className="w-4 h-4 text-amber-600" />,
  },
  {
    topicId: 'diabetes',
    category: 'Diabetes & Sugar',
    badge: '🩸 Glycemic Balance',
    title: 'Prevent Sugar Spikes with Post-Meal Movement',
    tip: 'Pair complex carbs like jowar, bajra, or brown rice with dal, curd, and greens, and walk 15 minutes right after eating.',
    actions: [
      'Walk at an easy pace for 10–15 mins after lunch and dinner',
      'Never eat high-carb sweets on an empty stomach',
      'Include fenugreek (methi) seeds, cinnamon & leafy greens regularly',
    ],
    bg: 'from-sky-50 to-cyan-50/70',
    border: 'border-sky-200',
    tagColor: 'bg-sky-100 text-sky-800',
    icon: <Sun className="w-4 h-4 text-sky-600" />,
  },
  {
    topicId: 'fitness',
    category: 'Fitness & Stamina',
    badge: '🏋️ Fitness & Mobility',
    title: '20-Minute Brisk Walk + Desk Micro-Stretches',
    tip: 'Alternate daily brisk cardio with 10 minutes of joint mobility and core planks to boost daily energy and posture.',
    actions: [
      'Roll shoulders and stretch neck/calves for 3 mins every 2 desk hours',
      'Hydrate with 2.5–3L water + electrolytes after sweaty workouts',
      'Include 2 days/week of squats, push-ups, or resistance bands',
    ],
    bg: 'from-emerald-50 to-teal-50/70',
    border: 'border-emerald-200',
    tagColor: 'bg-emerald-100 text-emerald-800',
    icon: <Dumbbell className="w-4 h-4 text-emerald-600" />,
  },
  {
    topicId: 'immunity',
    category: 'Immunity & Season',
    badge: '🌦️ Seasonal Immunity',
    title: 'Protect Against Seasonal Cold & Throat Irritation',
    tip: 'Warm ginger-tulsi water, Vitamin C-rich amla, and timely hydration strengthen natural immunity during weather shifts.',
    actions: [
      'Have 1 raw amla or citrus fruit daily for natural Vitamin C',
      'Gargle with warm salt water at the first sign of throat scratchiness',
      'Wash hands & ventilate rooms to lower viral transmission',
    ],
    bg: 'from-purple-50 to-violet-50/70',
    border: 'border-purple-200',
    tagColor: 'bg-purple-100 text-purple-800',
    icon: <CloudRain className="w-4 h-4 text-purple-600" />,
  },
  {
    topicId: 'sleep',
    category: 'Sleep & Stress',
    badge: '🌙 Sleep & Recovery',
    title: '30-Minute Screen-Free Wind-Down Before Sleep',
    tip: 'Consistent sleep/wake timing lowers cortisol, repairs hormones, and boosts immunity and weight management.',
    actions: [
      'Switch off bright screens 30 mins before bed; try 4-7-8 breathing',
      'Avoid coffee or strong tea after 4:00 PM',
      'Keep your bedroom cool, dark, and quiet for 7–8 hours of rest',
    ],
    bg: 'from-indigo-50 to-purple-50/70',
    border: 'border-indigo-200',
    tagColor: 'bg-indigo-100 text-indigo-800',
    icon: <Sparkles className="w-4 h-4 text-indigo-600" />,
  },
];

const MEDNIVO_STANDOUT_FEATURES = [
  {
    title: 'Live availability',
    benefit: 'Solves the core problem of finding a medicine',
    icon: <Radio className="w-4 h-4 text-emerald-600" />,
  },
  {
    title: 'Prescription upload',
    benefit: 'Makes finding multiple medicines easier',
    icon: <FileText className="w-4 h-4 text-purple-600" />,
  },
  {
    title: 'Reserve medicine',
    benefit: 'Avoids wasted trips to pharmacies',
    icon: <QrCode className="w-4 h-4 text-violet-600" />,
  },
  {
    title: 'Pharmacy discovery',
    benefit: 'Helps users choose by distance and availability',
    icon: <MapPin className="w-4 h-4 text-fuchsia-600" />,
  },
  {
    title: 'Personal medicine list',
    benefit: 'Gives users a reason to return to the app',
    icon: <Pill className="w-4 h-4 text-rose-600" />,
  },
];

export const MobileHomeFeed: React.FC<MobileHomeFeedProps> = ({
  langCode = 'en',
  locationText = 'Vastrapur, Ahmedabad - 380015',
  hideTopSearchBar = false,
  isDesktopSurface = false,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  onOpenCameraScan,
  onOpenVoiceSearch,
  onOpenRequest,
  onSelectConcern,
  onViewAllConcerns,
  onViewAllCommonMedicines,
  onSelectPharmacy,
  onNavigateNearby,
  onOpenMedicines,
  onOpenDemand,
  onOpenHelp,
  onOpenMultiList,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const [searchQuery, setSearchQuery] = useState('');
  const [phIdx, setPhIdx] = useState(0);
  const [activePharmacyIdx, setActivePharmacyIdx] = useState(0);
  const [activeFlowIdx, setActiveFlowIdx] = useState(0);
  const [activeWhyIdx, setActiveWhyIdx] = useState(0);
  const [selectedHealthTopic, setSelectedHealthTopic] = useState<string>('all');
  const [healthTipIdx, setHealthTipIdx] = useState(0);

  const { nearbyPharmacies, otherPharmacies, allPharmacies } = partitionPharmaciesByProximity(
    saasDb,
    locationText,
    10
  );

  // Mobile App shows 1 pharmacy per slide; Website shows 2 pharmacies side-by-side
  const pharmacyGroupSize = isDesktopSurface ? 2 : 1;
  const pharmacyPairs = Array.from(
    { length: Math.ceil(nearbyPharmacies.length / pharmacyGroupSize) },
    (_, i) => nearbyPharmacies.slice(i * pharmacyGroupSize, i * pharmacyGroupSize + pharmacyGroupSize)
  );

  const liveCustomWellness = saasDb.customProducts
    .filter(cp => {
      const bId = cp.addedByBranchId || 'branch_01';
      const st = saasDb.branchStocks[bId]?.[cp.id];
      return st && st.quantity - st.reservedQty > 0;
    })
    .map(cp =>
      toConsumerWellnessProduct(cp, cp.addedByBranchId, cp.sellingPrice, saasDb.tenants)
    );
  // Strict Owner-Admin stocked products only across registered pharmacies
  const combinedCatalogProducts = getAllConsumerStockedProducts(saasDb, locationText);

  // Rotating placeholder
  useEffect(() => {
    const t = setInterval(() => setPhIdx(p => (p + 1) % ROTATING_PLACEHOLDERS.length), 2400);
    return () => clearInterval(t);
  }, []);

  // Pharmacy Near You: auto-move 2-card pharmacy groups every 3 seconds
  useEffect(() => {
    if (pharmacyPairs.length === 0) {
      setActivePharmacyIdx(0);
      return;
    }
    const pTimer = setInterval(() => {
      setActivePharmacyIdx(prev => (prev + 1) % pharmacyPairs.length);
    }, 3000);
    return () => clearInterval(pTimer);
  }, [pharmacyPairs.length]);

  // Why MedNivo animated spotlight every 2.6 seconds
  useEffect(() => {
    const wTimer = setInterval(() => {
      setActiveWhyIdx(prev => (prev + 1) % MEDNIVO_STANDOUT_FEATURES.length);
    }, 2600);
    return () => clearInterval(wTimer);
  }, []);

  // How MedNivo Works animated step guide every 3 seconds
  useEffect(() => {
    const fTimer = setInterval(() => {
      setActiveFlowIdx(prev => (prev + 1) % APP_FLOW_STEPS.length);
    }, 3000);
    return () => clearInterval(fTimer);
  }, []);

  // Rotate health tip periodically within the currently chosen guidance topic
  useEffect(() => {
    const tipTimer = setInterval(() => {
      setHealthTipIdx(prev => prev + 1);
    }, 8000);
    return () => clearInterval(tipTimer);
  }, []);

  const searchMatches = searchQuery.trim()
    ? (() => {
        const terms = searchQuery
          .split(/[,;\n]+/)
          .map(s => s.trim().toLowerCase())
          .filter(Boolean);
        const seenIds = new Set<string>();
        const collected: WellnessProduct[] = [];
        for (const q of terms) {
          const direct = combinedCatalogProducts.filter(p => {
            const loc = getLocalizedProduct(p, langCode);
            return (
              p.name.toLowerCase().includes(q) ||
              loc.name.toLowerCase().includes(q) ||
              p.brand.toLowerCase().includes(q) ||
              p.categoryName.toLowerCase().includes(q)
            );
          });
          for (const item of direct) {
            if (!seenIds.has(item.id)) {
              seenIds.add(item.id);
              collected.push(item);
              if (collected.length >= 10) return collected;
            }
          }
          if (direct.length === 0) {
            const concernHit = findMedicinesByConcern(q);
            if (concernHit && concernHit.products.length > 0) {
              for (const item of concernHit.products) {
                if (!seenIds.has(item.id)) {
                  seenIds.add(item.id);
                  collected.push(item);
                  if (collected.length >= 10) return collected;
                }
              }
            }
            const backendHit = findBestProductMatch(q);
            if (backendHit.medicine) {
              const mapped = ALL_CATALOG_PRODUCTS.find(p => p.id === backendHit.medicine?.id);
              if (mapped && !seenIds.has(mapped.id)) {
                seenIds.add(mapped.id);
                collected.push(mapped);
              }
            }
          }
        }
        return collected;
      })()
    : [];

  const stockedIds = new Set(combinedCatalogProducts.map(p => p.id));
  const commonMedicines = (() => {
    const liveMeds = combinedCatalogProducts.filter(
      p => p.categoryId === 'medicine' || MEDICINE_AS_PRODUCTS.some(m => m.id === p.id)
    );
    return liveMeds.slice(0, 8);
  })();
  const liveWellnessStrip = (() => {
    const wItems = combinedCatalogProducts.filter(
      p => p.categoryId !== 'medicine' || WELLNESS_PRODUCTS.some(w => w.id === p.id)
    );
    return (wItems.length > 0 ? wItems : WELLNESS_PRODUCTS.filter(w => stockedIds.has(w.id))).slice(0, 6);
  })();
  const flowStep = APP_FLOW_STEPS[activeFlowIdx];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-[#FAF8FF] text-slate-900 pb-6 space-y-5">
      {/* 1. Search Bar (hidden on Desktop Web where navbar already has Search Bar) + Live Store Strip */}
      <section className="px-4 pt-3.5 space-y-3">
        {!hideTopSearchBar && (
          <>
            <div className="relative flex items-center bg-white border border-purple-200 focus-within:border-purple-500 rounded-2xl shadow-2xs transition px-3.5">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={ROTATING_PLACEHOLDERS[phIdx]}
                className="w-full py-3 px-2.5 bg-transparent text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="p-1 text-slate-400 hover:text-purple-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="flex items-center space-x-1 shrink-0 pl-1 border-l border-purple-100">
                <button
                  type="button"
                  onClick={onOpenVoiceSearch}
                  aria-label="Voice Search in any language"
                  title="Voice Search (Any Language)"
                  className="p-1.5 rounded-xl text-purple-600 hover:bg-purple-50 transition cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenCameraScan}
                  aria-label="Upload prescription or scan photo"
                  title="Upload prescription or scan photo"
                  className="p-1.5 rounded-xl text-purple-600 hover:bg-purple-50 transition cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Live Search Results Dropdown */}
            {searchQuery.trim() && (
              <div className="p-3 rounded-2xl bg-white border border-purple-200 shadow-lg space-y-2">
                {searchMatches.length === 0 ? (
                  <div className="text-center py-3 space-y-2">
                    <p className="text-xs text-slate-500">
                      No direct catalog match for &ldquo;{searchQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={onOpenRequest}
                      className="text-xs font-extrabold text-purple-600 underline"
                    >
                      Request &ldquo;{searchQuery}&rdquo; from nearby stores →
                    </button>
                  </div>
                ) : (
                  <>
                    {searchMatches.length > 1 && (
                      <div className="flex items-center justify-between pb-1 border-b border-purple-50">
                        <span className="text-[10px] font-extrabold text-purple-700 uppercase">
                          {searchMatches.length} matched items
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            searchMatches.forEach(p => onAddToCart(p));
                            setSearchQuery('');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[10px] font-extrabold cursor-pointer"
                        >
                          + Add All ({searchMatches.length})
                        </button>
                      </div>
                    )}
                    {searchMatches.map((prod, idx) => {
                    const loc = getLocalizedProduct(prod, langCode);
                    return (
                    <div
                      key={prod.id}
                      onClick={() => (onViewProduct ? onViewProduct(prod) : onBuyNow(prod))}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-[#FAF8FF] cursor-pointer"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <img
                          src={getDisplayProductImage(prod, idx)}
                          alt={loc.name}
                          className="w-9 h-9 rounded-lg object-cover border border-purple-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <div
                            data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                            className="text-xs font-bold text-slate-900 truncate"
                          >
                            {loc.name}
                          </div>
                          <div
                            data-no-translate={loc.isNativeLocalized ? 'true' : undefined}
                            className="text-[10px] text-slate-500"
                          >
                            {loc.packSize} • ₹{prod.price}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onAddToCart(prod);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[10px] font-extrabold shrink-0"
                      >
                        + Add
                      </button>
                    </div>
                    );
                  })}
                  </>
                )}
              </div>
            )}
          </>
        )}

        {/* Live Online Stores Strip */}
        <button
          type="button"
          onClick={onNavigateNearby}
          className="w-full px-4 py-2.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 flex items-center justify-between text-xs font-extrabold text-emerald-700 hover:bg-emerald-100/70 transition cursor-pointer"
        >
          <span className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              {nearbyPharmacies.length > 0
                ? `${nearbyPharmacies.length} stores online near you`
                : allPharmacies.length === 0
                  ? 'No registered pharmacy found'
                  : `No nearby pharmacy available - Explore ${otherPharmacies.length} registered pharmacies`}
            </span>
          </span>
          <span className="text-emerald-700">See →</span>
        </button>
      </section>

      {/* 2. Browse by health concern (8 Tiles + See All -> All Medical Concerns) */}
      <section className="px-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900">
            Browse by health concern
          </h2>
          <button
            type="button"
            onClick={onViewAllConcerns}
            className="text-xs font-extrabold text-purple-600 cursor-pointer"
          >
            See All
          </button>
        </div>

        {/* Card of 5 is strictly for Website; Mobile App keeps original 4x2 grid */}
        <div
          className={
            isDesktopSurface
              ? 'flex overflow-x-auto no-scrollbar gap-4'
              : 'grid grid-cols-4 gap-2.5'
          }
        >
          {HOME_CONCERN_TILES.map(tile => (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectConcern(tile.id)}
              className={
                isDesktopSurface
                  ? 'w-[calc((100%-4rem)/5)] shrink-0 flex flex-col items-center space-y-2 group cursor-pointer'
                  : 'flex flex-col items-center space-y-1.5 group cursor-pointer'
              }
            >
              <div
                className={`w-full aspect-square ${
                  isDesktopSurface ? 'rounded-3xl' : 'rounded-2xl'
                } overflow-hidden bg-white border border-purple-100 shadow-2xs group-hover:border-purple-400 group-hover:shadow-md transition`}
              >
                <img
                  src={tile.imageUrl}
                  alt={tile.label}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <span
                className={`${
                  isDesktopSurface ? 'text-xs' : 'text-[11px]'
                } font-bold text-slate-800 text-center leading-tight`}
              >
                {tile.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Common medicines with Real Images + See All */}
      <section className="space-y-3">
        <div className="px-4 flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900">Common medicines</h2>
          <button
            type="button"
            onClick={onViewAllCommonMedicines}
            className="text-xs font-extrabold text-purple-600 cursor-pointer"
          >
            See All
          </button>
        </div>

        <div className={`flex overflow-x-auto no-scrollbar ${isDesktopSurface ? 'gap-4' : 'gap-3'} px-4 pb-1`}>
          {commonMedicines.map((prod, idx) => {
            const loc = getLocalizedProduct(prod, langCode);
            return (
            <div
              key={prod.id}
              onClick={() => (onViewProduct ? onViewProduct(prod) : onBuyNow(prod))}
              className={`${
                isDesktopSurface
                  ? 'w-[calc((100%-4rem)/5)] rounded-3xl p-3.5 space-y-2.5'
                  : 'w-[155px] rounded-2xl p-2.5 space-y-2'
              } shrink-0 bg-white border border-purple-100 hover:border-purple-300 hover:shadow-md shadow-2xs flex flex-col justify-between cursor-pointer transition`}
            >
              <div className="space-y-2">
                <div
                  className={`relative ${
                    isDesktopSurface ? 'aspect-square rounded-2xl' : 'h-24 rounded-xl'
                  } bg-[#FAF8FF] overflow-hidden border border-purple-50`}
                >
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
                    className="text-[10px] text-slate-400 mt-0.5"
                  >
                    {loc.packSize}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-black text-slate-900">
                  ₹{prod.price.toFixed(2)}
                </div>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onAddToCart(prod);
                  }}
                  className="w-full py-1.5 rounded-xl bg-white border border-purple-300 hover:bg-purple-600 hover:text-white text-purple-700 font-extrabold text-[11px] flex items-center justify-center space-x-1 transition"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add</span>
                </button>
              </div>
            </div>
            );
          })}
        </div>
      </section>

      {/* 4. Pharmacy Near You (Live Distance + Explore Other Pharmacies Fallback) */}
      <section className="px-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
              NEARBY MEDICAL STORES ({nearbyPharmacies.length})
            </span>
            <h3 className="text-base font-black text-slate-900">
              Pharmacy Near You
            </h3>
          </div>
          <button
            type="button"
            onClick={onNavigateNearby}
            className="text-xs font-extrabold text-purple-600 cursor-pointer"
          >
            View Map
          </button>
        </div>

        {nearbyPharmacies.length > 0 ? (
          <>
            {/* Right-to-Left Sliding 2-Card Pharmacy Window */}
            <div className="overflow-hidden rounded-3xl">
              <div
                className="flex transition-transform duration-700 ease-in-out"
                style={{
                  transform: `translateX(-${(activePharmacyIdx % Math.max(1, pharmacyPairs.length)) * 100}%)`,
                }}
              >
                {pharmacyPairs.map((pair, pairIdx) => (
                  <div
                    key={pairIdx}
                    className={`w-full shrink-0 grid ${
                      isDesktopSurface ? 'grid-cols-1 md:grid-cols-2 gap-3.5' : 'grid-cols-1 gap-3'
                    }`}
                  >
                    {pair.map(ph => {
                      const km = ph.distanceMeters / 1000;
                      const deliveryMins = Math.max(10, Math.round(8 + km * 8));
                      const pickupMins = Math.max(5, Math.round(4 + km * 5));
                      return (
                        <button
                          key={ph.id}
                          type="button"
                          onClick={() => onSelectPharmacy(ph)}
                          className="w-full text-left p-4 rounded-3xl bg-white border border-purple-200 hover:border-purple-500 hover:shadow-md shadow-sm space-y-3 transition cursor-pointer flex flex-col justify-between"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center space-x-2.5 min-w-0">
                                <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                                  <Store className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                  <h4 className="text-sm font-black text-purple-700 truncate">
                                    {ph.name}
                                  </h4>
                                  <p className="text-[11px] font-semibold text-slate-500 truncate">
                                    {ph.branchName}
                                  </p>
                                </div>
                              </div>

                              <span className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-100 text-xs font-extrabold text-amber-500 shrink-0">
                                ★ <span className="text-slate-900">{ph.googleRating}</span>
                              </span>
                            </div>

                            <div className="flex items-start space-x-1.5 text-xs text-slate-600">
                              <MapPin className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                              <span className="line-clamp-1">
                                {ph.address || `${ph.branchName}, Ahmedabad`}
                              </span>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-purple-100 flex items-center justify-between text-xs font-bold gap-2">
                            {ph.isAcceptingOrders === false ? (
                              <span className="px-2.5 py-1 rounded-full bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-black truncate">
                                Currently Not Accepting Orders
                              </span>
                            ) : (
                              <span className="text-emerald-600 font-extrabold truncate">
                                {ph.distanceDisplay} • {deliveryMins}m delivery / {pickupMins}m pickup
                              </span>
                            )}
                            <span className="text-purple-600 flex items-center space-x-1 shrink-0">
                              <span>Browse Store</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Indicator Dots */}
            <div className="flex justify-center space-x-1.5">
              {pharmacyPairs.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePharmacyIdx(idx % Math.max(1, pharmacyPairs.length))}
                  aria-label={`View pharmacy group ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activePharmacyIdx % Math.max(1, pharmacyPairs.length)
                      ? 'w-5 bg-purple-600'
                      : 'w-1.5 bg-purple-200'
                  }`}
                />
              ))}
            </div>
          </>
        ) : !isSaasDbInitialSyncDone() ? (
          <div className="p-6 rounded-3xl bg-white border border-purple-100 flex items-center justify-center shadow-2xs">
            <TwinSquareLoader size="md" label="Loading nearby verified pharmacies..." />
          </div>
        ) : allPharmacies.length === 0 ? (
          <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 space-y-2">
            <div className="text-sm font-black text-amber-900">
              No registered pharmacy found
            </div>
            <p className="text-xs font-semibold text-amber-800">
              No registered pharmacy is currently available in the MedNivo database.
            </p>
          </div>
        ) : (
          <div className="p-4 rounded-3xl bg-amber-50 border border-amber-200 space-y-2">
            <div className="text-sm font-black text-amber-900">
              No nearby pharmacy found
            </div>
            <p className="text-xs font-semibold text-amber-800">
              No nearby pharmacy is available near {locationText}. Other registered pharmacies with MedNivo are shown below:
            </p>
          </div>
        )}

        {/* Explore Other Registered Pharmacies (shown automatically when additional pharmacies exist beyond nearby radius) */}
        {otherPharmacies.length > 0 && (
          <div className="pt-2 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-purple-700">
                Other Registered Pharmacies on MedNivo ({otherPharmacies.length})
              </h4>
              <span className="text-[10px] font-bold text-slate-500">
                Beyond nearby radius
              </span>
            </div>
            <div className={`grid ${isDesktopSurface ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'} gap-3`}>
              {otherPharmacies.map(ph => (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => onSelectPharmacy(ph)}
                  className="w-full text-left p-3.5 rounded-2xl bg-white border border-purple-200 hover:border-purple-500 flex items-center justify-between gap-2.5 cursor-pointer transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="text-xs font-black text-purple-700 truncate">{ph.name}</div>
                      {ph.isAcceptingOrders === false && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-black shrink-0">
                          Currently Not Accepting Orders
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {ph.branchName} • {ph.distanceDisplay} away
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-purple-600 shrink-0 flex items-center space-x-1">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Newly Added Live Products from Registered Pharmacies (Mobile App + Website) */}
      {liveCustomWellness.length > 0 && (
        <section className="px-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600">
                LIVE PHARMACY CATALOG SYNC
              </span>
              <h3 className="text-base font-black text-slate-900">
                Newly Added by Partner Pharmacies ({liveCustomWellness.length})
              </h3>
            </div>
          </div>
          <div className="flex space-x-3 overflow-x-auto pb-1 no-scrollbar">
            {liveCustomWellness.map(prod => (
              <div
                key={prod.id}
                onClick={() => (onViewProduct ? onViewProduct(prod) : onAddToCart(prod))}
                className="w-48 shrink-0 p-3 rounded-2xl bg-white border border-purple-200 hover:border-purple-500 cursor-pointer space-y-1.5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black">
                    NEW IN STORE
                  </span>
                  <span className="text-xs font-black text-purple-700">₹{prod.price}</span>
                </div>
                <div className="text-xs font-black text-slate-900 truncate">{prod.name}</div>
                <div className="text-[10px] text-slate-500 truncate">{prod.providerPharmacyName}</div>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onAddToCart(prod);
                  }}
                  className="w-full py-1.5 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold cursor-pointer"
                >
                  + Add to Cart
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. Animated "How MedNivo Works" (From Search to Delivery) */}
      <section className="px-4">
        <div className="p-5 rounded-3xl bg-white border border-purple-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
                HOW MEDNIVO WORKS
              </span>
              <h3 className="text-base font-black text-slate-900">
                From Medicine Search to Delivery
              </h3>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 text-[10px] font-mono font-black">
              {flowStep.num} / 0{APP_FLOW_STEPS.length}
            </span>
          </div>

          {/* Animated Step Progress Line */}
          <div className="grid grid-cols-4 gap-1.5">
            {APP_FLOW_STEPS.map((st, idx) => (
              <button
                key={st.num}
                type="button"
                onClick={() => setActiveFlowIdx(idx)}
                className="space-y-1 text-left cursor-pointer"
              >
                <div className="h-1.5 rounded-full bg-purple-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      idx <= activeFlowIdx ? 'w-full bg-purple-600' : 'w-0 bg-purple-600'
                    }`}
                  />
                </div>
                <span
                  className={`block text-[9px] font-extrabold truncate ${
                    idx === activeFlowIdx ? 'text-purple-700' : 'text-slate-400'
                  }`}
                >
                  {st.num}. {st.tag}
                </span>
              </button>
            ))}
          </div>

          {/* Animated Active Step Content */}
          <div
            key={flowStep.num}
            className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 via-[#FAF8FF] to-white border border-purple-200 flex items-start space-x-3.5 transition-all duration-500"
          >
            <div className="w-11 h-11 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/25">
              {flowStep.icon}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center space-x-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="text-xs font-black text-slate-900">{flowStep.title}</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{flowStep.desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Daily Wellness & Personal Care Strip */}
      <section className="space-y-3">
        <div className="px-4 flex items-center justify-between">
          <h2 className="text-base font-black text-slate-900">Daily Wellness &amp; Personal Care</h2>
          <button
            type="button"
            onClick={onViewAllCommonMedicines}
            className="text-xs font-extrabold text-purple-600 cursor-pointer"
          >
            See All
          </button>
        </div>

        <div className={`flex overflow-x-auto no-scrollbar ${isDesktopSurface ? 'gap-4' : 'gap-3'} px-4 pb-1`}>
          {liveWellnessStrip.map((prod, idx) => {
            const loc = getLocalizedProduct(prod, langCode);
            return (
            <div
              key={prod.id}
              onClick={() => (onViewProduct ? onViewProduct(prod) : onBuyNow(prod))}
              className={`${
                isDesktopSurface
                  ? 'w-[calc((100%-4rem)/5)] rounded-3xl p-3.5 space-y-2.5'
                  : 'w-[155px] rounded-2xl p-2.5 space-y-2'
              } shrink-0 bg-white border border-purple-100 hover:border-purple-300 hover:shadow-md shadow-2xs flex flex-col justify-between cursor-pointer transition`}
            >
              <div className="space-y-2">
                <div
                  className={`relative ${
                    isDesktopSurface ? 'aspect-square rounded-2xl' : 'h-24 rounded-xl'
                  } bg-[#FAF8FF] overflow-hidden border border-purple-50`}
                >
                  <img
                    src={getDisplayProductImage(prod, idx)}
                    alt={loc.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[9px] font-black text-emerald-700">
                    {prod.discountPercent}% OFF
                  </span>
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
                    className="text-[10px] text-slate-400 mt-0.5"
                  >
                    {loc.packSize}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center space-x-1.5 text-xs font-black text-slate-900">
                  <span>₹{prod.price}</span>
                  <span className="text-[10px] text-slate-400 line-through font-semibold">
                    ₹{prod.mrp}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onAddToCart(prod);
                  }}
                  className="w-full py-1.5 rounded-xl bg-white border border-purple-300 hover:bg-purple-600 hover:text-white text-purple-700 font-extrabold text-[11px] flex items-center justify-center space-x-1 transition"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add</span>
                </button>
              </div>
            </div>
            );
          })}
        </div>
      </section>

      {/* Daily Health Tips to Stay Healthy (Topic-Selectable: Heart, Fat Loss, Diet Plan, Diabetes, Fitness, Immunity, Sleep) */}
      {(() => {
        const filteredTips =
          selectedHealthTopic === 'all'
            ? HEALTH_TIPS_POOL
            : HEALTH_TIPS_POOL.filter(t => t.topicId === selectedHealthTopic);
        const safePool = filteredTips.length > 0 ? filteredTips : HEALTH_TIPS_POOL;
        const activeTip = safePool[healthTipIdx % safePool.length];
        return (
          <section className="px-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
                  STAY HEALTHY EVERY DAY
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  Personalized Guidance By Health Goal
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHealthTipIdx(prev => (prev + 1) % safePool.length)}
                aria-label="Next health guidance tip"
                className="px-3 py-1.5 rounded-full bg-purple-50 border border-purple-200 text-[11px] font-extrabold text-purple-700 flex items-center space-x-1 hover:bg-purple-100 transition cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Next Tip</span>
              </button>
            </div>

            {/* Selectable Health Goal / Topic Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar md:flex-wrap pb-0.5">
              {HEALTH_GUIDANCE_CATEGORIES.map(cat => {
                const isSelected = selectedHealthTopic === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedHealthTopic(cat.id);
                      setHealthTipIdx(0);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-extrabold border shrink-0 transition cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-500/20'
                        : 'bg-white text-slate-700 border-purple-200 hover:border-purple-400 hover:text-purple-700'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div
              className={`p-4 sm:p-5 rounded-3xl bg-gradient-to-br ${activeTip.bg} border ${activeTip.border} shadow-2xs space-y-3 transition-all`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-extrabold ${activeTip.tagColor}`}>
                  {activeTip.badge}
                </span>
                <span className="text-[11px] font-bold text-slate-600">
                  {activeTip.category} ({(healthTipIdx % safePool.length) + 1}/{safePool.length})
                </span>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-white border border-purple-100 flex items-center justify-center shrink-0 shadow-2xs">
                  {activeTip.icon}
                </div>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <h4 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                    {activeTip.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {activeTip.tip}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                {activeTip.actions.map((step, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-2xl bg-white/85 border border-white flex items-start space-x-2 text-[11px] sm:text-xs font-semibold text-slate-800 shadow-2xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="leading-snug">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* What Will Make MedNivo Stand Out the Most? (Animated Showcase) */}
      <section className="px-4 pb-2 space-y-3">
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-purple-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
                WHY MEDNIVO
              </span>
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                What will make MedNivo stand out the most?
              </h3>
            </div>
            <div className={isDesktopSurface ? 'flex items-center space-x-1.5' : 'hidden'}>
              {MEDNIVO_STANDOUT_FEATURES.map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setActiveWhyIdx(idx)}
                  aria-label={item.title}
                  className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${
                    idx === activeWhyIdx ? 'w-6 bg-purple-600' : 'w-1.5 bg-purple-200'
                  }`}
                />
              ))}
            </div>
          </div>

          <div
            className={`grid ${
              isDesktopSurface ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5' : 'grid-cols-1'
            } gap-3`}
          >
            {MEDNIVO_STANDOUT_FEATURES.map((item, idx) => {
              const isHighlighted = idx === activeWhyIdx;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setActiveWhyIdx(idx)}
                  className={`text-left p-3.5 rounded-2xl border transition-all duration-500 flex flex-col justify-between space-y-2.5 cursor-pointer relative overflow-hidden ${
                    isHighlighted
                      ? 'bg-gradient-to-br from-purple-50 via-white to-violet-50 border-purple-400 shadow-lg shadow-purple-500/15 -translate-y-1'
                      : 'bg-[#FAF8FF] border-purple-100 hover:border-purple-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-500 ${
                        isHighlighted
                          ? 'bg-white border-purple-300 scale-110 shadow-sm'
                          : 'bg-white border-purple-100'
                      }`}
                    >
                      {item.icon}
                    </div>
                    {isHighlighted && (
                      <span className="w-2 h-2 rounded-full bg-purple-600 animate-ping" />
                    )}
                  </div>

                  <div>
                    <div
                      className={`text-xs font-black transition-colors ${
                        isHighlighted ? 'text-purple-800' : 'text-slate-900'
                      }`}
                    >
                      {item.title}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                      {item.benefit}
                    </p>
                  </div>

                  <div className="h-1 w-full rounded-full bg-purple-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isHighlighted ? 'w-full bg-purple-600' : 'w-0 bg-purple-400'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Trust & 24x7 Care Help Desk Strip (Bottom) */}
      <section className="px-4">
        <div className="p-4 rounded-3xl bg-purple-50/70 border border-purple-100 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
            <span className="flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0" />
              <span>100% Genuine Brands &amp; Zero Silent Substitution</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenHelp}
            className="w-full py-2.5 px-3 rounded-2xl bg-white border border-purple-200 text-xs font-extrabold text-purple-700 flex items-center justify-center space-x-2 hover:bg-purple-50 transition cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Need Urgent Assistance? Care &amp; 108/104 Desk</span>
          </button>
        </div>
      </section>

      {/* Brand Footer Tagline */}
      <footer className="px-4 pt-3 pb-6 text-center">
        <p className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight bg-gradient-to-r from-purple-700 via-violet-600 to-purple-500 bg-clip-text text-transparent">
          Empowering Healthcare For Every Indian
        </p>
      </footer>
    </div>
  );
};
