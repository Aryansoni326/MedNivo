import React, { useState, useEffect } from 'react';
import { SupportedLanguage } from '@mednivo/types';
import { getDictionary } from '@mednivo/i18n';
import { DeviceFrame } from './components/DeviceFrame';
import { AuthLandingScreen } from './surfaces/patient-mobile/screens/AuthLandingScreen';
import { MobileHomeFeed } from './surfaces/patient-mobile/screens/MobileHomeFeed';
import { CategoriesAndProductsView } from './surfaces/patient-mobile/screens/CategoriesAndProductsView';
import { PharmaciesDirectoryAndStore } from './surfaces/patient-mobile/screens/PharmaciesDirectoryAndStore';
import { WishlistView, CartView, CartItemEntry } from './surfaces/patient-mobile/screens/WishlistAndCartViews';
import { MobileTopNavbar } from './surfaces/patient-mobile/components/MobileTopNavbar';
import { MobileSidebar } from './surfaces/patient-mobile/components/MobileSidebar';
import { MobileBottomNav } from './surfaces/patient-mobile/components/MobileBottomNav';
import { RealCameraModal } from './surfaces/patient-mobile/components/RealCameraModal';
import { IndianLanguageModal } from './surfaces/patient-mobile/components/IndianLanguageModal';
import { LocationPickerModal } from './surfaces/patient-mobile/components/LocationPickerModal';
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
} from './data/wellnessCatalog';
import { MapPin, CheckCircle2, X } from 'lucide-react';

type AppView =
  | 'auth-landing'
  | 'home'
  | 'wishlist'
  | 'cart'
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
  | 'desktop';

const DUMMY_LOCATIONS = [
  'Vastrapur, Ahmedabad - 380015',
  'Navrangpura, Ahmedabad - 380009',
  'Satellite, Ahmedabad - 380015',
  'Bodakdev, Ahmedabad - 380054',
];

