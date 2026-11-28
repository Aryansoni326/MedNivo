# MedNivo Architecture

## 1. Monorepo Layout

```text
MedNivo/
├── apps/
│   ├── mobile-web/                  # Vite + React + TypeScript frontend
│   │   └── src/
│   │       ├── App.tsx              # Root router & state orchestration (Desktop vs Mobile Frame)
│   │       ├── surfaces/
│   │       │   ├── website/         # Landing page & desktop auth (DesktopLandingPage, DesktopAuthPage)
│   │       │   ├── patient-desktop/ # Desktop workspace shell (DesktopAppLayout)
│   │       │   ├── patient-mobile/  # Mobile-only screens & mobile chrome (nav, sidebar, modals)
│   │       │   └── pharmacy-partner/# Pharmacy Partner Desk (PartnerPharmacyDashboard)
│   │       ├── shared/
│   │       │   └── screens/         # Feature screens shared by Mobile Web & Patient Desktop
│   │       ├── components/          # Shared domain UI components (adherence, demand, orders, etc.)
│   │       ├── services/            # Frontend helpers (autoTranslate, telemetry)
│   │       └── data/                # Curated wellness catalog & nearby pharmacy card data
│   └── api/
│       └── src/                     # Domain services & Node 24 test suites (*.spec.mjs)
├── packages/
│   ├── types/                       # Shared TypeScript interfaces, medicine & pharmacy seed data
│   ├── i18n/                        # English, Hindi, and Gujarati translation dictionaries
│   └── ui/                          # Shared UI primitives
├── docker-compose.yml               # Single-command Docker execution
└── docs/
    ├── ARCHITECTURE.md
    └── DEVELOPMENT.md
```

---

## 2. Product Surfaces

1. **Website (`apps/mobile-web/src/surfaces/website/`)**
   - `DesktopLandingPage.tsx`: Audience-aware landing page (**For Patients** and **For Pharmacies**), live broadcast demo, workflows, wellness categories, health concerns wheel, connected stores marquee, FAQs, and dark-purple footer.
   - `DesktopAuthPage.tsx`: Desktop authentication flow.
2. **Patient Desktop Workspace (`apps/mobile-web/src/surfaces/patient-desktop/`)**
   - `DesktopAppLayout.tsx`: Light-theme desktop workspace with MedNivo logo, `"You are at"` live GPS location selector, animated search bar, user profile management, and multi-tab navigation rendering shared feature screens.
3. **Patient Mobile Experience (`apps/mobile-web/src/surfaces/patient-mobile/`)**
   - `screens/`: Mobile onboarding (`SplashScreen`, `WelcomeScreen`, `LanguageScreen`, `PermissionsScreen`, `AuthLandingScreen`, `LoginScreen`, `OtpScreen`, `ConsentScreen`, `LocationScreen`, `AddressScreen`, `ProfileScreen`) and mobile shopping (`MobileHomeFeed`, `CategoriesAndProductsView`, `PharmaciesDirectoryAndStore`, `WishlistAndCartViews`).
   - `components/`: `MobileTopNavbar`, `MobileSidebar`, `MobileBottomNav`, `RealCameraModal`, `IndianLanguageModal`, `LocationPickerModal`, `ProductRecommendationCard`.
4. **Pharmacy Partner Software (`apps/mobile-web/src/surfaces/pharmacy-partner/`)**
   - `PartnerPharmacyDashboard.tsx`: Partner Desk for incoming enquiries, 1-tap stock confirmation & pricing, inventory/batch/expiry control, and QR redemption.
5. **Shared Feature Screens (`apps/mobile-web/src/shared/screens/`)**
   - Reused by both Mobile Web (`App.tsx`) and Patient Desktop (`DesktopAppLayout.tsx`): `SearchPage`, `PharmacyDiscoveryPage`, `ReservationFlowPage`, `CheckoutFlowScreen`, `MedicineScannerScreen`, `PrescriptionFlowScreen`, `MyMedicinesDashboardScreen`, `UnavailableMedicineScreen`, `OrderHistoryScreen`, `NotificationCenterScreen`, `PrivacyCenterScreen`, `ProfileDashboardScreen`, `HelpCenterScreen`.

---

## 3. Backend Domain Services (`apps/api/src`)

- **Search & Discovery**: `search-engine.ts`, `pharmacy.service.ts`, `teromed-adapter.ts`, `demand-aggregation.service.ts`
- **Vision & Prescriptions**: `gemini-vision-provider.ts`, `vision-provider.interface.ts`, `scanner.service.ts`, `prescription.service.ts`, `eval-harness.ts`
- **Reservations, Orders & Adherence**: `reservation.service.ts`, `order-payment.service.ts`, `adherence-family.service.ts`
- **Auth, Security, Consent & Support**: `otp.service.ts`, `sms-provider.ts`, `crypto-utils.ts`, `consent.service.ts`, `support.service.ts`

---

## 4. Data Flow

1. **Seeded & In-Memory Store**: `@mednivo/types` provides the medicine catalogue, seeded pharmacies, and branches.
2. **Service Layer**: `apps/api/src/*` exposes deterministic TypeScript service singletons (e.g., `pharmacyService`, `orderPaymentService`, `supportService`, `adherenceFamilyService`) enforcing clinical safety rules (5-tier stock freshness, zero silent substitution, HMAC-SHA256 QR verification, DPDP Act 2023 consent).
3. **Frontend Consumption**: `apps/mobile-web` imports these services directly via Vite, keeping UI state reactive in-browser and persisted via `localStorage` where applicable.
