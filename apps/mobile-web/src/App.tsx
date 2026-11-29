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
import { MobileTopNavbar } from './surfaces/patient-mobile/components/MobileTopNavbar';
import { MobileSidebar } from './surfaces/patient-mobile/components/MobileSidebar';
import { MobileBottomNav } from './surfaces/patient-mobile/components/MobileBottomNav';
import { RealCameraModal } from './surfaces/patient-mobile/components/RealCameraModal';
import { IndianLanguageModal } from './surfaces/patient-mobile/components/IndianLanguageModal';
import { LocationPickerModal } from './surfaces/patient-mobile/components/LocationPickerModal';
import { VoiceAssistantModal } from './surfaces/patient-mobile/components/VoiceAssistantModal';
import { WellnessProductDetailModal } from './surfaces/patient-mobile/components/WellnessProductDetailModal';
import { findProductAcrossAppAndBackend } from './utils/productMatcher';
import { translateEntireAppDom } from './services/autoTranslate.service';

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
import { DesktopAppLayout } from './surfaces/patient-desktop/DesktopAppLayout';
import { DesktopLandingPage } from './surfaces/website/DesktopLandingPage';
import { DesktopAuthPage } from './surfaces/website/DesktopAuthPage';

import {
  WellnessCategory,
  WellnessProduct,
  NearbyPharmacyCardData,
  WELLNESS_CATEGORIES,
  NEARBY_PHARMACIES_DATA,
  ALL_CATALOG_PRODUCTS,
} from './data/wellnessCatalog';
import { MapPin, CheckCircle2, X } from 'lucide-react';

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
  | 'desktop';

const DUMMY_LOCATIONS = [
  'Vastrapur, Ahmedabad - 380015',
  'Navrangpura, Ahmedabad - 380009',
  'Satellite, Ahmedabad - 380015',
  'Bodakdev, Ahmedabad - 380054',
];

