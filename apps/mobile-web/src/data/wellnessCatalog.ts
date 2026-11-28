import { MEDICINE_CATALOGUE, SEEDED_PHARMACIES, SEEDED_BRANCHES } from '@mednivo/types';

export type CategoryId =
  | 'medicine'
  | 'healthcare'
  | 'nutrition'
  | 'baby-care'
  | 'personal-care'
  | 'fitness'
  | 'ayurveda'
  | 'mens-care'
  | 'womens-care'
  | 'beauty-care'
  | 'skin-care'
  | 'hair-care';

export interface WellnessCategory {
  id: CategoryId;
  name: string;
  emoji: string;
  tagline: string;
  itemCount: number;
  gradient: string;
}

export const WELLNESS_CATEGORIES: WellnessCategory[] = [
  { id: 'medicine', name: 'Medicine', emoji: '💊', tagline: 'Rx & OTC Tablets', itemCount: 420, gradient: 'from-violet-500/20 to-purple-500/10' },
  { id: 'healthcare', name: 'Healthcare', emoji: '🩺', tagline: 'Devices & First Aid', itemCount: 185, gradient: 'from-purple-500/20 to-fuchsia-500/10' },
  { id: 'nutrition', name: 'Nutrition', emoji: '🥛', tagline: 'Bournvita & Supplements', itemCount: 140, gradient: 'from-indigo-500/20 to-violet-500/10' },
  { id: 'baby-care', name: 'Baby Care', emoji: '👶', tagline: 'Diapers, Lotions & Milk', itemCount: 96, gradient: 'from-pink-500/15 to-purple-500/10' },
  { id: 'personal-care', name: 'Personal Care', emoji: '🧼', tagline: 'Soaps, Hygiene & Bath', itemCount: 210, gradient: 'from-violet-400/20 to-indigo-500/10' },
  { id: 'fitness', name: 'Fitness', emoji: '🏋️', tagline: 'Protein, Electrolytes & Gym', itemCount: 84, gradient: 'from-purple-600/20 to-violet-400/10' },
  { id: 'ayurveda', name: 'Ayurveda', emoji: '🌿', tagline: 'Herbal & Chyawanprash', itemCount: 128, gradient: 'from-emerald-500/15 to-purple-500/10' },
  { id: 'mens-care', name: "Men's Care", emoji: '🧔', tagline: 'Beard, Shave & Vitality', itemCount: 65, gradient: 'from-slate-500/15 to-purple-500/10' },
  { id: 'womens-care', name: "Women's Care", emoji: '🌸', tagline: 'Hygiene, Iron & Wellness', itemCount: 112, gradient: 'from-rose-400/15 to-purple-500/10' },
  { id: 'beauty-care', name: 'Beauty Care', emoji: '💄', tagline: 'Derma Makeup Kits & Lip', itemCount: 94, gradient: 'from-fuchsia-500/15 to-purple-500/10' },
  { id: 'skin-care', name: 'Skin Care', emoji: '🧴', tagline: 'Sunscreen, Serums & Cleansers', itemCount: 150, gradient: 'from-violet-500/20 to-pink-500/10' },
  { id: 'hair-care', name: 'Hair Care', emoji: '💆', tagline: 'Anti-Hairfall & Shampoos', itemCount: 88, gradient: 'from-purple-500/20 to-indigo-500/10' },
];

export interface WellnessProduct {
  id: string;
  name: string;
  brand: string;
  categoryId: CategoryId;
  categoryName: string;
  medicineSubCategoryId?: string;
  medicineSubCategoryName?: string;
  packSize: string;
  price: number;
  mrp: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  providerPharmacyId: string;
  providerPharmacyName: string;
  providerDistanceText: string;
  images: string[];
  description: string;
  rxRequired?: boolean;
  // ML Popularity & Repeat Purchase Signals
  isPopular?: boolean;
  weeklyOrders: number;
  repeatBuyRate: number; // % of users buying again
  mlTrendBadge?: string;
}

