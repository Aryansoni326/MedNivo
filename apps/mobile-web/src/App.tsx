import React, { useState, useEffect } from 'react';
import { SupportedLanguage, MedicineProduct } from '@mednivo/types';
import { getDictionary } from '@mednivo/i18n';
import { DeviceFrame } from './components/DeviceFrame';
import { PreAuthOnboarding } from './surfaces/patient-mobile/screens/PreAuthOnboarding';
import { AuthLandingScreen } from './surfaces/patient-mobile/screens/AuthLandingScreen';
import { MobileHomeFeed } from './surfaces/patient-mobile/screens/MobileHomeFeed';
import { MobileNearbyScreen } from './surfaces/patient-mobile/screens/MobileNearbyScreen';
import { MobileMedicineRequest } from './surfaces/patient-mobile/screens/MobileHistoryScreen';
import { MobileRequestScreen } from './surfaces/patient-mobile/screens/MobileRequestScreen';
import { MobileConcernsScreen } from './surfaces/patient-mobile/screens/MobileConcernsScreen';
import { MobileCommonMedicinesScreen } from './surfaces/patient-mobile/screens/MobileCommonMedicinesScreen';
import { CategoriesAndProductsView } from './surfaces/patient-mobile/screens/CategoriesAndProductsView';
import { PharmaciesDirectoryAndStore } from './surfaces/patient-mobile/screens/PharmaciesDirectoryAndStore';
import { WishlistView, CartView, CartItemEntry } from './surfaces/patient-mobile/screens/WishlistAndCartViews';
import { ProductPageScreen } from './surfaces/patient-mobile/screens/ProductPageScreen';
import { MobileTopNavbar } from './surfaces/patient-mobile/components/MobileTopNavbar';
import { MobileSidebar } from './surfaces/patient-mobile/components/MobileSidebar';
import { MobileBottomNav } from './surfaces/patient-mobile/components/MobileBottomNav';
import { RealCameraModal } from './surfaces/patient-mobile/components/RealCameraModal';
import { IndianLanguageModal } from './surfaces/patient-mobile/components/IndianLanguageModal';
import { LocationPickerModal } from './surfaces/patient-mobile/components/LocationPickerModal';
import { VoiceAssistantModal } from './surfaces/patient-mobile/components/VoiceAssistantModal';
import { WellnessProductDetailModal } from './surfaces/patient-mobile/components/WellnessProductDetailModal';
import { findProductAcrossAppAndBackend, findMedicinesByConcern } from './utils/productMatcher';
import { translateEntireAppDom } from './services/autoTranslate.service';
import { MedicineSearchEngine } from '../../api/src/search-engine';

import { SearchPage } from './shared/screens/SearchPage';
import { ReservationFlowPage } from './shared/screens/ReservationFlowPage';
import { NotificationCenterScreen } from './shared/screens/NotificationCenterScreen';
import { PrivacyCenterScreen } from './shared/screens/PrivacyCenterScreen';
import { ProfileDashboardScreen } from './shared/screens/ProfileDashboardScreen';
import { OrderHistoryScreen } from './shared/screens/OrderHistoryScreen';
import { HelpCenterScreen } from './shared/screens/HelpCenterScreen';
import { MedicineScannerScreen } from './shared/screens/MedicineScannerScreen';
import { PrescriptionFlowScreen } from './shared/screens/PrescriptionFlowScreen';
import { MyMedicinesDashboardScreen } from './shared/screens/MyMedicinesDashboardScreen';
import { CheckoutFlowScreen } from './shared/screens/CheckoutFlowScreen';
import { UnavailableMedicineScreen } from './shared/screens/UnavailableMedicineScreen';
import { MultiProductListPage } from './shared/screens/MultiProductListPage';
import {
  getAllConsumerStockedProducts,
  useMedNivoSaasDb,
  toConsumerWellnessProduct,
  submitCustomerMedicineRequestToSaasDb,
  syncApprovedPharmaciesIntoSaasDb,
} from './services/mednivoSaasDb';
import { mednivoApi } from './api-client/mednivoApi';
import { DesktopAppLayout } from './surfaces/patient-desktop/DesktopAppLayout';
import { DesktopLandingPage } from './surfaces/website/DesktopLandingPage';
import { DesktopAuthPage } from './surfaces/website/DesktopAuthPage';
import { LiveFulfilmentReplanCard } from './shared/components/LiveFulfilmentReplanCard';

