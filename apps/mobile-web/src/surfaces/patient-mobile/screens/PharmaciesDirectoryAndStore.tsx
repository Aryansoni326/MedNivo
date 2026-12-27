import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Star,
  MapPin,
  Tag,
  Store,
  Upload,
  Camera,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Search,
  FileText,
  X,
  AlertTriangle,
  Truck,
  ShoppingBag,
} from 'lucide-react';
import {
  NEARBY_PHARMACIES_DATA,
  ALL_CATALOG_PRODUCTS,
  NearbyPharmacyCardData,
  WellnessProduct,
  getLocalizedProduct,
} from '../../../data/wellnessCatalog';
import { ProductRecommendationCard } from '../components/ProductRecommendationCard';
import { findBestProductMatch } from '../../../utils/productMatcher';
import {
  getConsumerProductsForBranch,
  partitionPharmaciesByProximity,
  useMedNivoSaasDb,
} from '../../../services/mednivoSaasDb';

export interface PharmacyScanInput {
  imageUrl?: string;
  fileName: string;
  detectedQuery: string;
  timestamp: number;
}

interface PharmaciesDirectoryAndStoreProps {
  langCode?: string;
  locationText?: string;
  isDesktopSurface?: boolean;
  mode: 'all-pharmacies' | 'pharmacy-store';
  selectedPharmacy: NearbyPharmacyCardData | null;
  wishlistIds: string[];
  pharmacyScanInput?: PharmacyScanInput | null;
  onClearPharmacyScan?: () => void;
  onBack: () => void;
  onSelectPharmacy: (pharmacy: NearbyPharmacyCardData) => void;
  onToggleWishlist: (product: WellnessProduct) => void;
  onAddToCart: (product: WellnessProduct) => void;
  onBuyNow: (product: WellnessProduct) => void;
  onViewProduct?: (product: WellnessProduct) => void;
  onOpenRxFlow: () => void;
  onOpenCameraScan: () => void;
}

/** Compute dynamic delivery & counter-pickup minutes strictly from distanceMeters */
function getDistanceEta(distanceMeters: number): { deliveryMins: number; pickupMins: number } {
  const km = distanceMeters / 1000;
  return {
    deliveryMins: Math.max(10, Math.round(8 + km * 8)),
    pickupMins: Math.max(5, Math.round(4 + km * 5)),
  };
}

/** Deterministic per-pharmacy stock check across all branches so some pharmacies carry an item and some are out of stock */
function isProductAvailableInPharmacy(product: WellnessProduct, pharmacyId: string): boolean {
  if (product.providerPharmacyId === pharmacyId) return true;
  const pHash = product.id.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const bHash = pharmacyId.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return (pHash + bHash) % 2 === 0;
}

/** Identify a medicine/product from an uploaded filename or camera-detected query using backend catalogue matcher */
function detectProductFromUpload(rawText: string): WellnessProduct | null {
  const cleaned = rawText
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b(test|photo|image|img|scan|rx|prescription|file|doc|captured|medicine)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const match = findBestProductMatch(cleaned || rawText);
  if (match.medicine) {
    return ALL_CATALOG_PRODUCTS.find(p => p.id === match.medicine?.id) || null;
  }
  if (match.wellnessProduct) {
    return match.wellnessProduct;
  }

  const lower = cleaned.toLowerCase();
  if (lower.length >= 3) {
    return (
      ALL_CATALOG_PRODUCTS.find(
        p => p.name.toLowerCase().includes(lower) || p.brand.toLowerCase().includes(lower)
      ) || null
    );
  }
  return null;
}