// Helper to create crisp, reliable SVG product visuals so carousels never break offline
const escapeXml = (str: string) =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const makeProductSvg = (bg1: string, bg2: string, emoji: string, label: string, sub: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="300" rx="24" fill="url(#g)"/>
      <circle cx="200" cy="120" r="64" fill="white" fill-opacity="0.28"/>
      <text x="200" y="142" font-size="68" text-anchor="middle" font-family="system-ui">${emoji}</text>
      <text x="200" y="222" font-size="20" font-weight="700" fill="#1E1B4B" text-anchor="middle" font-family="system-ui, sans-serif">${escapeXml(label)}</text>
      <text x="200" y="248" font-size="13" font-weight="600" fill="#5B21B6" text-anchor="middle" font-family="system-ui, sans-serif">${escapeXml(sub)}</text>
    </svg>`
  )}`;

export const WELLNESS_PRODUCTS: WellnessProduct[] = [
  {
    id: 'wp_soap_01',
    name: 'Cetaphil Gentle Skin Cleansing Bar',
    brand: 'Cetaphil',
    categoryId: 'personal-care',
    categoryName: 'Personal Care',
    packSize: 'Pack of 3 (127g each)',
    price: 495,
    mrp: 585,
    discountPercent: 15,
    rating: 4.8,
    reviewCount: 2340,
    providerPharmacyId: 'branch_01',
    providerPharmacyName: 'Apollo Pharmacy • Navrangpura',
    providerDistanceText: '450 m',
    images: [
      makeProductSvg('#F3E8FF', '#DDD6FE', '🧼', 'Cetaphil Soap Bar', 'Dermatologist Recommended'),
      makeProductSvg('#EDE9FE', '#C4B5FD', '✨', 'Non-Irritating pH 5.5', 'For Dry & Sensitive Skin'),
      makeProductSvg('#FAF5FF', '#E9D5FF', '💧', '24h Moisture Lock', 'Pack of 3 Value'),
    ],
    description: 'Soap-free, non-comedogenic cleansing bar crafted for sensitive skin hydration.',
    isPopular: true,
    weeklyOrders: 612,
    repeatBuyRate: 88,
    mlTrendBadge: '🔥 88% Repeat Reorder',
  },
  {
    id: 'wp_nutrition_01',
    name: 'Cadbury Bournvita Health Drink Jar',
    brand: 'Bournvita',
    categoryId: 'nutrition',
    categoryName: 'Nutrition',
    packSize: '750g Refill + Jar',
    price: 335,
    mrp: 380,
    discountPercent: 12,
    rating: 4.7,
    reviewCount: 4180,
    providerPharmacyId: 'branch_02',
    providerPharmacyName: 'Sanjivani Medical • Satellite',
    providerDistanceText: '850 m',
    images: [
      makeProductSvg('#EDE9FE', '#DDD6FE', '🥛', 'Bournvita Pro-Health', 'Vitamin D, B2, B9 & Iron'),
      makeProductSvg('#F5F3FF', '#C4B5FD', '⚡', 'Immunity & Bone Strength', '750g Family Pack'),
      makeProductSvg('#FAF5FF', '#DDD6FE', '🍫', 'Rich Malted Chocolate', 'Zero Added Preservatives'),
    ],
    description: 'Malted chocolate health drink fortified with Vitamin D, Iron, and Zinc for daily immunity.',
    isPopular: true,
    weeklyOrders: 845,
    repeatBuyRate: 91,
    mlTrendBadge: '📈 #1 Trending in Ahmedabad',
  },
  {
    id: 'wp_beauty_01',
    name: 'DermaGlow Hypoallergenic Makeup Kit',
    brand: 'DermaGlow',
    categoryId: 'beauty-care',
    categoryName: 'Beauty Care',
    packSize: '6-Piece Complete Kit',
    price: 1199,
    mrp: 1599,
    discountPercent: 25,
    rating: 4.9,
    reviewCount: 920,
    providerPharmacyId: 'branch_03',
    providerPharmacyName: 'Sterling Health • Bodakdev',
    providerDistanceText: '1.2 km',
    images: [
      makeProductSvg('#FCE7F3', '#DDD6FE', '💄', 'DermaGlow Makeup Kit', 'Paraben & Talc Free'),
      makeProductSvg('#F5F3FF', '#FBCFE8', '🌸', 'BB Cream + Tint + Kajal', 'Clinically Tested'),
      makeProductSvg('#EDE9FE', '#E9D5FF', '🪞', 'SPF 30 Mineral Base', 'Safe for Acne-Prone Skin'),
    ],
    description: 'Dermatologist-tested cosmetic kit with mineral foundation, lip serum, and waterproof kajal.',
    isPopular: false,
    weeklyOrders: 290,
    repeatBuyRate: 64,
  },
  {
    id: 'wp_skin_01',
    name: 'La Shield Matte Sunscreen Gel SPF 50',
    brand: 'La Shield',
    categoryId: 'skin-care',
    categoryName: 'Skin Care',
    packSize: '60g Tube',
    price: 620,
    mrp: 790,
    discountPercent: 22,
    rating: 4.8,
    reviewCount: 3120,
    providerPharmacyId: 'branch_01',
    providerPharmacyName: 'Apollo Pharmacy • Navrangpura',
    providerDistanceText: '450 m',
    images: [
      makeProductSvg('#EDE9FE', '#DDD6FE', '🧴', 'La Shield SPF 50 PA+++', 'Oil-Free Matte Finish'),
      makeProductSvg('#F5F3FF', '#C4B5FD', '☀️', 'Broad Spectrum UV Shield', 'Water Resistant'),
      makeProductSvg('#FAF5FF', '#DDD6FE', '🛡️', 'Zero White Cast', 'Dermatologist #1'),
    ],
    description: 'Broad-spectrum UVA/UVB gel sunscreen ideal for humid Indian weather with zero white cast.',
    isPopular: true,
    weeklyOrders: 730,
    repeatBuyRate: 86,
    mlTrendBadge: '🔥 Bought 730+ times this week',
  },
  {
    id: 'wp_fitness_01',
    name: 'MuscleBlaze Biozyme Whey Protein',
    brand: 'MuscleBlaze',
    categoryId: 'fitness',
    categoryName: 'Fitness',
    packSize: '1 kg Rich Chocolate',
    price: 2299,
    mrp: 2799,
    discountPercent: 18,
    rating: 4.7,
    reviewCount: 1890,
    providerPharmacyId: 'branch_04',
    providerPharmacyName: 'MedPlus Pharmacy • Vastrapur',
    providerDistanceText: '1.6 km',
    images: [
      makeProductSvg('#EDE9FE', '#C4B5FD', '🏋️', 'Biozyme Performance Whey', '25g Protein / Scoop'),
      makeProductSvg('#F5F3FF', '#DDD6FE', '💪', '50% Higher Absorption', 'Labdoor Certified'),
      makeProductSvg('#E0E7FF', '#DDD6FE', '⚡', '5.5g BCAAs Included', '1kg Sealed Authenticity'),
    ],
    description: 'Enhanced absorption formula whey protein isolate & concentrate for lean muscle recovery.',
    isPopular: true,
    weeklyOrders: 410,
    repeatBuyRate: 79,
    mlTrendBadge: '⚡ High Reorder Velocity',
  },
  {
    id: 'wp_baby_01',
    name: 'Sebamed Baby Protective Lotion & Wash',
    brand: 'Sebamed Baby',
    categoryId: 'baby-care',
    categoryName: 'Baby Care',
    packSize: 'Combo 200ml + 200ml',
    price: 890,
    mrp: 1050,
    discountPercent: 15,
    rating: 4.9,
    reviewCount: 1540,
    providerPharmacyId: 'branch_02',
    providerPharmacyName: 'Sanjivani Medical • Satellite',
    providerDistanceText: '850 m',
    images: [
      makeProductSvg('#FCE7F3', '#EDE9FE', '👶', 'Sebamed Baby Combo', 'pH 5.5 Skin Barrier'),
      makeProductSvg('#F5F3FF', '#DDD6FE', '🍼', 'Tear-Free Formula', 'Chamomile & Allantoin'),
      makeProductSvg('#FAF5FF', '#E9D5FF', '🧸', 'Made in Germany', 'Pediatrician Approved'),
    ],
    description: 'Clinically proven pH 5.5 baby wash and lotion combo that protects delicate newborn skin.',
    isPopular: false,
    weeklyOrders: 245,
    repeatBuyRate: 82,
  },
  {
    id: 'wp_ayurveda_01',
    name: 'Dabur Chyawanprash Awaleha Immunity',
    brand: 'Dabur',
    categoryId: 'ayurveda',
    categoryName: 'Ayurveda',
    packSize: '950g Family Jar',
    price: 365,
    mrp: 425,
    discountPercent: 14,
    rating: 4.6,
    reviewCount: 5210,
    providerPharmacyId: 'branch_05',
    providerPharmacyName: 'Jan Aushadhi & Wellness • Drive-In',
    providerDistanceText: '1.9 km',
    images: [
      makeProductSvg('#ECFDF5', '#EDE9FE', '🌿', 'Dabur Chyawanprash', '40+ Ayurvedic Herbs'),
      makeProductSvg('#F5F3FF', '#D1FAE5', '🍯', 'Amla & Ashwagandha', '3x Immunity Boost'),
      makeProductSvg('#FAF5FF', '#DDD6FE', '🛡️', 'All-Season Shield', '950g Jar'),
    ],
    description: 'Traditional Ayurvedic formulation enriched with fresh Amla, Giloy, and Ashwagandha.',
    isPopular: true,
    weeklyOrders: 520,
    repeatBuyRate: 85,
    mlTrendBadge: '🌿 Seasonal Surge +42%',
  },
  {
    id: 'wp_hair_01',
    name: 'Minimalist Hair Growth Actives Serum',
    brand: 'Minimalist',
    categoryId: 'hair-care',
    categoryName: 'Hair Care',
    packSize: '30ml Dropper Bottle',
    price: 759,
    mrp: 799,
    discountPercent: 5,
    rating: 4.7,
    reviewCount: 2890,
    providerPharmacyId: 'branch_03',
    providerPharmacyName: 'Sterling Health • Bodakdev',
    providerDistanceText: '1.2 km',
    images: [
      makeProductSvg('#EDE9FE', '#DDD6FE', '💆', 'Hair Growth Serum 18%', 'Redensyl + Procapil'),
      makeProductSvg('#F5F3FF', '#C4B5FD', '🧬', 'Targets Hair Follicles', 'Clinically Proven'),
      makeProductSvg('#FAF5FF', '#E9D5FF', '✨', 'Lightweight Non-Greasy', '30ml Bottle'),
    ],
    description: 'Potent hair density serum with Redensyl, Anagain, Procapil, and Rosemary extract.',
    isPopular: false,
    weeklyOrders: 315,
    repeatBuyRate: 76,
  },
  {
    id: 'wp_healthcare_01',
    name: 'Accu-Chek Active Blood Glucometer Kit',
    brand: 'Accu-Chek',
    categoryId: 'healthcare',
    categoryName: 'Healthcare',
    packSize: 'Device + 10 Strips',
    price: 1099,
    mrp: 1399,
    discountPercent: 21,
    rating: 4.8,
    reviewCount: 6420,
    providerPharmacyId: 'branch_01',
    providerPharmacyName: 'Apollo Pharmacy • Navrangpura',
    providerDistanceText: '450 m',
    images: [
      makeProductSvg('#EDE9FE', '#DDD6FE', '🩺', 'Accu-Chek Active Kit', '5-Second Accurate Read'),
      makeProductSvg('#F5F3FF', '#C4B5FD', '📊', '500 Test Memory', 'USB Data Sync'),
      makeProductSvg('#FAF5FF', '#DDD6FE', '🩸', 'Includes 10 Strips', '2-Year Warranty'),
    ],
    description: 'Fast, accurate blood glucose monitoring system with pre/post meal markers.',
    isPopular: true,
    weeklyOrders: 480,
    repeatBuyRate: 72,
    mlTrendBadge: '🔥 Top Diagnostic Choice',
  },
  {
    id: 'wp_mens_01',
    name: 'Beardo Activated Charcoal Face & Beard Kit',
    brand: 'Beardo',
    categoryId: 'mens-care',
    categoryName: "Men's Care",
    packSize: '3-in-1 Grooming Pack',
    price: 549,
    mrp: 750,
    discountPercent: 27,
    rating: 4.5,
    reviewCount: 1120,
    providerPharmacyId: 'branch_04',
    providerPharmacyName: 'MedPlus Pharmacy • Vastrapur',
    providerDistanceText: '1.6 km',
    images: [
      makeProductSvg('#E2E8F0', '#DDD6FE', '🧔', 'Beardo Men Grooming Kit', 'Charcoal Detox + Oil'),
      makeProductSvg('#F5F3FF', '#C4B5FD', '🖤', 'Deep Pore Cleansing', 'Paraben Free'),
      makeProductSvg('#EDE9FE', '#DDD6FE', '✨', 'Includes Beard Serum', 'Daily Men Care'),
    ],
    description: 'Activated charcoal facewash, scrub, and nourishing beard oil combo for men.',
    isPopular: false,
    weeklyOrders: 195,
    repeatBuyRate: 68,
  },
  {
    id: 'wp_womens_01',
    name: 'Sirona Herbal Menstrual Pain Relief & Hygiene Kit',
    brand: 'Sirona',
    categoryId: 'womens-care',
    categoryName: "Women's Care",
    packSize: 'Heat Patches + Wash',
    price: 449,
    mrp: 540,
    discountPercent: 17,
    rating: 4.8,
    reviewCount: 1960,
    providerPharmacyId: 'branch_02',
    providerPharmacyName: 'Sanjivani Medical • Satellite',
    providerDistanceText: '850 m',
    images: [
      makeProductSvg('#FCE7F3', '#EDE9FE', '🌸', 'Sirona Care Kit', '100% Herbal & Natural'),
      makeProductSvg('#F5F3FF', '#FBCFE8', '💜', '8-Hour Cramp Relief', 'pH Balanced Intimate Wash'),
      makeProductSvg('#FAF5FF', '#DDD6FE', '🌿', 'Eucalyptus & Menthol', 'Dermatologically Safe'),
    ],
    description: 'Soothing herbal cramp relief patches paired with pH-balanced feminine hygiene wash.',
    isPopular: false,
    weeklyOrders: 260,
    repeatBuyRate: 83,
  },
  {
    id: 'wp_soap_02',
    name: 'Dettol Original Germ Protection Bathing Soap',
    brand: 'Dettol',
    categoryId: 'personal-care',
    categoryName: 'Personal Care',
    packSize: 'Pack of 5 (125g each)',
    price: 235,
    mrp: 275,
    discountPercent: 15,
    rating: 4.7,
    reviewCount: 8940,
    providerPharmacyId: 'branch_05',
    providerPharmacyName: 'Jan Aushadhi & Wellness • Drive-In',
    providerDistanceText: '1.9 km',
    images: [
      makeProductSvg('#EDE9FE', '#DDD6FE', '🧼', 'Dettol Protection Soap', '99.9% Germ Protection'),
      makeProductSvg('#F5F3FF', '#D1FAE5', '🛡️', 'Pine Fresh Formula', 'IMA Recommended'),
      makeProductSvg('#FAF5FF', '#DDD6FE', '💧', 'Glycerin Enriched', 'Value Pack of 5'),
    ],
    description: 'Trusted antibacterial bathing soap with added glycerin to keep skin soft and protected.',
    isPopular: true,
    weeklyOrders: 980,
    repeatBuyRate: 93,
    mlTrendBadge: '🔥 93% Household Repeat',
  },
];

export interface MedicineSubCategory {
  id: string;
  name: string;
  emoji: string;
  tagline: string;
  gradient: string;
}

export const MEDICINE_SUBCATEGORIES: MedicineSubCategory[] = [
  { id: 'pain-fever', name: 'Fever & Pain Relief', emoji: '🌡️', tagline: 'Dolo, Paracetamol & Pain', gradient: 'from-purple-500/20 to-violet-500/10' },
  { id: 'antibiotics', name: 'Antibiotics & Infection', emoji: '🦠', tagline: 'Augmentin, Azithral & Bacterial', gradient: 'from-violet-500/20 to-indigo-500/10' },
  { id: 'cardiac-bp', name: 'Heart & Blood Pressure', emoji: '❤️', tagline: 'Telma, Statins & BP Care', gradient: 'from-rose-400/15 to-purple-500/10' },
  { id: 'diabetes', name: 'Diabetes Care', emoji: '🩸', tagline: 'Glycomet, Insulin & Sugar', gradient: 'from-indigo-500/20 to-purple-500/10' },
  { id: 'gastric', name: 'Acidity & Gastric', emoji: '🫧', tagline: 'Pan 40, Antacids & Gut', gradient: 'from-fuchsia-500/15 to-purple-500/10' },
  { id: 'respiratory', name: 'Allergy, Cold & Asthma', emoji: '🫁', tagline: 'Montair, Inhalers & Nasal', gradient: 'from-violet-400/20 to-purple-500/10' },
  { id: 'thyroid', name: 'Thyroid & Hormones', emoji: '🦋', tagline: 'Thyronorm & Endocrine', gradient: 'from-purple-500/20 to-pink-500/10' },
  { id: 'vitamins', name: 'Vitamins & Supplements', emoji: '🧬', tagline: 'Shelcal, B12 & Recovery', gradient: 'from-emerald-500/15 to-purple-500/10' },
];

export const CATEGORY_SUBCATEGORIES: Record<CategoryId, MedicineSubCategory[]> = {
  medicine: MEDICINE_SUBCATEGORIES,
  healthcare: [
    { id: 'monitors', name: 'BP & Glucometers', emoji: '🩺', tagline: 'Accu-Chek, Omron & Thermometers', gradient: 'from-purple-500/20 to-violet-500/10' },
    { id: 'first-aid', name: 'First Aid & Bandages', emoji: '🩹', tagline: 'Antiseptic, Gauze & Kits', gradient: 'from-violet-500/20 to-fuchsia-500/10' },
    { id: 'orthopaedic', name: 'Supports & Braces', emoji: '🦴', tagline: 'Knee Caps & Posture Belts', gradient: 'from-indigo-500/20 to-purple-500/10' },
  ],
  nutrition: [
    { id: 'health-drinks', name: 'Health Drinks & Malt', emoji: '🥛', tagline: 'Bournvita, Horlicks & Kids', gradient: 'from-indigo-500/20 to-violet-500/10' },
    { id: 'daily-vitamins', name: 'Daily Multivitamins', emoji: '🍊', tagline: 'Immunity, Zinc & Omega-3', gradient: 'from-purple-500/20 to-pink-500/10' },
    { id: 'diabetic-nutrition', name: 'Diabetic Nutrition', emoji: '🥗', tagline: 'Low-GI Shakes & Stevia', gradient: 'from-emerald-500/15 to-purple-500/10' },
  ],
  'baby-care': [
    { id: 'baby-bath', name: 'Baby Wash & Lotions', emoji: '🧴', tagline: 'Sebamed, Gentle pH 5.5 Care', gradient: 'from-pink-500/15 to-purple-500/10' },
    { id: 'diapers', name: 'Diapers & Wipes', emoji: '👶', tagline: 'Rash-Free Pants & Water Wipes', gradient: 'from-purple-500/20 to-violet-500/10' },
    { id: 'baby-food', name: 'Infant Formula & Cereal', emoji: '🍼', tagline: 'Stage 1-3 Nutrition', gradient: 'from-indigo-500/15 to-purple-500/10' },
  ],
  'personal-care': [
    { id: 'soaps', name: 'Soaps & Body Wash', emoji: '🧼', tagline: 'Cetaphil, Dettol & Derma Bars', gradient: 'from-violet-400/20 to-indigo-500/10' },
    { id: 'oral-care', name: 'Oral & Dental Care', emoji: '🪥', tagline: 'Sensitive Paste & Mouthwash', gradient: 'from-purple-500/20 to-violet-500/10' },
    { id: 'hand-hygiene', name: 'Sanitizers & Hygiene', emoji: '🫧', tagline: 'Liquid Handwash & Wipes', gradient: 'from-emerald-500/15 to-purple-500/10' },
  ],
  fitness: [
    { id: 'whey-protein', name: 'Whey & Plant Protein', emoji: '🏋️', tagline: 'MuscleBlaze, Isolate & Mass', gradient: 'from-purple-600/20 to-violet-400/10' },
    { id: 'hydration', name: 'Electrolytes & Energy', emoji: '⚡', tagline: 'ORS, Hydration & Pre-Workout', gradient: 'from-indigo-500/20 to-purple-500/10' },
  ],
  ayurveda: [
    { id: 'chyawanprash', name: 'Chyawanprash & Immunity', emoji: '🌿', tagline: 'Dabur, Amla & Ashwagandha', gradient: 'from-emerald-500/15 to-purple-500/10' },
    { id: 'herbal-juices', name: 'Herbal Juices & Oils', emoji: '🍵', tagline: 'Giloy, Neem & Joint Pain Oils', gradient: 'from-purple-500/20 to-emerald-500/10' },
  ],
  'mens-care': [
    { id: 'beard-grooming', name: 'Beard & Face Care', emoji: '🧔', tagline: 'Beardo Charcoal & Oils', gradient: 'from-slate-500/15 to-purple-500/10' },
    { id: 'shaving', name: 'Shaving & Razors', emoji: '🪒', tagline: 'Gels, Foam & Aftershave', gradient: 'from-purple-500/20 to-indigo-500/10' },
  ],
  'womens-care': [
    { id: 'cramp-relief', name: 'Cramp Relief & Hygiene', emoji: '🌸', tagline: 'Sirona Patches & Intimate Wash', gradient: 'from-rose-400/15 to-purple-500/10' },
    { id: 'womens-nutrition', name: 'Iron, Calcium & PCOS', emoji: '💜', tagline: 'Daily Hormonal & Bone Care', gradient: 'from-purple-500/20 to-pink-500/10' },
  ],
  'beauty-care': [
    { id: 'makeup-kits', name: 'Derma Makeup Kits', emoji: '💄', tagline: 'Hypoallergenic & Paraben-Free', gradient: 'from-fuchsia-500/15 to-purple-500/10' },
    { id: 'lip-care', name: 'Lip Balms & Tints', emoji: '💋', tagline: 'SPF Lip Serums & Hydration', gradient: 'from-pink-500/15 to-purple-500/10' },
  ],
  'skin-care': [
    { id: 'sunscreen', name: 'Sunscreens & UV Gels', emoji: '☀️', tagline: 'La Shield SPF 50 & Matte', gradient: 'from-violet-500/20 to-pink-500/10' },
    { id: 'cleansers', name: 'Face Wash & Serums', emoji: '🧴', tagline: 'Niacinamide, Vitamin C & Acne', gradient: 'from-purple-500/20 to-violet-500/10' },
  ],
  'hair-care': [
    { id: 'hair-serums', name: 'Hair Growth Serums', emoji: '💆', tagline: 'Minimalist Redensyl & Peptides', gradient: 'from-purple-500/20 to-indigo-500/10' },
    { id: 'shampoos', name: 'Medicated Shampoos', emoji: '🫧', tagline: 'Anti-Dandruff & Hairfall Control', gradient: 'from-violet-500/20 to-purple-500/10' },
  ],
};

function mapTherapeuticToSubCategory(therapeuticCategory: string): { id: string; name: string } {
  const t = therapeuticCategory.toLowerCase();
  if (t.includes('antibacterial') || t.includes('penicillin') || t.includes('macrolide') || t.includes('cephalosporin') || t.includes('fluoroquinolone')) {
    return { id: 'antibiotics', name: 'Antibiotics & Infection' };
  }
  if (t.includes('antipyretic') || t.includes('analgesic') || t.includes('nsaid') || t.includes('antispasmodic') || t.includes('anti-inflammatory')) {
    return { id: 'pain-fever', name: 'Fever & Pain Relief' };
  }
  if (t.includes('antidiabetic') || t.includes('insulin')) {
    return { id: 'diabetes', name: 'Diabetes Care' };
  }
  if (t.includes('proton pump') || t.includes('antacid')) {
    return { id: 'gastric', name: 'Acidity & Gastric' };
  }
  if (t.includes('antiallergic') || t.includes('antihistamine') || t.includes('corticosteroid') || t.includes('beta-2') || t.includes('nasal')) {
    return { id: 'respiratory', name: 'Allergy, Cold & Asthma' };
  }
  if (t.includes('thyroid')) {
    return { id: 'thyroid', name: 'Thyroid & Hormones' };
  }
  if (t.includes('vitamin') || t.includes('antioxidant') || t.includes('nutritional') || t.includes('volume expander')) {
    return { id: 'vitamins', name: 'Vitamins & Supplements' };
  }
  return { id: 'cardiac-bp', name: 'Heart & Blood Pressure' };
}

// Map ALL medicines from MEDICINE_CATALOGUE into WellnessProduct format with Medicine Sub-Categories
export const MEDICINE_AS_PRODUCTS: WellnessProduct[] = MEDICINE_CATALOGUE.map((med, idx) => {
  const subCat = mapTherapeuticToSubCategory(med.therapeuticCategory);
  return {
    id: med.id,
    name: `${med.brandName} (${med.strength})`,
    brand: med.manufacturer,
    categoryId: 'medicine',
    categoryName: 'Medicine',
    medicineSubCategoryId: subCat.id,
    medicineSubCategoryName: subCat.name,
    packSize: med.packSize,
    price: med.discountedPrice || Math.round(med.mrp * 0.88),
    mrp: med.mrp,
    discountPercent: med.discountedPrice ? Math.round(((med.mrp - med.discountedPrice) / med.mrp) * 100) : 12,
    rating: Number((4.5 + (idx % 5) * 0.1).toFixed(1)),
    reviewCount: 320 + idx * 115,
    providerPharmacyId: `branch_0${(idx % 5) + 1}`,
    providerPharmacyName:
      idx % 3 === 0
        ? 'Apollo Pharmacy • Navrangpura'
        : idx % 3 === 1
        ? 'Sanjivani Medical • Satellite'
        : 'Sterling Health • Bodakdev',
    providerDistanceText: idx % 3 === 0 ? '450 m' : idx % 3 === 1 ? '850 m' : '1.2 km',
    images: [
      makeProductSvg('#EDE9FE', '#DDD6FE', '💊', med.brandName, `${med.genericComposition}`),
      makeProductSvg('#F5F3FF', '#C4B5FD', '📋', med.dosageForm, med.rxRequired ? 'Rx Prescription Required' : 'OTC Available'),
    ],
    description: med.description,
    rxRequired: med.rxRequired,
    isPopular: idx < 3,
    weeklyOrders: 350 + idx * 45,
    repeatBuyRate: 78 + (idx % 12),
    mlTrendBadge: idx < 3 ? '💊 Frequently Reordered' : undefined,
  };
});

export const ALL_CATALOG_PRODUCTS: WellnessProduct[] = [
  ...WELLNESS_PRODUCTS.map(p => {
    const subs = CATEGORY_SUBCATEGORIES[p.categoryId];
    const defaultSub = subs && subs.length > 0 ? subs[0] : undefined;
    // Match specific sub-categories for known items
    let subId = p.medicineSubCategoryId || defaultSub?.id;
    let subName = p.medicineSubCategoryName || defaultSub?.name;
    if (p.id === 'wp_soap_01' || p.id === 'wp_soap_02') {
      subId = 'soaps';
      subName = 'Soaps & Body Wash';
    }
    return { ...p, medicineSubCategoryId: subId, medicineSubCategoryName: subName };
  }),
  ...MEDICINE_AS_PRODUCTS,
];

export interface NearbyPharmacyCardData {
  id: string;
  name: string;
  branchName: string;
  address: string;
  distanceMeters: number;
  distanceDisplay: string;
  googleRating: number;
  googleReviewsCount: number;
  offerBadge?: string;
  isOpen24x7: boolean;
  deliveryEtaMins: number;
  rxUploadSupported: boolean;
  phone: string;
}

export const NEARBY_PHARMACIES_DATA: NearbyPharmacyCardData[] = SEEDED_BRANCHES.slice(0, 8).map((branch, idx) => {
  const parent = SEEDED_PHARMACIES.find(p => p.id === branch.pharmacyId);
  const distancesMeters = [450, 850, 1200, 1600, 1900, 2400, 2900, 3400];
  const distM = distancesMeters[idx] || (idx + 1) * 650;
  const distanceDisplay = distM < 1000 ? `${distM} m` : `${(distM / 1000).toFixed(1)} km`;

  const offers = [
    'Flat 15% OFF on Wellness',
    'Free Delivery > ₹299',
    'Extra 10% OFF on Rx',
    '₹100 Cashback via UPI',
    'Jan Aushadhi MRP Savings',
    '10% Senior Citizen Discount',
    undefined,
    'Free Cold-Chain Pack',
  ];

  return {
    id: branch.id,
    name: parent?.name || branch.branchName || 'Local Partner Pharmacy',
    branchName: branch.branchName,
    address: branch.address,
    distanceMeters: distM,
    distanceDisplay,
    googleRating: Number((4.5 + (idx % 4) * 0.1).toFixed(1)),
    googleReviewsCount: 410 + idx * 145,
    offerBadge: offers[idx],
    isOpen24x7: branch.is24x7,
    deliveryEtaMins: branch.deliveryMinMinutes || 25 + idx * 4,
    rxUploadSupported: true,
    phone: branch.phone,
  };
});