import {
  WellnessCategory,
  WellnessProduct,
  NearbyPharmacyCardData,
  WELLNESS_CATEGORIES,
  NEARBY_PHARMACIES_DATA,
  ALL_CATALOG_PRODUCTS,
  getLocalizedProduct,
} from './data/wellnessCatalog';
import { getDisplayProductImage } from './surfaces/patient-mobile/screens/MobileConcernsScreen';
import {
  MapPin,
  CheckCircle2,
  X,
  ChevronDown,
  Heart,
  ShoppingCart,
  Mic,
  Camera,
  Menu,
  Home,
  ClipboardList,
  ShoppingBag,
  Search,
  FileText,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react';

type AppView =
  | 'auth-landing'
  | 'home'
  | 'wishlist'
  | 'cart'
  | 'my-orders'
  | 'orders'
  | 'search'
  | 'all-categories'
  | 'category-products'
  | 'all-wellness'
  | 'all-popular'
  | 'all-pharmacies'
  | 'pharmacy-store'
  | 'scanner'
  | 'prescription'
  | 'checkout'
  | 'medicines'
  | 'profile'
  | 'privacy'
  | 'help'
  | 'notifications'
  | 'reserve'
  | 'demand'
  | 'request'
  | 'all-concerns'
  | 'common-medicines'
  | 'product-detail'
  | 'multi-list'
  | 'desktop';

const DUMMY_LOCATIONS = [
  'Vastrapur, Ahmedabad - 380015',
  'Navrangpura, Ahmedabad - 380009',
  'Satellite, Ahmedabad - 380015',
  'Bodakdev, Ahmedabad - 380054',
];

const SESSION_STORAGE_KEY = 'mednivo_session_v1';
const NAV_STORAGE_KEY = 'mednivo_nav_state_v1';
const desktopSearchEngine = new MedicineSearchEngine();

interface SavedSessionData {
  isAuthenticated?: boolean;
  userName?: string;
  userContact?: string;
  regionalLangCode?: string;
  lang?: SupportedLanguage;
  locationText?: string;
  savedLocations?: string[];
  wishlistIds?: string[];
  cartItems?: CartItemEntry[];
  fulfillmentMode?: 'delivery' | 'pickup';
  medicineRequests?: MobileMedicineRequest[];
}

interface SavedNavState {
  activeView?: AppView;
  desktopScreen?: 'landing' | 'preauth' | 'login' | 'register' | 'app' | 'partner';
  selectedPharmacyId?: string;
  selectedConcernId?: string | null;
  searchInitialQuery?: string;
  reserveMedicineId?: string;
}

function readSavedSession(): SavedSessionData {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function readSavedNavState(): SavedNavState {
  try {
    if (typeof sessionStorage === 'undefined') return {};
    const raw = sessionStorage.getItem(NAV_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function App() {
  const getInitialParams = () => {
    const savedSession = readSavedSession();
    const savedNav = readSavedNavState();

    if (typeof window === 'undefined') {
      return {
        view: 'auth-landing' as AppView,
        lang: 'en' as SupportedLanguage,
        regionalLangCode: 'en',
        mobileFrame: true,
        isAuthenticated: false,
        hasRestoredSession: false,
        savedSession,
        savedNav,
      };
    }
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang') as SupportedLanguage | null;
    const modeParam = params.get('mode');
    const viewParam = params.get('view');
    const defaultSurface = (import.meta.env.VITE_DEFAULT_SURFACE as string | undefined)?.trim().toLowerCase();
    const port = window.location.port;
    const hostname = window.location.hostname.toLowerCase();
    const pathname = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    const compactPath = pathname.replace(/-/g, '');
    const isAdminRoute =
      compactPath === '/superadmin' ||
      compactPath === '/superstaffadmin' ||
      compactPath === '/owneradmin';
    const isPharmacyWebsite =
      hostname === 'pharmacy.mednivo.com' ||
      hostname.startsWith('pharmacy.') ||
      pathname === '/pharmacy';
    const isPatientWebsite =
      hostname === 'mednivo.com' ||
      hostname === 'www.mednivo.com';

    const lang = urlLang || savedSession.lang || 'en';
    const regionalLangCode = urlLang || savedSession.regionalLangCode || lang || 'en';

    if (
      viewParam === 'partner' ||
      viewParam === 'pharmacy' ||
      port === '3002' ||
      isAdminRoute ||
      (!viewParam && !isPharmacyWebsite && !isPatientWebsite && defaultSurface === 'pharmaos')
    ) {
      return {
        view: 'desktop' as AppView,
        desktopScreen: 'partner' as const,
        lang,
        regionalLangCode,
        mobileFrame: false,
        isAuthenticated: Boolean(savedSession.isAuthenticated),
        hasRestoredSession: false,
        savedSession,
        savedNav,
      };
    }

    if (
      viewParam === 'desktop' ||
      viewParam === 'website' ||
      port === '3001' ||
      isPatientWebsite ||
      isPharmacyWebsite ||
      (!viewParam && defaultSurface === 'website')
    ) {
      const restoredDesktopApp = Boolean(savedSession.isAuthenticated && savedNav.desktopScreen === 'app');
      return {
        view: (restoredDesktopApp && savedNav.activeView && savedNav.activeView !== 'desktop' && savedNav.activeView !== 'auth-landing'
          ? savedNav.activeView
          : restoredDesktopApp
            ? 'home'
            : 'desktop') as AppView,
        desktopScreen: (restoredDesktopApp ? 'app' : 'landing') as 'landing' | 'app',
        lang,
        regionalLangCode,
        mobileFrame: false,
        isAuthenticated: Boolean(savedSession.isAuthenticated),
        hasRestoredSession: false,
        savedSession,
        savedNav,
      };
    }

    let initialView: AppView = savedSession.isAuthenticated
      ? savedNav.activeView && savedNav.activeView !== 'auth-landing'
        ? savedNav.activeView
        : 'home'
      : 'auth-landing';
    let isAuth = Boolean(savedSession.isAuthenticated);

    if (modeParam === 'home') {
      initialView = 'home';
      isAuth = true;
    } else if (modeParam === 'demand' || modeParam === 'radar') {
      initialView = 'demand';
      isAuth = true;
    } else if (modeParam === 'checkout' || modeParam === 'delivery') {
      initialView = 'checkout';
      isAuth = true;
    } else if (modeParam === 'medicines' || modeParam === 'adherence') {
      initialView = 'medicines';
      isAuth = true;
    } else if (modeParam === 'scanner' || modeParam === 'scan') {
      initialView = 'scanner';
      isAuth = true;
    } else if (modeParam === 'prescription' || modeParam === 'rx') {
      initialView = 'prescription';
      isAuth = true;
    } else if (modeParam === 'search') {
      initialView = 'search';
      isAuth = true;
    } else if (modeParam === 'reserve' || modeParam === 'reservation') {
      initialView = 'reserve';
      isAuth = true;
    } else if (modeParam === 'privacy') {
      initialView = 'privacy';
      isAuth = true;
    } else if (modeParam === 'orders') {
      initialView = 'orders';
      isAuth = true;
    }

    return {
      view: initialView,
      lang,
      regionalLangCode,
      mobileFrame: true,
      isAuthenticated: isAuth,
      hasRestoredSession: Boolean(savedSession.isAuthenticated && !modeParam),
      savedSession,
      savedNav,
    };
  };

  const initial = getInitialParams();

  // Light theme only across mobile and desktop app
  const isDark = false;
  const setIsDark = (_val: boolean) => {};
  const [lang, setLang] = useState<SupportedLanguage>(initial.lang);
  const [regionalLangCode, setRegionalLangCode] = useState<string>(initial.regionalLangCode || 'en');
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [isRefreshingSession, setIsRefreshingSession] = useState<boolean>(initial.hasRestoredSession);
  const [saasDb] = useMedNivoSaasDb();
  const [isMobileView, setIsMobileView] = useState<boolean>(initial.mobileFrame);
  const [activeView, setActiveView] = useState<AppView>(initial.view);
  const [desktopScreen, setDesktopScreen] = useState<'landing' | 'preauth' | 'login' | 'register' | 'app' | 'partner'>(
    'desktopScreen' in initial && initial.desktopScreen ? initial.desktopScreen : 'landing'
  );

  // Auth & User State (hydrated from localStorage)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(initial.isAuthenticated);
  const [userName, setUserName] = useState<string>(initial.savedSession.userName || 'Aarav Mehta');
  const [userContact, setUserContact] = useState<string>(initial.savedSession.userContact || '+91 9876543210');

  // Navigation & Drawer State
  const [preAuthStep, setPreAuthStep] = useState<'language' | 'location' | 'auth'>('language');
  const [viewHistory, setViewHistory] = useState<AppView[]>([]);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState<string>(initial.savedNav.searchInitialQuery || '');
  const [desktopSearchQuery, setDesktopSearchQuery] = useState<string>('');
  const [isDesktopSearchFocused, setIsDesktopSearchFocused] = useState<boolean>(false);
  const [voiceMatchedMedicine, setVoiceMatchedMedicine] = useState<MedicineProduct | null>(null);
  const [selectedWellnessDetail, setSelectedWellnessDetail] = useState<WellnessProduct | null>(null);
  const [selectedProductPage, setSelectedProductPage] = useState<WellnessProduct | null>(null);
  const [reserveMedicineId, setReserveMedicineId] = useState<string>(initial.savedNav.reserveMedicineId || 'med_001');
  const [selectedConcernId, setSelectedConcernId] = useState<string | null>(initial.savedNav.selectedConcernId ?? null);
  const [medicineRequests, setMedicineRequests] = useState<MobileMedicineRequest[]>(
    initial.savedSession.medicineRequests || []
  );
  const [requestInitialMedicine, setRequestInitialMedicine] = useState<string>('');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<'global' | 'pharmacy-store'>('global');
  const [pharmacyScanInput, setPharmacyScanInput] = useState<{
    imageUrl?: string;
    fileName: string;
    detectedQuery: string;
    timestamp: number;
  } | null>(null);
  const [savedLocations, setSavedLocations] = useState<string[]>(
    initial.savedSession.savedLocations && initial.savedSession.savedLocations.length > 0
      ? initial.savedSession.savedLocations
      : DUMMY_LOCATIONS
  );
  const [locationText, setLocationText] = useState<string>(
    initial.savedSession.locationText || DUMMY_LOCATIONS[0]
  );
  const [isLocationPickerOpen, setIsLocationPickerOpen] = useState<boolean>(false);

  const navigateTo = (nextView: AppView) => {
    setActiveView(prev => {
      if (prev === nextView) return prev;
      setViewHistory(hist => [...hist, prev]);
      return nextView;
    });
  };

  const goBack = () => {
    setViewHistory(hist => {
      if (hist.length > 0) {
        const prev = hist[hist.length - 1];
        setActiveView(prev);
        return hist.slice(0, -1);
      }
      setActiveView('home');
      return hist;
    });
  };

  // Category & Pharmacy Selection
  const [selectedCategory, setSelectedCategory] = useState<WellnessCategory | null>(WELLNESS_CATEGORIES[0]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<NearbyPharmacyCardData | null>(() => {
    const id = initial.savedNav.selectedPharmacyId;
    return (id && NEARBY_PHARMACIES_DATA.find(p => p.id === id)) || NEARBY_PHARMACIES_DATA[0];
  });

  // Wishlist & Cart State
  const [wishlistIds, setWishlistIds] = useState<string[]>(
    initial.savedSession.wishlistIds || ['wp_soap_01', 'wp_skin_01']
  );
  const [cartItems, setCartItems] = useState<CartItemEntry[]>(initial.savedSession.cartItems || []);
  const [fulfillmentMode, setFulfillmentMode] = useState<'delivery' | 'pickup'>(
    initial.savedSession.fulfillmentMode || 'delivery'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const t = getDictionary(lang);

  // Sync only APPROVED MedNivo-registered pharmacies into Discover & Website directory
  useEffect(() => {
    let active = true;
    mednivoApi
      .getApprovedPharmaciesDirectory()
      .then((res) => {
        if (active && Array.isArray(res?.pharmacies)) {
          syncApprovedPharmaciesIntoSaasDb(res.pharmacies);
        }
      })
      .catch(() => {
        // ignore network errors when API is offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Brief 450ms branded refresh loader when restoring a logged-in session on page reload
  useEffect(() => {
    if (!isRefreshingSession) return;
    const timer = setTimeout(() => {
      setIsRefreshingSession(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [isRefreshingSession]);

  // Persist user login session, preferences, cart, and wishlist in localStorage (survives app close -> lands on home)
  useEffect(() => {
    try {
      if (typeof localStorage === 'undefined') return;
      const payload: SavedSessionData = {
        isAuthenticated,
        userName,
        userContact,
        regionalLangCode,
        lang,
        locationText,
        savedLocations,
        wishlistIds,
        cartItems,
        fulfillmentMode,
        medicineRequests,
      };
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [
    isAuthenticated,
    userName,
    userContact,
    regionalLangCode,
    lang,
    locationText,
    savedLocations,
    wishlistIds,
    cartItems,
    fulfillmentMode,
    medicineRequests,
  ]);

  // Persist current active page in sessionStorage (survives refresh so user stays on exact same page; clears on app/tab close -> redirects to home)
  useEffect(() => {
    try {
      if (typeof sessionStorage === 'undefined') return;
      if (!isAuthenticated) {
        sessionStorage.removeItem(NAV_STORAGE_KEY);
        return;
      }
      const navPayload: SavedNavState = {
        activeView,
        desktopScreen,
        selectedPharmacyId: selectedPharmacy?.id,
        selectedConcernId,
        searchInitialQuery,
        reserveMedicineId,
      };
      sessionStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(navPayload));
    } catch {
      // ignore storage errors
    }
  }, [isAuthenticated, activeView, desktopScreen, selectedPharmacy?.id, selectedConcernId, searchInitialQuery, reserveMedicineId]);

  // Enforce light theme on document root
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Translate entire app DOM whenever regionalLangCode or view changes, plus MutationObserver for dynamic content
  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (regionalLangCode === 'en') {
      setIsTranslating(false);
      translateEntireAppDom('en');
      const raf = requestAnimationFrame(() => translateEntireAppDom('en'));
      return () => cancelAnimationFrame(raf);
    }

    let timeoutId: ReturnType<typeof setTimeout>;
    const runTranslate = async () => {
      setIsTranslating(true);
      await translateEntireAppDom(regionalLangCode);
      setIsTranslating(false);
    };

    runTranslate();

    const root = document.getElementById('root');
    if (!root) return;

    const observer = new MutationObserver(() => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        translateEntireAppDom(regionalLangCode);
      }, 80);
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [regionalLangCode, activeView, isAuthenticated]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2400);
  };

  const handleToggleWishlist = (product: WellnessProduct) => {
    setWishlistIds(prev => {
      const exists = prev.includes(product.id);
      if (exists) {
        showToast(`Removed ${product.brand} from Wishlist`);
        return prev.filter(id => id !== product.id);
      } else {
        showToast(`Saved ${product.brand} to Wishlist`);
        return [...prev, product.id];
      }
    });
  };

  const handleAddToCart = (
    product: WellnessProduct,
    quantity: number = 1,
    purchaseMode: 'pack' | 'unit' = 'pack'
  ) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        return prev.map(i =>
          i.product.id === product.id
            ? { ...i, quantity: i.quantity + quantity, purchaseMode }
            : i
        );
      }
      return [...prev, { product, quantity, purchaseMode }];
    });
    showToast(
      `Added ${quantity} ${purchaseMode === 'unit' ? 'unit(s) of ' : ''}${product.brand} to Cart`
    );
  };

  const handleBuyNow = (
    product: WellnessProduct,
    quantity: number = 1,
    purchaseMode: 'pack' | 'unit' = 'pack'
  ) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        return prev.map(i =>
          i.product.id === product.id
            ? { ...i, quantity: quantity > 1 ? quantity : i.quantity, purchaseMode }
            : i
        );
      }
      return [...prev, { product, quantity, purchaseMode }];
    });
    navigateTo('cart');
  };

  const handleChangePurchaseMode = (productId: string, mode: 'pack' | 'unit') => {
    setCartItems(prev =>
      prev.map(item => (item.product.id === productId ? { ...item, purchaseMode: mode } : item))
    );
  };

  const handleBuyMedicineProduct = (
    med: MedicineProduct,
    quantity: number,
    purchaseMode: 'pack' | 'unit'
  ) => {
    const mapped = ALL_CATALOG_PRODUCTS.find(p => p.id === med.id);
    if (mapped) {
      handleBuyNow(mapped, quantity, purchaseMode);
    }
  };

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    setCartItems(prev =>
      prev
        .map(item => (item.product.id === productId ? { ...item, quantity: item.quantity + delta } : item))
        .filter(item => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems(prev => prev.filter(item => item.product.id !== productId));
  };

  const openProductPage = (product: WellnessProduct) => {
    setSelectedProductPage(product);
    navigateTo('product-detail');
  };

  const medicineToWellnessProduct = (med: MedicineProduct): WellnessProduct => {
    const existing = ALL_CATALOG_PRODUCTS.find(
      p => p.id === med.id || p.name.toLowerCase().includes(med.brandName.toLowerCase())
    );
    if (existing) return existing;
    const discounted = Math.max(10, Math.round(med.mrp * 0.85));
    return {
      id: med.id,
      name: `${med.brandName} (${med.strength})`,
      brand: med.manufacturer || med.brandName,
      categoryId: 'medicine',
      categoryName: med.therapeuticCategory || 'Medicine',
      price: discounted,
      mrp: med.mrp,
      discountPercent: Math.max(0, Math.round(((med.mrp - discounted) / med.mrp) * 100)),
      packSize: med.packSize || 'Strip of 10 Tablets',
      unitsPerPack: med.unitsPerPack || 10,
      rxRequired: med.rxRequired,
      description: `${med.genericName} • ${med.dosageForm} • ${med.therapeuticCategory || 'Prescription & OTC Medicine'}`,
      rating: 4.8,
      reviewCount: 420,
      images: [
        'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=400&q=80',
        'https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=400&q=80',
      ],
      providerPharmacyId: 'branch_01',
      providerPharmacyName: 'Apollo Pharmacy • Navrangpura',
      providerDistanceText: '450 m',
      weeklyOrders: 140,
      repeatBuyRate: 0.72,
    };
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const currentPatientView: AppView =
    activeView === 'desktop' || activeView === 'auth-landing' ? 'home' : activeView;

  const renderAuthenticatedScreens = (isDesktopShell = false) => (
    <>
      {currentPatientView === 'home' && (
        <MobileHomeFeed
          langCode={regionalLangCode}
          locationText={locationText}
          hideTopSearchBar={isDesktopShell}
          isDesktopSurface={isDesktopShell}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onViewProduct={openProductPage}
          onOpenCameraScan={() => {
            setCameraMode('global');
            setIsCameraOpen(true);
          }}
          onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
          onOpenRequest={() => navigateTo('request')}
          onSelectConcern={concernId => {
            setSelectedConcernId(concernId);
            navigateTo('all-concerns');
          }}
          onViewAllConcerns={() => {
            setSelectedConcernId(null);
            navigateTo('all-concerns');
          }}
          onViewAllCommonMedicines={() => navigateTo('common-medicines')}
          onSelectPharmacy={ph => {
            setSelectedPharmacy(ph);
            navigateTo('pharmacy-store');
          }}
          onNavigateNearby={() => navigateTo('all-pharmacies')}
          onOpenMedicines={() => navigateTo('medicines')}
          onOpenDemand={() => navigateTo('demand')}
          onOpenHelp={() => navigateTo('help')}
        />
      )}

      {currentPatientView === 'multi-list' && (
        <div className="flex-1 overflow-y-auto bg-[#FAF8FF]">
          <MultiProductListPage
            sourceSurface={isMobileView ? 'MOBILE_APP' : 'WEBSITE'}
            onBack={goBack}
            onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
            onOrderCompleted={rec => {
              showToast(`Order ${rec.id} sent to ${rec.pharmaciesCount} pharmacy(ies)!`);
            }}
          />
        </div>
      )}

      {currentPatientView === 'all-concerns' && (
        <MobileConcernsScreen
          langCode={regionalLangCode}
          isDesktopSurface={isDesktopShell}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          selectedConcernId={selectedConcernId}
          onSelectConcern={id => setSelectedConcernId(id)}
          onBack={() => {
            setSelectedConcernId(null);
            goBack();
          }}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onViewProduct={openProductPage}
          onOpenRequest={() => navigateTo('request')}
          onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
        />
      )}

      {currentPatientView === 'common-medicines' && (
        <MobileCommonMedicinesScreen
          langCode={regionalLangCode}
          isDesktopSurface={isDesktopShell}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onBack={goBack}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onViewProduct={openProductPage}
          onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
        />
      )}

      {currentPatientView === 'all-pharmacies' && (
        <MobileNearbyScreen
          locationText={locationText}
          onBack={goBack}
          onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
          onSelectPharmacy={ph => {
            setSelectedPharmacy(ph);
            navigateTo('pharmacy-store');
          }}
          onOpenRequest={() => navigateTo('request')}
        />
      )}

      {currentPatientView === 'pharmacy-store' && (
        <PharmaciesDirectoryAndStore
          langCode={regionalLangCode}
          locationText={locationText}
          isDesktopSurface={isDesktopShell}
          mode="pharmacy-store"
          selectedPharmacy={selectedPharmacy}
          wishlistIds={wishlistIds}
          pharmacyScanInput={pharmacyScanInput}
          onClearPharmacyScan={() => setPharmacyScanInput(null)}
          onBack={goBack}
          onSelectPharmacy={ph => {
            setSelectedPharmacy(ph);
            navigateTo('pharmacy-store');
          }}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onViewProduct={openProductPage}
          onOpenRxFlow={() => navigateTo('prescription')}
          onOpenCameraScan={() => {
            setCameraMode('pharmacy-store');
            setIsCameraOpen(true);
          }}
        />
      )}

      {(currentPatientView === 'my-orders' || currentPatientView === 'orders') && (
        <OrderHistoryScreen
          onBack={goBack}
          isDesktopSurface={isDesktopShell}
          initialTab={currentPatientView === 'orders' ? 'history' : 'orders'}
          langCode={regionalLangCode}
          requests={medicineRequests}
          wishlistIds={wishlistIds}
          cartItems={cartItems}
          fulfillmentMode={fulfillmentMode}
          onChangeFulfillmentMode={setFulfillmentMode}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onUpdateCartQuantity={handleUpdateCartQuantity}
          onChangePurchaseMode={handleChangePurchaseMode}
          onRemoveCartItem={handleRemoveCartItem}
          onProceedToCheckout={() => navigateTo('checkout')}
          onCreateNewRequest={() => navigateTo('request')}
          onReReserve={medName => {
            setSearchInitialQuery(medName);
            setVoiceMatchedMedicine(null);
            navigateTo('search');
          }}
          t={t}
        />
      )}

      {currentPatientView === 'request' && (
        <MobileRequestScreen
          locationText={locationText}
          requests={medicineRequests}
          initialMedicineName={requestInitialMedicine}
          onClearInitialMedicine={() => setRequestInitialMedicine('')}
          onRemoveRequest={reqId =>
            setMedicineRequests(prev => prev.filter(r => r.id !== reqId))
          }
          onBack={goBack}
          onChangeLocation={() => setIsLocationPickerOpen(true)}
          onOpenCamera={() => setIsCameraOpen(true)}
          onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
          onSendRequest={({ medicines, attachmentLabel }) => {
            const newReq: MobileMedicineRequest = {
              id: `req_${Date.now()}`,
              medicines: medicines.length > 0 ? medicines : ['Prescription Photo'],
              attachmentLabel,
              locationText,
              status: 'found',
              matchedStoresCount: 3,
              createdAt: 'Just now',
            };
            setMedicineRequests(prev => [newReq, ...prev]);
            submitCustomerMedicineRequestToSaasDb({
              medicines: medicines.length > 0 ? medicines : ['Dolo 650'],
              attachmentLabel,
              locationText,
              sourceSurface: isMobileView ? 'MOBILE_APP' : 'WEBSITE',
              patientAlias: userName || 'MedNivo Patient',
            });
            showToast('Broadcast sent to nearby stores for live stock check!');
          }}
        />
      )}

      {(currentPatientView === 'all-categories' ||
        currentPatientView === 'category-products' ||
        currentPatientView === 'all-wellness' ||
        currentPatientView === 'all-popular') && (
        <CategoriesAndProductsView
          langCode={regionalLangCode}
          isDesktopSurface={isDesktopShell}
          mode={currentPatientView}
          selectedCategory={selectedCategory}
          wishlistIds={wishlistIds}
          onBack={goBack}
          onSelectCategory={cat => {
            setSelectedCategory(cat);
            navigateTo('category-products');
          }}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onViewProduct={openProductPage}
        />
      )}

      {currentPatientView === 'wishlist' && (
        <WishlistView
          langCode={regionalLangCode}
          isDesktopSurface={isDesktopShell}
          wishlistIds={wishlistIds}
          cartCount={totalCartCount}
          onBack={goBack}
          onOpenCart={() => navigateTo('cart')}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
          onViewProduct={openProductPage}
        />
      )}

      {currentPatientView === 'product-detail' && selectedProductPage && (
        <ProductPageScreen
          langCode={regionalLangCode}
          product={selectedProductPage}
          isWishlisted={wishlistIds.includes(selectedProductPage.id)}
          onBack={goBack}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
        />
      )}

      {currentPatientView === 'cart' && (
        <CartView
          langCode={regionalLangCode}
          cartItems={cartItems}
          fulfillmentMode={fulfillmentMode}
          onChangeFulfillmentMode={setFulfillmentMode}
          onBack={goBack}
          onOpenWishlist={() => navigateTo('wishlist')}
          onUpdateQuantity={handleUpdateCartQuantity}
          onChangePurchaseMode={handleChangePurchaseMode}
          onRemoveItem={handleRemoveCartItem}
          onProceedToCheckout={() => navigateTo('checkout')}
        />
      )}

      {currentPatientView === 'search' && (
        <SearchPage
          onBackToOnboarding={goBack}
          lang={lang}
          initialQuery={searchInitialQuery}
          initialSelectedProduct={voiceMatchedMedicine}
          onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
          onSmartReserve={med => {
            setReserveMedicineId(med.id);
            navigateTo('reserve');
          }}
          onBuyMedicine={handleBuyMedicineProduct}
          onViewMedicinePage={med => openProductPage(medicineToWellnessProduct(med))}
        />
      )}

      {currentPatientView === 'scanner' && (
        <MedicineScannerScreen
          onBack={goBack}
          onNavigateToPharmacies={() => navigateTo('all-pharmacies')}
          onNavigateToSearch={q => {
            setSearchInitialQuery(q);
            setVoiceMatchedMedicine(null);
            navigateTo('search');
          }}
        />
      )}

      {currentPatientView === 'prescription' && (
        <PrescriptionFlowScreen
          onBack={goBack}
          initialStep="capture"
          onProceedToReservation={() => navigateTo('reserve')}
        />
      )}

      {currentPatientView === 'checkout' && (
        <CheckoutFlowScreen
          onBackToHome={goBack}
          cartItems={cartItems}
          initialFulfillmentMode={fulfillmentMode}
          selectedBranchId={selectedPharmacy?.id}
          customerName={userName}
          customerPhone={userContact}
          locationText={locationText}
          sourceSurface={isMobileView ? 'MOBILE_APP' : 'WEBSITE'}
          onOrderCompleted={ord => {
            setCartItems([]);
            showToast(`Order ${ord.orderNumber} sent to ${ord.pharmacyName}! Cart cleared.`);
          }}
          onViewOrders={() => navigateTo('my-orders')}
        />
      )}

      {currentPatientView === 'medicines' && (
        <MyMedicinesDashboardScreen
          onBack={goBack}
          onNavigateToSearch={q => {
            setSearchInitialQuery(q);
            setVoiceMatchedMedicine(null);
            navigateTo('search');
          }}
          onNavigateToScanner={() => navigateTo('scanner')}
          onNavigateToPrescription={() => navigateTo('prescription')}
          onNavigateToReservation={() => navigateTo('reserve')}
        />
      )}

      {currentPatientView === 'profile' && (
        <ProfileDashboardScreen
          onBack={goBack}
          onNavigateToPrivacy={() => navigateTo('privacy')}
          onNavigateToOrders={() => navigateTo('my-orders')}
          onNavigateToReservations={() => navigateTo('reserve')}
          onNavigateToHelp={() => navigateTo('help')}
          currentLang={lang}
          onChangeLanguage={setLang}
          t={t}
        />
      )}

      {currentPatientView === 'privacy' && (
        <PrivacyCenterScreen
          onBack={goBack}
          currentLang={lang}
          t={t}
        />
      )}

      {currentPatientView === 'help' && (
        <HelpCenterScreen onBack={goBack} t={t} />
      )}

      {currentPatientView === 'notifications' && (
        <NotificationCenterScreen
          onBack={goBack}
          onNavigateToReservation={() => navigateTo('reserve')}
          onNavigateToSearch={q => {
            if (q) setSearchInitialQuery(q);
            setVoiceMatchedMedicine(null);
            navigateTo('search');
          }}
          t={t}
        />
      )}

      {currentPatientView === 'reserve' && (
        <ReservationFlowPage
          initialMedicineId={reserveMedicineId}
          currentLanguage={lang}
          onNavigateHome={() => navigateTo('home')}
          onNavigatePharmacies={goBack}
          onNavigateSearch={() => navigateTo('search')}
        />
      )}

      {currentPatientView === 'demand' && (
        <UnavailableMedicineScreen
          onBackToHome={goBack}
          onNavigateToReservation={() => navigateTo('reserve')}
          onNavigateToCheckout={() => navigateTo('checkout')}
        />
      )}
    </>
  );

  const renderAuthenticatedModals = () => (
    <>
      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        defaultLangCode={regionalLangCode}
        onExecuteIntent={async result => {
          if (result.action === 'upload-rx') {
            setIsCameraOpen(true);
            return;
          }
          if (result.action === 'nearby') {
            navigateTo('all-pharmacies');
            return;
          }
          if (result.action === 'request') {
            if (result.query?.trim()) {
              setRequestInitialMedicine(result.query.trim());
            }
            navigateTo('request');
            return;
          }
          if (result.matchedMedicine) {
            const product = medicineToWellnessProduct(result.matchedMedicine);
            showToast(`Opening "${product.name}"`);
            openProductPage(product);
            return;
          }
          if (result.matchedWellnessProduct) {
            showToast(`Opening "${result.matchedWellnessProduct.name}"`);
            openProductPage(result.matchedWellnessProduct);
            return;
          }
          if (result.action === 'concern-products' && result.concernResult) {
            setSelectedConcernId(result.concernResult.concernId);
            showToast(`Showing medicines for "${result.concernResult.concernLabel}"`);
            navigateTo('all-concerns');
            return;
          }
          if (result.action === 'category' && result.categoryId) {
            const matchedCat =
              WELLNESS_CATEGORIES.find(c => c.id === result.categoryId) ||
              WELLNESS_CATEGORIES[0];
            setSelectedCategory(matchedCat);
            navigateTo('category-products');
            return;
          }

          const queryText = result.query || result.transcript;
          const match = await findProductAcrossAppAndBackend(queryText);
          if (match.medicine) {
            const product = medicineToWellnessProduct(match.medicine);
            showToast(`Opening "${product.name}"`);
            openProductPage(product);
          } else if (match.wellnessProduct) {
            showToast(`Opening "${match.wellnessProduct.name}"`);
            openProductPage(match.wellnessProduct);
          } else {
            setSearchInitialQuery(match.normalizedQuery || queryText);
            setVoiceMatchedMedicine(null);
            showToast(`Voice search: "${match.normalizedQuery || queryText}"`);
            navigateTo('search');
          }
        }}
      />

      <WellnessProductDetailModal
        langCode={regionalLangCode}
        product={selectedWellnessDetail}
        isWishlisted={selectedWellnessDetail ? wishlistIds.includes(selectedWellnessDetail.id) : false}
        onClose={() => setSelectedWellnessDetail(null)}
        onToggleWishlist={handleToggleWishlist}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <MobileSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        currentLangCode={regionalLangCode}
        onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
        userName={userName}
        userContact={userContact}
        wishlistCount={wishlistIds.length}
        cartCount={totalCartCount}
        unreadCount={1}
        onNavigate={tab => navigateTo(tab as AppView)}
        onLogout={() => {
          try {
            localStorage.removeItem(SESSION_STORAGE_KEY);
            sessionStorage.removeItem(NAV_STORAGE_KEY);
          } catch {
            // ignore
          }
          setIsAuthenticated(false);
          setPreAuthStep('language');
          setViewHistory([]);
          setActiveView('auth-landing');
          setDesktopScreen('landing');
        }}
      />

      <IndianLanguageModal
        isOpen={isLanguageModalOpen}
        onClose={() => setIsLanguageModalOpen(false)}
        currentLangCode={regionalLangCode}
        onSelectLanguage={selected => {
          setRegionalLangCode(selected.code);
          if (selected.code === 'en' || selected.code === 'gu' || selected.code === 'hi') {
            setLang(selected.code);
          }
          showToast(`Language changed to ${selected.nativeName}`);
        }}
      />

      {isTranslating && (
        <div
          data-no-translate="true"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-purple-600 text-white text-[11px] font-bold shadow-lg animate-pulse"
        >
          Translating app...
        </div>
      )}

      <RealCameraModal
        isOpen={isCameraOpen}
        onClose={() => {
          setIsCameraOpen(false);
          setCameraMode('global');
        }}
        onSearchWithImage={async (img, detectedQuery) => {
          if (cameraMode === 'pharmacy-store') {
            setPharmacyScanInput({
              imageUrl: img,
              fileName: detectedQuery || 'Captured Medicine Photo',
              detectedQuery: detectedQuery || 'Dolo 650',
              timestamp: Date.now(),
            });
            showToast(`Checking "${detectedQuery}" in pharmacy...`);
            return;
          }
          const match = await findProductAcrossAppAndBackend(detectedQuery);
          if (match.medicine) {
            const product = medicineToWellnessProduct(match.medicine);
            showToast(`Scanned "${product.name}"`);
            openProductPage(product);
            return;
          }
          if (match.wellnessProduct) {
            showToast(`Scanned "${match.wellnessProduct.name}"`);
            openProductPage(match.wellnessProduct);
            return;
          }
          setSearchInitialQuery(match.normalizedQuery || detectedQuery);
          setVoiceMatchedMedicine(null);
          showToast(`Image scanned - searching "${detectedQuery}"`);
          navigateTo('search');
        }}
      />

      <LocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        currentLocation={locationText}
        savedLocations={savedLocations}
        onSelectLocation={(loc, addToSaved) => {
          setLocationText(loc);
          if (addToSaved && !savedLocations.includes(loc)) {
            setSavedLocations(prev => [loc, ...prev]);
          }
          showToast(`Location set to ${loc.split(',')[0]}`);
        }}
        onUpdateSavedLocation={(index, updatedLoc) => {
          const previousLoc = savedLocations[index];
          setSavedLocations(prev => prev.map((item, i) => (i === index ? updatedLoc : item)));
          if (locationText === previousLoc) {
            setLocationText(updatedLoc);
          }
          showToast(`Address updated to ${updatedLoc.split(',')[0]}`);
        }}
        onDeleteSavedLocation={index => {
          const removedLoc = savedLocations[index];
          const nextList = savedLocations.filter((_, i) => i !== index);
          setSavedLocations(nextList);
          if (locationText === removedLoc) {
            setLocationText(nextList[0] || 'Select Delivery Location');
          }
          showToast('Address deleted');
        }}
      />
    </>
  );

  // Desktop View: Professional Landing Page -> Language -> Live Location -> Login/Register -> Full Desktop Patient Web App
  if (!isMobileView || activeView === 'desktop') {
    if (desktopScreen === 'preauth') {
      return (
        <div
          key={`${regionalLangCode}_desktop_preauth`}
          className="min-h-screen bg-[#FAF8FF] text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6"
        >
          <div className="w-full max-w-lg rounded-3xl bg-white border border-purple-200 shadow-2xl shadow-purple-500/15 overflow-hidden flex flex-col">
            {preAuthStep === 'language' && (
              <div className="px-6 pt-4 flex items-center justify-between border-b border-purple-50 pb-3 bg-[#FAF8FF]/60">
                <button
                  type="button"
                  onClick={() => setDesktopScreen('landing')}
                  className="text-xs font-extrabold text-purple-700 hover:text-purple-900 cursor-pointer"
                >
                  ← Back to Website
                </button>
                <span className="text-[11px] font-bold text-slate-500">
                  Quick Setup Before Login
                </span>
              </div>
            )}
            <PreAuthOnboarding
              step={preAuthStep === 'location' ? 'location' : 'language'}
              currentLangCode={regionalLangCode}
              currentLocation={locationText}
              onSelectLanguage={selected => {
                setRegionalLangCode(selected.code);
                if (selected.code === 'en' || selected.code === 'gu' || selected.code === 'hi') {
                  setLang(selected.code);
                }
                showToast(`Language set to ${selected.nativeName}`);
              }}
              onCompleteLanguage={() => {
                setPreAuthStep('auth');
                setDesktopScreen('login');
              }}
              onSelectLocation={loc => {
                setLocationText(loc);
                if (!savedLocations.includes(loc)) {
                  setSavedLocations(prev => [loc, ...prev]);
                }
                showToast('Exact live location updated');
              }}
              onCompleteLocation={() => {
                setPreAuthStep('auth');
                setDesktopScreen('login');
              }}
              onBackToLanguage={() => setPreAuthStep('language')}
            />
          </div>
        </div>
      );
    }

    if (desktopScreen === 'login' || desktopScreen === 'register') {
      return (
        <DesktopAuthPage
          key={`${regionalLangCode}_auth`}
          initialMode={desktopScreen}
          isDark={isDark}
          onToggleTheme={() => setIsDark(!isDark)}
          onBackToLanding={() => {
            setPreAuthStep('language');
            setDesktopScreen('preauth');
          }}
          onAuthSuccess={user => {
            setUserName(user.name);
            setUserContact(user.contact);
            setIsAuthenticated(true);
            setViewHistory([]);
            setActiveView('home');
            setDesktopScreen('app');
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
              requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }));
            }
          }}
        />
      );
    }

    if (desktopScreen === 'partner') {
      return (
        <DesktopAppLayout
          key={`${regionalLangCode}_desktop_app_partner`}
          currentLang={lang}
          onChangeLang={setLang}
          isDark={isDark}
          onToggleDark={() => setIsDark(!isDark)}
          onNavigateLanding={() => setDesktopScreen('landing')}
          initialWorkspace="partner"
        />
      );
    }

    if (desktopScreen === 'app' && isAuthenticated) {
      const sidebarNavItems: Array<{
        id: string;
        label: string;
        icon: React.ReactNode;
        isActive: boolean;
        badge?: number;
        onClick: () => void;
      }> = [
        {
          id: 'home',
          label: 'Home',
          icon: <Home className="w-5 h-5" />,
          isActive: currentPatientView === 'home' && !isVoiceModalOpen,
          onClick: () => navigateTo('home'),
        },
        {
          id: 'nearby',
          label: 'Nearby',
          icon: <MapPin className="w-5 h-5" />,
          isActive: (currentPatientView === 'all-pharmacies' || currentPatientView === 'pharmacy-store') && !isVoiceModalOpen,
          onClick: () => navigateTo('all-pharmacies'),
        },
        {
          id: 'orders',
          label: 'Orders',
          icon: <ShoppingBag className="w-5 h-5" />,
          isActive: (currentPatientView === 'my-orders' || currentPatientView === 'orders') && !isVoiceModalOpen,
          onClick: () => navigateTo('my-orders'),
        },
        {
          id: 'voice',
          label: 'Voice',
          icon: <Mic className="w-5 h-5" />,
          isActive: isVoiceModalOpen,
          onClick: () => setIsVoiceModalOpen(true),
        },
        {
          id: 'request',
          label: 'Request',
          icon: <ClipboardList className="w-5 h-5" />,
          isActive: currentPatientView === 'request' && !isVoiceModalOpen,
          badge: medicineRequests.length,
          onClick: () => navigateTo('request'),
        },
      ];

      const desktopSuggestions: WellnessProduct[] = (() => {
        const rawQ = desktopSearchQuery.trim();
        if (!rawQ) return [];
        const terms = rawQ
          .split(/[,;\n]+/)
          .map(s => s.trim().toLowerCase())
          .filter(Boolean);
        const liveCatalog = getAllConsumerStockedProducts(saasDb, locationText);
        const seen = new Set<string>();
        const results: WellnessProduct[] = [];

        const pushUnique = (item: WellnessProduct) => {
          const key = `${item.id}_${item.name.toLowerCase()}`;
          if (!seen.has(key)) {
            seen.add(key);
            results.push(item);
          }
        };

        for (const q of terms) {
          for (const cp of saasDb.customProducts) {
            if (
              cp.brandName.toLowerCase().includes(q) ||
              cp.genericComposition.toLowerCase().includes(q) ||
              cp.manufacturer.toLowerCase().includes(q)
            ) {
              pushUnique(toConsumerWellnessProduct(cp, cp.addedByBranchId, cp.sellingPrice, saasDb.tenants));
              if (results.length >= 12) return results;
            }
          }

          for (const prod of liveCatalog) {
            const loc = getLocalizedProduct(prod, regionalLangCode);
            if (
              prod.name.toLowerCase().includes(q) ||
              loc.name.toLowerCase().includes(q) ||
              prod.brand.toLowerCase().includes(q) ||
              prod.categoryName.toLowerCase().includes(q) ||
              prod.description.toLowerCase().includes(q)
            ) {
              pushUnique(prod);
              if (results.length >= 12) return results;
            }
          }

          const engineRes = desktopSearchEngine.search(q, {}, 'RELEVANCE');
          for (const m of engineRes.results) {
            if (!m) continue;
            pushUnique(medicineToWellnessProduct(m));
            if (results.length >= 12) return results;
          }

          const concernHit = findMedicinesByConcern(q);
          if (concernHit) {
            for (const p of concernHit.products) {
              pushUnique(p);
              if (results.length >= 12) return results;
            }
          }
        }
        return results;
      })();

      const handleDesktopNavbarSearchSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = desktopSearchQuery.trim();
        setIsDesktopSearchFocused(false);
        if (!trimmed) {
          navigateTo('search');
          return;
        }
        if (desktopSuggestions.length === 1) {
          setDesktopSearchQuery('');
          openProductPage(desktopSuggestions[0]);
          return;
        }
        const match = await findProductAcrossAppAndBackend(trimmed);
        if (match.medicine) {
          setDesktopSearchQuery('');
          openProductPage(medicineToWellnessProduct(match.medicine));
          return;
        } else if (match.wellnessProduct) {
          setDesktopSearchQuery('');
          openProductPage(match.wellnessProduct);
          return;
        } else {
          setSearchInitialQuery(match.normalizedQuery || trimmed);
          setVoiceMatchedMedicine(null);
        }
        navigateTo('search');
      };

      return (
        <div
          key={`${regionalLangCode}_desktop_patient_web`}
          className="h-screen overflow-hidden bg-[#FAF8FF] text-slate-900 flex flex-col font-sans"
        >
          {/* Toast Feedback */}
          {toastMessage && (
            <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-purple-700 text-white text-xs font-extrabold shadow-lg flex items-center space-x-1.5 whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* Taller Desktop Web Navbar: Logo + Location + Search Bar (Voice & Camera inside) + Wishlist + Cart + 3 Lines */}
          <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-purple-100 shadow-2xs">
            <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-20 sm:h-24 flex items-center justify-between gap-3 sm:gap-5">
              {/* Left: MedNivo Logo + Location Selector */}
              <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  aria-label="MedNivo Home"
                  className="flex items-center shrink-0 cursor-pointer focus:outline-none hover:opacity-90 transition"
                >
                  <img
                    src="/mednivo-logo.png"
                    alt="MedNivo"
                    className="h-11 sm:h-14 w-auto object-contain select-none"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setIsLocationPickerOpen(true)}
                  className="hidden sm:flex items-center space-x-2 px-2 py-1.5 rounded-xl hover:bg-purple-50/70 text-left transition cursor-pointer max-w-[230px]"
                  title={locationText}
                >
                  <MapPin className="w-4 h-4 text-purple-600 shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-purple-600 leading-none">
                      Location
                    </span>
                    <span className="block text-sm font-extrabold text-slate-900 truncate mt-0.5">
                      {locationText.split(',')[0]}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                </button>
              </div>

              {/* Center: Search Bar with Live DB Dropdown + Voice & Camera Icons Inside */}
              <div className="relative flex-1 max-w-2xl">
                <form
                  onSubmit={handleDesktopNavbarSearchSubmit}
                  className="flex items-center h-12 sm:h-13 rounded-2xl bg-[#FAF8FF] border border-purple-200 focus-within:border-purple-500 focus-within:bg-white shadow-2xs px-3.5 sm:px-4 transition"
                >
                  <Search className="w-5 h-5 text-purple-600 shrink-0" />
                  <input
                    type="text"
                    value={desktopSearchQuery}
                    onFocus={() => setIsDesktopSearchFocused(true)}
                    onBlur={() => setTimeout(() => setIsDesktopSearchFocused(false), 180)}
                    onChange={e => {
                      setDesktopSearchQuery(e.target.value);
                      setIsDesktopSearchFocused(true);
                    }}
                    placeholder="Search one or multiple products (e.g. Dolo 650, Pan 40, Telma)..."
                    className="flex-1 min-w-0 h-full px-3 bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  {desktopSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setDesktopSearchQuery('')}
                      aria-label="Clear search"
                      className="p-1.5 text-slate-400 hover:text-purple-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <div className="flex items-center space-x-1 pl-2 border-l border-purple-200/80 shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsVoiceModalOpen(true)}
                      aria-label="Voice Assistant"
                      title="Multilingual Voice Search"
                      className="p-2 rounded-xl text-purple-600 hover:bg-purple-100/80 transition cursor-pointer"
                    >
                      <Mic className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCameraMode('global');
                        setIsCameraOpen(true);
                      }}
                      aria-label="Scan Prescription or Medicine"
                      title="Camera & Gallery Scan"
                      className="p-2 rounded-xl text-purple-600 hover:bg-purple-100/80 transition cursor-pointer"
                    >
                      <Camera className="w-5 h-5" />
                    </button>
                  </div>
                </form>

                {/* Live Keyword-Matched Database Suggestions Dropdown */}
                {isDesktopSearchFocused && desktopSearchQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 z-50 rounded-3xl bg-white border border-purple-200 shadow-2xl shadow-purple-500/15 overflow-hidden max-h-[420px] overflow-y-auto">
                    {desktopSuggestions.length === 0 ? (
                      <div className="p-4 text-center space-y-2">
                        <p className="text-xs font-semibold text-slate-500">
                          No exact product found for &ldquo;{desktopSearchQuery}&rdquo;
                        </p>
                        <button
                          type="button"
                          onMouseDown={e => {
                            e.preventDefault();
                            setRequestInitialMedicine(desktopSearchQuery.trim());
                            setDesktopSearchQuery('');
                            setIsDesktopSearchFocused(false);
                            navigateTo('request');
                          }}
                          className="text-xs font-extrabold text-purple-600 hover:underline cursor-pointer"
                        >
                          Request &ldquo;{desktopSearchQuery}&rdquo; from nearby pharmacies →
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-purple-50">
                        <div className="px-4 py-2 bg-[#FAF8FF] text-[10px] font-extrabold uppercase tracking-wider text-purple-700 flex items-center justify-between gap-2">
                          <span>Matching Products &amp; Medicines ({desktopSuggestions.length})</span>
                          {desktopSuggestions.length > 1 && (
                            <button
                              type="button"
                              onMouseDown={e => {
                                e.preventDefault();
                                desktopSuggestions.forEach(p => handleAddToCart(p, 1, 'pack'));
                                setDesktopSearchQuery('');
                                setIsDesktopSearchFocused(false);
                                showToast(`Added ${desktopSuggestions.length} searched products to Cart!`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[10px] font-extrabold cursor-pointer"
                            >
                              + Add All ({desktopSuggestions.length}) to Cart
                            </button>
                          )}
                        </div>
                        {desktopSuggestions.map((prod, idx) => {
                          const loc = getLocalizedProduct(prod, regionalLangCode);
                          const apolloStock = saasDb.branchStocks?.['branch_01']?.[prod.id];
                          const hasApolloStock = Boolean(apolloStock && apolloStock.quantity - apolloStock.reservedQty > 0);
                          const preferredBranchId = hasApolloStock ? 'branch_01' : (prod.providerPharmacyId || 'branch_01');
                          const preferredTenant = saasDb.tenants.find(t => t.branchId === preferredBranchId) || saasDb.tenants[0];
                          const enrichedProd: WellnessProduct = {
                            ...prod,
                            providerPharmacyId: preferredBranchId,
                          };
                          return (
                            <div
                              key={`${prod.id}-${idx}`}
                              onMouseDown={e => {
                                e.preventDefault();
                                setDesktopSearchQuery('');
                                setIsDesktopSearchFocused(false);
                                openProductPage(enrichedProd);
                              }}
                              className="px-4 py-2.5 hover:bg-purple-50/70 flex items-center justify-between gap-3 cursor-pointer transition"
                            >
                              <div className="flex items-center space-x-3 min-w-0">
                                <img
                                  src={getDisplayProductImage(prod, idx)}
                                  alt={loc.name}
                                  className="w-10 h-10 rounded-xl object-cover border border-purple-100 shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center space-x-1.5">
                                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                      {loc.name}
                                    </span>
                                    {prod.rxRequired && (
                                      <span className="px-1.5 py-0.2 rounded bg-rose-50 border border-rose-200 text-[9px] font-black text-rose-600 shrink-0">
                                        Rx
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate">
                                    {prod.brand} • {loc.packSize} • <span className="font-bold text-slate-900">₹{prod.price}</span>
                                    {preferredTenant && (
                                      <span className="ml-1.5 font-extrabold text-emerald-700">
                                        • {preferredTenant.pharmacyName}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onMouseDown={e => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleAddToCart(enrichedProd);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-extrabold shrink-0 cursor-pointer transition"
                              >
                                + Add
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right: Wishlist, Cart, and 3-Lines Menu */}
              <div className="flex items-center space-x-2 sm:space-x-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('wishlist')}
                  aria-label="Wishlist"
                  title="Wishlist"
                  className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#FAF8FF] border border-purple-200/80 hover:border-purple-400 flex items-center justify-center text-slate-700 transition cursor-pointer"
                >
                  <Heart className="w-5 h-5 text-purple-600" />
                  {wishlistIds.length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-purple-600 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                      {wishlistIds.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('cart')}
                  aria-label="Cart"
                  title="Cart"
                  className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#FAF8FF] border border-purple-200/80 hover:border-purple-400 flex items-center justify-center text-slate-700 transition cursor-pointer"
                >
                  <ShoppingCart className="w-5 h-5 text-purple-600" />
                  {totalCartCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                      {totalCartCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(true)}
                  aria-label="Open Menu"
                  title="Menu & Settings"
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-purple-600 text-white hover:bg-purple-700 flex items-center justify-center shadow-md shadow-purple-500/20 transition cursor-pointer"
                >
                  <Menu className="w-5 h-5" />
                </button>
              </div>
            </div>
          </header>

          {/* 2-Pane Desktop Body: Persistent Static Left Sidebar (Home, Nearby, Orders, Voice, Request) + Scrollable Main Workspace */}
          <div className="flex-1 min-h-0 flex w-full max-w-7xl 2xl:max-w-[1440px] mx-auto overflow-hidden">
            {/* Left Sidebar (Static Floating-Rail Workspace Sidebar, Never Scrolls) */}
            <aside className="hidden md:flex w-64 shrink-0 bg-[#FAF8FF]/70 border-r border-purple-100/90 flex-col justify-between p-4 h-full overflow-y-auto">
              <div className="space-y-5">
                {/* Primary Navigation Card */}
                <div className="bg-white rounded-3xl border border-purple-100/90 p-2.5 shadow-2xs space-y-1">
                  <span className="px-3 pt-1 pb-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                    Discover
                  </span>
                  {sidebarNavItems.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className={`w-full px-3 py-2.5 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-extrabold transition cursor-pointer ${
                        item.isActive
                          ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                          : 'text-slate-700 hover:bg-purple-50/80 hover:text-purple-700'
                      }`}
                    >
                      <span className="flex items-center space-x-2.5">
                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                            item.isActive ? 'bg-white/20 text-white' : 'bg-purple-50 text-purple-600'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            item.isActive ? 'bg-white text-purple-700' : 'bg-purple-600 text-white'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Quick Care & Prescription Card */}
                <div className="bg-white rounded-3xl border border-purple-100/90 p-3 shadow-2xs space-y-2">
                  <span className="px-1 text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                    Quick Care
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsCameraOpen(true)}
                    className="w-full px-3 py-2.5 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 hover:brightness-105 text-white text-xs font-extrabold flex items-center justify-between shadow-sm cursor-pointer transition"
                  >
                    <span className="flex items-center space-x-2">
                      <Camera className="w-4 h-4" />
                      <span>Upload Prescription</span>
                    </span>
                    <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md">AI</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('wishlist')}
                      className="p-2.5 rounded-2xl bg-[#FAF8FF] hover:bg-purple-50 border border-purple-100 text-left transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <Heart className="w-3.5 h-3.5 text-purple-600" />
                        <span className="text-[10px] font-black text-purple-700">{wishlistIds.length}</span>
                      </div>
                      <div className="text-[11px] font-extrabold text-slate-800 mt-1">Saved</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('cart')}
                      className="p-2.5 rounded-2xl bg-[#FAF8FF] hover:bg-purple-50 border border-purple-100 text-left transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <ShoppingCart className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-[10px] font-black text-emerald-700">{totalCartCount}</span>
                      </div>
                      <div className="text-[11px] font-extrabold text-slate-800 mt-1">Cart</div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Live Sync & Help Footer */}
              <div className="space-y-2 pt-3">
                <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200/80">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <span className="text-[11px] font-black text-emerald-900">Live Pharmacy Sync</span>
                  </div>
                  <p className="text-[10px] font-semibold text-emerald-700 mt-0.5 leading-snug">
                    Verified nearby shelf stock updated in real time.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('help')}
                  className="w-full px-3 py-2.5 rounded-2xl bg-white hover:bg-purple-50 border border-purple-100 text-xs font-extrabold text-slate-700 hover:text-purple-700 flex items-center justify-between transition cursor-pointer"
                >
                  <span className="flex items-center space-x-2">
                    <HelpCircle className="w-4 h-4 text-purple-600" />
                    <span>Help &amp; Support</span>
                  </span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                </button>
              </div>
            </aside>

            {/* Right Main Content Workspace */}
            <main className="flex-1 min-w-0 h-full overflow-y-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-20 md:pb-6 flex flex-col">
              {renderAuthenticatedScreens(true)}
            </main>
          </div>

          {/* Mobile/Tablet Bottom Navigation fallback (< md) */}
          <div className="md:hidden sticky bottom-0 z-30">
            <MobileBottomNav
              activeTab={currentPatientView}
              onSelectTab={tab => navigateTo(tab)}
              onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
              isVoiceOpen={isVoiceModalOpen}
              pendingRequestCount={medicineRequests.length}
            />
          </div>

          {renderAuthenticatedModals()}
        </div>
      );
    }

    const openWebsiteSearchResult = async (query: string) => {
      const trimmed = query.trim();
      setIsAuthenticated(true);
      setDesktopScreen('app');
      if (!trimmed) {
        navigateTo('search');
        return;
      }
      const match = await findProductAcrossAppAndBackend(trimmed);
      if (match.medicine) {
        openProductPage(medicineToWellnessProduct(match.medicine));
      } else if (match.wellnessProduct) {
        openProductPage(match.wellnessProduct);
      } else {
        setSearchInitialQuery(match.normalizedQuery || trimmed);
        setVoiceMatchedMedicine(null);
        navigateTo('search');
      }
    };

    return (
      <>
        <DesktopLandingPage
          key={`${regionalLangCode}_landing`}
          isDark={isDark}
          onToggleTheme={() => setIsDark(!isDark)}
          isAuthenticated={isAuthenticated}
          onGetYourMedicine={() => {
            if (isAuthenticated) {
              setActiveView('home');
              setDesktopScreen('app');
            } else {
              setPreAuthStep('language');
              setDesktopScreen('preauth');
            }
          }}
          onOpenPartnerPortal={() => setDesktopScreen('partner')}
          onOpenLogin={() => {
            if (isAuthenticated) {
              setActiveView('home');
              setDesktopScreen('app');
            } else {
              setPreAuthStep('language');
              setDesktopScreen('preauth');
            }
          }}
          onSwitchToMobile={() => {
            setIsMobileView(true);
            if (activeView === 'desktop') setActiveView(isAuthenticated ? 'home' : 'auth-landing');
          }}
          onSearchMedicine={q => void openWebsiteSearchResult(q)}
          onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
        />
        <VoiceAssistantModal
          isOpen={isVoiceModalOpen}
          onClose={() => setIsVoiceModalOpen(false)}
          defaultLangCode={regionalLangCode}
          onExecuteIntent={async result => {
            setIsAuthenticated(true);
            setDesktopScreen('app');
            if (result.action === 'upload-rx') {
              setIsCameraOpen(true);
              return;
            }
            if (result.action === 'nearby') {
              navigateTo('all-pharmacies');
              return;
            }
            if (result.action === 'request') {
              if (result.query?.trim()) {
                setRequestInitialMedicine(result.query.trim());
              }
              navigateTo('request');
              return;
            }
            if (result.matchedMedicine) {
              const product = medicineToWellnessProduct(result.matchedMedicine);
              showToast(`Opening "${product.name}"`);
              openProductPage(product);
              return;
            }
            if (result.matchedWellnessProduct) {
              showToast(`Opening "${result.matchedWellnessProduct.name}"`);
              openProductPage(result.matchedWellnessProduct);
              return;
            }
            if (result.action === 'concern-products' && result.concernResult) {
              setSelectedConcernId(result.concernResult.concernId);
              navigateTo('all-concerns');
              return;
            }
            if (result.action === 'category' && result.categoryId) {
              const matchedCat =
                WELLNESS_CATEGORIES.find(c => c.id === result.categoryId) ||
                WELLNESS_CATEGORIES[0];
              setSelectedCategory(matchedCat);
              navigateTo('category-products');
              return;
            }
            await openWebsiteSearchResult(result.query || result.transcript);
          }}
        />
      </>
    );
  }

  return (
    <DeviceFrame
      key={regionalLangCode}
      isMobileView={isMobileView}
      onToggleView={() => {
        setIsMobileView(false);
        setDesktopScreen('landing');
      }}
      isDark={isDark}
      onToggleDark={() => setIsDark(!isDark)}
      lang={lang}
      onChangeLang={setLang}
      onReset={() => {
        try {
          localStorage.removeItem(SESSION_STORAGE_KEY);
          sessionStorage.removeItem(NAV_STORAGE_KEY);
        } catch {
          // ignore
        }
        setIsAuthenticated(false);
        setPreAuthStep('language');
        setViewHistory([]);
        setActiveView('auth-landing');
      }}
      currentStepIndex={isAuthenticated ? 10 : preAuthStep === 'language' ? 0 : preAuthStep === 'location' ? 1 : 2}
      totalSteps={11}
    >
      <div className="relative flex-1 min-h-0 w-full flex flex-col h-full overflow-hidden bg-white text-slate-900">
        {/* 1.4s Refresh Session Restoration Loader */}
        {isRefreshingSession ? (
          <div className="flex-1 flex flex-col items-center justify-center bg-[#FAF8FF] p-6 space-y-5">
            <img
              src="/mednivo-logo.png"
              alt="MedNivo"
              className="h-14 w-auto object-contain animate-pulse"
            />
            <div className="w-40 h-1.5 rounded-full bg-purple-100 overflow-hidden">
              <div className="h-full w-2/3 bg-purple-600 rounded-full animate-pulse" />
            </div>
            <p className="text-xs font-extrabold text-purple-700 tracking-wide">
              Loading your session...
            </p>
          </div>
        ) : (
        <>
        {/* Toast Feedback */}
        {toastMessage && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-purple-700 text-white text-xs font-extrabold shadow-lg flex items-center space-x-1.5 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* 1. PRE-AUTH ONBOARDING (Language -> Live Location Permission) + AUTH */}
        {!isAuthenticated || activeView === 'auth-landing' ? (
          preAuthStep !== 'auth' ? (
            <PreAuthOnboarding
              step={preAuthStep}
              currentLangCode={regionalLangCode}
              currentLocation={locationText}
              onSelectLanguage={selected => {
                setRegionalLangCode(selected.code);
                if (selected.code === 'en' || selected.code === 'gu' || selected.code === 'hi') {
                  setLang(selected.code);
                }
                showToast(`Language set to ${selected.nativeName}`);
              }}
              onCompleteLanguage={() => setPreAuthStep('auth')}
              onSelectLocation={loc => {
                setLocationText(loc);
                if (!savedLocations.includes(loc)) {
                  setSavedLocations(prev => [loc, ...prev]);
                }
                showToast('Exact live location updated');
              }}
              onCompleteLocation={() => setPreAuthStep('auth')}
              onBackToLanguage={() => setPreAuthStep('language')}
            />
          ) : (
            <AuthLandingScreen
              isDark={false}
              onBack={() => setPreAuthStep('language')}
              onAuthSuccess={user => {
                setUserName(user.name);
                setUserContact(user.contact);
                setIsAuthenticated(true);
                setViewHistory([]);
                setActiveView('home');
              }}
            />
          )
        ) : (
          <>
            {/* 2. TOP MOBILE NAVBAR (Home page only; inner pages show their own header/heading) */}
            {activeView === 'home' && (
              <MobileTopNavbar
                locationText={locationText}
                onChangeLocation={() => setIsLocationPickerOpen(true)}
                unreadCount={1}
                wishlistCount={wishlistIds.length}
                cartCount={totalCartCount}
                onOpenWishlist={() => navigateTo('wishlist')}
                onOpenCart={() => navigateTo('cart')}
                onOpenSidebar={() => setIsSidebarOpen(true)}
              />
            )}

            {/* 3. ACTIVE MAIN SCREEN */}
            {renderAuthenticatedScreens()}

            {/* 4. STATIC BOTTOM NAVBAR (Home, Nearby, Orders [Center], Voice [Mic], Request) */}
            <MobileBottomNav
              activeTab={activeView}
              onSelectTab={tab => navigateTo(tab)}
              onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
              isVoiceOpen={isVoiceModalOpen}
              pendingRequestCount={medicineRequests.length}
            />

            {/* 5. SHARED MODALS (Voice, Wellness Detail, Sidebar, Language, Camera, Location) */}
            {renderAuthenticatedModals()}
          </>
        )}
        </>
        )}
      </div>
    </DeviceFrame>
  );
}