export const PharmaciesDirectoryAndStore: React.FC<PharmaciesDirectoryAndStoreProps> = ({
  langCode = 'en',
  locationText = 'Vastrapur, Ahmedabad - 380015',
  isDesktopSurface = false,
  mode,
  selectedPharmacy,
  wishlistIds,
  pharmacyScanInput,
  onClearPharmacyScan,
  onBack,
  onSelectPharmacy,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onViewProduct,
  onOpenCameraScan,
}) => {
  const [saasDb] = useMedNivoSaasDb();
  const { nearbyPharmacies, otherPharmacies, allPharmacies } = partitionPharmaciesByProximity(
    saasDb,
    locationText,
    10
  );
  const [storeSearch, setStoreSearch] = useState('');
  const [selectedStoreCategory, setSelectedStoreCategory] = useState<string>('ALL');
  const [rxUploadBanner, setRxUploadBanner] = useState<string | null>(null);
  const [uploadedRxFile, setUploadedRxFile] = useState<{
    name: string;
    sizeLabel: string;
    isPdf: boolean;
    previewUrl?: string;
    detectedProduct: WellnessProduct | null;
    manualQuery?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync camera photo returned from RealCameraModal
  useEffect(() => {
    if (!pharmacyScanInput) return;
    const detected =
      detectProductFromUpload(pharmacyScanInput.detectedQuery) ||
      detectProductFromUpload(pharmacyScanInput.fileName);
    setUploadedRxFile({
      name: pharmacyScanInput.fileName,
      sizeLabel: 'Camera Photo',
      isPdf: false,
      previewUrl: pharmacyScanInput.imageUrl,
      detectedProduct: detected,
      manualQuery: pharmacyScanInput.detectedQuery,
    });
    const activeName = selectedPharmacy?.name || 'Pharmacy';
    setRxUploadBanner(
      detected
        ? `Scanned "${detected.name}" - checked availability at ${activeName}`
        : `Captured "${pharmacyScanInput.fileName}" at ${activeName}`
    );
  }, [pharmacyScanInput?.timestamp]);

  const handleDeviceFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    const activeName = selectedPharmacy?.name || 'Pharmacy';
    const detected = detectProductFromUpload(file.name);

    const finalize = (previewUrl?: string) => {
      setUploadedRxFile({
        name: file.name,
        sizeLabel,
        isPdf,
        previewUrl,
        detectedProduct: detected,
      });
      setRxUploadBanner(
        detected
          ? `Checked "${detected.name}" availability at ${activeName}`
          : `Uploaded "${file.name}" (${sizeLabel}) - select medicine to check stock`
      );
    };

    if (!isPdf && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        finalize(typeof reader.result === 'string' ? reader.result : undefined);
      };
      reader.readAsDataURL(file);
    } else {
      finalize(undefined);
    }
    e.target.value = '';
  };

  if (mode === 'all-pharmacies') {
    return (
      <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base font-black text-slate-900">
              {nearbyPharmacies.length > 0 ? 'All Nearby Pharmacies' : 'Explore Other Pharmacies'}
            </h1>
            <p className="text-[11px] text-purple-600 font-semibold">
              {nearbyPharmacies.length > 0
                ? `${nearbyPharmacies.length} Verified Stores sorted by distance`
                : `No nearby pharmacy found - Showing ${otherPharmacies.length} pharmacies in other locations`}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {(nearbyPharmacies.length > 0 ? nearbyPharmacies : otherPharmacies).map(pharmacy => {
            const eta = getDistanceEta(pharmacy.distanceMeters);
            return (
              <div
                key={pharmacy.id}
                onClick={() => onSelectPharmacy(pharmacy)}
                className="p-4 rounded-3xl bg-white border border-purple-100 hover:border-purple-400 shadow-xs transition cursor-pointer space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                      <Store className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center space-x-1.5">
                        <h3 className="text-sm font-extrabold text-slate-900 truncate">
                          {pharmacy.name}
                        </h3>
                        <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0" />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {pharmacy.branchName} • {pharmacy.address}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-purple-50 text-[11px] font-bold text-slate-900">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span>{pharmacy.googleRating}</span>
                    <span className="text-slate-400 font-normal">({pharmacy.googleReviewsCount})</span>
                  </span>

                  <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-purple-50 text-[11px] font-bold text-purple-700">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{pharmacy.distanceDisplay} away</span>
                  </span>

                  <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-purple-50 text-[11px] font-bold text-slate-700">
                    <Clock className="w-3.5 h-3.5 text-purple-500" />
                    <span>Delivery {eta.deliveryMins}m • Pickup {eta.pickupMins}m</span>
                  </span>

                  {pharmacy.offerBadge && (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 text-[11px] font-extrabold">
                      <Tag className="w-3 h-3" />
                      <span>{pharmacy.offerBadge}</span>
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-purple-50 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-purple-600">
                    Rx Upload &amp; Express Delivery Available
                  </span>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      onSelectPharmacy(pharmacy);
                    }}
                    className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-extrabold hover:bg-purple-700 transition shadow-sm cursor-pointer"
                  >
                    View Pharmacy
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Strict database-linked check against THIS specific pharmacy branch stock
  const isLiveAvailable = (product: WellnessProduct, pharmacyId: string): boolean => {
    const stockMap = saasDb.branchStocks[pharmacyId];
    const entry = stockMap?.[product.id];
    return Boolean(entry && entry.quantity - entry.reservedQty > 0);
  };

  // Individual Pharmacy Store Page (strictly MedNivo-registered pharmacies only)
  const activePharmacy =
    (selectedPharmacy && allPharmacies.some(p => p.id === selectedPharmacy.id)
      ? selectedPharmacy
      : null) ||
    allPharmacies[0] ||
    null;

  if (!activePharmacy) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-base font-black text-slate-900">Pharmacy Store</h1>
        </div>
        <div className="p-8 rounded-3xl bg-white border border-purple-100 text-center space-y-2">
          <Store className="w-8 h-8 text-purple-500 mx-auto" />
          <div className="text-sm font-black text-slate-900">
            No MedNivo-registered pharmacies available nearby
          </div>
          <p className="text-xs text-slate-500">
            Only verified pharmacies registered with MedNivo appear here.
          </p>
        </div>
      </div>
    );
  }

  const activeEta = getDistanceEta(activePharmacy.distanceMeters);

  // Strict Owner-added & in-stock catalog for THIS exact pharmacy only
  const branchOwnedCatalog = getConsumerProductsForBranch(
    saasDb,
    activePharmacy.id,
    locationText
  );

  const storeCategories = Array.from(
    new Set(branchOwnedCatalog.map(p => p.categoryName || 'Medicines'))
  );

  const pharmacyProducts = branchOwnedCatalog.filter(p => {
    const matchesCat =
      selectedStoreCategory === 'ALL' ||
      (p.categoryName || 'Medicines') === selectedStoreCategory;
    const matchesSearch =
      !storeSearch.trim() ||
      p.name.toLowerCase().includes(storeSearch.toLowerCase()) ||
      p.categoryName.toLowerCase().includes(storeSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  // Uploaded / clicked photo product availability check against THIS particular pharmacy
  const checkedProduct = uploadedRxFile?.detectedProduct || null;
  const isAvailableInThisPharmacy = checkedProduct
    ? isLiveAvailable(checkedProduct, activePharmacy.id)
    : null;

  // When NOT available in this pharmacy, find nearest alternative pharmacies where the medicine IS available
  const alternativePharmacies =
    checkedProduct && isAvailableInThisPharmacy === false
      ? allPharmacies.filter(
          ph => ph.id !== activePharmacy.id && isLiveAvailable(checkedProduct, ph.id)
        ).sort((a, b) => a.distanceMeters - b.distanceMeters)
      : [];

  const localizedChecked = checkedProduct ? getLocalizedProduct(checkedProduct, langCode) : null;

  return (
    <div className="flex-1 overflow-y-auto bg-[#FAF8FF] text-slate-900 p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="w-9 h-9 rounded-2xl bg-white border border-purple-200 flex items-center justify-center text-purple-600 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base font-black text-slate-900 truncate">
            {activePharmacy.name}
          </h1>
          <p className="text-[11px] text-purple-600 font-semibold truncate">
            {activePharmacy.branchName} • {activePharmacy.distanceDisplay} away • Delivery {activeEta.deliveryMins}m / Pickup {activeEta.pickupMins}m
          </p>
        </div>
      </div>

      {/* Store Overview Banner */}
      <div className="p-4 rounded-3xl bg-white border border-purple-200 space-y-3 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg bg-purple-100 text-[11px] font-bold text-purple-700">
                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                <span>{activePharmacy.googleRating} Google Rating</span>
              </span>
              {activePharmacy.offerBadge && (
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                  <Tag className="w-3 h-3" />
                  <span>{activePharmacy.offerBadge}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 pt-1">
              {activePharmacy.address}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <div className="px-3 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center space-x-2">
                <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                    Home Delivery
                  </span>
                  <span className="text-xs font-black text-emerald-800">
                    {activeEta.deliveryMins} mins
                  </span>
                </div>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-purple-50 border border-purple-200 flex items-center space-x-2">
                <Clock className="w-4 h-4 text-purple-600 shrink-0" />
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-purple-600">
                    Counter Pickup
                  </span>
                  <span className="text-xs font-black text-purple-800">
                    Ready in {activeEta.pickupMins} mins
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Upload or Click Photo to Check Stock & Order from This Pharmacy */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 text-white space-y-2.5 shadow-md shadow-purple-500/20">
          <div>
            <h3 className="text-xs font-black">
              Upload or Click Photo to Check Availability &amp; Order
            </h3>
            <p className="text-[10px] opacity-90">
              Checks live inventory at {activePharmacy.name} ({activePharmacy.branchName})
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf,image/*,.doc,.docx"
            onChange={handleDeviceFileSelected}
            className="hidden"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-2.5 px-3 rounded-xl bg-white text-purple-700 font-extrabold text-[11px] flex items-center justify-center space-x-1.5 shadow-xs hover:bg-purple-50 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload File / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRxUploadBanner(`Opening camera for ${activePharmacy.name}...`);
                onOpenCameraScan();
              }}
              className="py-2.5 px-3 rounded-xl bg-black/25 text-white font-extrabold text-[11px] flex items-center justify-center space-x-1.5 border border-white/25 hover:bg-black/35 transition cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Click Photo</span>
            </button>
          </div>

          {uploadedRxFile && (
            <div className="p-2.5 rounded-xl bg-white text-slate-900 flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center space-x-2 min-w-0">
                {uploadedRxFile.previewUrl ? (
                  <img
                    src={uploadedRxFile.previewUrl}
                    alt={uploadedRxFile.name}
                    className="w-9 h-9 rounded-lg object-cover border border-purple-200 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold truncate">{uploadedRxFile.name}</p>
                  <p className="text-[10px] text-emerald-700 font-bold">
                    {uploadedRxFile.isPdf ? 'PDF' : 'File'} • {uploadedRxFile.sizeLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUploadedRxFile(null);
                  setRxUploadBanner(null);
                  onClearPharmacyScan?.();
                }}
                aria-label="Remove uploaded file"
                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {rxUploadBanner && (
            <div className="flex items-center space-x-1.5 text-[10px] font-bold bg-black/20 px-2.5 py-1.5 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{rxUploadBanner}</span>
            </div>
          )}
        </div>
      </div>

      {/* Uploaded / Clicked Photo Stock Result Section */}
      {uploadedRxFile && (
        <div className="space-y-3">
          {!checkedProduct ? (
            <div className="p-4 rounded-2xl bg-white border border-purple-200 space-y-2.5 shadow-2xs">
              <p className="text-xs font-extrabold text-slate-900">
                Tap medicine visible in &ldquo;{uploadedRxFile.name}&rdquo; to check stock at {activePharmacy.name}:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['Dolo 650', 'Augmentin 625 Duo', 'Pan-D', 'Telma 40', 'Azithral 500', 'Cetaphil'].map(
                  medName => {
                    const candidate = detectProductFromUpload(medName);
                    if (!candidate) return null;
                    return (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() =>
                          setUploadedRxFile(prev =>
                            prev ? { ...prev, detectedProduct: candidate } : prev
                          )
                        }
                        className="px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200 text-[11px] font-bold text-purple-700 hover:bg-purple-100 cursor-pointer"
                      >
                        {candidate.name}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          ) : isAvailableInThisPharmacy && checkedProduct && localizedChecked ? (
            /* Item AVAILABLE in this pharmacy */
            <div className="p-4 rounded-3xl bg-emerald-50/80 border border-emerald-300 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <h3 className="text-xs font-black text-emerald-900">
                      Item Available in {activePharmacy.name}
                    </h3>
                    <p className="text-[11px] font-semibold text-emerald-700">
                      Delivery in {activeEta.deliveryMins} mins • Pickup in {activeEta.pickupMins} mins ({activePharmacy.distanceDisplay} away)
                    </p>
                  </div>
                </div>
              </div>

              <div className="max-w-[230px]">
                <ProductRecommendationCard
                  langCode={langCode}
                  product={{
                    ...checkedProduct,
                    providerPharmacyId: activePharmacy.id,
                    providerPharmacyName: `${activePharmacy.name} • ${activePharmacy.branchName}`,
                  }}
                  isWishlisted={wishlistIds.includes(checkedProduct.id)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                />
              </div>
            </div>
          ) : (
            /* Item NOT AVAILABLE in this pharmacy -> exact message + recommended nearby pharmacies with distance ETA */
            checkedProduct &&
            localizedChecked && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start space-x-3 shadow-2xs">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h3 className="text-xs font-black text-rose-800">
                      Your item is not available in this pharmacy
                    </h3>
                    <p className="text-[11px] text-rose-700 font-semibold">
                      <span data-no-translate={localizedChecked.isNativeLocalized ? 'true' : undefined}>
                        {localizedChecked.name}
                      </span>{' '}
                      is currently out of stock at {activePharmacy.name} ({activePharmacy.branchName}).
                    </p>
                  </div>
                </div>

                {/* Recommended Nearby Pharmacies Where Item IS Available */}
                <div className="p-4 rounded-3xl bg-white border border-purple-200 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600">
                        IN STOCK NEAR YOU
                      </span>
                      <h4 className="text-xs font-black text-slate-900">
                        Recommended Pharmacies with {localizedChecked.name}
                      </h4>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-extrabold text-emerald-700 shrink-0">
                      {alternativePharmacies.length} Found
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {alternativePharmacies.map(altPh => {
                      const altEta = getDistanceEta(altPh.distanceMeters);
                      return (
                        <div
                          key={altPh.id}
                          className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 space-y-2 transition"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center space-x-1.5">
                                <span className="text-xs font-black text-slate-900 truncate">
                                  {altPh.name}
                                </span>
                                <span className="text-[10px] font-bold text-amber-500 shrink-0">
                                  ★ {altPh.googleRating}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 truncate">
                                {altPh.branchName} • {altPh.distanceDisplay} from your location
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-extrabold text-emerald-700 shrink-0">
                              In Stock
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                            <span className="px-2 py-0.5 rounded-lg bg-white border border-purple-100 text-emerald-700 flex items-center space-x-1">
                              <Truck className="w-3 h-3" />
                              <span>Delivery in {altEta.deliveryMins} mins</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-white border border-purple-100 text-purple-700 flex items-center space-x-1">
                              <ShoppingBag className="w-3 h-3" />
                              <span>Pickup in {altEta.pickupMins} mins</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => onSelectPharmacy(altPh)}
                              className="flex-1 py-2 px-3 rounded-xl bg-white border border-purple-300 text-purple-700 text-[11px] font-extrabold hover:bg-purple-50 transition cursor-pointer"
                            >
                              Open Pharmacy
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onBuyNow({
                                  ...checkedProduct,
                                  providerPharmacyId: altPh.id,
                                  providerPharmacyName: `${altPh.name} • ${altPh.branchName}`,
                                  providerDistanceText: altPh.distanceDisplay,
                                })
                              }
                              className="flex-1 py-2 px-3 rounded-xl bg-purple-600 text-white text-[11px] font-extrabold hover:bg-purple-700 transition cursor-pointer"
                            >
                              Buy Now (₹{checkedProduct.price})
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Store Inventory Search */}
      <div className="relative flex items-center bg-white border border-purple-200 rounded-2xl px-3">
        <Search className="w-4 h-4 text-purple-500 shrink-0" />
        <input
          type="text"
          value={storeSearch}
          onChange={e => setStoreSearch(e.target.value)}
          placeholder={`Search products in ${activePharmacy.name}...`}
          className="w-full py-2.5 px-2 bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
        />
      </div>

      {/* Store Categories Navbar */}
      {storeCategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedStoreCategory('ALL')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold shrink-0 border transition cursor-pointer ${
              selectedStoreCategory === 'ALL'
                ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                : 'bg-white text-slate-700 border-purple-200 hover:border-purple-400'
            }`}
          >
            All ({branchOwnedCatalog.length})
          </button>
          {storeCategories.map(cat => {
            const count = branchOwnedCatalog.filter(
              p => (p.categoryName || 'Medicines') === cat
            ).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedStoreCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold shrink-0 border transition cursor-pointer ${
                  selectedStoreCategory === cat
                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                    : 'bg-white text-slate-700 border-purple-200 hover:border-purple-400'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Pharmacy Products Grid */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-black text-slate-900">
          Available Products &amp; Medicines ({pharmacyProducts.length})
        </h2>

        {pharmacyProducts.length === 0 ? (
          <div className="p-6 rounded-3xl bg-white border border-purple-200 text-center space-y-1.5 shadow-2xs">
            <Store className="w-7 h-7 text-purple-400 mx-auto" />
            <h3 className="text-xs font-black text-slate-800">
              {storeSearch.trim()
                ? `No matching products in ${activePharmacy.name}`
                : `No products added by ${activePharmacy.name} yet`}
            </h3>
            <p className="text-[11px] text-slate-500">
              Products added and stocked from this pharmacy&apos;s Owner Admin will appear live right here.
            </p>
          </div>
        ) : (
          <div
            className={`grid ${
              isDesktopSurface
                ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'
                : 'grid-cols-2 gap-3'
            } pb-4`}
          >
            {pharmacyProducts.map(product => (
              <ProductRecommendationCard
                key={`store_${product.id}`}
                langCode={langCode}
                product={{
                  ...product,
                  providerPharmacyId: activePharmacy.id,
                  providerPharmacyName: `${activePharmacy.name} • ${activePharmacy.branchName}`,
                }}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
                onViewProduct={onViewProduct}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
