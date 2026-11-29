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

interface MobileHomeFeedProps {
  langCode?: string;
  wishlistIds: string[];
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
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

const HEALTH_TIPS_POOL = [
  {
    category: 'Meal & Nutrition',
    badge: '🍽️ Meal Tip',
    title: 'Balance Your Plate with Fiber & Protein',
    tip: 'Pair complex carbs like millets or brown rice with dal, curd, and seasonal greens to stabilize post-meal blood sugar.',
    bg: 'from-amber-50 to-orange-50/70',
    border: 'border-amber-200',
    tagColor: 'bg-amber-100 text-amber-800',
    icon: <Utensils className="w-4 h-4 text-amber-600" />,
  },
  {
    category: 'Fitness & Mobility',
    badge: '🏋️ Fitness Tip',
    title: '20-Minute Brisk Walk After Dinner',
    tip: 'A gentle 15–20 minute post-meal walk improves digestion, eases bloating, and supports healthy blood pressure.',
    bg: 'from-emerald-50 to-teal-50/70',
    border: 'border-emerald-200',
    tagColor: 'bg-emerald-100 text-emerald-800',
    icon: <Dumbbell className="w-4 h-4 text-emerald-600" />,
  },
  {
    category: 'Weather & Hydration',
    badge: '☀️ Weather Tip',
    title: 'Electrolytes in Warm Afternoon Weather',
    tip: 'Drink 2.5–3L water daily and replenish electrolytes or coconut water if stepping out in afternoon heat.',
    bg: 'from-sky-50 to-cyan-50/70',
    border: 'border-sky-200',
    tagColor: 'bg-sky-100 text-sky-800',
    icon: <Sun className="w-4 h-4 text-sky-600" />,
  },
  {
    category: 'Season & Immunity',
    badge: '🌦️ Seasonal Tip',
    title: 'Protect Against Seasonal Cold & Throat Irritation',
    tip: 'Warm ginger-tulsi water, Vitamin C-rich amla, and timely hydration strengthen natural immunity during weather shifts.',
    bg: 'from-purple-50 to-violet-50/70',
    border: 'border-purple-200',
    tagColor: 'bg-purple-100 text-purple-800',
    icon: <CloudRain className="w-4 h-4 text-purple-600" />,
  },
  {
    category: 'Meal & Heart Care',
    badge: '🥗 Heart Meal Tip',
    title: 'Cut Hidden Sodium & Swap in Potassium Foods',
    tip: 'Include banana, spinach, and roasted unsalted seeds while limiting packaged snacks to support healthy BP levels.',
    bg: 'from-rose-50 to-pink-50/70',
    border: 'border-rose-200',
    tagColor: 'bg-rose-100 text-rose-800',
    icon: <Heart className="w-4 h-4 text-rose-600" />,
  },
  {
    category: 'Fitness & Posture',
    badge: '🧘 Micro-Break Tip',
    title: '5-Minute Stretch Every 2 Hours',
    tip: 'Roll shoulders back, stretch calves, and hydrate regularly to avoid neck stiffness and fatigue during desk hours.',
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
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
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
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [phIdx, setPhIdx] = useState(0);
  const [activePharmacyIdx, setActivePharmacyIdx] = useState(0);
  const [activeFlowIdx, setActiveFlowIdx] = useState(0);
  const [healthTipIdx, setHealthTipIdx] = useState(() =>
    Math.floor(Math.random() * HEALTH_TIPS_POOL.length)
  );

  // Rotating placeholder
  useEffect(() => {
    const t = setInterval(() => setPhIdx(p => (p + 1) % ROTATING_PLACEHOLDERS.length), 2400);
    return () => clearInterval(t);
  }, []);

  // Your Neighbourhood: auto-move pharmacy cards from right to left every 3 seconds
  useEffect(() => {
    const pTimer = setInterval(() => {
      setActivePharmacyIdx(prev => (prev + 1) % NEARBY_PHARMACIES_DATA.length);
    }, 3000);
    return () => clearInterval(pTimer);
  }, []);

  // How MedNivo Works animated step guide every 3 seconds
  useEffect(() => {
    const fTimer = setInterval(() => {
      setActiveFlowIdx(prev => (prev + 1) % APP_FLOW_STEPS.length);
    }, 3000);
    return () => clearInterval(fTimer);
  }, []);

  // Rotate random health tip periodically so fresh meal/fitness/weather/season advice appears
  useEffect(() => {
    const tipTimer = setInterval(() => {
      setHealthTipIdx(prev => {
        const next = Math.floor(Math.random() * HEALTH_TIPS_POOL.length);
        return next === prev ? (prev + 1) % HEALTH_TIPS_POOL.length : next;
      });
    }, 8000);
    return () => clearInterval(tipTimer);
  }, []);

  const searchMatches = searchQuery.trim()
    ? (() => {
        const direct = ALL_CATALOG_PRODUCTS.filter(p => {
          const loc = getLocalizedProduct(p, langCode);
          const q = searchQuery.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            loc.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.categoryName.toLowerCase().includes(q)
          );
        });
        if (direct.length > 0) return direct.slice(0, 6);
        // Concern or cross-language backend lookup ("I have fever", "તાવ", "बुखार")
        const concernHit = findMedicinesByConcern(searchQuery);
        if (concernHit && concernHit.products.length > 0) {
          return concernHit.products.slice(0, 6);
        }
        const backendHit = findBestProductMatch(searchQuery);
        if (backendHit.medicine) {
          const mapped = ALL_CATALOG_PRODUCTS.find(p => p.id === backendHit.medicine?.id);
          if (mapped) return [mapped];
        }
        return [];
      })()
    : [];

  const commonMedicines = MEDICINE_AS_PRODUCTS.slice(0, 8);
  const flowStep = APP_FLOW_STEPS[activeFlowIdx];

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 pb-6 space-y-5">
      {/* 1. Search Bar (with Mic + Camera icon beside it) + Live Store Strip */}
      <section className="px-4 pt-3.5 space-y-3">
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
              searchMatches.map((prod, idx) => {
                const loc = getLocalizedProduct(prod, langCode);
                return (
                <div
                  key={prod.id}
                  onClick={() => onBuyNow(prod)}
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
              })
            )}
          </div>
        )}

        {/* Live Online Stores Strip */}
        <button
          type="button"
          onClick={onNavigateNearby}
          className="w-full px-4 py-2.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 flex items-center justify-between text-xs font-extrabold text-emerald-700 hover:bg-emerald-100/70 transition cursor-pointer"
        >
          <span className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{NEARBY_PHARMACIES_DATA.length} stores online near you</span>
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

        <div className="grid grid-cols-4 gap-2.5">
          {HOME_CONCERN_TILES.map(tile => (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectConcern(tile.id)}
              className="flex flex-col items-center space-y-1.5 group cursor-pointer"
            >
              <div className="w-full aspect-square rounded-2xl overflow-hidden bg-white border border-purple-100 shadow-2xs group-hover:border-purple-400 transition">
                <img
                  src={tile.imageUrl}
                  alt={tile.label}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <span className="text-[11px] font-bold text-slate-800 text-center leading-tight">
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

        <div className="flex overflow-x-auto no-scrollbar gap-3 px-4 pb-1">
          {commonMedicines.map((prod, idx) => {
            const loc = getLocalizedProduct(prod, langCode);
            return (
            <div
              key={prod.id}
              onClick={() => onBuyNow(prod)}
              className="w-[155px] shrink-0 rounded-2xl bg-white border border-purple-100 p-2.5 shadow-2xs flex flex-col justify-between space-y-2 cursor-pointer"
            >
              <div className="space-y-2">
                <div className="relative h-24 rounded-xl bg-[#FAF8FF] overflow-hidden border border-purple-50">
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

      {/* 4. Your Neighbourhood: Pharmacies Moving Right-to-Left Every 3s (Click -> Store Page) */}
      <section className="px-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
              YOUR NEIGHBOURHOOD
            </span>
            <h3 className="text-base font-black text-slate-900">
              Nearest Medical Stores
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

        {/* Right-to-Left Sliding Pharmacy Window */}
        <div className="overflow-hidden rounded-3xl">
          <div
            className="flex transition-transform duration-700 ease-in-out"
            style={{ transform: `translateX(-${activePharmacyIdx * 100}%)` }}
          >
            {NEARBY_PHARMACIES_DATA.map(ph => (
              <div key={ph.id} className="w-full shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectPharmacy(ph)}
                  className="w-full text-left p-4 rounded-3xl bg-white border border-purple-200 hover:border-purple-500 shadow-sm space-y-3 transition cursor-pointer"
                >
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
                    <span className="line-clamp-1">{ph.address}</span>
                  </div>

                  <div className="pt-2.5 border-t border-purple-100 flex items-center justify-between text-xs font-bold">
                    <span className="text-emerald-600 font-extrabold">
                      {ph.distanceDisplay} from your location
                    </span>
                    <span className="text-purple-600 flex items-center space-x-1">
                      <span>Browse Store</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Indicator Dots */}
        <div className="flex justify-center space-x-1.5">
          {NEARBY_PHARMACIES_DATA.map((ph, idx) => (
            <button
              key={ph.id}
              type="button"
              onClick={() => setActivePharmacyIdx(idx)}
              aria-label={`View ${ph.name}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === activePharmacyIdx ? 'w-5 bg-purple-600' : 'w-1.5 bg-purple-200'
              }`}
            />
          ))}
        </div>
      </section>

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

        <div className="flex overflow-x-auto no-scrollbar gap-3 px-4 pb-1">
          {WELLNESS_PRODUCTS.slice(0, 6).map((prod, idx) => {
            const loc = getLocalizedProduct(prod, langCode);
            return (
            <div
              key={prod.id}
              onClick={() => onBuyNow(prod)}
              className="w-[155px] shrink-0 rounded-2xl bg-white border border-purple-100 p-2.5 shadow-2xs flex flex-col justify-between space-y-2 cursor-pointer"
            >
              <div className="space-y-2">
                <div className="relative h-24 rounded-xl bg-[#FAF8FF] overflow-hidden border border-purple-50">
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

      {/* Daily Health Tips to Stay Healthy (Meal, Fitness, Weather & Season - Randomized) */}
      {(() => {
        const activeTip = HEALTH_TIPS_POOL[healthTipIdx % HEALTH_TIPS_POOL.length];
        return (
          <section className="px-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
                  STAY HEALTHY EVERY DAY
                </span>
                <h3 className="text-base font-black text-slate-900">
                  Health Tips (Meal, Fitness &amp; Season)
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setHealthTipIdx(prev => {
                    const next = Math.floor(Math.random() * HEALTH_TIPS_POOL.length);
                    return next === prev ? (prev + 1) % HEALTH_TIPS_POOL.length : next;
                  })
                }
                aria-label="Shuffle health tip"
                className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-[10px] font-extrabold text-purple-700 flex items-center space-x-1 hover:bg-purple-100 transition cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Next Tip</span>
              </button>
            </div>

            <div
              className={`p-4 rounded-3xl bg-gradient-to-br ${activeTip.bg} border ${activeTip.border} shadow-2xs space-y-2.5 transition-all`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${activeTip.tagColor}`}>
                  {activeTip.badge}
                </span>
                <span className="text-[10px] font-bold text-slate-500">{activeTip.category}</span>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-9 h-9 rounded-2xl bg-white border border-purple-100 flex items-center justify-center shrink-0 shadow-2xs">
                  {activeTip.icon}
                </div>
                <div className="space-y-1 min-w-0">
                  <h4 className="text-xs font-black text-slate-900 leading-snug">
                    {activeTip.title}
                  </h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {activeTip.tip}
                  </p>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* What Will Make MedNivo Stand Out the Most? */}
      <section className="px-4 pb-2 space-y-3">
        <div className="p-4 rounded-3xl bg-white border border-purple-200 shadow-sm space-y-3">
          <div className="space-y-0.5">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
              WHY MEDNIVO
            </span>
            <h3 className="text-base font-black text-slate-900">
              What will make MedNivo stand out the most?
            </h3>
          </div>

          <div className="space-y-2">
            {MEDNIVO_STANDOUT_FEATURES.map(item => (
              <div
                key={item.title}
                className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-start space-x-3"
              >
                <div className="w-8 h-8 rounded-xl bg-white border border-purple-100 flex items-center justify-center shrink-0 shadow-2xs">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900">{item.title}</div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                    {item.benefit}
                  </p>
                </div>
              </div>
            ))}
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
      <footer className="px-4 pt-1 pb-4 text-center">
        <p className="text-xs font-extrabold tracking-wide text-purple-700">
          Empowering Healthcare For Every Indian
        </p>
      </footer>
    </div>
  );
};