export function App() {
  const getInitialParams = () => {
    if (typeof window === 'undefined') {
      return { view: 'auth-landing' as AppView, lang: 'en' as SupportedLanguage, mobileFrame: true };
    }
    const params = new URLSearchParams(window.location.search);
    const lang = (params.get('lang') as SupportedLanguage) || 'en';
    const modeParam = params.get('mode');
    const viewParam = params.get('view');

    if (viewParam === 'desktop') return { view: 'desktop' as AppView, lang, mobileFrame: false };

    let initialView: AppView = 'auth-landing';
    if (modeParam === 'home') initialView = 'home';
    else if (modeParam === 'demand' || modeParam === 'radar') initialView = 'demand';
    else if (modeParam === 'checkout' || modeParam === 'delivery') initialView = 'checkout';
    else if (modeParam === 'medicines' || modeParam === 'adherence') initialView = 'medicines';
    else if (modeParam === 'scanner' || modeParam === 'scan') initialView = 'scanner';
    else if (modeParam === 'prescription' || modeParam === 'rx') initialView = 'prescription';
    else if (modeParam === 'search') initialView = 'search';
    else if (modeParam === 'reserve' || modeParam === 'reservation') initialView = 'reserve';
    else if (modeParam === 'privacy') initialView = 'privacy';
    else if (modeParam === 'orders') initialView = 'orders';

    return { view: initialView, lang, mobileFrame: true };
  };

  const initial = getInitialParams();

  // Theme: Light = White + Light Purple, Dark = Black + Light Purple
  const [isDark, setIsDark] = useState<boolean>(false);
  const [lang, setLang] = useState<SupportedLanguage>(initial.lang);
  const [regionalLangCode, setRegionalLangCode] = useState<string>(initial.lang || 'en');
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [isMobileView, setIsMobileView] = useState<boolean>(initial.mobileFrame);
  const [activeView, setActiveView] = useState<AppView>(initial.view);
  const [desktopScreen, setDesktopScreen] = useState<'landing' | 'login' | 'register' | 'app' | 'partner'>('landing');

  // Auth & User State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(initial.view !== 'auth-landing');
  const [userName, setUserName] = useState<string>('Aarav Mehta');
  const [userContact, setUserContact] = useState<string>('+91 9876543210');

  // Navigation & Drawer State
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
  const [savedLocations, setSavedLocations] = useState<string[]>(DUMMY_LOCATIONS);
  const [locationText, setLocationText] = useState<string>(DUMMY_LOCATIONS[0]);
  const [isLocationPickerOpen, setIsLocationPickerOpen] = useState<boolean>(false);

  // Category & Pharmacy Selection
  const [selectedCategory, setSelectedCategory] = useState<WellnessCategory | null>(WELLNESS_CATEGORIES[0]);
  const [selectedPharmacy, setSelectedPharmacy] = useState<NearbyPharmacyCardData | null>(NEARBY_PHARMACIES_DATA[0]);

  // Wishlist & Cart State
  const [wishlistIds, setWishlistIds] = useState<string[]>(['wp_soap_01', 'wp_skin_01']);
  const [cartItems, setCartItems] = useState<CartItemEntry[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const t = getDictionary(lang);

  // Sync Tailwind dark class on document root
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [isDark]);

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

  const handleAddToCart = (product: WellnessProduct) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        return prev.map(i => (i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`Added ${product.brand} to Cart`);
  };

  const handleBuyNow = (product: WellnessProduct) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) return prev;
      return [...prev, { product, quantity: 1 }];
    });
    setActiveView('cart');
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
        setIsAuthenticated(false);
        setActiveView('auth-landing');
      }}
      currentStepIndex={isAuthenticated ? 10 : 0}
      totalSteps={11}
    >
      <div className="relative flex-1 flex flex-col h-full overflow-hidden bg-white dark:bg-[#07060B] text-slate-900 dark:text-white">
        {/* Toast Feedback */}
        {toastMessage && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-purple-700 dark:bg-purple-500 text-white dark:text-slate-950 text-xs font-extrabold shadow-lg flex items-center space-x-1.5 whitespace-nowrap">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* 1. AUTHENTICATION LANDING PAGE */}
        {!isAuthenticated || activeView === 'auth-landing' ? (
          <AuthLandingScreen
            isDark={isDark}
            onToggleTheme={() => setIsDark(!isDark)}
            onAuthSuccess={user => {
              setUserName(user.name);
              setUserContact(user.contact);
              setIsAuthenticated(true);
              setActiveView('home');
            }}
          />
        ) : (
          <>
            {/* 2. TOP MOBILE NAVBAR (Live Location, Wishlist Heart, 3-Line Sidebar Trigger) */}
            <MobileTopNavbar
              locationText={locationText}
              onChangeLocation={() => setIsLocationPickerOpen(true)}
              wishlistCount={wishlistIds.length}
              onOpenWishlist={() => setActiveView('wishlist')}
              onOpenSidebar={() => setIsSidebarOpen(true)}
            />

            {/* 3. ACTIVE MAIN SCREEN */}
            {activeView === 'home' && (
              <MobileHomeFeed
                wishlistIds={wishlistIds}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onOpenCameraScan={() => setIsCameraOpen(true)}
                onOpenPhotoUpload={() => setIsCameraOpen(true)}
                onSelectCategory={cat => {
                  setSelectedCategory(cat);
                  setActiveView('category-products');
                }}
                onViewAllCategories={() => setActiveView('all-categories')}
                onViewAllWellness={() => setActiveView('all-wellness')}
                onViewAllPopular={() => setActiveView('all-popular')}
                onNavigateSearch={() => setActiveView('search')}
                onSelectPharmacy={ph => {
                  setSelectedPharmacy(ph);
                  setActiveView('pharmacy-store');
                }}
                onViewAllPharmacies={() => setActiveView('all-pharmacies')}
              />
            )}

            {(activeView === 'all-categories' ||
              activeView === 'category-products' ||
              activeView === 'all-wellness' ||
              activeView === 'all-popular') && (
              <CategoriesAndProductsView
                mode={activeView}
                selectedCategory={selectedCategory}
                wishlistIds={wishlistIds}
                onBack={() =>
                  setActiveView(activeView === 'category-products' ? 'all-categories' : 'home')
                }
                onSelectCategory={cat => {
                  setSelectedCategory(cat);
                  setActiveView('category-products');
                }}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
              />
            )}

            {(activeView === 'all-pharmacies' || activeView === 'pharmacy-store') && (
              <PharmaciesDirectoryAndStore
                mode={activeView}
                selectedPharmacy={selectedPharmacy}
                wishlistIds={wishlistIds}
                onBack={() =>
                  setActiveView(activeView === 'pharmacy-store' ? 'all-pharmacies' : 'home')
                }
                onSelectPharmacy={ph => {
                  setSelectedPharmacy(ph);
                  setActiveView('pharmacy-store');
                }}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onOpenRxFlow={() => setActiveView('prescription')}
                onOpenCameraScan={() => setActiveView('scanner')}
              />
            )}

            {activeView === 'wishlist' && (
              <WishlistView
                wishlistIds={wishlistIds}
                onBack={() => setActiveView('home')}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
              />
            )}

            {activeView === 'cart' && (
              <CartView
                cartItems={cartItems}
                onBack={() => setActiveView('home')}
                onUpdateQuantity={handleUpdateCartQuantity}
                onRemoveItem={handleRemoveCartItem}
                onProceedToCheckout={() => setActiveView('checkout')}
              />
            )}

            {activeView === 'orders' && (
              <OrderHistoryScreen
                onBack={() => setActiveView('home')}
                onReReserve={() => setActiveView('reserve')}
                t={t}
              />
            )}

            {activeView === 'search' && (
              <SearchPage
                onBackToOnboarding={() => setActiveView('home')}
                lang={lang}
              />
            )}

            {activeView === 'scanner' && (
              <MedicineScannerScreen
                onBack={() => setActiveView('home')}
                onNavigateToPharmacies={() => setActiveView('all-pharmacies')}
                onNavigateToSearch={() => setActiveView('search')}
              />
            )}

            {activeView === 'prescription' && (
              <PrescriptionFlowScreen
                onBack={() => setActiveView('home')}
                initialStep="capture"
                onProceedToReservation={() => setActiveView('reserve')}
              />
            )}

            {activeView === 'checkout' && (
              <CheckoutFlowScreen onBackToHome={() => setActiveView('home')} />
            )}

            {activeView === 'medicines' && (
              <MyMedicinesDashboardScreen
                onBack={() => setActiveView('home')}
                onNavigateToSearch={() => setActiveView('search')}
                onNavigateToScanner={() => setActiveView('scanner')}
                onNavigateToPrescription={() => setActiveView('prescription')}
                onNavigateToReservation={() => setActiveView('reserve')}
              />
            )}

            {activeView === 'profile' && (
              <ProfileDashboardScreen
                onBack={() => setActiveView('home')}
                onNavigateToPrivacy={() => setActiveView('privacy')}
                onNavigateToOrders={() => setActiveView('orders')}
                onNavigateToReservations={() => setActiveView('reserve')}
                onNavigateToHelp={() => setActiveView('help')}
                currentLang={lang}
                onChangeLanguage={setLang}
                t={t}
              />
            )}

            {activeView === 'privacy' && (
              <PrivacyCenterScreen
                onBack={() => setActiveView('home')}
                currentLang={lang}
                t={t}
              />
            )}

            {activeView === 'help' && (
              <HelpCenterScreen onBack={() => setActiveView('home')} t={t} />
            )}

            {activeView === 'notifications' && (
              <NotificationCenterScreen
                onBack={() => setActiveView('home')}
                onNavigateToReservation={() => setActiveView('reserve')}
                onNavigateToSearch={() => setActiveView('search')}
                t={t}
              />
            )}

            {activeView === 'reserve' && (
              <ReservationFlowPage
                currentLanguage={lang}
                onNavigateHome={() => setActiveView('home')}
                onNavigatePharmacies={() => setActiveView('all-pharmacies')}
                onNavigateSearch={() => setActiveView('search')}
              />
            )}

            {activeView === 'demand' && (
              <UnavailableMedicineScreen
                onBackToHome={() => setActiveView('home')}
                onNavigateToReservation={() => setActiveView('reserve')}
                onNavigateToCheckout={() => setActiveView('checkout')}
              />
            )}

            {/* 4. STATIC BOTTOM NAVBAR (Persistent across all pages: Home, Wishlist, Orders, Search Meds, Your Cart) */}
            <MobileBottomNav
              activeTab={activeView}
              onSelectTab={tab => setActiveView(tab)}
              wishlistCount={wishlistIds.length}
              cartCount={totalCartCount}
            />

            {/* 5. SIDEBAR DRAWER */}
            <MobileSidebar
              isOpen={isSidebarOpen}
              onClose={() => setIsSidebarOpen(false)}
              isDark={isDark}
              onToggleTheme={() => setIsDark(!isDark)}
              currentLangCode={regionalLangCode}
              onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
              userName={userName}
              userContact={userContact}
              onNavigate={tab => setActiveView(tab as AppView)}
              onLogout={() => {
                setIsAuthenticated(false);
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
              onClose={() => setIsCameraOpen(false)}
              onSearchWithImage={(_img, detectedQuery) => {
                showToast(`Image scanned - searching "${detectedQuery}"`);
                setActiveView('search');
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
      </div>
    </DeviceFrame>
  );
}
