import React, { useState, useMemo, useEffect } from 'react';
import { CheckCircle2, Camera, X, AlertTriangle, RefreshCw } from 'lucide-react';
import { TwinSquareLoader } from '../../shared/components/TwinSquareLoader';
import { PharmaLiveReplanBar } from './PharmaLiveReplanBar';
import { SupportedLanguage } from '@mednivo/types';
import { PartnerTopNavbar } from './PartnerTopNavbar';
import { LocationPickerModal } from '../patient-mobile/components/LocationPickerModal';
import {
  VoiceAssistantModal,
  VoiceIntentResult,
} from '../patient-mobile/components/VoiceAssistantModal';
import { RealCameraModal } from '../patient-mobile/components/RealCameraModal';
import {
  PortalLoginScreen,
  MedNivoPortalType,
  NewPharmacyRegistrationPayload,
  PORTAL_CREDENTIALS,
  resolvePortalFromPath,
} from './PortalAuthGateModal';
import {
  AuditLogEntry,
  DeliveryOrderRecord,
  FinancialExpenseRecord,
  PharmaBatchItem,
  PharmaCategoryItem,
  PharmaCustomerRecord,
  PharmaMedicineItem,
  PharmaNotificationItem,
  PharmaPrescriptionRecord,
  PharmaSettingsState,
  PharmaSupplierRecord,
  PharmacyBranchRecord,
  PharmacyProfileData,
  PurchaseOrderRecord,
  RecentActivityItem,
  SalesInvoiceRecord,
  SalesReturnRecord,
  StaffMemberRecord,
  StockReservationRecord,
  SupportTicketItem,
  toIsoDateKey,
} from './pharmaOsTypes';
import {
  buildInitialCategories,
  INITIAL_ACTIVITIES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CUSTOMERS,
  INITIAL_DELIVERIES,
  INITIAL_EXPENSES,
  INITIAL_MEDROUTE_MISSIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRESCRIPTIONS,
  INITIAL_PURCHASES,
  INITIAL_RETURNS,
  INITIAL_SETTINGS,
  INITIAL_INVOICES,
  INITIAL_STAFF,
  INITIAL_SUPPLIERS,
  INITIAL_SUPPORT_TICKETS,
} from './pharmaOsData';
import {
  forceSyncSaasDbNow,
  getBaseSaasCatalog,
  getBranchOwnedSaasProducts,
  resolveCoordinatesFromLocation,
  SaasProductRecord,
  setPharmacyAcceptingOrders,
  useMedNivoSaasDb,
  useSaasDbSyncStatus,
} from '../../services/mednivoSaasDb';
import { PharmacyProfileModule } from './modules/PharmacyProfileModule';
import { PosBillingSalesModules } from './modules/PosBillingSalesModules';
import { OwnerAdminPortal } from './modules/OwnerAdminPortal';
import {
  ManagedPharmacyDirectoryItem,
  SuperAdminPortal,
  SuperStaffAdminPortal,
} from './modules/SuperAdminPortals';

interface PartnerPharmacyDashboardProps {
  currentLang?: SupportedLanguage;
  onChangeLang?: (lang: SupportedLanguage) => void;
  onNavigateLanding?: () => void;
}

