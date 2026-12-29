import React, { useState, useEffect } from 'react';
import { TwinSquareLoader } from '../../shared/components/TwinSquareLoader';
import {
  ArrowRight,
  ShieldCheck,
  Clock,
  MapPin,
  Sparkles,
  Sun,
  Moon,
  Smartphone,
  CheckCircle2,
  Store,
  Lock,
  Truck,
  QrCode,
  Upload,
  PhoneCall,
  Bell,
  IndianRupee,
  ChevronDown,
  User,
  Mail,
  Mic,
  X,
  FileText,
} from 'lucide-react';
import { WELLNESS_CATEGORIES } from '../../data/wellnessCatalog';
import { partitionPharmaciesByProximity, useMedNivoSaasDb } from '../../services/mednivoSaasDb';
import { mednivoApi, RegisteredPharmacyRecord } from '../../api-client/mednivoApi';

interface DesktopLandingPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  isAuthenticated: boolean;
  onGetYourMedicine: () => void;
  onOpenPartnerPortal: () => void;
  onOpenLogin: () => void;
  onSwitchToMobile: () => void;
  onSearchMedicine?: (query: string) => void;
  onOpenVoiceSearch?: () => void;
}

function getInitialWebsiteAudience(): 'patient' | 'pharmacy' {
  if (typeof window === 'undefined') return 'patient';
  const hostname = window.location.hostname.toLowerCase();
  const pathname = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (
    hostname === 'pharmacy.mednivo.com' ||
    hostname.startsWith('pharmacy.') ||
    pathname === '/pharmacy' ||
    pathname === '/pharmacy/register' ||
    pathname === '/pharmacy/login'
  ) {
    return 'pharmacy';
  }
  return 'patient';
}

function getInitialRegisterPageOpen(): boolean {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  return (
    pathname === '/pharmacy/register' ||
    pathname === '/register' ||
    pathname === '/pharmacy/login' ||
    pathname === '/login'
  );
}