const SESSION_STORAGE_KEY = 'mednivo_session_v1';
const NAV_STORAGE_KEY = 'mednivo_nav_state_v1';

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
    const port = window.location.port;

    const lang = urlLang || savedSession.lang || 'en';
    const regionalLangCode = urlLang || savedSession.regionalLangCode || lang || 'en';

    if (viewParam === 'partner' || viewParam === 'pharmacy' || port === '3002') {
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

    if (viewParam === 'desktop' || viewParam === 'website' || port === '3001') {
      return {
        view: 'desktop' as AppView,
        desktopScreen: 'landing' as const,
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
  const [isMobileView, setIsMobileView] = useState<boolean>(initial.mobileFrame);
  const [activeView, setActiveView] = useState<AppView>(initial.view);
  const [desktopScreen, setDesktopScreen] = useState<'landing' | 'login' | 'register' | 'app' | 'partner'>(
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
  const [voiceMatchedMedicine, setVoiceMatchedMedicine] = useState<MedicineProduct | null>(null);
  const [selectedWellnessDetail, setSelectedWellnessDetail] = useState<WellnessProduct | null>(null);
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

  // Brief 1.4s branded refresh loader when restoring a logged-in session on page reload
  useEffect(() => {
    if (!isRefreshingSession) return;
    const timer = setTimeout(() => {
      setIsRefreshingSession(false);
    }, 1400);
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
        selectedPharmacyId: selectedPharmacy?.id,
        selectedConcernId,
        searchInitialQuery,
        reserveMedicineId,
      };
      sessionStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(navPayload));
    } catch {
      // ignore storage errors
    }
  }, [isAuthenticated, activeView, selectedPharmacy?.id, selectedConcernId, searchInitialQuery, reserveMedicineId]);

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

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Desktop View: Professional Landing Page -> Get Your Medicine -> Login/Register -> Desktop App
  if (!isMobileView || activeView === 'desktop') {
    if (desktopScreen === 'login' || desktopScreen === 'register') {
      return (
        <DesktopAuthPage
          key={`${regionalLangCode}_auth`}
          initialMode={desktopScreen}
          isDark={isDark}
          onToggleTheme={() => setIsDark(!isDark)}
          onBackToLanding={() => setDesktopScreen('landing')}
          onAuthSuccess={user => {
            setUserName(user.name);
            setUserContact(user.contact);
            setIsAuthenticated(true);
            setDesktopScreen('app');
          }}
        />
      );
    }

    if ((desktopScreen === 'app' && isAuthenticated) || desktopScreen === 'partner') {
      return (
        <DesktopAppLayout
          key={`${regionalLangCode}_desktop_app_${desktopScreen}`}
          currentLang={lang}
          onChangeLang={setLang}
          isDark={isDark}
          onToggleDark={() => setIsDark(!isDark)}
          onNavigateLanding={() => setDesktopScreen('landing')}
          initialWorkspace={desktopScreen === 'partner' ? 'partner' : 'patient'}
        />
      );
    }

    return (
      <DesktopLandingPage
        key={`${regionalLangCode}_landing`}
        isDark={isDark}
        onToggleTheme={() => setIsDark(!isDark)}
        isAuthenticated={isAuthenticated}
        onGetYourMedicine={() => setDesktopScreen('login')}
        onOpenPartnerPortal={() => setDesktopScreen('partner')}
        onOpenLogin={() => setDesktopScreen('login')}
        onSwitchToMobile={() => {
          setIsMobileView(true);
          if (activeView === 'desktop') setActiveView(isAuthenticated ? 'home' : 'auth-landing');
        }}
      />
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
      <div className="relative flex-1 flex flex-col h-full overflow-hidden bg-white text-slate-900">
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
              onCompleteLanguage={() => setPreAuthStep('location')}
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
              onBack={() => setPreAuthStep('location')}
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
            {activeView === 'home' && (
              <MobileHomeFeed
                langCode={regionalLangCode}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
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

            {activeView === 'all-concerns' && (
              <MobileConcernsScreen
                langCode={regionalLangCode}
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
                onOpenRequest={() => navigateTo('request')}
              />
            )}

            {activeView === 'common-medicines' && (
              <MobileCommonMedicinesScreen
                langCode={regionalLangCode}
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onBack={goBack}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
              />
            )}

            {activeView === 'all-pharmacies' && (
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

            {activeView === 'pharmacy-store' && (
              <PharmaciesDirectoryAndStore
                langCode={regionalLangCode}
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
                onOpenRxFlow={() => navigateTo('prescription')}
                onOpenCameraScan={() => {
                  setCameraMode('pharmacy-store');
                  setIsCameraOpen(true);
                }}
              />
            )}

            {(activeView === 'my-orders' || activeView === 'orders') && (
              <OrderHistoryScreen
                onBack={goBack}
                initialTab={activeView === 'orders' ? 'history' : 'orders'}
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

            {activeView === 'request' && (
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
                  showToast('Broadcast sent to nearby stores!');
                }}
              />
            )}

            {(activeView === 'all-categories' ||
              activeView === 'category-products' ||
              activeView === 'all-wellness' ||
              activeView === 'all-popular') && (
              <CategoriesAndProductsView
                langCode={regionalLangCode}
                mode={activeView}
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
              />
            )}

            {activeView === 'wishlist' && (
              <WishlistView
                langCode={regionalLangCode}
                wishlistIds={wishlistIds}
                cartCount={totalCartCount}
                onBack={goBack}
                onOpenCart={() => navigateTo('cart')}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
              />
            )}

            {activeView === 'cart' && (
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

            {activeView === 'search' && (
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
              />
            )}

            {activeView === 'scanner' && (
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

            {activeView === 'prescription' && (
              <PrescriptionFlowScreen
                onBack={goBack}
                initialStep="capture"
                onProceedToReservation={() => navigateTo('reserve')}
              />
            )}

            {activeView === 'checkout' && (
              <CheckoutFlowScreen
                onBackToHome={goBack}
                cartItems={cartItems}
                initialFulfillmentMode={fulfillmentMode}
              />
            )}

            {activeView === 'medicines' && (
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

            {activeView === 'profile' && (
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

            {activeView === 'privacy' && (
              <PrivacyCenterScreen
                onBack={goBack}
                currentLang={lang}
                t={t}
              />
            )}

            {activeView === 'help' && (
              <HelpCenterScreen onBack={goBack} t={t} />
            )}

            {activeView === 'notifications' && (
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

            {activeView === 'reserve' && (
              <ReservationFlowPage
                initialMedicineId={reserveMedicineId}
                currentLanguage={lang}
                onNavigateHome={() => navigateTo('home')}
                onNavigatePharmacies={goBack}
                onNavigateSearch={() => navigateTo('search')}
              />
            )}

            {activeView === 'demand' && (
              <UnavailableMedicineScreen
                onBackToHome={goBack}
                onNavigateToReservation={() => navigateTo('reserve')}
                onNavigateToCheckout={() => navigateTo('checkout')}
              />
            )}

            {/* 4. STATIC BOTTOM NAVBAR (Home, Nearby, Orders [Center], Voice [Mic], Request) */}
            <MobileBottomNav
              activeTab={activeView}
              onSelectTab={tab => navigateTo(tab)}
              onOpenVoiceSearch={() => setIsVoiceModalOpen(true)}
              isVoiceOpen={isVoiceModalOpen}
              pendingRequestCount={medicineRequests.length}
            />

            {/* MULTILINGUAL VOICE ASSISTANT MODAL */}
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
                  setSearchInitialQuery(result.matchedMedicine.brandName);
                  setVoiceMatchedMedicine(result.matchedMedicine);
                  showToast(`Opening "${result.matchedMedicine.brandName}"`);
                  navigateTo('search');
                  return;
                }
                if (result.matchedWellnessProduct) {
                  setSelectedWellnessDetail(result.matchedWellnessProduct);
                  showToast(`Showing "${result.matchedWellnessProduct.name}"`);
                  return;
                }
                // Concern-based voice: "I have fever" → show concern products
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

                // Async check against app catalogue & backend API
                const queryText = result.query || result.transcript;
                const match = await findProductAcrossAppAndBackend(queryText);
                if (match.medicine) {
                  setSearchInitialQuery(match.medicine.brandName);
                  setVoiceMatchedMedicine(match.medicine);
                  showToast(`Found "${match.medicine.brandName}"`);
                  navigateTo('search');
                } else if (match.wellnessProduct) {
                  setSelectedWellnessDetail(match.wellnessProduct);
                  showToast(`Found "${match.wellnessProduct.name}"`);
                } else {
                  setSearchInitialQuery(match.normalizedQuery || queryText);
                  setVoiceMatchedMedicine(null);
                  showToast(`Voice search: "${match.normalizedQuery || queryText}"`);
                  navigateTo('search');
                }
              }}
            />

            {/* WELLNESS / OTC PRODUCT DETAIL MODAL */}
            <WellnessProductDetailModal
              langCode={regionalLangCode}
              product={selectedWellnessDetail}
              isWishlisted={selectedWellnessDetail ? wishlistIds.includes(selectedWellnessDetail.id) : false}
              onClose={() => setSelectedWellnessDetail(null)}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />

            {/* 5. SIDEBAR DRAWER */}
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
              }}
            />

            {/* PAN-INDIA REGIONAL LANGUAGE MODAL */}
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

            {/* REAL CAMERA & IMAGE UPLOAD MODAL */}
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
                  setSearchInitialQuery(match.medicine.brandName);
                  setVoiceMatchedMedicine(match.medicine);
                } else {
                  setSearchInitialQuery(match.normalizedQuery || detectedQuery);
                  setVoiceMatchedMedicine(null);
                }
                showToast(`Image scanned - searching "${detectedQuery}"`);
                navigateTo('search');
              }}
            />

            {/* 6. LIVE GPS & MANUAL ADDRESS LOCATION PICKER */}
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
        )}
        </>
        )}
      </div>
    </DeviceFrame>
  );
}