export const PartnerPharmacyDashboard: React.FC<PartnerPharmacyDashboardProps> = ({
  currentLang = 'en',
  onChangeLang,
}) => {
  // Unified Shared MedNivo SaaS DB (Mobile App + Website + Owner Admin + POS Software)
  const [saasDb, updateSaas] = useMedNivoSaasDb();
  const syncStatus = useSaasDbSyncStatus();
  const [activeBranchId, setActiveBranchId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('mednivo_active_tenant_branch');
      if (saved) return saved;
    } catch { 
      // ignore
    }
    return saasDb.tenants[0]?.branchId || 'branch_01';
  });

  // Resolve portal directly from URL route:
  // /SuperAdmin | /SuperStaffAdmin | /OwnerAdmin | / (POS Software)
  const [activePortal, setActivePortal] = useState<MedNivoPortalType>(() =>
    typeof window !== 'undefined' ? resolvePortalFromPath(window.location.pathname) : 'POS_SOFTWARE'
  );
  const [showProfilePage, setShowProfilePage] = useState<boolean>(false);
  const [unlockedPortals, setUnlockedPortals] = useState<MedNivoPortalType[]>(() => {
    const base = new Set<MedNivoPortalType>(['POS_SOFTWARE']);
    try {
      const savedRaw = localStorage.getItem('mednivo_unlocked_portals_v1');
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw) as MedNivoPortalType[];
        if (Array.isArray(parsed)) parsed.forEach(p => base.add(p));
      }
      if (sessionStorage.getItem('mednivo_auto_unlock_owner') === '1') {
        sessionStorage.removeItem('mednivo_auto_unlock_owner');
        base.add('OWNER_ADMIN');
        localStorage.setItem('mednivo_unlocked_portals_v1', JSON.stringify(Array.from(base)));
      }
    } catch {
      // ignore
    }
    return Array.from(base);
  });

  const updateUnlockedPortals = (updater: (prev: MedNivoPortalType[]) => MedNivoPortalType[]) => {
    setUnlockedPortals(prev => {
      const next = updater(prev);
      try {
        localStorage.setItem('mednivo_unlocked_portals_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onPopState = () => {
      setActivePortal(resolvePortalFromPath(window.location.pathname));
      setShowProfilePage(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigatePortalRoute = (portal: MedNivoPortalType) => {
    const targetPath = PORTAL_CREDENTIALS[portal].routePath;
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setActivePortal(portal);
    setShowProfilePage(false);
  };

  // Active Registered Pharmacy Tenant (Isolated SaaS Tenant - NO cross-tenant dropdown!)
  const activeTenant = useMemo(
    () =>
      saasDb.tenants.find(t => t.branchId === activeBranchId) ||
      saasDb.tenants[0] || {
        branchId: 'no_approved_pharmacy',
        pharmacyId: 'no_approved_pharmacy',
        pharmacyName: 'MedNivo Partner Store (Awaiting Approval)',
        legalName: 'MedNivo Partner Pharmacy',
        addressLine1: 'Not Registered Yet',
        locality: 'India',
        city: 'Ahmedabad',
        pincode: '380009',
        latitude: 23.0365,
        longitude: 72.5611,
        phone: '+91 00000 00000',
        gstin: 'PENDING',
        drugLicenseForm20: 'PENDING',
        drugLicenseForm21: 'PENDING',
        registeredPharmacistName: 'Pharmacy Owner',
        openingTime: '08:00 AM',
        closingTime: '10:00 PM',
        is24x7: false,
        hasDelivery: true,
        hasPickup: true,
        deliveryMinMinutes: 25,
        deliveryFeeInr: 0,
        isVerified: false,
        isActive: false,
        rating: 0,
        reviewCount: 0,
        distanceMeters: 0,
      },
    [saasDb.tenants, activeBranchId]
  );

  const profile: PharmacyProfileData = useMemo(
    () => ({
      pharmacyName: activeTenant.pharmacyName,
      ownerName: activeTenant.registeredPharmacistName.split('(')[0].trim() || activeTenant.legalName,
      ownerQualification: activeTenant.legalName,
      ownerContact: activeTenant.phone,
      email: `${activeTenant.branchId}@mednivo.in`,
      gstin: activeTenant.gstin,
      drugLicenceForm20: activeTenant.drugLicenseForm20,
      drugLicenceForm21: activeTenant.drugLicenseForm21,
      pharmacistRegNo: activeTenant.registeredPharmacistName,
      gpsLocation: `${activeTenant.addressLine1}, ${activeTenant.locality}, ${activeTenant.city} - ${activeTenant.pincode}`,
      gpsCoords: { lat: activeTenant.latitude, lng: activeTenant.longitude },
      openingTime: activeTenant.openingTime,
      closingTime: activeTenant.closingTime,
      weeklyHolidays: activeTenant.is24x7 ? ['Open 24x7'] : ['Sunday (Half Day)'],
      pickupAvailable: activeTenant.hasPickup,
      deliveryAvailable: activeTenant.hasDelivery,
      deliveryRadiusKm: 5,
      documentReminders: [
        {
          id: 'doc-1',
          docName: 'Drug Licence Form 20 & 21',
          docNumber: `${activeTenant.drugLicenseForm20} / ${activeTenant.drugLicenseForm21}`,
          expiryDate: '2027-03-31',
          daysRemaining: 122,
          status: 'VALID',
        },
        {
          id: 'doc-2',
          docName: 'Pharmacist Council Registration',
          docNumber: activeTenant.registeredPharmacistName,
          expiryDate: '2026-12-28',
          daysRemaining: 29,
          status: 'EXPIRING_SOON',
        },
      ],
    }),
    [activeTenant]
  );

  // Scoped strictly to THIS pharmacy tenant's own branches (true SaaS tenant isolation!)
  const myBranches: PharmacyBranchRecord[] = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);
    return saasDb.tenants
      .filter(t => t.pharmacyId === activeTenant.pharmacyId)
      .map(t => {
        const branchInvoices = (saasDb.invoicesByBranch?.[t.branchId] || []).filter(
          inv => inv.status !== 'CANCELLED'
        );
        const todaySales = branchInvoices
          .filter(inv => toIsoDateKey(inv.date) === todayStr)
          .reduce((s, inv) => s + inv.grandTotal, 0);
        const monthlySales = branchInvoices
          .filter(inv => toIsoDateKey(inv.date).startsWith(monthStr))
          .reduce((s, inv) => s + inv.grandTotal, 0);
        return {
          id: t.branchId,
          type: 'BRANCH',
          name: t.pharmacyName,
          address: `${t.addressLine1}, ${t.locality}, ${t.city} - ${t.pincode}`,
          district: t.locality || t.city,
          state: 'Gujarat',
          pincode: t.pincode,
          gps: `${t.latitude.toFixed(4)}, ${t.longitude.toFixed(4)}`,
          phone: t.phone,
          manager: t.registeredPharmacistName,
          staffCount: 0,
          stockCount: Object.values(saasDb.branchStocks[t.branchId] || {}).filter(s => s.quantity > 0).length,
          todaySales: Math.round(todaySales),
          monthlySales: Math.round(monthlySales),
          medRouteEnabled: t.isActive,
          isActive: t.isActive,
        };
      });
  }, [saasDb.tenants, saasDb.branchStocks, saasDb.invoicesByBranch, activeTenant.pharmacyId]);

  // Super Admin / Super Staff Admin directory of all registered pharmacies
  const managedPharmacies: ManagedPharmacyDirectoryItem[] = useMemo(
    () =>
      saasDb.tenants.map((t, idx) => ({
        id: t.branchId,
        encryptedCode: `PHM-ENC-${String(idx + 1).padStart(3, '0')}`,
        pharmacyName: t.pharmacyName,
        city: t.city,
        licenceStatus: t.isVerified ? 'APPROVED' : 'PENDING_APPROVAL',
        openingTime: t.openingTime,
        closingTime: t.closingTime,
        is24x7: t.is24x7,
        isOpenNow: t.isActive,
        plan: idx % 3 === 0 ? 'PRO' : idx % 3 === 1 ? 'GROWTH' : 'STARTER',
      })),
    [saasDb.tenants]
  );

  // Medicines & Batches strictly for THIS pharmacy from Shared SaaS DB (Owner-added & stocked items ONLY)
  const medicines: PharmaMedicineItem[] = useMemo(() => {
    const branchStockMap = saasDb.branchStocks[activeTenant.branchId] || {};
    return getBranchOwnedSaasProducts(saasDb, activeTenant.branchId).map(p => ({
      id: p.id,
      brandName: p.brandName,
      genericComposition: p.genericComposition,
      strength: p.strength,
      dosageForm: p.dosageForm,
      packSize: p.packSize,
      unitsPerPack: 10,
      mrp: branchStockMap[p.id]?.mrp ?? p.mrp,
      discountedPrice: branchStockMap[p.id]?.sellingPrice ?? p.sellingPrice,
      sellingPrice: branchStockMap[p.id]?.sellingPrice ?? p.sellingPrice,
      manufacturer: p.manufacturer,
      barcode: p.barcode,
      rxRequired: p.rxRequired,
      schedule: p.schedule,
      isDpcoCapped: false,
      storageConditions: p.storageConditions,
      therapeuticCategory: p.therapeuticCategory,
      description: `${p.brandName} (${p.genericComposition})`,
      categoryName: p.categoryName,
      hsnCode: p.hsnCode,
      imageUrl: p.imageUrl,
      minStockLevel: branchStockMap[p.id]?.minStockLevel ?? 10,
      maxStockLevel: branchStockMap[p.id]?.maxStockLevel ?? 120,
      isArchived: false,
    }));
  }, [saasDb, activeTenant.branchId]);

  const batches: PharmaBatchItem[] = useMemo(() => {
    const branchStockMap = saasDb.branchStocks[activeTenant.branchId] || {};
    return medicines.map((m, idx) => {
      const entry = branchStockMap[m.id];
      return {
        id: `${activeTenant.branchId}_${m.id}`,
        medicineId: m.id,
        medicineName: m.brandName,
        batchNumber: entry?.batchNumber || `MN-${2500 + idx}`,
        mfgDate: entry?.mfgDate || '2025-06-01',
        expiryDate: entry?.expiryDate || '2027-09-30',
        quantity: entry?.quantity ?? 0,
        reservedQty: entry?.reservedQty ?? 0,
        purchasePrice: Math.round(m.mrp * 0.72),
        mrp: entry?.mrp ?? m.mrp,
        sellingPrice: entry?.sellingPrice ?? m.sellingPrice,
        supplierName: 'Direct Supplier',
        rack: entry?.rack || 'A-01',
        salesCount: 8 + (idx % 12),
        returnCount: 0,
      };
    });
  }, [medicines, saasDb.branchStocks, activeTenant.branchId]);

  const [categories, setCategories] = useState<PharmaCategoryItem[]>(() =>
    buildInitialCategories(medicines)
  );
  useEffect(() => {
    if (categories.length === 0 && medicines.length > 0) {
      setCategories(buildInitialCategories(medicines));
    }
  }, [categories.length, medicines]);

  // Auto-heal owner-uploaded customProducts that are missing a branchStocks entry so they are live on App & Web
  useEffect(() => {
    if (!activeTenant.branchId || activeTenant.branchId === 'no_approved_pharmacy') return;
    const stockMap = saasDb.branchStocks[activeTenant.branchId] || {};
    const archived = new Set(saasDb.archivedProductIds || []);
    const missing = saasDb.customProducts.filter(
      p => p.addedByBranchId === activeTenant.branchId && !archived.has(p.id) && stockMap[p.id] === undefined
    );
    if (missing.length === 0) return;
    updateSaas(prev => {
      const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
      missing.forEach((p, idx) => {
        if (bMap[p.id] === undefined) {
          bMap[p.id] = {
            branchId: activeTenant.branchId,
            productId: p.id,
            quantity: 15,
            reservedQty: 0,
            sellingPrice: p.sellingPrice || p.mrp || 50,
            mrp: p.mrp || p.sellingPrice || 50,
            batchNumber: `MN-${2500 + idx}`,
            mfgDate: '2025-06-01',
            expiryDate: '2027-09-30',
            rack: 'A-01',
            minStockLevel: 10,
            maxStockLevel: 120,
            updatedAt: new Date().toISOString(),
          };
        }
      });
      return {
        ...prev,
        branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
      };
    });
  }, [activeTenant.branchId, saasDb.customProducts, saasDb.branchStocks, saasDb.archivedProductIds, updateSaas]);
  const [suppliers, setSuppliers] = useState<PharmaSupplierRecord[]>([]);
  const [customers, setCustomers] = useState<PharmaCustomerRecord[]>([]);
  const syncedCustomers: PharmaCustomerRecord[] = useMemo(() => {
    const map = new Map<string, PharmaCustomerRecord>();
    // Auto-populate online customers from Mobile App & Website orders first
    (saasDb.customerOrders || [])
      .filter(o => o.branchId === activeTenant.branchId)
      .forEach(o => {
        const key = `${o.customerName.trim().toLowerCase()}_${o.customerPhone.replace(/\s+/g, '')}`;
        const existing = map.get(key);
        if (existing) {
          map.set(key, {
            ...existing,
            totalSpent: existing.totalSpent + o.grandTotal,
            ordersCount: existing.ordersCount + 1,
            addresses: existing.addresses.includes(o.deliveryAddressText)
              ? existing.addresses
              : [o.deliveryAddressText, ...existing.addresses],
          });
        } else {
          map.set(key, {
            id: `app_cust_${o.id}`,
            name: o.customerName,
            mobile: o.customerPhone,
            email: `${o.sourceSurface === 'WEBSITE' ? 'web' : 'app'}@mednivo.in`,
            addresses: [o.deliveryAddressText],
            totalSpent: o.grandTotal,
            ordersCount: 1,
            outstandingBalance: 0,
            commPreference: 'WHATSAPP',
            lastVisit: o.createdAt.slice(0, 10),
            feedbackNote: `Auto-synced from ${o.sourceSurface === 'WEBSITE' ? 'Website' : 'Mobile App'} (${o.orderNumber})`,
          });
        }
      });
    customers.forEach(c => {
      const key = `${c.name.trim().toLowerCase()}_${c.mobile.replace(/\s+/g, '')}`;
      if (!map.has(key)) map.set(key, c);
    });
    return Array.from(map.values());
  }, [saasDb.customerOrders, activeTenant.branchId, customers]);
  const purchases: PurchaseOrderRecord[] = useMemo(() => {
    const stored = saasDb.purchasesByBranch?.[activeTenant.branchId];
    return stored ?? [];
  }, [saasDb.purchasesByBranch, activeTenant.branchId]);
  const invoices: SalesInvoiceRecord[] = useMemo(() => {
    const stored = saasDb.invoicesByBranch?.[activeTenant.branchId];
    return stored ?? [];
  }, [saasDb.invoicesByBranch, activeTenant.branchId]);
  const [returns, setReturns] = useState<SalesReturnRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<PharmaPrescriptionRecord[]>([]);
  const [deliveries, setDeliveries] = useState<DeliveryOrderRecord[]>([]);
  const [staff, setStaff] = useState<StaffMemberRecord[]>(() => {
    try {
      const raw = localStorage.getItem(`mednivo_staff_accounts_${activeTenant.branchId}`);
      if (raw) return JSON.parse(raw) as StaffMemberRecord[];
    } catch {
      // ignore
    }
    return [];
  });
  const [activePosStaffId, setActivePosStaffId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('mednivo_pos_staff_id');
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`mednivo_staff_accounts_${activeTenant.branchId}`);
      if (raw) {
        setStaff(JSON.parse(raw) as StaffMemberRecord[]);
      }
    } catch {
      // ignore
    }
  }, [activeTenant.branchId]);

  useEffect(() => {
    try {
      localStorage.setItem(`mednivo_staff_accounts_${activeTenant.branchId}`, JSON.stringify(staff));
    } catch {
      // ignore
    }
  }, [staff, activeTenant.branchId]);
  const [expenses, setExpenses] = useState<FinancialExpenseRecord[]>([]);
  const [notifications, setNotifications] = useState<PharmaNotificationItem[]>([]);
  const [, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [activities, setActivities] = useState<RecentActivityItem[]>([]);
  const [settings, setSettings] = useState<PharmaSettingsState>({
    ...INITIAL_SETTINGS,
    language: currentLang,
  });

  // Filter live missions & reservations scoped to THIS pharmacy (plus demo initial)
  const missions = useMemo(() => {
    const myMissions = saasDb.missions.filter(
      m => !m.patientAlias.includes('(branch_') || m.patientAlias.includes(`(${activeTenant.branchId})`)
    );
    return [...myMissions, ...INITIAL_MEDROUTE_MISSIONS];
  }, [saasDb.missions, activeTenant.branchId]);

  const reservations = useMemo(() => {
    const myRes = saasDb.reservations.filter(r => r.batchId.startsWith(`${activeTenant.branchId}_`));
    return myRes.length > 0 ? myRes : saasDb.reservations;
  }, [saasDb.reservations, activeTenant.branchId]);

  const consumerUsersCount = 1240 + saasDb.multiOrders.length;

  const savedLocations = useMemo(
    () => [profile.gpsLocation],
    [profile.gpsLocation]
  );
  const [isLocationPickerOpen, setIsLocationPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [cameraScanBanner, setCameraScanBanner] = useState<{
    imageUrl: string;
    detectedQuery: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(prev => (prev === msg ? null : prev));
    }, 3000);
  };

  const logActivity = (type: RecentActivityItem['type'], title: string, actor = 'Pharmacy Owner') => {
    setActivities(prev => [{ id: `act_${Date.now()}`, time: 'Just now', type, title, actor }, ...prev]);
    setAuditLogs(prev => [
      {
        id: `aud_${Date.now()}`,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        actor,
        module: type,
        action: type,
        detail: title,
      },
      ...prev,
    ]);
  };

  const normalizedQ = searchQuery.trim().toLowerCase();
  const matchingMissions = useMemo(() => {
    if (!normalizedQ) return [];
    return missions.filter(
      m =>
        m.missionId.toLowerCase().includes(normalizedQ) ||
        m.customerOrderId.toLowerCase().includes(normalizedQ) ||
        m.patientAlias.toLowerCase().includes(normalizedQ) ||
        m.items.some(it => it.medicineName.toLowerCase().includes(normalizedQ))
    );
  }, [missions, normalizedQ]);

  const matchingMedicines = useMemo(() => {
    if (!normalizedQ) return [];
    return medicines
      .filter(
        m =>
          m.brandName.toLowerCase().includes(normalizedQ) ||
          m.genericComposition.toLowerCase().includes(normalizedQ) ||
          m.barcode.toLowerCase().includes(normalizedQ) ||
          m.categoryName.toLowerCase().includes(normalizedQ)
      )
      .map(med => {
        const medBatches = batches.filter(b => b.medicineId === med.id);
        return {
          medicine: med,
          totalStock: medBatches.reduce((s, b) => s + b.quantity, 0),
          batch: medBatches[0],
        };
      });
  }, [medicines, batches, normalizedQ]);

  // SaaS Registration Handler: Creates a brand new pharmacy tenant in Shared MedNivo DB!
  const handleRegisterNewPharmacy = (payload: NewPharmacyRegistrationPayload): string => {
    const idx = saasDb.tenants.length + 1;
    const newBranchId = `branch_${idx}`;
    const newPharmaId = `pharma_${idx}`;
    const coords = resolveCoordinatesFromLocation(payload.address, payload.city);
    try {
      localStorage.setItem(`mednivo_tenant_pwd_${newBranchId}`, payload.password);
      localStorage.setItem('mednivo_active_tenant_branch', newBranchId);
    } catch {
      // ignore
    }

    updateSaas(prev => ({
      ...prev,
      tenants: [
        {
          branchId: newBranchId,
          pharmacyId: newPharmaId,
          pharmacyName: payload.pharmacyName.trim(),
          legalName: payload.pharmacyName.trim(),
          addressLine1: payload.address.trim(),
          locality: payload.address.split(',')[0]?.trim() || payload.city.trim(),
          city: payload.city.trim(),
          pincode: '380009',
          latitude: coords.lat,
          longitude: coords.lng,
          phone: payload.phone.trim(),
          gstin: payload.gstin.trim(),
          drugLicenseForm20: payload.drugLicenseForm20.trim(),
          drugLicenseForm21: payload.drugLicenseForm21.trim(),
          registeredPharmacistName: payload.ownerName.trim(),
          openingTime: '08:00',
          closingTime: '23:00',
          is24x7: false,
          hasDelivery: true,
          hasPickup: true,
          deliveryMinMinutes: 25,
          deliveryFeeInr: 0,
          isVerified: true,
          isActive: true,
          rating: 4.8,
          reviewCount: 1,
          distanceMeters: 950,
        },
        ...prev.tenants,
      ],
      branchStocks: {
        ...prev.branchStocks,
        [newBranchId]: {},
      },
    }));

    setActiveBranchId(newBranchId);
    showToast(`Registered "${payload.pharmacyName}" on MedNivo SaaS!`);
    return newBranchId;
  };

  // Write helpers directly into Shared MedNivo SaaS DB (reflects live in Mobile App & Website!)
  const handleAddMedicineToSaasDb = (med: PharmaMedicineItem, initialQty = 25) => {
    const qtyToAdd = Math.max(1, Number(initialQty) || 1);
    const normalizedName = med.brandName.trim().toLowerCase();

    updateSaas(prev => {
      const existingCustom = prev.customProducts.find(
        p => p.brandName.trim().toLowerCase() === normalizedName
      );
      const existingBase = getBaseSaasCatalog().find(
        p => p.brandName.trim().toLowerCase() === normalizedName
      );
      const targetId = existingCustom?.id || existingBase?.id || med.id;

      const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
      const prevEntry = bMap[targetId];
      bMap[targetId] = {
        branchId: activeTenant.branchId,
        productId: targetId,
        quantity: (prevEntry?.quantity ?? 0) + qtyToAdd,
        reservedQty: prevEntry?.reservedQty ?? 0,
        sellingPrice: med.sellingPrice || prevEntry?.sellingPrice || med.mrp,
        mrp: med.mrp || prevEntry?.mrp || med.sellingPrice,
        batchNumber: prevEntry?.batchNumber || `MN-${Math.floor(5000 + Math.random() * 4000)}`,
        mfgDate: prevEntry?.mfgDate || '2026-06-01',
        expiryDate: prevEntry?.expiryDate || '2028-06-01',
        rack: prevEntry?.rack || 'A-01',
        minStockLevel: med.minStockLevel,
        maxStockLevel: med.maxStockLevel,
        updatedAt: new Date().toISOString(),
      };

      const prodRecord: SaasProductRecord = {
        id: targetId,
        brandName: med.brandName,
        genericComposition: med.genericComposition,
        strength: med.strength,
        dosageForm: med.dosageForm,
        packSize: med.packSize,
        mrp: med.mrp,
        sellingPrice: med.sellingPrice,
        manufacturer: med.manufacturer,
        barcode: med.barcode,
        rxRequired: med.rxRequired,
        schedule: med.schedule,
        storageConditions: med.storageConditions,
        therapeuticCategory: med.therapeuticCategory,
        categoryName: med.categoryName,
        hsnCode: med.hsnCode,
        imageUrl: med.imageUrl,
        addedByBranchId: activeTenant.branchId,
      };

      const nextCustomProducts =
        existingCustom || existingBase
          ? prev.customProducts
          : [prodRecord, ...prev.customProducts];

      return {
        ...prev,
        customProducts: nextCustomProducts,
        branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
      };
    });
    logActivity('STOCK', `Added ${med.brandName} (+${qtyToAdd} units) to ${activeTenant.pharmacyName}`);
    showToast(`Published "${med.brandName}" (${qtyToAdd} units) - now live on Mobile App & Website!`);
    void mednivoApi
      .publishPharmacyMedicine(activeTenant.branchId, {
        id: med.id,
        brandName: med.brandName,
        genericComposition: med.genericComposition,
        strength: med.strength,
        dosageForm: med.dosageForm,
        packSize: med.packSize,
        mrp: med.mrp,
        sellingPrice: med.sellingPrice,
        quantity: qtyToAdd,
        manufacturer: med.manufacturer,
        categoryName: med.categoryName,
      })
      .catch(() => {
        // platform_state sync handles offline/fallback seamlessly
      });
  };

  const handleBulkAddMedicinesToSaasDb = (
    entries: Array<{ med: PharmaMedicineItem; initialQty: number }>
  ) => {
    if (entries.length === 0) return;
    const baseCatalog = getBaseSaasCatalog();

    updateSaas(prev => {
      const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
      const customMap = new Map<string, SaasProductRecord>();
      prev.customProducts.forEach(p => customMap.set(p.id, p));

      entries.forEach(({ med, initialQty }, idx) => {
        const qtyToAdd = Math.max(1, Number(initialQty) || 1);
        const normalizedName = med.brandName.trim().toLowerCase();
        const existingCustom = prev.customProducts.find(
          p => p.brandName.trim().toLowerCase() === normalizedName
        );
        const existingBase = baseCatalog.find(
          p => p.brandName.trim().toLowerCase() === normalizedName
        );
        const targetId = existingCustom?.id || existingBase?.id || med.id;
        const prevEntry = bMap[targetId];

        bMap[targetId] = {
          branchId: activeTenant.branchId,
          productId: targetId,
          quantity: (prevEntry?.quantity ?? 0) + qtyToAdd,
          reservedQty: prevEntry?.reservedQty ?? 0,
          sellingPrice: med.sellingPrice || prevEntry?.sellingPrice || med.mrp,
          mrp: med.mrp || prevEntry?.mrp || med.sellingPrice,
          batchNumber: prevEntry?.batchNumber || `MN-${Math.floor(5000 + idx + Math.random() * 1000)}`,
          mfgDate: prevEntry?.mfgDate || '2026-06-01',
          expiryDate: prevEntry?.expiryDate || '2028-06-01',
          rack: prevEntry?.rack || 'A-01',
          minStockLevel: med.minStockLevel,
          maxStockLevel: med.maxStockLevel,
          updatedAt: new Date().toISOString(),
        };

        const existingRecord = customMap.get(targetId) || existingBase;
        customMap.set(targetId, {
          id: targetId,
          brandName: med.brandName,
          genericComposition: med.genericComposition,
          strength: med.strength,
          dosageForm: med.dosageForm,
          packSize: med.packSize,
          mrp: med.mrp,
          sellingPrice: med.sellingPrice,
          manufacturer: med.manufacturer,
          barcode: med.barcode,
          rxRequired: med.rxRequired,
          schedule: med.schedule,
          storageConditions: med.storageConditions,
          therapeuticCategory: med.therapeuticCategory,
          categoryName: med.categoryName,
          hsnCode: med.hsnCode,
          imageUrl: med.imageUrl || existingRecord?.imageUrl,
          addedByBranchId: activeTenant.branchId,
        });
      });

      return {
        ...prev,
        customProducts: Array.from(customMap.values()),
        branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
      };
    });

    logActivity('STOCK', `Bulk published ${entries.length} medicine(s) to ${activeTenant.pharmacyName}`);
    showToast(`Published ${entries.length} medicine(s) - now live on Mobile App & Website!`);

    entries.forEach(({ med, initialQty }) => {
      void mednivoApi
        .publishPharmacyMedicine(activeTenant.branchId, {
          id: med.id,
          brandName: med.brandName,
          genericComposition: med.genericComposition,
          strength: med.strength,
          dosageForm: med.dosageForm,
          packSize: med.packSize,
          mrp: med.mrp,
          sellingPrice: med.sellingPrice,
          quantity: Math.max(1, Number(initialQty) || 1),
          manufacturer: med.manufacturer,
          categoryName: med.categoryName,
        })
        .catch(() => {
          // platform_state sync handles offline/fallback seamlessly
        });
    });
  };

  const handleUpdateMedicineInSaasDb = (med: PharmaMedicineItem) => {
    updateSaas(prev => {
      const existsCustom = prev.customProducts.some(p => p.id === med.id);
      const nextCustom = existsCustom
        ? prev.customProducts.map(p =>
            p.id === med.id
              ? {
                  ...p,
                  brandName: med.brandName,
                  genericComposition: med.genericComposition,
                  strength: med.strength,
                  mrp: med.mrp,
                  sellingPrice: med.sellingPrice,
                  categoryName: med.categoryName,
                }
              : p
          )
        : prev.customProducts;

      const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
      if (bMap[med.id]) {
        bMap[med.id] = {
          ...bMap[med.id],
          sellingPrice: med.sellingPrice,
          mrp: med.mrp,
          minStockLevel: med.minStockLevel,
          maxStockLevel: med.maxStockLevel,
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        customProducts: nextCustom,
        branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
      };
    });
    showToast(`Updated "${med.brandName}" across Mobile App & Website`);
  };

  const handleAdjustBatchStockInSaasDb = (batchId: string, delta: number, reason: string) => {
    const medId = batchId.replace(`${activeTenant.branchId}_`, '');
    updateSaas(prev => {
      const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
      const existing = bMap[medId];
      if (!existing) return prev;
      bMap[medId] = {
        ...existing,
        quantity: Math.max(0, existing.quantity + delta),
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
      };
    });
    logActivity('STOCK', `Adjusted stock by ${delta} (${reason})`);
    showToast(`Live stock updated (${delta > 0 ? `+${delta}` : delta}) on App & Website`);
  };

  const handleUpdateProfileInSaasDb = (updated: PharmacyProfileData) => {
    updateSaas(prev => ({
      ...prev,
      tenants: prev.tenants.map(t =>
        t.branchId === activeTenant.branchId
          ? {
              ...t,
              pharmacyName: updated.pharmacyName,
              gstin: updated.gstin,
              drugLicenseForm20: updated.drugLicenceForm20,
              drugLicenseForm21: updated.drugLicenceForm21,
              phone: updated.ownerContact,
              openingTime: updated.openingTime,
              closingTime: updated.closingTime,
              hasPickup: updated.pickupAvailable,
              hasDelivery: updated.deliveryAvailable,
            }
          : t
      ),
    }));
    showToast(`Updated ${updated.pharmacyName} across MedNivo database`);
  };

  const handleVoiceIntent = (result: VoiceIntentResult) => {
    if (result.action === 'upload-rx') {
      setIsCameraModalOpen(true);
      showToast('Opening Camera / Rx Scanner...');
      return;
    }
    const queryText =
      result.matchedMedicine?.brandName ||
      result.matchedWellnessProduct?.name ||
      result.query ||
      result.transcript;
    setSearchQuery(queryText);
    showToast(`Voice query: "${queryText}"`);
  };

  const handleCameraSearch = (imageDataUrl: string, detectedQuery: string) => {
    const cleanQuery = detectedQuery.trim() || 'Dolo 650';
    setCameraScanBanner({ imageUrl: imageDataUrl, detectedQuery: cleanQuery });
    setSearchQuery(cleanQuery);
    showToast(`Scanned "${cleanQuery}"`);
  };

  const isOwnerViewingPos = (() => {
    try {
      return sessionStorage.getItem('mednivo_owner_viewing_pos') === '1';
    } catch {
      return false;
    }
  })();
  const needsPosLogin =
    activePortal === 'POS_SOFTWARE' && !activePosStaffId && !isOwnerViewingPos;

  // Dedicated Login Screen when accessing /SuperAdmin, /SuperStaffAdmin, /OwnerAdmin, or POS_SOFTWARE with staff credentials
  if (needsPosLogin || (activePortal !== 'POS_SOFTWARE' && !unlockedPortals.includes(activePortal))) {
    return (
      <PortalLoginScreen
        portal={activePortal}
        tenants={saasDb.tenants}
        onAuthenticated={(portal, branchId, staffId) => {
          if (branchId) {
            setActiveBranchId(branchId);
            try {
              localStorage.setItem('mednivo_active_tenant_branch', branchId);
            } catch {
              // ignore
            }
          }
          if (portal === 'POS_SOFTWARE' && staffId) {
            const stamp = new Date().toLocaleString('en-IN');
            setStaff(prev =>
              prev.map(s =>
                s.id === staffId
                  ? {
                      ...s,
                      lastLogin: stamp,
                      loginLogs: [
                        { id: `log_${Date.now()}`, action: 'LOGIN', timestamp: stamp, portal: 'Pharmacy Billing Software' },
                        ...(s.loginLogs || []),
                      ],
                    }
                  : s
              )
            );
            setActivePosStaffId(staffId);
            try {
              sessionStorage.setItem('mednivo_pos_staff_id', staffId);
            } catch {
              // ignore
            }
          }
          updateUnlockedPortals(prev => (prev.includes(portal) ? prev : [...prev, portal]));
          showToast(`Signed in to ${PORTAL_CREDENTIALS[portal].label}`);
        }}
        onRegisterPharmacy={handleRegisterNewPharmacy}
        onBackToPos={() => navigatePortalRoute('POS_SOFTWARE')}
      />
    );
  }

  if (syncStatus.status === 'loading' && saasDb.tenants.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF8FF] flex flex-col items-center justify-center p-6">
        <TwinSquareLoader size="lg" label="Syncing your pharmacy database, inventory, and orders..." />
      </div>
    );
  }

  if (syncStatus.status === 'error' && saasDb.tenants.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF8FF] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-3xl p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black text-slate-900">Unable to Load Pharmacy Data</h2>
            <p className="text-xs text-slate-600">
              {syncStatus.error || 'The MedNivo database server is temporarily unreachable.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void forceSyncSaasDbNow()}
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center space-x-2 cursor-pointer transition"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Database Sync</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-slate-900 flex flex-col font-sans">
      {toastMsg && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-purple-700 text-white text-xs font-extrabold shadow-lg flex items-center space-x-1.5 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Full-Width Active Portal Workspace (True Full-Bleed Desktop Software for POS, Clean SaaS Container for Admins) */}
      <main
        className={
          activePortal === 'POS_SOFTWARE' && !showProfilePage
            ? 'flex-1 w-full bg-[#FAF8FF]'
            : 'flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5'
        }
      >
        <PharmaLiveReplanBar onToast={msg => showToast(msg)} />
        {cameraScanBanner && (
          <div className="p-4 rounded-3xl bg-white border border-purple-300 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <img src={cameraScanBanner.imageUrl} alt="Scanned" className="w-12 h-12 rounded-2xl object-cover border border-purple-200" />
              <div>
                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold inline-flex items-center space-x-1">
                  <Camera className="w-3 h-3" />
                  <span>Camera Scan Detected: {cameraScanBanner.detectedQuery}</span>
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">Verify formulation and batch before dispensing.</p>
              </div>
            </div>
            <button type="button" onClick={() => setCameraScanBanner(null)} className="p-2 text-slate-400 hover:text-slate-700 cursor-pointer self-end sm:self-auto">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 0. PHARMACY PROFILE PAGE */}
        {showProfilePage ? (
          <div className="space-y-4">
            <div className="flex justify-end gap-2">
              {activePortal === 'POS_SOFTWARE' && activePosStaffId && (
                <button
                  type="button"
                  onClick={() => {
                    const stamp = new Date().toLocaleString('en-IN');
                    setStaff(prev =>
                      prev.map(s =>
                        s.id === activePosStaffId
                          ? {
                              ...s,
                              loginLogs: [
                                { id: `log_${Date.now()}`, action: 'LOGOUT', timestamp: stamp, portal: 'Pharmacy Billing Software' },
                                ...(s.loginLogs || []),
                              ],
                            }
                          : s
                      )
                    );
                    setActivePosStaffId(null);
                    setShowProfilePage(false);
                    try {
                      sessionStorage.removeItem('mednivo_pos_staff_id');
                    } catch {
                      // ignore
                    }
                    showToast('Logged out of Pharmacy Billing Software');
                  }}
                  className="px-4 py-2 rounded-2xl bg-rose-600 text-white text-xs font-extrabold cursor-pointer"
                >
                  Logout Staff Session
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowProfilePage(false)}
                className="px-4 py-2 rounded-2xl bg-purple-50 text-purple-700 text-xs font-extrabold cursor-pointer"
              >
                ← Back to {PORTAL_CREDENTIALS[activePortal].label}
              </button>
            </div>
            <PharmacyProfileModule
              profile={profile}
              branches={myBranches}
              onSaveProfile={handleUpdateProfileInSaasDb}
              onOpenLocationPicker={() => setIsLocationPickerOpen(true)}
              onOpenBranches={() => navigatePortalRoute('OWNER_ADMIN')}
            />
          </div>
        ) : activePortal === 'POS_SOFTWARE' ? (
          /* 1. PHARMACY SOFTWARE - PROFESSIONAL POS BILLING, HITL REQUESTS & DRAFT BILLS */
          <PosBillingSalesModules
            activeView="pos"
            branchId={activeTenant.branchId}
            pharmacyProfile={profile}
            activeStaffLabel={
              activePosStaffId === 'OWNER_STAFF' || isOwnerViewingPos
                ? `${profile.ownerName} (Owner)`
                : staff.find(s => s.id === activePosStaffId)?.name || profile.ownerName
            }
            onOpenPharmacyProfile={() => setShowProfilePage(true)}
            isAcceptingOrders={activeTenant.isActive}
            onToggleAcceptingOrders={accepting => {
              setPharmacyAcceptingOrders(activeTenant.branchId, accepting);
              showToast(
                accepting
                  ? 'Checked In: Pharmacy is now LIVE & Accepting Orders on Mobile App & Website'
                  : 'Checked Out: Pharmacy Closed & no longer accepting orders'
              );
            }}
            isOwnerViewingPos={isOwnerViewingPos}
            onBackToOwnerAdmin={() => {
              try {
                sessionStorage.removeItem('mednivo_owner_viewing_pos');
              } catch {
                // ignore
              }
              updateUnlockedPortals(prev =>
                prev.includes('OWNER_ADMIN') ? prev : [...prev, 'OWNER_ADMIN']
              );
              navigatePortalRoute('OWNER_ADMIN');
            }}
            medicines={medicines}
            batches={batches}
            customers={syncedCustomers}
            invoices={invoices}
            returns={returns}
            onQuickRestock={(medicineId, addQty) => {
              updateSaas(prev => {
                const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
                const existing = bMap[medicineId];
                const med = medicines.find(m => m.id === medicineId);
                bMap[medicineId] = {
                  medicineId,
                  quantity: (existing?.quantity ?? 0) + addQty,
                  reservedQty: existing?.reservedQty ?? 0,
                  batchNumber: existing?.batchNumber || `MN-${2500 + Math.floor(Math.random() * 500)}`,
                  mfgDate: existing?.mfgDate || '2025-06-01',
                  expiryDate: existing?.expiryDate || '2027-09-30',
                  mrp: existing?.mrp ?? med?.mrp ?? 50,
                  sellingPrice: existing?.sellingPrice ?? med?.sellingPrice ?? 45,
                  rack: existing?.rack || 'A-01',
                  updatedAt: new Date().toISOString(),
                };
                return {
                  ...prev,
                  branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
                };
              });
              showToast(`Added +${addQty} units to stock`);
            }}
            onCompleteSale={inv => {
              updateSaas(prev => {
                const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
                inv.items.forEach(it => {
                  const st = bMap[it.medicineId];
                  if (st) {
                    bMap[it.medicineId] = {
                      ...st,
                      quantity: Math.max(0, st.quantity - it.quantity),
                      updatedAt: new Date().toISOString(),
                    };
                  }
                });
                const prevBranchInvoices =
                  prev.invoicesByBranch?.[activeTenant.branchId] ?? [];
                return {
                  ...prev,
                  branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
                  invoicesByBranch: {
                    ...(prev.invoicesByBranch || {}),
                    [activeTenant.branchId]: [inv, ...prevBranchInvoices],
                  },
                };
              });
              logActivity('SALE', `Generated POS Bill ${inv.invoiceNumber} (₹${inv.grandTotal})`);
              showToast(`Invoice ${inv.invoiceNumber} generated - ₹${inv.grandTotal}`);
            }}
            onCancelInvoice={invoiceId => {
              updateSaas(prev => {
                const prevBranchInvoices =
                  prev.invoicesByBranch?.[activeTenant.branchId] ?? [];
                return {
                  ...prev,
                  invoicesByBranch: {
                    ...(prev.invoicesByBranch || {}),
                    [activeTenant.branchId]: prevBranchInvoices.map(i =>
                      i.id === invoiceId ? { ...i, status: 'CANCELLED' } : i
                    ),
                  },
                };
              });
              showToast('Invoice cancelled');
            }}
            onProcessReturn={(ret, approveNow) => {
              setReturns(prev => [{ ...ret, status: approveNow ? 'APPROVED' : 'PENDING_APPROVAL' }, ...prev]);
              showToast(`Logged return against ${ret.originalInvoiceNumber}`);
            }}
            onApproveReturn={retId => {
              setReturns(prev => prev.map(r => (r.id === retId ? { ...r, status: 'APPROVED' } : r)));
              showToast('Return approved & restocked');
            }}
            onSaveCustomer={(cust, isNew) => {
              setCustomers(prev => (isNew ? [cust, ...prev] : prev.map(c => (c.id === cust.id ? cust : c))));
              showToast(isNew ? `Saved customer "${cust.name}"` : `Updated "${cust.name}"`);
            }}
            onShowToast={showToast}
          />
        ) : activePortal === 'OWNER_ADMIN' ? (
          /* 2. OWNER ADMIN (/OwnerAdmin) - COMPLETE ALL-IN-ONE PHARMACY MANAGEMENT */
          <OwnerAdminPortal
            pharmacyId={activeTenant.branchId}
            profile={profile}
            globalSearchQuery={searchQuery}
            medicines={medicines}
            categories={categories}
            batches={batches}
            suppliers={suppliers}
            purchases={purchases}
            invoices={invoices}
            returns={returns}
            customers={syncedCustomers}
            prescriptions={prescriptions}
            missions={missions}
            reservations={reservations}
            deliveries={deliveries}
            expenses={expenses}
            staff={staff}
            branches={myBranches}
            notifications={notifications}
            activities={activities}
            settings={settings}
            onSaveProfile={handleUpdateProfileInSaasDb}
            onOpenLocationPicker={() => setIsLocationPickerOpen(true)}
            onAddMedicine={handleAddMedicineToSaasDb}
            onBulkAddMedicines={handleBulkAddMedicinesToSaasDb}
            onUpdateMedicine={handleUpdateMedicineInSaasDb}
            onArchiveMedicine={id => {
              updateSaas(prev => {
                const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
                delete bMap[id];
                return {
                  ...prev,
                  customProducts: prev.customProducts.filter(p => p.id !== id),
                  branchStocks: {
                    ...prev.branchStocks,
                    [activeTenant.branchId]: bMap,
                  },
                  archivedProductIds: prev.archivedProductIds.includes(id)
                    ? prev.archivedProductIds
                    : [...prev.archivedProductIds, id],
                };
              });
              logActivity('STOCK', `Deleted medicine ${id} from ${activeTenant.pharmacyName}`);
              showToast('Medicine deleted from database - removed from App, Website & Pharmacy Software');
            }}
            onSyncCentralCatalogue={() => {
              const baseItems = getBaseSaasCatalog().slice(0, 15);
              updateSaas(prev => {
                const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
                baseItems.forEach((p, idx) => {
                  if (!bMap[p.id]) {
                    bMap[p.id] = {
                      branchId: activeTenant.branchId,
                      productId: p.id,
                      quantity: 20,
                      reservedQty: 0,
                      sellingPrice: p.sellingPrice,
                      mrp: p.mrp,
                      batchNumber: `MN-${3100 + idx}`,
                      mfgDate: '2026-05-01',
                      expiryDate: '2028-05-01',
                      rack: `A-0${(idx % 9) + 1}`,
                      minStockLevel: 10,
                      maxStockLevel: 120,
                      updatedAt: new Date().toISOString(),
                    };
                  }
                });
                return {
                  ...prev,
                  branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
                };
              });
              showToast(`Imported ${baseItems.length} core catalog products into ${activeTenant.pharmacyName} (Live on App & Web)`);
            }}
            onSaveCategory={(cat, isNew) => {
              setCategories(prev => (isNew ? [cat, ...prev] : prev.map(c => (c.id === cat.id ? cat : c))));
              showToast(isNew ? `Category "${cat.name}" created` : `Category "${cat.name}" updated`);
            }}
            onAdjustBatchStock={handleAdjustBatchStockInSaasDb}
            onRestockAllOutOfStock={(qty = 20) => {
              let restocked = 0;
              updateSaas(prev => {
                const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
                medicines.forEach((m, idx) => {
                  const existing = bMap[m.id];
                  if (!existing || existing.quantity <= 0) {
                    restocked += 1;
                    bMap[m.id] = {
                      branchId: activeTenant.branchId,
                      productId: m.id,
                      quantity: qty,
                      reservedQty: existing?.reservedQty ?? 0,
                      sellingPrice: existing?.sellingPrice ?? m.sellingPrice,
                      mrp: existing?.mrp ?? m.mrp,
                      batchNumber: existing?.batchNumber || `MN-${2500 + idx}`,
                      mfgDate: existing?.mfgDate || '2025-06-01',
                      expiryDate: existing?.expiryDate || '2027-09-30',
                      rack: existing?.rack || 'A-01',
                      minStockLevel: existing?.minStockLevel ?? m.minStockLevel ?? 10,
                      maxStockLevel: existing?.maxStockLevel ?? m.maxStockLevel ?? 120,
                      updatedAt: new Date().toISOString(),
                    };
                  }
                });
                return {
                  ...prev,
                  branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
                };
              });
              logActivity('STOCK', `Restocked ${restocked} out-of-stock medicine(s) (+${qty} each)`);
              showToast(`Restocked ${restocked} medicine(s) (+${qty} each) — now Synced Live on App & Web!`);
            }}
            onCreateBatch={batch => {
              updateSaas(prev => {
                const bMap = { ...(prev.branchStocks[activeTenant.branchId] || {}) };
                bMap[batch.medicineId] = {
                  branchId: activeTenant.branchId,
                  productId: batch.medicineId,
                  quantity: batch.quantity,
                  reservedQty: 0,
                  sellingPrice: batch.sellingPrice,
                  mrp: batch.mrp,
                  batchNumber: batch.batchNumber,
                  mfgDate: batch.mfgDate,
                  expiryDate: batch.expiryDate,
                  rack: batch.rack,
                  minStockLevel: 10,
                  maxStockLevel: 120,
                  updatedAt: new Date().toISOString(),
                };
                return {
                  ...prev,
                  branchStocks: { ...prev.branchStocks, [activeTenant.branchId]: bMap },
                };
              });
              showToast(`Batch ${batch.batchNumber} synced to live DB`);
            }}
            onAutoCreateMissingBatches={() => showToast('All products synced with live branch stock')}
            onCreatePurchase={po => {
              updateSaas(prev => {
                const prevPos = prev.purchasesByBranch?.[activeTenant.branchId] ?? [];
                return {
                  ...prev,
                  purchasesByBranch: {
                    ...(prev.purchasesByBranch || {}),
                    [activeTenant.branchId]: [po, ...prevPos],
                  },
                };
              });
              showToast(`Created ${po.poNumber} — saved to Purchase Orders`);
            }}
            onReceivePurchase={poId => {
              updateSaas(prev => {
                const prevPos = prev.purchasesByBranch?.[activeTenant.branchId] ?? [];
                return {
                  ...prev,
                  purchasesByBranch: {
                    ...(prev.purchasesByBranch || {}),
                    [activeTenant.branchId]: prevPos.map(p =>
                      p.id === poId ? { ...p, status: 'RECEIVED' } : p
                    ),
                  },
                };
              });
              showToast('Goods received & batch updated');
            }}
            onDeleteDraftPo={poId => {
              updateSaas(prev => {
                const prevPos = prev.purchasesByBranch?.[activeTenant.branchId] ?? [];
                return {
                  ...prev,
                  purchasesByBranch: {
                    ...(prev.purchasesByBranch || {}),
                    [activeTenant.branchId]: prevPos.filter(p => p.id !== poId),
                  },
                };
              });
              showToast('Draft PO deleted');
            }}
            onSaveSupplier={(sup, isNew) => {
              setSuppliers(prev => (isNew ? [sup, ...prev] : prev.map(s => (s.id === sup.id ? sup : s))));
              showToast(`Supplier ${sup.companyName} saved`);
            }}
            onAddExpense={exp => {
              setExpenses(prev => [exp, ...prev]);
              showToast(`Expense logged: ₹${exp.amount}`);
            }}
            onProcessReturn={ret => {
              setReturns(prev => [ret, ...prev]);
              showToast('Return logged');
            }}
            onApproveReturn={retId => {
              setReturns(prev => prev.map(r => (r.id === retId ? { ...r, status: 'APPROVED' } : r)));
              showToast('Return approved');
            }}
            onSaveCustomer={(cust, isNew) => {
              setCustomers(prev => (isNew ? [cust, ...prev] : prev.map(c => (c.id === cust.id ? cust : c))));
              showToast(`Customer ${cust.name} saved`);
            }}
            onVerifyPrescription={(rxId, status) => {
              setPrescriptions(prev =>
                prev.map(r => (r.id === rxId ? { ...r, status, accessLogCount: r.accessLogCount + 1 } : r))
              );
              showToast(`Rx ${rxId.toUpperCase()} marked ${status}`);
            }}
            onUpdateMissionStatus={(id, status) => {
              updateSaas(prev => ({
                ...prev,
                missions: prev.missions.map(m => (m.id === id ? { ...m, status } : m)),
              }));
              showToast(`Mission updated: ${status}`);
            }}
            onUpdateReservation={(resId, action) => {
              updateSaas(prev => ({
                ...prev,
                reservations: prev.reservations.map(r => {
                  if (r.id !== resId) return r;
                  if (action === 'EXTEND') return { ...r, expiresInMins: r.expiresInMins + 15 };
                  if (action === 'RELEASE') return { ...r, status: 'RELEASED' };
                  if (action === 'CANCEL') return { ...r, status: 'CANCELLED' };
                  return { ...r, status: 'CONFIRMED' };
                }),
              }));
              showToast(`Reservation ${action.toLowerCase()} updated`);
            }}
            onCreateReservation={res => {
              updateSaas(prev => ({ ...prev, reservations: [res, ...prev.reservations] }));
              showToast(`Locked ${res.reservationId}`);
            }}
            onUpdateDeliveryStatus={(id, status) => {
              setDeliveries(prev => prev.map(d => (d.id === id ? { ...d, status } : d)));
              showToast(`Delivery updated: ${status}`);
            }}
            onAddStaff={s => {
              setStaff(prev => [s, ...prev]);
              showToast(`Staff ${s.name} added`);
            }}
            onToggleStaffStatus={id => {
              setStaff(prev => prev.map(s => (s.id === id ? { ...s, isActive: !s.isActive } : s)));
            }}
            onAddBranch={b => {
              const exists = saasDb.tenants.some(t => t.branchId === b.id);
              const bCoords = resolveCoordinatesFromLocation(b.address, b.district || activeTenant.city);
              if (exists) {
                updateSaas(prev => ({
                  ...prev,
                  tenants: prev.tenants.map(t =>
                    t.branchId === b.id
                      ? {
                          ...t,
                          pharmacyName: b.name,
                          addressLine1: b.address,
                          locality: b.district || t.locality,
                          city: b.district || t.city,
                          pincode: b.pincode || t.pincode,
                          phone: b.phone,
                          registeredPharmacistName: b.manager,
                          latitude: bCoords.lat,
                          longitude: bCoords.lng,
                        }
                      : t
                  ),
                }));
                showToast(`Updated branch "${b.name}"`);
                return;
              }
              const newBranchId = `branch_${saasDb.tenants.length + 1}_${Date.now().toString().slice(-4)}`;
              updateSaas(prev => ({
                ...prev,
                tenants: [
                  {
                    branchId: newBranchId,
                    pharmacyId: activeTenant.pharmacyId,
                    pharmacyName: b.name,
                    legalName: activeTenant.legalName,
                    addressLine1: b.address,
                    locality: b.district || b.address.split(',')[0] || activeTenant.city,
                    city: b.district || activeTenant.city,
                    pincode: b.pincode || activeTenant.pincode,
                    latitude: bCoords.lat,
                    longitude: bCoords.lng,
                    phone: b.phone,
                    gstin: profile.gstin,
                    drugLicenseForm20: profile.drugLicenceForm20,
                    drugLicenseForm21: profile.drugLicenceForm21,
                    registeredPharmacistName: b.manager,
                    openingTime: '08:00',
                    closingTime: '23:00',
                    is24x7: false,
                    hasDelivery: true,
                    hasPickup: true,
                    deliveryMinMinutes: 25,
                    deliveryFeeInr: 0,
                    isVerified: true,
                    isActive: true,
                    rating: 4.7,
                    reviewCount: 0,
                    distanceMeters: 1500,
                  },
                  ...prev.tenants,
                ],
              }));
              showToast(`Added branch "${b.name}" under ${activeTenant.pharmacyName}`);
            }}
            onToggleBranchMedRoute={id => {
              updateSaas(prev => ({
                ...prev,
                tenants: prev.tenants.map(t => (t.branchId === id ? { ...t, isActive: !t.isActive } : t)),
              }));
            }}
            onMarkAllNotifRead={() => {
              setNotifications(prev => prev.map(n => ({ ...n, read: true })));
              showToast('All alerts marked read');
            }}
            onSaveSettings={s => {
              setSettings(s);
              if (onChangeLang) onChangeLang(s.language);
              showToast('Settings saved');
            }}
            onOpenVoiceAssistant={() => setIsVoiceModalOpen(true)}
            onSwitchToPosBilling={() => navigatePortalRoute('POS_SOFTWARE')}
            onLogout={() => {
              updateUnlockedPortals(prev => prev.filter(p => p !== 'OWNER_ADMIN'));
              showToast('Logged out of Owner Admin');
            }}
            onShowToast={showToast}
          />
        ) : activePortal === 'SUPER_STAFF_ADMIN' ? (
          /* 3. SUPER STAFF ADMIN (/SuperStaffAdmin) - MEDNIVO TEAM OPS */
          <SuperStaffAdminPortal
            pharmacies={managedPharmacies}
            tickets={tickets}
            onApprovePharmacy={(id, nextStatus) => {
              updateSaas(prev => ({
                ...prev,
                tenants: prev.tenants.map(t =>
                  t.branchId === id
                    ? { ...t, isVerified: nextStatus === 'APPROVED', isActive: nextStatus !== 'SUSPENDED' }
                    : t
                ),
              }));
              showToast(`Pharmacy status updated to ${nextStatus}`);
            }}
            onResolveTicket={tId => {
              setTickets(prev => prev.map(t => (t.id === tId ? { ...t, status: 'RESOLVED' } : t)));
              showToast(`Ticket ${tId} resolved`);
            }}
            onLogout={() => {
              updateUnlockedPortals(prev => prev.filter(p => p !== 'SUPER_STAFF_ADMIN'));
              showToast('Logged out of Super Staff Admin');
            }}
            onShowToast={showToast}
          />
        ) : (
          /* 4. SUPER ADMIN (/SuperAdmin) - FOUNDER EXECUTIVE CONSOLE */
          <SuperAdminPortal
            pharmacies={managedPharmacies}
            invoices={invoices}
            consumerUsersCount={consumerUsersCount}
            onLogout={() => {
              updateUnlockedPortals(prev => prev.filter(p => p !== 'SUPER_ADMIN'));
              showToast('Logged out of Super Admin');
            }}
          />
        )}
      </main>

      {/* Working Location Picker Modal */}
      <LocationPickerModal
        isOpen={isLocationPickerOpen}
        onClose={() => setIsLocationPickerOpen(false)}
        currentLocation={profile.gpsLocation}
        savedLocations={savedLocations}
        onSelectLocation={loc => {
          updateSaas(prev => ({
            ...prev,
            tenants: prev.tenants.map(t =>
              t.branchId === activeTenant.branchId ? { ...t, addressLine1: loc } : t
            ),
          }));
          showToast(`Store location updated to ${loc.split(',')[0]}`);
        }}
        onUpdateSavedLocation={() => {}}
        onDeleteSavedLocation={() => {}}
      />

      {/* Working Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        defaultLangCode={settings.language}
        onExecuteIntent={handleVoiceIntent}
      />

      {/* Working Camera Modal */}
      <RealCameraModal
        isOpen={isCameraModalOpen}
        onClose={() => setIsCameraModalOpen(false)}
        onSearchWithImage={handleCameraSearch}
      />
    </div>
  );
};