export const DesktopLandingPage: React.FC<DesktopLandingPageProps> = ({
  isDark,
  onToggleTheme,
  isAuthenticated,
  onGetYourMedicine,
  onOpenPartnerPortal,
  onOpenLogin,
  onSwitchToMobile,
  onSearchMedicine,
  onOpenVoiceSearch,
}) => {
  // Determined from URL: mednivo.com or localhost:3001 -> patient; pharmacy.mednivo.com or localhost:3001/pharmacy -> pharmacy
  const [audience, setAudience] = useState<'patient' | 'pharmacy'>(getInitialWebsiteAudience);
  const [saasDb] = useMedNivoSaasDb();
  const livePharmaciesList = partitionPharmaciesByProximity(saasDb, 'Ahmedabad', 100).allPharmacies;
  const [partnerDemoConfirmed, setPartnerDemoConfirmed] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [activeCategoryIdx, setActiveCategoryIdx] = useState(0);
  const [activeConcernStep, setActiveConcernStep] = useState(0);
  const [activeInventoryIdx, setActiveInventoryIdx] = useState(0);
  const [activeHeroScreenIdx, setActiveHeroScreenIdx] = useState(0);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [customQuoteOpen, setCustomQuoteOpen] = useState(false);
  const [customQuoteSubmitted, setCustomQuoteSubmitted] = useState(false);
  const [customQuoteForm, setCustomQuoteForm] = useState({
    storeName: '',
    branches: '10+',
    city: 'Ahmedabad',
    phone: '',
  });
  const [registerModalOpen, setRegisterModalOpen] = useState(getInitialRegisterPageOpen);
  const [registerSubmitting, setRegisterSubmitting] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [registerSuccess, setRegisterSuccess] = useState<{
    id: string;
    pharmacyName: string;
    status: string;
  } | null>(null);
  const [registerForm, setRegisterForm] = useState({
    pharmacyName: '',
    ownerName: '',
    mobileNumber: '',
    email: '',
    location: '',
    district: '',
    city: '',
    state: '',
    pincode: '',
    drugLicenseNumber: '',
    gstNumber: '',
    openingHours: '08:00 AM - 10:00 PM',
    deliverySupported: true,
    planTier: 'Starter (₹499/mo)',
    licenseDocumentName: '',
    licenseDocumentData: '',
  });
  const [savedRegistration, setSavedRegistration] = useState<RegisteredPharmacyRecord | null>(null);
  const [statusLookupQuery, setStatusLookupQuery] = useState('');
  const [statusLookupError, setStatusLookupError] = useState('');
  const [resubmitDocName, setResubmitDocName] = useState('');
  const [resubmitDocData, setResubmitDocData] = useState('');
  const [resubmitBusy, setResubmitBusy] = useState(false);
  const [ownerSetupOpen, setOwnerSetupOpen] = useState(false);
  const [ownerSetupBusy, setOwnerSetupBusy] = useState(false);
  const [ownerSetupError, setOwnerSetupError] = useState('');
  const [ownerSetupForm, setOwnerSetupForm] = useState({
    ownerName: '',
    employeeCount: '3',
    ownerEmail: '',
    ownerPassword: '',
  });
  const [ownerLoginOpen, setOwnerLoginOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    return p === '/pharmacy/login';
  });
  const [ownerLoginBusy, setOwnerLoginBusy] = useState(false);
  const [ownerLoginError, setOwnerLoginError] = useState('');
  const [ownerNotRegistered, setOwnerNotRegistered] = useState(false);
  const [ownerLoginForm, setOwnerLoginForm] = useState({
    email: '',
    password: '',
  });

  const isOwnerConfigured = (() => {
    if (!savedRegistration || savedRegistration.status !== 'APPROVED') return false;
    if (savedRegistration.ownerConfigured) return true;
    try {
      return localStorage.getItem(`mednivo_owner_configured_${savedRegistration.id}`) === '1';
    } catch {
      return false;
    }
  })();

  const openOwnerLoginStep = () => {
    setOwnerLoginError('');
    setOwnerNotRegistered(false);
    setOwnerLoginForm({
      email: savedRegistration?.email || '',
      password: '',
    });
    setOwnerSetupOpen(false);
    setOwnerLoginOpen(true);
    if (!registerModalOpen) {
      setRegisterModalOpen(true);
    }
    if (typeof window !== 'undefined') {
      const targetPath = window.location.hostname.toLowerCase().startsWith('pharmacy.')
        ? '/login'
        : '/pharmacy/login';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOwnerLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerLoginError('');
    setOwnerNotRegistered(false);
    if (!ownerLoginForm.email.trim() || !ownerLoginForm.password) {
      setOwnerLoginError('Please enter your Owner Admin email and password.');
      return;
    }
    setOwnerLoginBusy(true);
    try {
      const res = await mednivoApi.ownerLogin({
        email: ownerLoginForm.email.trim(),
        password: ownerLoginForm.password,
      });
      try {
        localStorage.setItem('mednivo_active_tenant_branch', res.pharmacyId);
        sessionStorage.setItem('mednivo_auto_unlock_owner', '1');
      } catch {
        // ignore
      }
      if (typeof window !== 'undefined') {
        window.history.pushState({}, '', '/OwnerAdmin');
      }
      onOpenPartnerPortal();
    } catch (err: any) {
      const msg = err?.message || 'Invalid Owner Admin email or password.';
      setOwnerLoginError(msg);
      if (/not registered|register your pharmacy/i.test(msg)) {
        setOwnerNotRegistered(true);
      }
    } finally {
      setOwnerLoginBusy(false);
    }
  };

  const openOwnerSetupStep = () => {
    if (!savedRegistration) {
      onOpenPartnerPortal();
      return;
    }
    setOwnerSetupError('');
    setOwnerSetupForm({
      ownerName: savedRegistration.ownerName || '',
      employeeCount: '3',
      ownerEmail: savedRegistration.email || '',
      ownerPassword: '',
    });
    setOwnerSetupOpen(true);
    if (!registerModalOpen) {
      setRegisterModalOpen(true);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOwnerSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!savedRegistration) return;
    setOwnerSetupError('');
    const empCount = Number(ownerSetupForm.employeeCount);
    if (
      !ownerSetupForm.ownerName.trim() ||
      !Number.isFinite(empCount) ||
      empCount < 1 ||
      !ownerSetupForm.ownerEmail.trim() ||
      ownerSetupForm.ownerPassword.length < 6
    ) {
      setOwnerSetupError('Please enter Owner Name, valid employee count, email, and a password (min 6 chars).');
      return;
    }
    setOwnerSetupBusy(true);
    try {
      const res = await mednivoApi.setupPharmacyOwner(savedRegistration.id, {
        ownerName: ownerSetupForm.ownerName.trim(),
        employeeCount: Math.round(empCount),
        ownerEmail: ownerSetupForm.ownerEmail.trim(),
        ownerPassword: ownerSetupForm.ownerPassword,
      });
      try {
        localStorage.setItem(`mednivo_tenant_email_${res.pharmacyId}`, res.ownerEmail);
        localStorage.setItem(`mednivo_tenant_pwd_${res.pharmacyId}`, ownerSetupForm.ownerPassword);
        localStorage.setItem(`mednivo_tenant_employees_${res.pharmacyId}`, String(res.employeeCount));
        localStorage.setItem(`mednivo_owner_configured_${savedRegistration.id}`, '1');
        localStorage.setItem('mednivo_active_tenant_branch', res.pharmacyId);
        sessionStorage.setItem('mednivo_auto_unlock_owner', '1');
      } catch {
        // ignore
      }
      if (typeof window !== 'undefined') {
        window.history.pushState({}, '', '/OwnerAdmin');
      }
      onOpenPartnerPortal();
    } catch (err: any) {
      setOwnerSetupError(err?.message || 'Failed to save Owner Admin credentials. Please try again.');
    } finally {
      setOwnerSetupBusy(false);
    }
  };

  const refreshPharmacyRegistrationStatus = async (idOrMobile: string) => {
    const q = idOrMobile.trim();
    if (!q) return;
    setStatusLookupError('');
    try {
      const isRegId = q.toLowerCase().startsWith('med');
      const res = await mednivoApi.getPharmacyRegistrationStatus(
        isRegId ? { id: q } : { mobile: q }
      );
      setSavedRegistration(res.registration);
      try {
        localStorage.setItem('mednivo_pharmacy_registration_id', res.registration.id);
      } catch {
        // ignore
      }
    } catch (err: any) {
      setStatusLookupError(err?.message || 'Registration not found.');
    }
  };

  useEffect(() => {
    if (audience !== 'pharmacy') return;
    try {
      const savedId = localStorage.getItem('mednivo_pharmacy_registration_id');
      if (savedId) {
        void refreshPharmacyRegistrationStatus(savedId);
      }
    } catch {
      // ignore
    }
  }, [audience]);

  const navigateToPharmacyWebsite = () => {
    setRegisterModalOpen(false);
    setOwnerSetupOpen(false);
    setOwnerLoginOpen(false);
    setRegisterError('');
    setRegisterSuccess(null);
    setAudience('pharmacy');
    setOpenFaqIdx(0);
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname.toLowerCase();
      const isPharmacySubdomain = hostname.startsWith('pharmacy.');
      const targetPath = isPharmacySubdomain ? '/' : '/pharmacy';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openRegisterPharmacyPage = () => {
    setRegisterError('');
    setRegisterSuccess(null);
    setOwnerLoginOpen(false);
    setOwnerSetupOpen(false);
    setRegisterModalOpen(true);
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname.toLowerCase();
      const targetPath = hostname.startsWith('pharmacy.') ? '/register' : '/pharmacy/register';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLicenseFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setRegisterError('License document must be under 5 MB.');
      return;
    }
    setRegisterError('');
    const reader = new FileReader();
    reader.onload = () => {
      setRegisterForm((prev) => ({
        ...prev,
        licenseDocumentName: file.name,
        licenseDocumentData: typeof reader.result === 'string' ? reader.result : '',
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRegisterPharmacySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    if (
      !registerForm.pharmacyName.trim() ||
      !registerForm.ownerName.trim() ||
      !registerForm.mobileNumber.trim() ||
      !registerForm.location.trim() ||
      !registerForm.city.trim() ||
      !registerForm.state.trim() ||
      !registerForm.pincode.trim() ||
      !registerForm.drugLicenseNumber.trim() ||
      !registerForm.gstNumber.trim()
    ) {
      setRegisterError('Please fill in all required pharmacy, license, GST, and location details.');
      return;
    }
    setRegisterSubmitting(true);
    try {
      const res = await mednivoApi.registerPharmacy({
        pharmacyName: registerForm.pharmacyName.trim(),
        ownerName: registerForm.ownerName.trim(),
        mobileNumber: registerForm.mobileNumber.trim(),
        email: registerForm.email.trim() || undefined,
        location: registerForm.location.trim(),
        district: (registerForm.district || registerForm.city).trim(),
        city: registerForm.city.trim(),
        state: registerForm.state.trim(),
        pincode: registerForm.pincode.trim(),
        drugLicenseNumber: registerForm.drugLicenseNumber.trim(),
        gstNumber: registerForm.gstNumber.trim(),
        openingHours: registerForm.openingHours.trim() || '08:00 AM - 10:00 PM',
        deliverySupported: registerForm.deliverySupported,
        planTier: registerForm.planTier,
        licenseDocumentName: registerForm.licenseDocumentName || undefined,
        licenseDocumentData: registerForm.licenseDocumentData || undefined,
      });
      try {
        localStorage.setItem('mednivo_pharmacy_registration_id', res.registration.id);
      } catch {
        // ignore
      }
      void refreshPharmacyRegistrationStatus(res.registration.id);
      setRegisterSuccess({
        id: res.registration.id,
        pharmacyName: res.registration.pharmacyName,
        status: res.registration.status,
      });
      setRegisterForm({
        pharmacyName: '',
        ownerName: '',
        mobileNumber: '',
        email: '',
        location: '',
        district: '',
        city: '',
        state: '',
        pincode: '',
        drugLicenseNumber: '',
        gstNumber: '',
        openingHours: '08:00 AM - 10:00 PM',
        deliverySupported: true,
        planTier: 'Starter (₹499/mo)',
        licenseDocumentName: '',
        licenseDocumentData: '',
      });
    } catch (err: any) {
      setRegisterError(err?.message || 'Unable to submit registration right now. Please try again.');
    } finally {
      setRegisterSubmitting(false);
    }
  };

  const heroMobileScreens = [
    {
      id: 'home',
      title: 'MedNivo Home & Search',
      src: '/mobile-interface-preview.jpg',
    },
    {
      id: 'nearby',
      title: 'Live Nearby Pharmacy Map',
      src: '/mobile-screen-nearby.jpg',
    },
    {
      id: 'concerns',
      title: 'All Health & Medical Concerns',
      src: '/mobile-screen-concerns.jpg',
    },
  ];

  const inventoryTopics = [
    {
      num: '01',
      title: 'Stock Arrival',
      tag: 'Batch & Invoice Entry',
      shortDesc: 'Log new distributor stock arrivals with batch number, MRP, and expiry in seconds.',
      description:
        'Whenever fresh medicine boxes arrive at your store, add them effortlessly via distributor invoice upload or quick batch entry. Every strip is tracked by batch and expiry from day one.',
      highlights: ['Fast batch, MRP & expiry logging', 'Works with your existing distributor bills'],
      imageUrl: '/inventory-topic-1.jpg',
    },
    {
      num: '02',
      title: 'Managed & Accessible via MedNivo',
      tag: 'Unified Partner Desk',
      shortDesc: 'Access and manage your entire store stock, batches, and orders from one simple dashboard.',
      description:
        'Control your pharmacy inventory from desktop or mobile without complex ERP training. Search any medicine, check shelf quantities, and view near-expiry alerts anytime.',
      highlights: ['Clean, zero-clutter Partner Desk', 'Accessible on any store computer or phone'],
      imageUrl: '/inventory-topic-2.jpg',
    },
    {
      num: '03',
      title: 'Live Inventory After Every Billing',
      tag: 'Online & Walk-In Sync',
      shortDesc: 'Automatic stock update whether medicine is sold on MedNivo or to a walk-in customer.',
      description:
        'Every time a bill is generated - whether through a MedNivo app order or a customer walking into your medical store directly - your live shelf count updates automatically.',
      highlights: ['Syncs MedNivo orders & walk-in counter sales', 'Prevents overselling out-of-stock strips'],
      imageUrl: '/inventory-topic-3.jpg',
    },
    {
      num: '04',
      title: 'Live Inventory & Expiry Update',
      tag: 'Real-Time FEFO Guard',
      shortDesc: 'Real-time stock levels with automated 30/60/90-day near-expiry warnings.',
      description:
        'MedNivo continuously tracks batch expiry dates and prioritizes First-Expired, First-Out (FEFO) dispensing so your store never suffers dead-stock losses or stale listings.',
      highlights: ['Automated 30/60/90-day expiry alerts', 'Low-stock reorder reminders for fast movers'],
      imageUrl: '/inventory-topic-4.jpg',
    },
    {
      num: '05',
      title: 'Smart Reserve for Customers',
      tag: '60-Min Stock Lock',
      shortDesc: 'Lock exact batch quantity for confirmed customers with a single-use QR hold.',
      description:
        'As soon as you confirm an enquiry, MedNivo reserves those exact strips for 60 minutes under a cryptographic QR code - guaranteeing the stock is waiting only for that customer.',
      highlights: ['60-minute tamper-proof customer hold', 'Zero double-selling between counter & app'],
      imageUrl: '/inventory-topic-5.jpg',
    },
    {
      num: '06',
      title: 'Easily Handover',
      tag: 'QR Scan & OTP Delivery',
      shortDesc: 'Verify pickup with 1-tap QR scan or complete doorstep delivery with 4-digit OTP.',
      description:
        'Hand over orders in seconds at your counter by scanning the customer QR, or dispatch local delivery with 4-digit OTP confirmation - with 0% counter commission.',
      highlights: ['Instant counter QR scan or OTP delivery', 'Complete audit trail from arrival to handover'],
      imageUrl: '/inventory-topic-6.jpg',
    },
  ];

  const healthConcerns = [
    {
      id: 'migraine',
      name: 'Migraine & Headache',
      zoneLabel: 'Cranial & Temporal Zone',
      description: 'Targeted relief for tension headaches, throbbing migraines, sinus pressure, and light sensitivity.',
      examples: ['Sumatriptan', 'Naproxen', 'Paracetamol + Caffeine'],
      imageUrl: 'https://images.unsplash.com/photo-1544027993-37dbfe43562a?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'neck',
      name: 'Neck Pain',
      zoneLabel: 'Cervical Spine & Trapezius',
      description: 'Muscle relaxants, topical pain gels, and cervical support for stiffness, tech-neck, and sprains.',
      examples: ['Diclofenac Gel', 'Thiocolchicoside', 'Cervical Collar'],
      imageUrl: 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'heart',
      name: 'Heart Care',
      zoneLabel: 'Cardiovascular & Left Thorax',
      description: 'Prescription cardiac maintenance, blood pressure control, cholesterol care, and BP monitors.',
      examples: ['Atorvastatin', 'Telmisartan', 'Aspirin Low-Dose'],
      imageUrl: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'respiratory',
      name: 'Respiratory & Cold',
      zoneLabel: 'Lungs & Bronchial Airways',
      description: 'Fast-acting inhalers, cough syrups, antihistamines, and nebulizer solutions from local stores.',
      examples: ['Budecort Inhaler', 'Montelukast', 'Ambroxol Syrup'],
      imageUrl: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'liver',
      name: 'Liver Care',
      zoneLabel: 'Right Upper Abdomen (Hepatic)',
      description: 'Hepatoprotective formulations, fatty liver support, and doctor-prescribed hepatic care.',
      examples: ['Ursodeoxycholic Acid', 'Silymarin', 'Liv.52 DS'],
      imageUrl: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'stomach',
      name: 'Stomach & Digestion',
      zoneLabel: 'Gastric & Abdominal Zone',
      description: 'Acidity blockers, antacids, probiotics, and relief for bloating, reflux, and indigestion.',
      examples: ['Pantoprazole DSR', 'Digene Gel', 'Enterogermina'],
      imageUrl: 'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'diabetes',
      name: 'Diabetes',
      zoneLabel: 'Pancreatic & Metabolic Core',
      description: 'Glycemic control tablets, insulin pens, lancets, test strips, and continuous glucose care.',
      examples: ['Metformin SR', 'Glucometer Strips', 'Sitagliptin'],
      imageUrl: 'https://images.unsplash.com/photo-1593491205049-7f032d28cf5c?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'kidney',
      name: 'Kidney Care',
      zoneLabel: 'Bilateral Renal Zone',
      description: 'Renal stone care, urinary alkalizers, electrolyte balance, and nephrologist-prescribed therapies.',
      examples: ['Potassium Citrate', 'Tamsulosin', 'Cranberry Extract'],
      imageUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'pain-relief',
      name: 'Pain Relief',
      zoneLabel: 'Lower Back & Muscular System',
      description: 'Quick relief for backache, muscle cramps, sports injuries, and post-activity soreness.',
      examples: ['Aceclofenac + Paracetamol', 'Volini Spray', 'Heat Patches'],
      imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'joints',
      name: 'Joints Pain',
      zoneLabel: 'Hip, Pelvis & Joint Mobility',
      description: 'Joint lubrication supplements, arthritis relief, knee caps, and anti-inflammatory gels.',
      examples: ['Glucosamine + Chondroitin', 'Etoricoxib', 'Knee Support'],
      imageUrl: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'skin',
      name: 'Skin Care',
      zoneLabel: 'Epidermal & Dermatological Care',
      description: 'Dermatologist-recommended antifungal creams, acne treatments, barrier repair, and SPF protection.',
      examples: ['Clotrimazole Cream', 'Adapalene Gel', 'Cetaphil Cleanser'],
      imageUrl: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=400&q=80',
    },
    {
      id: 'vitamins',
      name: 'Vitamins & Immunity',
      zoneLabel: 'Full-Body Cellular Wellness',
      description: 'Daily Vitamin D3, B12, Zinc, Iron, and Omega-3 supplements for energy and immunity.',
      examples: ['Shelcal 500', 'Neurobion Forte', 'Vitamin D3 60K'],
      imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=400&q=80',
    },
  ];
  const activeConcernIdx = activeConcernStep % healthConcerns.length;

  // Easily replaceable category photos & details (swap any URL or local /public/images/... path)
  const CATEGORY_MEDIA: Record<string, { imageUrl: string; detail: string }> = {
    medicine: {
      imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
      detail: 'Verified prescription tablets, syrups, antibiotics, and everyday OTC relief from licensed nearby chemists.',
    },
    healthcare: {
      imageUrl: 'https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=800&q=80',
      detail: 'BP monitors, glucometers, pulse oximeters, nebulizers, and sterile first-aid essentials.',
    },
    nutrition: {
      imageUrl: 'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?auto=format&fit=crop&w=800&q=80',
      detail: 'Daily multivitamins, immunity boosters, pediatric nutrition drinks, and clinical meal supplements.',
    },
    'baby-care': {
      imageUrl: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=800&q=80',
      detail: 'Gentle dermatologically tested diapers, baby lotions, wipes, and infant feeding essentials.',
    },
    'personal-care': {
      imageUrl: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=800&q=80',
      detail: 'Daily bathing bars, oral hygiene, sanitizers, and sensitive-skin personal care staples.',
    },
    fitness: {
      imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
      detail: 'Whey protein isolates, hydration electrolytes, BCAA recovery blends, and orthopedic supports.',
    },
    ayurveda: {
      imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
      detail: 'Authentic Chyawanprash, herbal tonics, Ashwagandha formulations, and classical Ayurvedic remedies.',
    },
    'mens-care': {
      imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80',
      detail: 'Beard grooming kits, soothing shaving gels, scalp care, and daily vitality supplements.',
    },
    'womens-care': {
      imageUrl: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80',
      detail: 'Intimate hygiene washes, iron & folic acid supplements, PCOS support, and maternity care.',
    },
    'beauty-care': {
      imageUrl: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80',
      detail: 'Derma-tested lip balms, tinted sunscreens, micellar cleansers, and non-comedogenic cosmetics.',
    },
    'skin-care': {
      imageUrl: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80',
      detail: 'SPF 50+ sunscreens, niacinamide & vitamin C serums, barrier-repair creams, and acne care.',
    },
    'hair-care': {
      imageUrl: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
      detail: 'Anti-hairfall serums, ketoconazole shampoos, biotin gummies, and nourishing scalp oils.',
    },
  };

  // Easily replaceable step images (swap any URL or local /public/images/... path)
  const patientSteps = [
    {
      num: '01',
      title: 'Search, Speak or Upload Rx',
      shortDesc: 'Type, speak via Voice Search, or upload a photo of your doctor’s prescription.',
      briefDetail:
        'Search any brand or generic salt by typing, speaking naturally in your own language using Voice Search, or snapping a photo of your prescription. Our AI reads each line with confidence indicators while keeping your prescription encrypted.',
      highlights: ['13-language Voice Search (EN, HI, GU & more)', 'Zero silent substitution of prescribed brands'],
      imageUrl: '/journey-step-1.jpg',
      icon: <Upload className="w-4 h-4" />,
    },
    {
      num: '02',
      title: 'Broadcast Nearby',
      shortDesc: 'Your request is sent instantly to verified pharmacies within 3 km.',
      briefDetail:
        'Instead of calling medical stores one by one, MedNivo broadcasts your verified medicine requirement simultaneously to licensed partner pharmacies around your exact live location.',
      highlights: ['Reaches 30+ verified Gujarat stores in < 30s', 'Patient identity stays protected under DPDP Act'],
      imageUrl: '/journey-step-2.jpg',
      icon: <Bell className="w-4 h-4" />,
    },
    {
      num: '03',
      title: 'Live Shelf Replies',
      shortDesc: 'Pharmacists check physical stock and reply with live availability & price.',
      briefDetail:
        'Participating pharmacies check their physical shelves or live POS inventory and confirm exact quantity and store pricing - ensuring you never see stale or fake stock.',
      highlights: ['5-tier LiveStock freshness guarantee', 'Pharmacist-verified expiry & batch availability'],
      imageUrl: '/journey-step-3.jpg',
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    {
      num: '04',
      title: 'Compare & Connect',
      shortDesc: 'Compare distance, Google ratings, and offers, or call the store directly.',
      briefDetail:
        'Review side-by-side responses from nearby pharmacies sorted by walking/driving distance, Google ratings, active discounts, and single-stop prescription fulfilment.',
      highlights: ['Transparent MRP & store discount comparison', 'Direct 1-tap call to the dispensing pharmacist'],
      imageUrl: '/journey-step-4.jpg',
      icon: <PhoneCall className="w-4 h-4" />,
    },
    {
      num: '05',
      title: 'QR Pickup or Delivery',
      shortDesc: 'Hold stock for 60 mins with a single-use QR or get 45m cold-chain delivery.',
      briefDetail:
        'Lock your confirmed medicines for 60 minutes with a tamper-proof single-use QR code for instant counter pickup, or choose 45-minute doorstep delivery with 4-digit OTP verification.',
      highlights: ['Single-use anti-replay QR pickup hold', '45-min cold-chain assured doorstep delivery'],
      imageUrl: '/journey-step-5.jpg',
      icon: <QrCode className="w-4 h-4" />,
    },
  ];

  const pharmacySteps = [
    {
      num: '01',
      title: 'Instant 3 km Order Alerts',
      shortDesc: 'Receive live patient medicine & Rx enquiries from within 3 km - no catalog upload needed.',
      briefDetail:
        'As soon as a nearby patient searches for a medicine or uploads a prescription, MedNivo pings your Partner Desk in real time with exact medicine name, strength, quantity, and customer distance.',
      highlights: ['Zero SKU or catalog upload required', 'Live desktop & mobile enquiry alerts'],
      imageUrl: '/partner-step-1.jpg',
      icon: <Bell className="w-4 h-4" />,
    },
    {
      num: '02',
      title: '1-Tap Stock & Price Reply',
      shortDesc: 'Check your shelf and tap Available with your price in under 10 seconds.',
      briefDetail:
        'No complex billing software or ERP integration required. Simply glance at your shelf, tap Available, enter your store selling price, and your quote reaches the patient immediately.',
      highlights: ['Reply in under 10 seconds', 'Works alongside any existing billing setup'],
      imageUrl: '/partner-step-2.jpg',
      icon: <Store className="w-4 h-4" />,
    },
    {
      num: '03',
      title: 'Lock Order with Smart QR',
      shortDesc: 'Patient confirms your quote and receives a 60-min single-use QR for your store.',
      briefDetail:
        'When the patient chooses your pharmacy, MedNivo issues a cryptographic 60-minute Smart Reserve QR bound to your branch - locking their order before they walk into another store.',
      highlights: ['Guaranteed walk-in or delivery intent', 'Prevents double-selling with single-use QR'],
      imageUrl: '/partner-step-3.jpg',
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    {
      num: '04',
      title: 'Fulfill & Keep 100% Revenue',
      shortDesc: 'Scan QR at your counter or dispatch local delivery - with 0% counter commission.',
      briefDetail:
        'Hand over the order at your counter in seconds by scanning the QR (or send via 45-min local delivery), generate compliant bills, and retain 100% of counter pickup revenue.',
      highlights: ['0% commission on counter pickups', 'Turn nearby searches into repeat store regulars'],
      imageUrl: '/partner-step-4.jpg',
      icon: <IndianRupee className="w-4 h-4" />,
    },
  ];

  const activeSteps = audience === 'patient' ? patientSteps : pharmacySteps;

  // Auto-advance journey step every 3 seconds
  useEffect(() => {
    setActiveStepIdx(0);
  }, [audience]);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStepIdx(prev => (prev + 1) % activeSteps.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [activeSteps.length]);

  // Auto-advance wellness category carousel every 3 seconds
  useEffect(() => {
    const catTimer = setInterval(() => {
      setActiveCategoryIdx(prev => (prev + 1) % WELLNESS_CATEGORIES.length);
    }, 3000);
    return () => clearInterval(catTimer);
  }, []);

  // Auto-advance health concern every 3 seconds
  useEffect(() => {
    const concernTimer = setInterval(() => {
      setActiveConcernStep(prev => prev + 1);
    }, 3000);
    return () => clearInterval(concernTimer);
  }, []);

  // Auto-advance hero 3-screen mobile carousel every 3 seconds
  useEffect(() => {
    const heroTimer = setInterval(() => {
      setActiveHeroScreenIdx(prev => (prev + 1) % 3);
    }, 3000);
    return () => clearInterval(heroTimer);
  }, []);

  const patientFaqs = [
    {
      q: 'How does MedNivo ensure I do not waste a trip to an out-of-stock pharmacy?',
      a: 'MedNivo never displays stale stock as live. Stores either sync live POS inventory (< 15 mins) or a pharmacist physically confirms shelf availability before your 60-minute QR hold is issued.',
    },
    {
      q: 'Can I upload a handwritten prescription to check multiple pharmacies at once?',
      a: 'Yes. Your prescription is encrypted with AES-256-GCM, parsed with confidence indicators, and shared only with your chosen verified pharmacies.',
    },
    {
      q: 'Does MedNivo substitute my prescribed brand without asking?',
      a: 'Never. Zero silent substitution is enforced across search, OCR, and checkout. Exact brand, salt, and strength are always respected.',
    },
    {
      q: 'How fast is counter pickup or doorstep delivery?',
      a: 'Once a nearby pharmacy confirms stock, your 60-minute Smart Reserve QR is ready immediately for zero-wait pickup, or you can opt for hyperlocal 45-minute express delivery.',
    },
    {
      q: 'Is my medical history and prescription data kept private?',
      a: 'Yes. All prescriptions and patient details are encrypted end-to-end under DPDP Act 2023 compliance and automatically scoped only to the pharmacy fulfilling your request.',
    },
  ];

  const pharmacyFaqs = [
    {
      q: 'Do I need to upload my entire pharmacy inventory to join MedNivo?',
      a: 'No. Independent medical stores can start receiving and replying to nearby patient enquiries immediately with zero catalog upload.',
    },
    {
      q: 'How much commission does MedNivo charge on counter pickups?',
      a: '0% commission on direct counter pickups. You keep 100% of your sales revenue.',
    },
    {
      q: 'How does the Smart Reserve QR prevent double-selling?',
      a: 'Each confirmed hold generates a single-use cryptographic QR code bound to your store branch. Once scanned at your counter, it cannot be replayed.',
    },
    {
      q: 'Can we connect our existing pharmacy billing / POS software?',
      a: 'Yes. MedNivo supports lightweight POS inventory sync so fast-moving medicines reflect live shelf counts automatically without manual effort.',
    },
    {
      q: 'How quickly can my medical store go live on MedNivo?',
      a: 'Onboarding takes under 10 minutes. Once your store license and branch address are verified, you immediately start receiving live broadcast enquiries within 3 km.',
    },
  ];

  const activeFaqs = audience === 'patient' ? patientFaqs : pharmacyFaqs;

  // Auto-advance inventory control topic every 3 seconds (moves down -> up)
  useEffect(() => {
    const invTimer = setInterval(() => {
      setActiveInventoryIdx(prev => (prev + 1) % inventoryTopics.length);
    }, 3000);
    return () => clearInterval(invTimer);
  }, [inventoryTopics.length]);

  // Scale root font-size 1 step up for the website only (restored on unmount)
  useEffect(() => {
    const prevFontSize = document.documentElement.style.fontSize;
    document.documentElement.style.fontSize = '17.5px';
    return () => {
      document.documentElement.style.fontSize = prevFontSize;
    };
  }, []);

  return (
    <div className="mednivo-website min-h-screen bg-[#FAF8FF] text-slate-900 font-sans scroll-smooth overflow-x-clip">
      <style>{`
        /* Poppins font family for all descriptions & body text across the website */
        .mednivo-website,
        .mednivo-website * {
          font-family: 'Poppins', 'Noto Sans Devanagari', 'Noto Sans Gujarati', sans-serif !important;
        }
        /* Marcellus serif font family on all headings and their inner spans */
        .mednivo-website h1,
        .mednivo-website h1 *,
        .mednivo-website h2,
        .mednivo-website h2 *,
        .mednivo-website h3,
        .mednivo-website h3 *,
        .mednivo-website h4,
        .mednivo-website h4 *,
        .mednivo-website h5,
        .mednivo-website h5 *,
        .mednivo-website h6,
        .mednivo-website h6 * {
          font-family: 'Marcellus', 'Noto Sans Devanagari', 'Noto Sans Gujarati', serif !important;
          font-weight: 700 !important;
          letter-spacing: normal !important;
          word-spacing: normal !important;
        }
        /* Uniform heading sizes across the entire website */
        .mednivo-website h2 {
          font-size: 1.5rem !important;
          line-height: 1.25 !important;
        }
        .mednivo-website h3,
        .mednivo-website h4 {
          font-size: 1.125rem !important;
          line-height: 1.35 !important;
        }
        @media (min-width: 1024px) {
          .mednivo-website h2 {
            font-size: 1.875rem !important;
          }
          .mednivo-website h3,
          .mednivo-website h4 {
            font-size: 1.25rem !important;
          }
        }
        /* Uniform description size matching Patient Journey (text-sm sm:text-base) across entire website */
        .mednivo-website p {
          font-size: 0.875rem !important;
          line-height: 1.625 !important;
        }
        @media (min-width: 640px) {
          .mednivo-website p {
            font-size: 1rem !important;
          }
        }
      `}</style>
      {/* Top Professional Navbar (Fixed at top of viewport so it never moves on scroll) */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-purple-100 shadow-2xs">
        <div className="relative max-w-7xl 2xl:max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-20 sm:h-24 flex items-center justify-between gap-4 sm:gap-6">
          {/* Clickable Brand Logo -> Redirects to Main Website */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                const hostname = window.location.hostname.toLowerCase();
                const isPharmacySubdomain = hostname.startsWith('pharmacy.');
                if (audience === 'pharmacy') {
                  navigateToPharmacyWebsite();
                  return;
                }
                if (isPharmacySubdomain) {
                  const mainHost = hostname.replace(/^pharmacy\./i, '');
                  const portSuffix = window.location.port ? `:${window.location.port}` : '';
                  window.location.href = `${window.location.protocol}//${mainHost}${portSuffix}/`;
                  return;
                }
                if (window.location.pathname !== '/') {
                  window.history.pushState({}, '', '/');
                }
              }
              setAudience('patient');
              setOpenFaqIdx(0);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label="MedNivo Home"
            className="flex items-center shrink-0 cursor-pointer focus:outline-none hover:opacity-90 transition"
          >
            <img
              src="/mednivo-logo.png"
              alt="MedNivo - Medicine Near You"
              className="h-12 sm:h-16 w-auto object-contain select-none"
            />
          </button>

          {/* Center Navigation Links tailored to Patient Site vs Pharmacy Site */}
          <nav className="hidden lg:flex lg:absolute lg:left-1/2 lg:-translate-x-1/2 items-center space-x-7 text-sm font-bold text-slate-700">
            {audience === 'patient' ? (
              <>
                <a href="#how-it-works" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  How It Works
                </a>
                <a href="#voice-search" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  Voice Search
                </a>
                <a href="#categories" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  Categories
                </a>
                <a href="#concerns" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  Concerns
                </a>
                <a href="#pharmacies" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  Pharmacies
                </a>
                <a href="#faq" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  FAQ
                </a>
              </>
            ) : (
              <>
                <a href="#how-it-works" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  How It Works
                </a>
                <a href="#pricing" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  Pricing
                </a>
                <a href="#faq" className="hover:text-[#9333EA] transition whitespace-nowrap">
                  FAQ
                </a>
              </>
            )}
          </nav>

          {/* Right Primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            {audience === 'patient' ? (
              <button
                type="button"
                onClick={onGetYourMedicine}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold flex items-center space-x-1.5 shadow-md shadow-purple-500/25 transition cursor-pointer"
              >
                <span>Get Your Medicine</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={openOwnerLoginStep}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold flex items-center space-x-1.5 shadow-md shadow-purple-500/25 transition cursor-pointer"
              >
                <span>Login</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>
      <div className="h-20 sm:h-24" aria-hidden="true" />

      {registerModalOpen ? (
        <main className="min-h-[calc(100svh-6rem)] py-10 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[#FAF8FF]">
          <div className="max-w-3xl mx-auto">
            <div className="mb-5 flex items-center justify-between">
              <button
                type="button"
                onClick={navigateToPharmacyWebsite}
                className="inline-flex items-center space-x-2 text-sm font-bold text-purple-700 hover:text-purple-900 transition cursor-pointer"
              >
                <span>← Back to Pharmacy Website</span>
              </button>
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-bold">
                <Store className="w-3.5 h-3.5" />
                <span>MedNivo PharmaOS Onboarding</span>
              </span>
            </div>

            <div className="bg-white rounded-3xl border border-purple-200 shadow-xl shadow-purple-900/10 overflow-hidden">
              <div className="bg-gradient-to-r from-[#581C87] via-[#7E22CE] to-[#9333EA] px-6 sm:px-8 py-6 text-white">
                <h1 className="text-2xl sm:text-3xl font-bold text-white">
                  {ownerLoginOpen
                    ? 'Owner Admin Login'
                    : savedRegistration?.status === 'APPROVED'
                      ? 'Pharmacy Approved & Live on MedNivo'
                      : 'Register Your Pharmacy'}
                </h1>
                <p className="text-xs sm:text-sm text-purple-100 mt-1">
                  {ownerLoginOpen
                    ? 'Sign in with your Owner Admin email and password to manage your pharmacy.'
                    : savedRegistration?.status === 'APPROVED'
                      ? 'Your pharmacy verification is complete. Launch MedNivo PharmaOS to manage inventory, billing, and live patient orders.'
                      : 'Submit your store, drug license, and GST details to join the verified MedNivo network.'}
                </p>
              </div>

              <div className="p-6 sm:p-8">
                {ownerLoginOpen ? (
                  <form onSubmit={handleOwnerLoginSubmit} className="space-y-5">
                    <div className="space-y-1">
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-bold">
                        OWNER ADMIN LOGIN{savedRegistration ? ` • ${savedRegistration.id}` : ''}
                      </span>
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                        Sign In to Your Owner Admin
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600">
                        Enter your Owner Admin email and password
                        {savedRegistration ? (
                          <>
                            {' '}for <strong className="text-slate-900">{savedRegistration.pharmacyName}</strong>
                          </>
                        ) : (
                          '.'
                        )}
                      </p>
                    </div>

                    {ownerLoginError && (
                      <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm space-y-2.5">
                        <div className="font-semibold">{ownerLoginError}</div>
                        {ownerNotRegistered && (
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            <button
                              type="button"
                              onClick={openRegisterPharmacyPage}
                              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center space-x-1.5 cursor-pointer"
                            >
                              <span>Register Your Pharmacy</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                            <a
                              href="/pharmacy/register"
                              onClick={(e) => {
                                e.preventDefault();
                                openRegisterPharmacyPage();
                              }}
                              className="text-xs font-bold text-purple-700 underline hover:text-purple-900"
                            >
                              Go to Register Pharmacy Page →
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Owner Admin Email <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          placeholder="owner@pharmacy.com"
                          value={ownerLoginForm.email}
                          onChange={(e) =>
                            setOwnerLoginForm((p) => ({ ...p, email: e.target.value }))
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Owner Admin Password <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="password"
                          required
                          placeholder="Enter your Owner Admin password"
                          value={ownerLoginForm.password}
                          onChange={(e) =>
                            setOwnerLoginForm((p) => ({ ...p, password: e.target.value }))
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FAF8FF] via-purple-50/70 to-white border border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-start sm:items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Store className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-black text-slate-900">
                            New Pharmacy Partner on MedNivo?
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Onboard your medical store in 2 minutes for live inventory, GST billing &amp; automated orders.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={openRegisterPharmacyPage}
                        className="px-4 py-2 rounded-xl bg-white hover:bg-purple-600 text-purple-700 hover:text-white border border-purple-300 text-xs font-extrabold inline-flex items-center justify-center space-x-1.5 shrink-0 transition cursor-pointer shadow-2xs"
                      >
                        <span>Register Pharmacy</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={navigateToPharmacyWebsite}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 hover:border-purple-300 text-slate-700 text-sm font-bold transition cursor-pointer"
                      >
                        Back to Pharmacy Website
                      </button>
                      <button
                        type="submit"
                        disabled={ownerLoginBusy}
                        className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-extrabold flex items-center space-x-2 shadow-lg shadow-purple-500/25 transition cursor-pointer"
                      >
                        {ownerLoginBusy ? (
                          <TwinSquareLoader size="sm" light label="Verifying..." />
                        ) : (
                          <>
                            <span>Open Owner Admin</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                ) : savedRegistration?.status === 'APPROVED' ? (
                  ownerSetupOpen ? (
                    <form onSubmit={handleOwnerSetupSubmit} className="space-y-5">
                      <div className="space-y-1">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-bold">
                          OWNER ADMIN SETUP • {savedRegistration.id}
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                          Configure PharmaOS Owner Admin
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600">
                          Set up your Owner Admin email, password, and store team details for{' '}
                          <strong className="text-slate-900">{savedRegistration.pharmacyName}</strong> before entering PharmaOS.
                        </p>
                      </div>

                      {ownerSetupError && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold">
                          {ownerSetupError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Owner Name <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Rajesh Patel"
                            value={ownerSetupForm.ownerName}
                            onChange={(e) =>
                              setOwnerSetupForm((p) => ({ ...p, ownerName: e.target.value }))
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            How Many Employees in Your Medical Store? <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={5000}
                            required
                            placeholder="e.g. 4"
                            value={ownerSetupForm.employeeCount}
                            onChange={(e) =>
                              setOwnerSetupForm((p) => ({ ...p, employeeCount: e.target.value }))
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Owner Admin Email <span className="text-rose-500">*</span>
                            {savedRegistration.email && (
                              <span className="ml-1.5 text-[10px] font-semibold text-purple-600">(Locked)</span>
                            )}
                          </label>
                          <input
                            type="email"
                            required
                            readOnly={Boolean(savedRegistration.email)}
                            placeholder="owner@pharmacy.com"
                            value={ownerSetupForm.ownerEmail}
                            onChange={(e) => {
                              if (savedRegistration.email) return;
                              setOwnerSetupForm((p) => ({ ...p, ownerEmail: e.target.value }));
                            }}
                            className={`w-full px-3.5 py-2.5 rounded-xl border border-purple-200 outline-none text-sm ${
                              savedRegistration.email
                                ? 'bg-slate-100 text-slate-500 cursor-not-allowed'
                                : 'focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 text-slate-900'
                            }`}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Owner Admin Password <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="password"
                            required
                            minLength={6}
                            placeholder="Min 6 characters"
                            value={ownerSetupForm.ownerPassword}
                            onChange={(e) =>
                              setOwnerSetupForm((p) => ({ ...p, ownerPassword: e.target.value }))
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                          />
                        </div>
                      </div>

                      <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setOwnerSetupOpen(false)}
                          className="px-4 py-2.5 rounded-xl border border-slate-200 hover:border-purple-300 text-slate-700 text-sm font-bold transition cursor-pointer"
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          disabled={ownerSetupBusy}
                          className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-extrabold flex items-center space-x-2 shadow-lg shadow-purple-500/25 transition cursor-pointer"
                        >
                          <span>{ownerSetupBusy ? 'Saving & Opening...' : 'Go To Owner Portal'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </form>
                  ) : (
                  <div className="py-8 text-center space-y-5">
                    <div className="w-18 h-18 mx-auto rounded-3xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-sm">
                      <CheckCircle2 className="w-10 h-10" />
                    </div>
                    <div className="space-y-2">
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                        VERIFIED &amp; APPROVED
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                        Successfully Approved!
                      </h2>
                      <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto">
                        Congratulations! <strong className="text-slate-900">{savedRegistration.pharmacyName}</strong> is now officially verified and live on MedNivo Discover &amp; PharmaOS.
                      </p>
                    </div>

                    <div className="max-w-md mx-auto p-4 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-xs sm:text-sm text-slate-700 space-y-1.5">
                      <div>
                        Registration ID: <strong className="font-mono text-purple-700">{savedRegistration.id}</strong>
                      </div>
                      <div>
                        Location: <strong>{savedRegistration.district || savedRegistration.city}, {savedRegistration.state}</strong>
                      </div>
                      <div>
                        Plan: <strong className="text-purple-700">{savedRegistration.planTier}</strong>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={openOwnerSetupStep}
                        className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold flex items-center space-x-2 shadow-lg shadow-purple-500/25 transition cursor-pointer"
                      >
                        <span>Open MedNivo PharmaOS Software</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={navigateToPharmacyWebsite}
                        className="px-5 py-3 rounded-xl border border-purple-200 hover:border-purple-400 text-purple-700 text-sm font-bold transition cursor-pointer"
                      >
                        Explore Website
                      </button>
                    </div>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            localStorage.removeItem('mednivo_pharmacy_registration_id');
                          } catch {
                            // ignore
                          }
                          setSavedRegistration(null);
                          setRegisterSuccess(null);
                          setOwnerSetupOpen(false);
                        }}
                        className="text-xs font-semibold text-slate-400 hover:text-purple-600 underline cursor-pointer"
                      >
                        Register another pharmacy branch
                      </button>
                    </div>
                  </div>
                  )
                ) : (
                <>
                {/* Check Application Status / Staff Document Request Banner */}
                {!registerSuccess && (
                  <div className="mb-6 p-4 rounded-2xl bg-[#FAF8FF] border border-purple-200 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="text-xs font-bold text-purple-900">
                        Already submitted? Check your Pharmacy Application Status
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={statusLookupQuery}
                          onChange={(e) => setStatusLookupQuery(e.target.value)}
                          placeholder="Registration ID (e.g. Med26@1) or Mobile"
                          className="px-3 py-1.5 rounded-xl border border-purple-200 bg-white text-xs text-slate-900 w-56"
                        />
                        <button
                          type="button"
                          onClick={() => void refreshPharmacyRegistrationStatus(statusLookupQuery)}
                          className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Check Status
                        </button>
                      </div>
                    </div>
                    {statusLookupError && (
                      <div className="text-xs font-semibold text-rose-600">{statusLookupError}</div>
                    )}
                    {savedRegistration && (
                      <div className="p-3.5 rounded-xl bg-white border border-purple-200 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-bold text-purple-700 mr-2">
                              {savedRegistration.id}
                            </span>
                            <strong className="text-slate-900">{savedRegistration.pharmacyName}</strong>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              savedRegistration.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : savedRegistration.status === 'REJECTED'
                                  ? 'bg-rose-100 text-rose-800'
                                  : savedRegistration.status === 'DOCUMENT_REQUESTED'
                                    ? 'bg-cyan-100 text-cyan-800'
                                    : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {savedRegistration.status}
                          </span>
                        </div>

                        {savedRegistration.status === 'APPROVED' && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                            <span className="text-emerald-700 font-semibold">
                              Congratulations! Your pharmacy is approved and live on MedNivo.
                            </span>
                            <button
                              type="button"
                              onClick={onOpenPartnerPortal}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center space-x-1.5 cursor-pointer self-start"
                            >
                              <span>Login with Pharmacy</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {savedRegistration.status === 'DOCUMENT_REQUESTED' && (
                          <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-200 space-y-2.5 text-cyan-950">
                            <div className="font-bold">
                              Action Required: {savedRegistration.requestedDocument}
                            </div>
                            <p className="text-xs leading-relaxed">
                              {savedRegistration.requestedDocumentMessage}
                            </p>
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                              <input
                                type="file"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  if (f.size > 5 * 1024 * 1024) {
                                    setStatusLookupError('Document must be under 5 MB.');
                                    return;
                                  }
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    setResubmitDocName(f.name);
                                    setResubmitDocData(
                                      typeof reader.result === 'string' ? reader.result : ''
                                    );
                                  };
                                  reader.readAsDataURL(f);
                                }}
                                className="text-xs"
                              />
                              <button
                                type="button"
                                disabled={resubmitBusy || !resubmitDocData}
                                onClick={async () => {
                                  if (!resubmitDocData) return;
                                  setResubmitBusy(true);
                                  try {
                                    await mednivoApi.resubmitPharmacyDocument(savedRegistration.id, {
                                      licenseDocumentName: resubmitDocName || 'requested-document',
                                      licenseDocumentData: resubmitDocData,
                                    });
                                    setResubmitDocName('');
                                    setResubmitDocData('');
                                    await refreshPharmacyRegistrationStatus(savedRegistration.id);
                                  } finally {
                                    setResubmitBusy(false);
                                  }
                                }}
                                className="px-3.5 py-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                              >
                                {resubmitBusy ? 'Uploading...' : 'Upload & Resubmit'}
                              </button>
                            </div>
                          </div>
                        )}

                        {savedRegistration.status === 'REJECTED' && savedRegistration.rejectionReason && (
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                            <strong>Reason:</strong> {savedRegistration.rejectionReason}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {registerSuccess ? (
                  <div className="py-8 text-center space-y-5">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                      <CheckCircle2 className="w-9 h-9" />
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-2xl font-bold text-slate-900">
                        Profile Under Review!
                      </h2>
                      <p className="text-sm sm:text-base text-slate-600 max-w-lg mx-auto">
                        Your profile for <span className="font-semibold text-slate-900">{registerSuccess.pharmacyName}</span> is under review and <span className="font-semibold text-purple-700">MedNivo Team will notify you when your profile is live.</span>
                      </p>
                    </div>
                    <div className="inline-flex flex-col sm:flex-row items-center gap-2 px-5 py-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs sm:text-sm text-purple-900">
                      <span>
                        Registration ID: <strong className="font-mono">{registerSuccess.id}</strong>
                      </span>
                      <span className="hidden sm:inline text-purple-300">•</span>
                      <span>
                        Status: <strong className="text-purple-700">{registerSuccess.status}</strong>
                      </span>
                    </div>
                    <div className="pt-3 flex flex-wrap justify-center gap-3">
                      <button
                        type="button"
                        onClick={navigateToPharmacyWebsite}
                        className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold flex items-center space-x-2 shadow-md shadow-purple-500/25 transition cursor-pointer"
                      >
                        <span>Explore Website</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleRegisterPharmacySubmit} className="space-y-5">
                    {registerError && (
                      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold">
                        {registerError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Pharmacy Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Apollo Pharmacy - Navrangpura"
                          value={registerForm.pharmacyName}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, pharmacyName: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Owner / Pharmacist Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Rajesh Patel"
                          value={registerForm.ownerName}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, ownerName: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Mobile Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="+91 98765 43210"
                          value={registerForm.mobileNumber}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, mobileNumber: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          placeholder="store@example.com"
                          value={registerForm.email}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, email: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Pharmacy Location / Full Street Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Shop No, Building, Landmark, Area"
                        value={registerForm.location}
                        onChange={(e) => setRegisterForm((p) => ({ ...p, location: e.target.value }))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          District <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ahmedabad"
                          value={registerForm.district}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, district: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          City <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ahmedabad"
                          value={registerForm.city}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, city: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          State <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Gujarat"
                          value={registerForm.state}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, state: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Pincode <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="380009"
                          value={registerForm.pincode}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, pincode: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Pharmacy / Drug License Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. GJ-AMD-20B/21B-12345"
                          value={registerForm.drugLicenseNumber}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, drugLicenseNumber: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          GST Number <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. 24AABCU9603R1ZM"
                          value={registerForm.gstNumber}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, gstNumber: e.target.value.toUpperCase() }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm uppercase text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          Opening Hours
                        </label>
                        <input
                          type="text"
                          placeholder="08:00 AM - 10:00 PM"
                          value={registerForm.openingHours}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, openingHours: e.target.value }))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-purple-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none text-sm text-slate-900"
                        />
                      </div>

                      <label className="flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl border border-purple-200 bg-purple-50/50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={registerForm.deliverySupported}
                          onChange={(e) => setRegisterForm((p) => ({ ...p, deliverySupported: e.target.checked }))}
                          className="w-4 h-4 accent-purple-600 rounded"
                        />
                        <span className="text-xs font-bold text-slate-700">
                          Hyperlocal Home Delivery Supported
                        </span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Pharmacy / Medical License Document
                      </label>
                      <label className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/40 hover:bg-purple-50 transition cursor-pointer">
                        <div className="flex items-center space-x-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-800 truncate">
                              {registerForm.licenseDocumentName || 'Upload Drug License / Medical Certificate'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Any document, PDF, or image (max 5 MB)
                            </div>
                          </div>
                        </div>
                        <span className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-700 shrink-0">
                          Choose File
                        </span>
                        <input
                          type="file"
                          onChange={handleLicenseFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="pt-3 flex items-center justify-between gap-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={navigateToPharmacyWebsite}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 hover:border-purple-300 text-slate-700 text-sm font-bold transition cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={registerSubmitting}
                        className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white text-sm font-extrabold flex items-center space-x-2 shadow-md shadow-purple-500/25 transition cursor-pointer"
                      >
                        <span>{registerSubmitting ? 'Submitting...' : 'Submit Pharmacy Registration'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </form>
                )}
                </>
                )}
              </div>
            </div>
          </div>
        </main>
      ) : (
        <>
      {/* HERO SECTION (Fits 100% of remaining viewport height cleanly centered across laptop & desktop sizes) */}
      <section className="relative overflow-hidden min-h-[380px] pt-8 pb-6 sm:min-h-0 sm:py-6 lg:min-h-[calc(100svh-6rem)] flex items-end sm:items-center">
        {/* Tailored Hero Background Image (Patient vs Pharmacy Partner) + Crisp Left-Edge Readability Gradient */}
        <div className="absolute inset-0 pointer-events-none select-none z-0">
          <img
            src={
              audience === 'patient'
                ? '/hero-indian-pharmacy-bg.jpg'
                : '/hero-pharmacy-partner-bg.jpg'
            }
            alt={
              audience === 'patient'
                ? 'Indian pharmacist assisting patient at neighborhood medical store'
                : 'Indian pharmacy owner managing digital POS and medicine inventory'
            }
            className="w-full h-full object-cover object-right brightness-[1.03] contrast-[1.06] saturate-[1.1]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FAF8FF]/92 via-[#FAF8FF]/45 via-45% to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#FAF8FF]/90 via-[#FAF8FF]/25 via-45% to-transparent sm:from-[#FAF8FF]/45 sm:via-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl 2xl:max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end sm:items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 flex flex-col items-center text-center justify-end space-y-3 sm:items-start sm:text-left sm:space-y-6 sm:block">
            <style>{`
              @keyframes mednivo-char-in {
                0% { opacity: 0; transform: translateY(10px); }
                100% { opacity: 1; transform: translateY(0); }
              }
              .mednivo-char-anim {
                display: inline-block;
                animation: mednivo-char-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
              }
            `}</style>

            {(() => {
              const prefixText =
                audience === 'patient'
                  ? 'Find Live Medicines'
                  : 'Turn Local Searches';
              const accentText =
                audience === 'patient' ? 'Near You Instantly.' : 'Into Store Sales.';
              let charIdx = 0;

              const renderAnimatedWords = (text: string, isAccent: boolean) =>
                text.split(/(\s+)/).map((token, tIdx) => {
                  if (/^\s+$/.test(token)) {
                    return <span key={`sp-${isAccent}-${tIdx}`}> </span>;
                  }
                  return (
                    <span key={`wd-${isAccent}-${tIdx}`} className="inline-block whitespace-nowrap">
                      {Array.from(token).map((ch, cIdx) => {
                        const delayMs = charIdx++ * 55;
                        return (
                          <span
                            key={`ch-${isAccent}-${tIdx}-${cIdx}`}
                            style={{ animationDelay: `${delayMs}ms` }}
                            className={`mednivo-char-anim ${
                              isAccent ? 'text-[#9333EA]' : ''
                            }`}
                          >
                            {ch}
                          </span>
                        );
                      })}
                    </span>
                  );
                });

              return (
                <>
                  <h1
                    key={`hero-h1-${audience}`}
                    className="mx-auto sm:mx-0 text-[22px] leading-[28px] sm:text-4xl xl:text-5xl font-bold sm:leading-[1.18] text-slate-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] sm:drop-shadow-none"
                  >
                    <span className="block whitespace-nowrap">{renderAnimatedWords(prefixText, false)}</span>
                    <span className="block whitespace-nowrap">{renderAnimatedWords(accentText, true)}</span>
                  </h1>

                  <p className="max-w-lg mx-auto sm:mx-0 text-[16px] leading-[24px] text-slate-700 font-medium line-clamp-2 drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)] sm:drop-shadow-none">
                    {audience === 'patient'
                      ? 'Check real-time stock at verified nearby pharmacies in seconds, reserve with a QR pass, and never waste a trip.'
                      : 'Receive live 3 km patient enquiries, confirm shelf stock in one tap, and grow 0% commission counter sales.'}
                  </p>
                </>
              );
            })()}

            <div className="flex flex-nowrap sm:flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3.5 pt-0.5 sm:pt-1">
              <button
                type="button"
                onClick={audience === 'patient' ? onGetYourMedicine : onOpenPartnerPortal}
                className="px-3.5 py-2 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-black text-[12px] sm:text-sm flex items-center space-x-1.5 sm:space-x-2 shadow-lg shadow-purple-600/25 transition active:scale-98 cursor-pointer whitespace-nowrap"
              >
                <span>
                  {audience === 'patient' ? 'Get Your Medicine' : 'Open Partner Pharmacy Desk'}
                </span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = audience === 'patient' ? 'pharmacy' : 'patient';
                  setAudience(next);
                  setOpenFaqIdx(0);
                  if (typeof window !== 'undefined' && !window.location.hostname.toLowerCase().startsWith('pharmacy.')) {
                    window.history.pushState({}, '', next === 'pharmacy' ? '/pharmacy' : '/');
                  }
                }}
                className="px-3 py-2 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl bg-white/95 backdrop-blur-xs border border-purple-200 sm:border-2 hover:border-purple-400 text-purple-700 font-extrabold text-[12px] sm:text-sm shadow-sm transition cursor-pointer whitespace-nowrap"
              >
                {audience === 'patient' ? 'Are you a Pharmacy? →' : 'Looking as a Patient? →'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS (Fits in one clear viewport frame across small & large desktop screens) */}
      <section id="how-it-works" className="py-8 lg:py-6 lg:min-h-[calc(100svh-4rem)] flex items-center bg-white border-y border-purple-100 scroll-mt-16">
        <div className="max-w-7xl 2xl:max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-5 lg:space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
              {audience === 'patient' ? 'Patient Journey' : 'Partner Store Workflow'}
            </span>
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-900">
              {audience === 'patient' ? (
                <>
                  From Prescription to Medicine{' '}
                  <span className="text-[#9333EA]">in 5 Simple Steps</span>
                </>
              ) : (
                <>
                  Start Receiving Local Orders{' '}
                  <span className="text-[#9333EA]">in 4 Zero-Friction Steps</span>
                </>
              )}
            </h2>
          </div>

          {audience === 'patient' ? (
            /* Patient Journey: Left Square Real-Photo Box + Right Explanation */
            (() => {
              const currentStep = activeSteps[activeStepIdx] || activeSteps[0];
              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
                  {/* Left Side: Square Box with Real Step Photo, Step Number & Step Name */}
                  <div className="lg:col-span-5 flex justify-center">
                    <div className="w-full max-w-[280px] sm:max-w-[310px] xl:max-w-[340px] aspect-square rounded-3xl overflow-hidden border-2 border-purple-200 shadow-2xl shadow-purple-500/15 relative bg-slate-100">
                      <img
                        src={currentStep.imageUrl}
                        alt={currentStep.title}
                        className="w-full h-full object-cover transition-all duration-500"
                      />
                      {/* Subtle bottom dark gradient only for legible Step Number & Step Name */}
                      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

                      <div className="absolute top-4 left-4">
                        <span className="px-3 py-1 rounded-full bg-purple-600 text-white text-[11px] font-mono font-black shadow-md">
                          STEP {currentStep.num}
                        </span>
                      </div>

                      <div className="absolute bottom-5 left-5 right-5 text-white">
                        <h3 className="text-lg sm:text-xl font-black leading-snug drop-shadow-sm">
                          {currentStep.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Brief Explanation of What the Step Means & How It Works */}
                  <div className="lg:col-span-7 space-y-3.5 sm:space-y-4 text-center lg:text-left">
                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900">
                      {currentStep.title}
                    </h3>

                    <p className="text-sm sm:text-base font-bold text-purple-600 leading-snug">
                      {currentStep.shortDesc}
                    </p>

                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      {currentStep.briefDetail}
                    </p>

                    <div className="space-y-2 pt-1 flex flex-col items-center lg:items-start">
                      {currentStep.highlights.map((hl, i) => (
                        <div key={i} className="flex items-center justify-center lg:justify-start space-x-2.5 text-sm font-bold text-slate-800">
                          <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 shrink-0" />
                          <span>{hl}</span>
                        </div>
                      ))}
                    </div>

                    {activeStepIdx === 0 && onOpenVoiceSearch && (
                      <div className="pt-2 flex justify-center lg:justify-start">
                        <button
                          type="button"
                          onClick={onOpenVoiceSearch}
                          className="px-4 py-2.5 rounded-2xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-extrabold inline-flex items-center space-x-2 transition cursor-pointer"
                        >
                          <Mic className="w-4 h-4 text-purple-600" />
                          <span>Try Voice Medicine Search Now</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            /* Partner Store Workflow: Animated Progressive-Reveal 4-Step Workflow + Live Details */
            (() => {
              const currentStep = pharmacySteps[activeStepIdx] || pharmacySteps[0];
              const progressPct =
                pharmacySteps.length > 1
                  ? (activeStepIdx / (pharmacySteps.length - 1)) * 100
                  : 100;

              return (
                <div className="space-y-8">
                  {/* Animated 4-Step Progressive Reveal Timeline */}
                  <div className="relative">
                    {/* Connecting Animated Progress Line (Desktop) */}
                    <div className="hidden lg:block absolute top-11 left-[12%] right-[12%] h-1 rounded-full bg-purple-100 overflow-hidden z-0">
                      <div
                        className="h-full bg-gradient-to-r from-purple-600 to-violet-500 transition-all duration-700 ease-out"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative z-10">
                      {pharmacySteps.map((step, idx) => {
                        const isRevealed = idx <= activeStepIdx;
                        const isCurrent = idx === activeStepIdx;

                        return (
                          <button
                            key={step.num}
                            type="button"
                            onClick={() => setActiveStepIdx(idx)}
                            className={`text-left p-5 rounded-3xl border transition-all duration-500 cursor-pointer flex flex-col justify-between space-y-3 ${
                              isCurrent
                                ? 'bg-white border-purple-500 shadow-2xl shadow-purple-500/20 ring-4 ring-purple-200/70 translate-y-0 opacity-100 scale-[1.02]'
                                : isRevealed
                                  ? 'bg-[#FAF8FF] border-purple-200 shadow-sm translate-y-0 opacity-100'
                                  : 'bg-white/60 border-purple-100/70 translate-y-2 opacity-35 scale-95 hover:opacity-75'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`px-3 py-1 rounded-full text-[11px] font-mono font-black transition-colors ${
                                  isCurrent
                                    ? 'bg-purple-600 text-white shadow-sm'
                                    : isRevealed
                                      ? 'bg-purple-100 text-purple-700'
                                      : 'bg-slate-100 text-slate-400'
                                }`}
                              >
                                STEP {step.num}
                              </span>
                              {isCurrent && (
                                <span className="w-2.5 h-2.5 rounded-full bg-purple-600 animate-ping" />
                              )}
                            </div>

                            <div className="w-full aspect-[16/10] rounded-2xl overflow-hidden border border-purple-100 bg-slate-100">
                              <img
                                src={step.imageUrl}
                                alt={step.title}
                                className={`w-full h-full object-cover transition-all duration-500 ${
                                  isRevealed ? 'opacity-100 scale-100' : 'opacity-65 grayscale-[25%]'
                                }`}
                              />
                            </div>

                            <div className="space-y-1.5">
                              <h3
                                className={`text-base font-black leading-snug ${
                                  isRevealed ? 'text-slate-900' : 'text-slate-400'
                                }`}
                              >
                                {step.title}
                              </h3>
                              <p
                                className={`text-xs leading-relaxed line-clamp-2 transition-opacity duration-500 ${
                                  isRevealed ? 'text-slate-600 opacity-100' : 'text-slate-400 opacity-60'
                                }`}
                              >
                                {step.shortDesc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Animated Active Step Detail Reveal Panel */}
                  <div
                    key={currentStep.num}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-8 rounded-3xl bg-[#FAF8FF] border border-purple-200 shadow-xl shadow-purple-500/10 transition-all duration-500"
                  >
                    <div className="lg:col-span-4">
                      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-purple-200 shadow-md bg-white">
                        <img
                          src={currentStep.imageUrl}
                          alt={currentStep.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                        <div className="absolute top-3 left-3">
                          <span className="px-2.5 py-1 rounded-full bg-purple-600 text-white text-[10px] font-mono font-black">
                            STEP {currentStep.num}
                          </span>
                        </div>
                        <div className="absolute bottom-3 left-3 right-3 text-white text-sm font-black">
                          {currentStep.title}
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-8 space-y-4">
                      <div className="space-y-1.5">
                        <h3 className="text-2xl font-black text-slate-900">
                          {currentStep.title}
                        </h3>
                        <p className="text-sm font-bold text-purple-600">
                          {currentStep.shortDesc}
                        </p>
                      </div>

                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                        {currentStep.briefDetail}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                        <div className="flex flex-wrap gap-4">
                          {currentStep.highlights.map((hl, i) => (
                            <div key={i} className="flex items-center space-x-2 text-xs sm:text-sm font-bold text-slate-800">
                              <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
                              <span>{hl}</span>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={onOpenPartnerPortal}
                          className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25 flex items-center space-x-1.5 transition shrink-0"
                        >
                          <span>Open Partner Desk</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </section>

      {/* Pharmacy Only: Smart Stock, Expiry & Delivery Control (Left Square Down->Up Moving Topics + Right Content) */}
      {audience === 'pharmacy' && (
        <section id="inventory-control" className="py-16 bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF] border-b border-purple-100">
          <div className="max-w-7xl mx-auto px-6 space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
                Smart Stock, Expiry &amp; Delivery Control
              </span>
              <h2 className="text-2xl lg:text-3xl font-black text-slate-900">
                Manage Inventory, Expiry &amp; Every Delivery - From Arrival to Handover
              </h2>
              <p className="text-sm text-slate-600">
                Track every strip from stock arrival to customer handover with live billing sync, smart reserves, and expiry protection.
              </p>
            </div>

            {(() => {
              const activeTopic = inventoryTopics[activeInventoryIdx] || inventoryTopics[0];

              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  {/* Left Side: Full-Bleed Square Card Sliding Down-to-Up (1 Image at a Time) */}
                  <div className="lg:col-span-5 flex justify-center">
                    <div className="w-full max-w-[380px] aspect-square rounded-3xl overflow-hidden border-2 border-purple-200 shadow-2xl shadow-purple-500/15 bg-slate-100 relative">
                      <div
                        className="w-full h-full transition-transform duration-700 ease-in-out"
                        style={{
                          transform: `translateY(-${activeInventoryIdx * 100}%)`,
                        }}
                      >
                        {inventoryTopics.map(item => (
                          <div
                            key={item.num}
                            className="w-full h-full shrink-0 relative"
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/35 to-transparent pointer-events-none" />
                            <div className="absolute bottom-5 left-5 right-5 text-white">
                              <h3 className="text-xl font-black leading-snug drop-shadow-sm">
                                {item.title}
                              </h3>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Content & Description Relevant to the Active Topic */}
                  <div className="lg:col-span-7 space-y-5">
                    <span className="inline-block px-3.5 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-extrabold uppercase tracking-wider">
                      Step {activeTopic.num} - {activeTopic.tag}
                    </span>

                    <h3 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                      {activeTopic.title}
                    </h3>

                    <p className="text-base font-bold text-purple-600 leading-snug">
                      {activeTopic.shortDesc}
                    </p>

                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                      {activeTopic.description}
                    </p>

                    <div className="space-y-2.5 pt-1">
                      {activeTopic.highlights.map((hl, i) => (
                        <div key={i} className="flex items-center space-x-2.5 text-sm font-bold text-slate-800">
                          <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0" />
                          <span>{hl}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={onOpenPartnerPortal}
                        className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-sm shadow-lg shadow-purple-500/25 flex items-center space-x-2 transition"
                      >
                        <span>Manage Inventory on Partner Desk</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* Pharmacy Only: Zero-Commission Transparency & Pharmacy Growth Impact */}
      {audience === 'pharmacy' && (
        <section id="transparency-impact" className="py-16 bg-white border-b border-purple-100">
          <div className="max-w-7xl mx-auto px-6 space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
                100% Transparent Partnership
              </span>
              <h2 className="text-2xl lg:text-3xl font-black text-slate-900">
                0% Commission. Keep Every Rupee You Earn.
              </h2>
              <p className="text-sm text-slate-600">
                No hidden platform cuts, no forced discounting, and no middleman markups - just direct local orders and measurable store growth.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left: Zero-Commission Transparency Breakdown */}
              <div className="lg:col-span-6 flex">
                <div className="w-full p-7 rounded-3xl bg-gradient-to-br from-purple-700 via-purple-600 to-violet-600 text-white shadow-2xl shadow-purple-500/20 flex flex-col justify-between space-y-6 relative overflow-hidden">
                  <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />

                  <div className="space-y-4 relative z-10">
                    <div className="flex items-center justify-between gap-3">
                      <span className="px-3.5 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wider">
                        Zero-Commission Promise
                      </span>
                      <span className="text-xs font-mono font-black text-purple-100">
                        100% Revenue Yours
                      </span>
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-black leading-tight">
                      Built for Independent Pharmacies, Not Middlemen
                    </h3>

                    <div className="space-y-3 pt-1">
                      {[
                        {
                          title: '0% Commission on Counter Pickups',
                          desc: 'Every walk-in QR order confirmed on MedNivo goes 100% to your store revenue with zero per-order deduction.',
                        },
                        {
                          title: 'Zero Hidden Listing or Onboarding Fees',
                          desc: 'Start receiving nearby 3 km medicine & prescription enquiries immediately with no catalog upload charges.',
                        },
                        {
                          title: 'Full Control Over Store Pricing & Offers',
                          desc: 'Quote your own MRP/discount and keep direct relationships with your neighborhood patients.',
                        },
                      ].map(item => (
                        <div
                          key={item.title}
                          className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 space-y-1"
                        >
                          <div className="flex items-center space-x-2 text-sm font-black text-white">
                            <CheckCircle2 className="w-4 h-4 text-purple-200 shrink-0" />
                            <span>{item.title}</span>
                          </div>
                          <p className="text-xs text-purple-100 leading-relaxed pl-6">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-4 relative z-10">
                    <span className="text-xs font-semibold text-purple-100">
                      Traditional apps take 15% - 25% per order
                    </span>
                    <button
                      type="button"
                      onClick={onOpenPartnerPortal}
                      className="px-4 py-2 rounded-xl bg-white text-purple-700 hover:bg-purple-50 text-xs font-extrabold shadow-md flex items-center space-x-1.5 transition shrink-0"
                    >
                      <span>Join at 0% Fee</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right: Measurable Impact & Benefits for Pharmacies */}
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    metric: '3x Faster',
                    title: 'Hyperlocal Order Discovery',
                    desc: 'Capture urgent medicine searches within 3 km before patients walk into national pharmacy chains.',
                  },
                  {
                    metric: 'Up to 40%',
                    title: 'Reduction in Dead Stock',
                    desc: 'FEFO near-expiry alerts help you clear aging batches on time instead of writing off expired strips.',
                  },
                  {
                    metric: '60 Mins',
                    title: 'Locked Customer Walk-In Intent',
                    desc: 'Single-use Smart Reserve QR guarantees the buyer is coming directly to your counter for pickup.',
                  },
                  {
                    metric: '100% Direct',
                    title: 'Repeat Neighborhood Loyalty',
                    desc: 'Turn first-time MedNivo searchers into loyal monthly chronic-care regulars for your medical store.',
                  },
                ].map(card => (
                  <div
                    key={card.title}
                    className="p-6 rounded-3xl bg-[#FAF8FF] border border-purple-100 hover:border-purple-400 shadow-xs hover:shadow-lg hover:shadow-purple-500/10 transition flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <span className="inline-block px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-black">
                        {card.metric}
                      </span>
                      <h3 className="text-lg font-black text-slate-900 leading-snug">
                        {card.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {card.desc}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-purple-100 flex items-center space-x-1.5 text-[11px] font-extrabold text-purple-600">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Measurable Store Impact</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Pharmacy Only: Live Demand - Grab Your Spot (Automatic Moving Horizontal Bar) */}
      {audience === 'pharmacy' && (
        <section id="live-demand" className="py-16 bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF] border-b border-purple-100 overflow-hidden">
          <div className="max-w-7xl mx-auto px-6 space-y-6">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Real-Time Patient Searches</span>
              </span>
              <h2 className="text-2xl lg:text-3xl font-black text-slate-900">
                Live Demand - Grab Your Spot
              </h2>
              <p className="text-sm text-slate-600">
                Patients near your store are actively searching for these medicines and healthcare essentials right now.
              </p>
            </div>
          </div>

          <style>{`
            @keyframes mednivo-demand-marquee {
              0% { transform: translateX(0%); }
              100% { transform: translateX(-50%); }
            }
            .mednivo-demand-track {
              display: flex;
              width: max-content;
              animation: mednivo-demand-marquee 30s linear infinite;
            }
            .mednivo-demand-wrapper:hover .mednivo-demand-track {
              animation-play-state: paused;
            }
          `}</style>

          <div className="mt-8 relative mednivo-demand-wrapper overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-[#FAF8FF] to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#FAF8FF] to-transparent z-10" />

            <div className="mednivo-demand-track gap-4 px-6 py-2">
              {[
                ...[
                  { name: 'Augmentin 625 Duo', category: 'Prescription Rx', demand: '18 live searches • 1.2 km' },
                  { name: 'Dolo 650 mg Tablet', category: 'Fever & Pain', demand: '24 live searches • 800 m' },
                  { name: 'Accu-Chek Active Strips', category: 'Diabetes Care', demand: '11 live searches • 1.5 km' },
                  { name: 'Pan-D Capsule', category: 'Gastro & Acidity', demand: '16 live searches • 950 m' },
                  { name: 'Cetaphil Gentle Cleanser', category: 'Skin Care', demand: '9 live searches • 1.8 km' },
                  { name: 'Shelcal 500 Tablet', category: 'Vitamins & Calcium', demand: '14 live searches • 1.1 km' },
                  { name: 'Volini Pain Relief Spray', category: 'Pain Relief', demand: '13 live searches • 700 m' },
                  { name: 'Bournvita Health Drink', category: 'Nutrition', demand: '10 live searches • 1.4 km' },
                  { name: 'Telma 40 Tablet', category: 'Heart & BP', demand: '19 live searches • 1.0 km' },
                  { name: 'Montair LC Tablet', category: 'Respiratory', demand: '15 live searches • 1.3 km' },
                  { name: 'Glycomet-GP 2', category: 'Diabetes Care', demand: '12 live searches • 900 m' },
                  { name: 'Liv.52 DS Tablet', category: 'Liver & Wellness', demand: '8 live searches • 1.6 km' },
                ],
                ...[
                  { name: 'Augmentin 625 Duo', category: 'Prescription Rx', demand: '18 live searches • 1.2 km' },
                  { name: 'Dolo 650 mg Tablet', category: 'Fever & Pain', demand: '24 live searches • 800 m' },
                  { name: 'Accu-Chek Active Strips', category: 'Diabetes Care', demand: '11 live searches • 1.5 km' },
                  { name: 'Pan-D Capsule', category: 'Gastro & Acidity', demand: '16 live searches • 950 m' },
                  { name: 'Cetaphil Gentle Cleanser', category: 'Skin Care', demand: '9 live searches • 1.8 km' },
                  { name: 'Shelcal 500 Tablet', category: 'Vitamins & Calcium', demand: '14 live searches • 1.1 km' },
                  { name: 'Volini Pain Relief Spray', category: 'Pain Relief', demand: '13 live searches • 700 m' },
                  { name: 'Bournvita Health Drink', category: 'Nutrition', demand: '10 live searches • 1.4 km' },
                  { name: 'Telma 40 Tablet', category: 'Heart & BP', demand: '19 live searches • 1.0 km' },
                  { name: 'Montair LC Tablet', category: 'Respiratory', demand: '15 live searches • 1.3 km' },
                  { name: 'Glycomet-GP 2', category: 'Diabetes Care', demand: '12 live searches • 900 m' },
                  { name: 'Liv.52 DS Tablet', category: 'Liver & Wellness', demand: '8 live searches • 1.6 km' },
                ],
              ].map((item, idx) => (
                <button
                  key={`${item.name}-${idx}`}
                  type="button"
                  onClick={onOpenPartnerPortal}
                  className="w-[260px] shrink-0 text-left p-4 rounded-2xl bg-white border border-purple-200/80 hover:border-purple-500 hover:shadow-lg hover:shadow-purple-500/10 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                      {item.category}
                    </span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  </div>
                  <div className="text-sm font-black text-slate-900 truncate">
                    {item.name}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-500">{item.demand}</span>
                    <span className="text-purple-600">Reply →</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Pharmacy Only: 4-Category Affordable & Sustainable SaaS Pricing Section */}
      {audience === 'pharmacy' && (
        <section id="pricing" className="py-14 lg:py-16 bg-white border-b border-purple-100 scroll-mt-16">
          <div className="max-w-7xl 2xl:max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider">
                <IndianRupee className="w-3.5 h-3.5" />
                <span>Simple, Transparent Pharmacy Plans</span>
              </span>
              <h2 className="text-2xl lg:text-4xl font-bold text-slate-900">
                Built To Pay For Itself{' '}
                <span className="text-[#9333EA]">In Week One</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Keep <strong>100% of counter pickup revenue (0% commission)</strong>. Choose an affordable flat plan starting at just ₹13/day - zero per-bill fees, zero surprises.
              </p>

              {/* Monthly / Yearly Toggle */}
              <div className="pt-2 flex justify-center">
                <div className="inline-flex items-center p-1 rounded-2xl bg-[#FAF8FF] border border-purple-200">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                      billingCycle === 'monthly'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-purple-700'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('yearly')}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center space-x-1.5 transition cursor-pointer ${
                      billingCycle === 'yearly'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-purple-700'
                    }`}
                  >
                    <span>Annual</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        billingCycle === 'yearly'
                          ? 'bg-white text-purple-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      Save 20%
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* 4-Category Pricing Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
              {[
                {
                  id: 'starter',
                  category: 'Category 01 • Starter',
                  name: 'Neighborhood Chemist',
                  tagline: 'Ideal for single-counter medical stores starting digital discovery.',
                  monthlyPrice: 499,
                  yearlyPrice: 399,
                  badge: null as string | null,
                  highlighted: false,
                  isCustom: false,
                  cta: 'Start 14-Day Free Trial',
                  features: [
                    '0% commission on counter pickups',
                    'Live 3 km patient enquiry alerts',
                    'Single-use Smart Reserve QR holds',
                    'GST counter POS (up to 300 bills/mo)',
                    '1 store counter & 1 staff login',
                  ],
                },
                {
                  id: 'growth',
                  category: 'Category 02 • Growth',
                  name: 'Busy Medical Store',
                  tagline: 'Full PharmaOS automation + FEFO expiry protection that saves ₹15k+/yr.',
                  monthlyPrice: 1099,
                  yearlyPrice: 879,
                  badge: 'Most Popular',
                  highlighted: true,
                  isCustom: false,
                  cta: 'Choose Growth Plan',
                  features: [
                    'Everything in Starter, plus:',
                    'Unlimited GST invoices & thermal print',
                    'FEFO 30/60/90-day expiry & dead-stock guard',
                    'AI Rx OCR & EN/HI/GU Voice Search',
                    'Up to 3 staff accounts & WhatsApp alerts',
                  ],
                },
                {
                  id: 'pro',
                  category: 'Category 03 • Pro Chain',
                  name: 'Multi-Branch & Hub',
                  tagline: 'For growing pharmacy groups needing central control & priority reach.',
                  monthlyPrice: 1999,
                  yearlyPrice: 1599,
                  badge: 'Best ROI',
                  highlighted: false,
                  isCustom: false,
                  cta: 'Launch Pro Plan',
                  features: [
                    'Everything in Growth, plus:',
                    'Up to 5 branches under 1 Owner Admin',
                    'MedRoute P2P stock transfer network',
                    'Priority Top Verified badge in 3 km search',
                    'GSTR-1 / GSTR-3B export & unlimited staff',
                  ],
                },
                {
                  id: 'custom',
                  category: 'Category 04 • Custom',
                  name: 'Enterprise & Hospital',
                  tagline: 'Tailored pricing for large chains, hospital dispensaries & distributors.',
                  monthlyPrice: null,
                  yearlyPrice: null,
                  badge: 'Tailored Volume Pricing',
                  highlighted: false,
                  isCustom: true,
                  cta: 'Request Custom Quote',
                  features: [
                    'Unlimited branches & central warehouses',
                    'Custom ERP / Marg / Tally API sync',
                    'Dedicated SLA & cold-chain telemetry',
                    'White-label patient & doctor portal',
                    'Dedicated account & compliance manager',
                  ],
                },
              ].map(plan => {
                const activePrice =
                  billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
                const dailyApprox =
                  activePrice !== null ? Math.max(1, Math.round(activePrice / 30)) : null;

                return (
                  <div
                    key={plan.id}
                    className={`rounded-3xl p-6 flex flex-col justify-between transition-all relative ${
                      plan.highlighted
                        ? 'bg-gradient-to-b from-purple-700 via-purple-600 to-violet-700 text-white border-2 border-purple-500 shadow-2xl shadow-purple-500/25 xl:-translate-y-1.5'
                        : plan.isCustom
                          ? 'bg-gradient-to-b from-[#FAF8FF] to-white text-slate-900 border-2 border-dashed border-purple-300 hover:border-purple-500 shadow-sm'
                          : 'bg-[#FAF8FF] text-slate-900 border border-purple-200 hover:border-purple-400 shadow-xs hover:shadow-lg hover:shadow-purple-500/10'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full ${
                            plan.highlighted
                              ? 'bg-white/20 text-white'
                              : 'bg-purple-100 text-purple-700'
                          }`}
                        >
                          {plan.category}
                        </span>
                        {plan.badge && (
                          <span
                            className={`text-[10px] font-black px-2.5 py-1 rounded-full ${
                              plan.highlighted
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-purple-600 text-white'
                            }`}
                          >
                            {plan.badge}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3
                          className={`text-xl font-black ${
                            plan.highlighted ? 'text-white' : 'text-slate-900'
                          }`}
                        >
                          {plan.name}
                        </h3>
                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            plan.highlighted ? 'text-purple-100' : 'text-slate-600'
                          }`}
                        >
                          {plan.tagline}
                        </p>
                      </div>

                      <div
                        className={`py-3 border-y ${
                          plan.highlighted ? 'border-white/15' : 'border-purple-200/80'
                        }`}
                      >
                        {plan.isCustom ? (
                          <div>
                            <div className="text-3xl font-black text-purple-700">
                              Custom
                            </div>
                            <div className="text-[11px] font-bold text-slate-500 mt-0.5">
                              Volume discount per store • Pay only for what you scale
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="flex items-baseline space-x-1.5">
                              <span className="text-3xl font-black">
                                ₹{activePrice?.toLocaleString('en-IN')}
                              </span>
                              <span
                                className={`text-xs font-bold ${
                                  plan.highlighted ? 'text-purple-200' : 'text-slate-500'
                                }`}
                              >
                                / month
                              </span>
                            </div>
                            <div
                              className={`text-[11px] font-bold mt-0.5 ${
                                plan.highlighted ? 'text-emerald-300' : 'text-emerald-700'
                              }`}
                            >
                              ~₹{dailyApprox}/day •{' '}
                              {billingCycle === 'yearly'
                                ? `Billed ₹${((activePrice || 0) * 12).toLocaleString('en-IN')}/yr`
                                : 'Cancel anytime'}
                            </div>
                          </div>
                        )}
                      </div>

                      <ul className="space-y-2.5">
                        {plan.features.map(feat => (
                          <li key={feat} className="flex items-start space-x-2 text-xs">
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                plan.highlighted ? 'text-emerald-300' : 'text-purple-600'
                              }`}
                            />
                            <span
                              className={
                                plan.highlighted ? 'text-purple-50 font-medium' : 'text-slate-700 font-medium'
                              }
                            >
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-6">
                      <button
                        type="button"
                        onClick={() => {
                          if (plan.isCustom) {
                            setCustomQuoteSubmitted(false);
                            setCustomQuoteOpen(true);
                          } else {
                            onOpenPartnerPortal();
                          }
                        }}
                        className={`w-full py-3 rounded-2xl text-xs font-extrabold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                          plan.highlighted
                            ? 'bg-white text-purple-700 hover:bg-purple-50 shadow-lg'
                            : plan.isCustom
                              ? 'bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-300'
                              : 'bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-500/20'
                        }`}
                      >
                        <span>{plan.cta}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Win-Win Value Strip */}
            <div className="p-4 sm:p-5 rounded-3xl bg-[#FAF8FF] border border-purple-200 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-black text-slate-900">
                    Just 2 extra MedNivo orders per week covers your entire monthly subscription
                  </div>
                  <div className="text-slate-600">
                    0% commission on counter pickups • No lock-in contracts • Instant GST billing included
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCustomQuoteSubmitted(false);
                  setCustomQuoteOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-white border border-purple-200 hover:border-purple-400 text-purple-700 font-extrabold shrink-0 cursor-pointer transition"
              >
                Need Custom Chain Pricing? →
              </button>
            </div>
          </div>

          {/* Custom Plan Inquiry Modal */}
          {customQuoteOpen && (
            <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-3xl bg-white border border-purple-200 shadow-2xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-purple-100 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-600">
                      Category 04 • Custom Enterprise
                    </span>
                    <h3 className="text-lg font-black text-slate-900">
                      Request Custom Pharmacy Plan
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomQuoteOpen(false)}
                    className="px-2.5 py-1 rounded-xl bg-purple-50 text-purple-700 text-xs font-extrabold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {customQuoteSubmitted ? (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2 text-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                    <div className="text-sm font-black text-emerald-900">
                      Custom Quote Request Received!
                    </div>
                    <p className="text-xs text-emerald-700">
                      Our MedNivo Partner Team will contact <strong>{customQuoteForm.storeName || 'your pharmacy'}</strong> on <strong>{customQuoteForm.phone || 'your phone'}</strong> within 2 hours.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCustomQuoteOpen(false)}
                      className="mt-2 px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={e => {
                      e.preventDefault();
                      setCustomQuoteSubmitted(true);
                    }}
                    className="space-y-3"
                  >
                    <input
                      required
                      placeholder="Pharmacy / Hospital / Chain Name *"
                      value={customQuoteForm.storeName}
                      onChange={e => setCustomQuoteForm(p => ({ ...p, storeName: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        required
                        placeholder="No. of Branches *"
                        value={customQuoteForm.branches}
                        onChange={e => setCustomQuoteForm(p => ({ ...p, branches: e.target.value }))}
                        className="px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900"
                      />
                      <input
                        required
                        placeholder="City *"
                        value={customQuoteForm.city}
                        onChange={e => setCustomQuoteForm(p => ({ ...p, city: e.target.value }))}
                        className="px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900"
                      />
                    </div>
                    <input
                      required
                      type="tel"
                      placeholder="Contact Mobile Number *"
                      value={customQuoteForm.phone}
                      onChange={e => setCustomQuoteForm(p => ({ ...p, phone: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-purple-200 text-xs font-bold text-slate-900"
                    />
                    <button
                      type="submit"
                      className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold cursor-pointer shadow-md"
                    >
                      Get Custom Quote →
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Patient Only Sections: Voice Search Showcase, Categories, Concerns, Connected Medical Stores */}
      {audience === 'patient' && (
        <>
          {/* Voice Search Live Capability Showcase */}
          <section id="voice-search" className="py-10 lg:py-12 bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF] border-b border-purple-100 scroll-mt-16">
            <div className="max-w-7xl 2xl:max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 space-y-4 text-center lg:text-left">
                <span className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider">
                  <Mic className="w-3.5 h-3.5" />
                  <span>Live In-Product Voice Search</span>
                </span>
                <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 leading-tight">
                  Just Speak the Medicine Name -{' '}
                  <span className="text-[#9333EA]">In Your Own Language</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Built directly into the MedNivo Mobile App and Patient Web Workspace. Seniors and patients can speak brand names, symptoms, or generic salts naturally across <strong>13 Indian languages</strong> and see live local pharmacy availability instantly.
                </p>

                <div className="flex flex-wrap justify-center lg:justify-start gap-1.5">
                  {['English', 'ગુજરાતી', 'हिन्दी', 'मराठी', 'தமிழ்', 'తెలుగు', 'বাংলা', 'ಕನ್ನಡ'].map(l => (
                    <span
                      key={l}
                      className="px-2.5 py-1 rounded-full bg-white border border-purple-200 text-[11px] font-bold text-purple-800"
                    >
                      {l}
                    </span>
                  ))}
                  <span className="px-2.5 py-1 rounded-full bg-purple-50 text-[11px] font-extrabold text-purple-600">
                    +5 more
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    lang: 'Gujarati Voice',
                    spoken: '“મને ડોલો ૬૫૦ જોઈએ છે”',
                    match: 'Dolo 650 mg Tablet (Paracetamol)',
                    intent: 'Brand Match • ₹30 • 3 nearby stores',
                    query: 'Dolo 650',
                  },
                  {
                    lang: 'Hindi Voice',
                    spoken: '“मुझे शुगर की दवा चाहिए”',
                    match: 'Diabetes Care & Metformin / Glycomet',
                    intent: 'Symptom & Salt Intent • 100% Accuracy',
                    query: 'Glycomet',
                  },
                  {
                    lang: 'English Voice',
                    spoken: '“Augmentin 625 Duo near me”',
                    match: 'Augmentin 625 Duo (Amoxicillin + Clavulanic)',
                    intent: 'Rx Shelf Check • Smart Reserve QR',
                    query: 'Augmentin 625 Duo',
                  },
                  {
                    lang: 'Voice Action',
                    spoken: '“Open nearby medical stores”',
                    match: 'Live 3 km Pharmacy Map & Open Status',
                    intent: 'Hands-Free Navigation • Senior Friendly',
                    query: 'Pan 40',
                  },
                ].map(item => (
                  <button
                    key={item.lang}
                    type="button"
                    onClick={() => (onSearchMedicine ? onSearchMedicine(item.query) : onGetYourMedicine())}
                    className="text-left p-5 rounded-3xl bg-white border border-purple-200/80 hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/10 transition space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold uppercase">
                        {item.lang}
                      </span>
                      <span className="inline-flex items-center space-x-1 text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Live Working</span>
                      </span>
                    </div>
                    <div className="text-sm font-black text-slate-900">
                      {item.spoken}
                    </div>
                    <div className="text-xs font-extrabold text-purple-700">
                      → {item.match}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500">
                      {item.intent}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Categories Preview (Fits cleanly in 1 desktop frame) */}
          <section id="categories" className="py-8 lg:py-6 lg:min-h-[calc(100svh-4rem)] flex items-center scroll-mt-16">
        <div className="max-w-7xl 2xl:max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-5 lg:space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
              Complete Healthcare &amp; Wellness
            </span>
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-900">
              12 Specialized Categories{' '}
              <span className="text-[#9333EA]">Available Nearby</span>
            </h2>
            <div className="pt-0.5">
              <button
                type="button"
                onClick={onGetYourMedicine}
                className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-full bg-purple-100 text-purple-700 text-xs font-extrabold hover:bg-purple-200 transition cursor-pointer"
              >
                <span>Browse All Categories</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 3-Card Auto-Rotating Category Showcase (Center Highlighted, Moves Every 2s) */}
          {(() => {
            const total = WELLNESS_CATEGORIES.length;
            const leftIdx = (activeCategoryIdx - 1 + total) % total;
            const centerIdx = activeCategoryIdx;
            const rightIdx = (activeCategoryIdx + 1) % total;
            const visibleSlots = [
              { idx: leftIdx, position: 'left' as const },
              { idx: centerIdx, position: 'center' as const },
              { idx: rightIdx, position: 'right' as const },
            ];

            return (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 xl:gap-6 items-center py-2">
                {visibleSlots.map(({ idx, position }) => {
                  const cat = WELLNESS_CATEGORIES[idx];
                  const media = CATEGORY_MEDIA[cat.id] || {
                    imageUrl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
                    detail: cat.tagline,
                  };
                  const isCenter = position === 'center';

                  return (
                    <div
                      key={`${cat.id}-${position}`}
                      onClick={() => {
                        if (isCenter) {
                          onGetYourMedicine();
                        } else {
                          setActiveCategoryIdx(idx);
                        }
                      }}
                      className={`rounded-3xl overflow-hidden cursor-pointer transition-all duration-500 flex-col ${
                        isCenter
                          ? 'flex max-w-sm mx-auto md:max-w-none w-full bg-white border-2 border-purple-500 shadow-2xl shadow-purple-500/20 scale-100 md:scale-[1.03] z-10 opacity-100'
                          : 'hidden md:flex bg-white/80 border border-purple-100 shadow-sm scale-95 opacity-60 hover:opacity-85'
                      }`}
                    >
                      <div className="relative h-40 lg:h-44 xl:h-48 w-full overflow-hidden bg-slate-100">
                        <img
                          src={media.imageUrl}
                          alt={cat.name}
                          className="w-full h-full object-cover transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                          <span className="px-3 py-1 rounded-full bg-white/95 text-purple-700 text-[11px] font-extrabold shadow-sm">
                            {cat.itemCount}+ Products
                          </span>
                          {isCenter && (
                            <span className="px-2.5 py-1 rounded-full bg-purple-600 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                              Featured
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-4 sm:p-5 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          <h3 className={`text-lg xl:text-xl font-black ${isCenter ? 'text-slate-900' : 'text-slate-700'}`}>
                            {cat.name}
                          </h3>
                          <p className="text-xs font-bold text-purple-600">
                            {cat.tagline}
                          </p>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                            {media.detail}
                          </p>
                        </div>

                        {isCenter && (
                          <div className="pt-1">
                            <span className="inline-flex items-center space-x-1.5 text-xs font-extrabold text-purple-600">
                              <span>Explore {cat.name}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </section>

      {/* Health Care By The Concern (Left Active Concern Card + Right Circular Rotating Wheel, Fits in 1 Frame) */}
      <section id="concerns" className="py-7 lg:py-5 lg:min-h-[calc(100svh-4rem)] flex items-center bg-gradient-to-b from-white via-[#FAF8FF] to-white border-t border-purple-100 overflow-hidden scroll-mt-16">
        <div className="max-w-7xl 2xl:max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-4 lg:space-y-5">
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-600">
              Targeted Relief &amp; Care
            </span>
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-900">
              Health Care <span className="text-[#9333EA]">By The Concern</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Explore specialized medicines and essentials tailored to your exact health concern.
            </p>
          </div>

          {(() => {
            const activeConcern = healthConcerns[activeConcernIdx] || healthConcerns[0];
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                {/* Left Side: Active Concern Details (Bottom on mobile, Left on desktop) */}
                <div className="order-2 lg:order-1 lg:col-span-5">
                  <div className="relative p-5 xl:p-6 rounded-3xl bg-white border border-purple-200/90 shadow-xl shadow-purple-500/10 space-y-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold uppercase tracking-wider">
                        {activeConcern.zoneLabel}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8FF] border border-purple-100 text-[11px] font-mono font-bold text-purple-600">
                        {String(activeConcernIdx + 1).padStart(2, '0')} / {String(healthConcerns.length).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3.5">
                      <img
                        src={activeConcern.imageUrl}
                        alt={activeConcern.name}
                        className="w-11 h-11 xl:w-12 xl:h-12 rounded-2xl object-cover border-2 border-purple-200 shadow-sm shrink-0"
                      />
                      <h3 className="text-xl xl:text-2xl font-black text-slate-900 leading-tight">
                        {activeConcern.name}
                      </h3>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activeConcern.description}
                    </p>

                    <div className="space-y-1.5 pt-0.5">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        Commonly Searched Essentials
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeConcern.examples.map(item => (
                          <span
                            key={item}
                            className="px-2.5 py-1 rounded-xl bg-[#FAF8FF] border border-purple-100 text-xs font-bold text-purple-800"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-0.5">
                      <button
                        type="button"
                        onClick={onGetYourMedicine}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-purple-500/25 flex items-center justify-center space-x-2 transition cursor-pointer"
                      >
                        <span>Find Medicines for {activeConcern.name}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Side: Circular Rotating Concern Wheel (Top on mobile, Right on desktop) */}
                <div className="order-1 lg:order-2 lg:col-span-7 flex justify-center py-1">
                  {(() => {
                    const total = healthConcerns.length;
                    const stepDeg = 360 / total;
                    // Positive clockwise rotation + (180 - idx * stepDeg) makes items move DOWN -> UP on the left side
                    const wheelRotation = activeConcernStep * stepDeg;
                    const wheelSize = 430;
                    const radius = 166;

                    return (
                      <div className="relative w-full max-w-[320px] sm:max-w-[360px] xl:max-w-[400px] aspect-square flex items-center justify-center select-none">
                        {/* Soft Ambient Background Glow */}
                        <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-purple-100/40 via-transparent to-purple-100/30 blur-2xl pointer-events-none" />

                        {/* Outer Circular Orbit Track */}
                        <div
                          className="absolute rounded-full border border-purple-200/80 pointer-events-none"
                          style={{
                            width: `${(radius / wheelSize) * 200}%`,
                            height: `${(radius / wheelSize) * 200}%`,
                          }}
                        />
                        <div
                          className="absolute rounded-full border border-dashed border-purple-300/60 pointer-events-none"
                          style={{
                            width: `${((radius - 22) / wheelSize) * 200}%`,
                            height: `${((radius - 22) / wheelSize) * 200}%`,
                          }}
                        />

                        {/* Left-Side Highlighted Spotlight Halo (9 o'clock position) */}
                        <div
                          className="hidden sm:block absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-24 h-24 rounded-full bg-purple-500/15 border border-purple-300/60 shadow-[0_0_36px_rgba(147,51,234,0.28)] pointer-events-none z-0"
                          style={{ left: `${50 - (radius / wheelSize) * 100}%` }}
                        />

                        {/* Center Hub showing Active Concern */}
                        <div className="relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white border-2 border-purple-200 shadow-2xl shadow-purple-500/15 flex flex-col items-center justify-center text-center p-2.5">
                          <div className="p-0.5 rounded-full bg-gradient-to-tr from-purple-600 to-purple-400 shadow-md mb-1">
                            <img
                              src={activeConcern.imageUrl}
                              alt={activeConcern.name}
                              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-cover border-2 border-white"
                            />
                          </div>
                          <div className="text-[10px] sm:text-[11px] font-black text-slate-900 leading-tight px-1 line-clamp-2">
                            {activeConcern.name}
                          </div>
                          <div className="text-[8px] font-extrabold uppercase tracking-wider text-purple-600 mt-0.5">
                            Selected
                          </div>
                        </div>

                        {/* Rotating Circular Wheel of All Concerns (Down -> Up on Left) */}
                        <div
                          className="absolute inset-0 transition-transform duration-500 ease-out"
                          style={{ transform: `rotate(${wheelRotation}deg)` }}
                        >
                          {healthConcerns.map((concern, idx) => {
                            const baseAngleDeg = 180 - idx * stepDeg; // idx 0 at 180deg (LEFT), idx 1 at 150deg (below left), rotates UP into 180deg
                            const rad = (baseAngleDeg * Math.PI) / 180;
                            const leftPct = 50 + (radius / wheelSize) * 100 * Math.cos(rad);
                            const topPct = 50 + (radius / wheelSize) * 100 * Math.sin(rad);
                            const isHighlighted = idx === activeConcernIdx;

                            return (
                              <button
                                key={concern.id}
                                type="button"
                                onClick={() => {
                                  const delta = (idx - activeConcernIdx + total) % total;
                                  if (delta > 0) {
                                    setActiveConcernStep(prev => prev + delta);
                                  }
                                }}
                                style={{
                                  left: `${leftPct}%`,
                                  top: `${topPct}%`,
                                  transform: `translate(-50%, -50%) rotate(${-wheelRotation}deg)`,
                                }}
                                className={`absolute transition-all duration-500 flex flex-col items-center cursor-pointer focus:outline-none ${
                                  isHighlighted ? 'z-30 scale-110' : 'z-10 scale-90 opacity-60 hover:opacity-95'
                                }`}
                              >
                                <div
                                  className={`rounded-2xl p-1.5 transition-all duration-300 flex flex-col items-center ${
                                    isHighlighted
                                      ? 'w-20 sm:w-24 bg-purple-600 text-white border-2 border-white shadow-xl shadow-purple-500/40 ring-4 ring-purple-300/60'
                                      : 'w-[60px] sm:w-[68px] bg-white/95 text-slate-700 border border-purple-100 shadow-sm'
                                  }`}
                                >
                                  <img
                                    src={concern.imageUrl}
                                    alt={concern.name}
                                    className={`rounded-xl object-cover ${
                                      isHighlighted
                                        ? 'w-10 h-10 sm:w-11 sm:h-11 ring-2 ring-white/80'
                                        : 'w-7 h-7 sm:w-8 sm:h-8'
                                    }`}
                                  />
                                  <span
                                    className={`mt-1 font-extrabold leading-tight text-center line-clamp-2 ${
                                      isHighlighted
                                        ? 'text-[9px] sm:text-[10px] text-white'
                                        : 'text-[7.5px] sm:text-[8.5px] text-slate-700'
                                    }`}
                                  >
                                    {concern.name}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* Connected Medical Stores (Movable Horizontal Bar) */}
      <section id="pharmacies" className="py-10 lg:py-12 bg-white border-y border-purple-100 overflow-hidden scroll-mt-16">
        <div className="max-w-7xl 2xl:max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
              Connected Medical Stores
            </span>
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-900">
              Trusted Pharmacies <span className="text-[#9333EA]">Near You</span>
            </h2>
            <div className="pt-1">
              <button
                type="button"
                onClick={audience === 'patient' ? onGetYourMedicine : onOpenPartnerPortal}
                className="inline-flex items-center space-x-1.5 px-4 py-1.5 rounded-full bg-purple-100 text-purple-700 text-xs font-extrabold hover:bg-purple-200 transition"
              >
                <span>{audience === 'patient' ? 'View All Pharmacies' : 'Open Partner Desk'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Movable Horizontal Bar (Auto-scrolling Marquee + Hover Pause + Scrollable) */}
        <style>{`
          @keyframes mednivo-marquee {
            0% { transform: translateX(0%); }
            100% { transform: translateX(-50%); }
          }
          .mednivo-marquee-track {
            display: flex;
            width: max-content;
            animation: mednivo-marquee 32s linear infinite;
          }
          .mednivo-marquee-wrapper:hover .mednivo-marquee-track {
            animation-play-state: paused;
          }
        `}</style>

        <div className="mt-8 relative mednivo-marquee-wrapper overflow-hidden">
          {/* Soft Left/Right Edge Fades */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-white to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-white to-transparent z-10" />

          <div className="mednivo-marquee-track gap-5 px-6 py-2">
            {[...livePharmaciesList, ...livePharmaciesList].map((ph, idx) => {
              const displayName =
                ph.name && ph.name !== 'MedNivo Verified Pharmacy'
                  ? ph.name
                  : ph.branchName;
              return (
                <div
                  key={`${ph.id}-${idx}`}
                  onClick={onGetYourMedicine}
                  className="w-[265px] sm:w-[320px] shrink-0 p-3 sm:p-5 rounded-2xl sm:rounded-3xl bg-[#FAF8FF] border border-purple-200/80 hover:border-purple-500 hover:shadow-xl hover:shadow-purple-500/10 transition-all cursor-pointer flex flex-col justify-between space-y-2 sm:space-y-4"
                >
                  <div className="space-y-1.5 sm:space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-sm shrink-0">
                        <Store className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white border border-purple-100 text-xs font-extrabold text-amber-500 flex items-center space-x-1 shadow-2xs">
                        <span>★</span>
                        <span className="text-slate-900">{ph.googleRating}</span>
                        <span className="text-slate-400 font-semibold">({ph.googleReviewsCount})</span>
                      </span>
                    </div>

                    {/* Highlighted Pharmacy Name */}
                    <h3 className="text-base font-black text-purple-700 leading-snug line-clamp-1">
                      {displayName}
                    </h3>

                    {/* Pharmacy Address */}
                    <p className="text-xs text-slate-600 leading-snug sm:leading-relaxed flex items-start space-x-1.5">
                      <MapPin className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                      <span className="line-clamp-1 sm:line-clamp-2">{ph.branchName ? `${ph.branchName}, ` : ''}{ph.address}</span>
                    </p>
                  </div>

                  <div className="pt-2 sm:pt-3 border-t border-purple-100 flex items-center justify-between text-xs font-bold whitespace-nowrap">
                    <span className="text-slate-500">{ph.distanceDisplay} away</span>
                    <span className="text-purple-600 flex items-center space-x-1">
                      <span>Visit Store</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
        </>
      )}

      {/* FAQs (Unique Split Spotlight Hub + Numbered Interactive Deck, Fits in One Frame) */}
      <section id="faq" className="py-8 lg:py-6 lg:min-h-[calc(100svh-4rem)] flex items-center bg-gradient-to-b from-[#FAF8FF] via-white to-[#FAF8FF] scroll-mt-16">
        <div className="max-w-7xl 2xl:max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-5 lg:space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
              Frequently Asked Questions
            </span>
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-900">
              {audience === 'patient' ? (
                <>
                  For Patients <span className="text-[#9333EA]">&amp; Caregivers</span>
                </>
              ) : (
                <>
                  For Pharmacy <span className="text-[#9333EA]">Partners</span>
                </>
              )}
            </h2>
          </div>

          {(() => {
            const selectedIdx = openFaqIdx !== null && activeFaqs[openFaqIdx] ? openFaqIdx : 0;
            const selectedFaq = activeFaqs[selectedIdx];
            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                {/* Left Column: Purple Spotlight Answer Card */}
                <div className="lg:col-span-5 flex">
                  <div className="w-full rounded-3xl bg-gradient-to-br from-purple-700 via-purple-600 to-violet-600 text-white p-6 xl:p-7 shadow-2xl shadow-purple-500/25 flex flex-col justify-between space-y-5 relative overflow-hidden">
                    <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                    <div className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full bg-purple-400/20 blur-2xl pointer-events-none" />

                    <div className="space-y-3.5 relative z-10">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-[11px] font-mono font-extrabold tracking-wider">
                          ANSWER {String(selectedIdx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[11px] font-bold text-purple-200 uppercase tracking-wider">
                          {audience === 'patient' ? 'Patient Support' : 'Partner Desk'}
                        </span>
                      </div>

                      <h3 className="text-lg sm:text-xl xl:text-2xl font-black leading-snug">
                        {selectedFaq.q}
                      </h3>

                      <p className="text-xs sm:text-sm xl:text-base text-purple-100 leading-relaxed">
                        {selectedFaq.a}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-white/15 flex items-center justify-between gap-4 relative z-10">
                      <span className="text-xs font-semibold text-purple-100">
                        Need live assistance?
                      </span>
                      <button
                        type="button"
                        onClick={audience === 'patient' ? onGetYourMedicine : onOpenPartnerPortal}
                        className="px-4 py-2 rounded-xl bg-white text-purple-700 hover:bg-purple-50 text-xs font-extrabold shadow-md flex items-center space-x-1.5 transition shrink-0 cursor-pointer"
                      >
                        <span>{audience === 'patient' ? 'Find Medicine' : 'Join Partner Desk'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column: Numbered Interactive Question Deck */}
                <div className="lg:col-span-7 space-y-2 xl:space-y-2.5 flex flex-col justify-center">
                  {activeFaqs.map((faq, idx) => {
                    const isSelected = selectedIdx === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setOpenFaqIdx(idx)}
                        className={`w-full text-left p-3 sm:p-3.5 xl:p-4 rounded-2xl border transition-all flex items-start gap-3.5 cursor-pointer ${
                          isSelected
                            ? 'bg-white border-purple-500 shadow-lg shadow-purple-500/10 ring-2 ring-purple-200/70'
                            : 'bg-white/80 border-purple-100 hover:border-purple-300 hover:bg-white'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 xl:w-8 xl:h-8 rounded-xl font-mono text-xs font-black flex items-center justify-center shrink-0 transition ${
                            isSelected
                              ? 'bg-purple-600 text-white shadow-sm'
                              : 'bg-purple-100 text-purple-700'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-3">
                            <span
                              className={`text-xs sm:text-sm xl:text-base font-extrabold leading-snug ${
                                isSelected ? 'text-purple-700' : 'text-slate-900'
                              }`}
                            >
                              {faq.q}
                            </span>
                            <ArrowRight
                              className={`w-4 h-4 shrink-0 transition-transform ${
                                isSelected ? 'text-purple-600 translate-x-0.5' : 'text-slate-400'
                              }`}
                            />
                          </div>
                          {isSelected && (
                            <p className="text-xs text-slate-600 leading-relaxed lg:hidden">
                              {faq.a}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* Dark Purple Multi-Column Footer */}
      </>
      )}
      <footer id="trust" className="bg-gradient-to-b from-[#230E46] via-[#1A0836] to-[#110424] text-white border-t border-purple-800/70 pt-10 sm:pt-12 pb-6">
        <div className="max-w-7xl 2xl:max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 text-center sm:text-left">
            {/* Brand Column + Social & Email Icons */}
            <div className="lg:col-span-4 space-y-4 flex flex-col items-center sm:items-start">
              <button
                type="button"
                onClick={() => {
                  if (audience === 'pharmacy') {
                    navigateToPharmacyWebsite();
                    return;
                  }
                  setAudience('patient');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-label="MedNivo Home"
                className="inline-flex items-center px-3.5 py-2 rounded-2xl bg-white/95 shadow-md cursor-pointer focus:outline-none hover:opacity-95 transition"
              >
                <img
                  src="/mednivo-logo.png"
                  alt="MedNivo - Medicine Near You"
                  className="h-10 w-auto object-contain select-none"
                />
              </button>
              <p className="text-xs text-purple-200/90 leading-relaxed">
                Find Medicine. Connect Pharmacies. Empower Healthcare. Real-time shelf confirmations from verified nearby medical stores.
              </p>

              {/* Social & Contact Icon Links (Instagram, LinkedIn, Twitter/X, Email) */}
              <div className="flex items-center justify-center sm:justify-start space-x-2.5 pt-1">
                <a
                  href="#instagram"
                  aria-label="Instagram"
                  title="Instagram"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-purple-500 border border-white/15 flex items-center justify-center text-purple-100 hover:text-white transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
                <a
                  href="#linkedin"
                  aria-label="LinkedIn"
                  title="LinkedIn"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-purple-500 border border-white/15 flex items-center justify-center text-purple-100 hover:text-white transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect width="4" height="12" x="2" y="9" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                </a>
                <a
                  href="#twitter"
                  aria-label="Twitter"
                  title="Twitter / X"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-purple-500 border border-white/15 flex items-center justify-center text-purple-100 hover:text-white transition"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href="mailto:info@techteros.com"
                  aria-label="Email info@techteros.com"
                  title="info@techteros.com"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-purple-500 border border-white/15 flex items-center justify-center text-purple-100 hover:text-white transition"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* For Patients */}
            <div className="lg:col-span-2 space-y-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
                For Patients
              </h4>
              <ul className="space-y-2.5 text-xs font-semibold text-purple-200/85">
                <li>
                  <button type="button" onClick={onGetYourMedicine} className="hover:text-white transition cursor-pointer">
                    Find Medicines
                  </button>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-white transition">
                    Patient Journey
                  </a>
                </li>
                <li>
                  <a href="#categories" className="hover:text-white transition">
                    Healthcare &amp; Wellness
                  </a>
                </li>
                <li>
                  <a href="#concerns" className="hover:text-white transition">
                    Health By Concern
                  </a>
                </li>
              </ul>
            </div>

            {/* For Pharmacies */}
            <div className="lg:col-span-3 space-y-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
                For Pharmacies &amp; Help
              </h4>
              <ul className="space-y-2.5 text-xs font-semibold text-purple-200/85">
                <li>
                  <button type="button" onClick={onOpenPartnerPortal} className="hover:text-white transition cursor-pointer">
                    Open Partner Desk
                  </button>
                </li>
                <li>
                  <a href="#pharmacies" className="hover:text-white transition">
                    Connected Medical Stores
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white transition">
                    Frequently Asked Questions
                  </a>
                </li>
                <li>
                  <button type="button" onClick={onSwitchToMobile} className="hover:text-white transition cursor-pointer">
                    Switch to Mobile App View
                  </button>
                </li>
                <li>
                  <a href="/OwnerAdmin" className="hover:text-white transition">
                    Pharmacy Owner Admin
                  </a>
                </li>
                <li>
                  <a href="/SuperStaffAdmin" className="hover:text-white transition">
                    Super Staff Admin
                  </a>
                </li>
                <li>
                  <a href="/SuperAdmin" className="hover:text-white transition">
                    Super Admin Console
                  </a>
                </li>
              </ul>
            </div>

            {/* Clinical Trust & Security */}
            <div className="lg:col-span-3 space-y-3">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-white">
                Trust &amp; Contact
              </h4>
              <ul className="space-y-2.5 text-xs font-semibold text-purple-200/85">
                <li className="flex items-center justify-center sm:justify-start space-x-2">
                  <ShieldCheck className="w-4 h-4 text-purple-300 shrink-0" />
                  <span>CDSCO Compliant Network</span>
                </li>
                <li className="flex items-center justify-center sm:justify-start space-x-2">
                  <Lock className="w-4 h-4 text-purple-300 shrink-0" />
                  <span>DPDP Act 2023 Encrypted</span>
                </li>
                <li className="flex items-center justify-center sm:justify-start space-x-2">
                  <Clock className="w-4 h-4 text-purple-300 shrink-0" />
                  <span>24x7 Emergency Discovery</span>
                </li>
                <li className="flex items-center justify-center sm:justify-start space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-300 shrink-0" />
                  <span>Zero Silent Substitution</span>
                </li>
                <li className="pt-1 flex justify-center sm:justify-start">
                  <a
                    href="mailto:info@techteros.com"
                    className="inline-flex items-center space-x-2 text-white hover:text-purple-200 font-extrabold transition"
                  >
                    <Mail className="w-4 h-4 text-purple-300 shrink-0" />
                    <span>info@techteros.com</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Big Highlighted Footer Statement */}
          <div className="pt-2 text-center">
            <p className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight bg-gradient-to-r from-white via-purple-200 to-violet-300 bg-clip-text text-transparent">
              Empowering Healthcare For Every Indian
            </p>
          </div>

          {/* Bottom Bar */}
          <div className="pt-6 border-t border-purple-800/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-purple-300/85">
            <span>
              &copy; {new Date().getFullYear()} MedNivo. All rights reserved.
            </span>
            <span className="font-bold text-purple-200">
              Product Built by <span className="text-white font-black">TechTeros</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
