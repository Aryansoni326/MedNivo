# MedNivo - Medicine Near You

> **Product Built by TechTeros**

**MedNivo** is a hyperlocal medicine discovery, prescription fulfillment, and pharmacy-partner SaaS platform. Patients can search medicines or upload prescriptions, receive real-time shelf confirmations from verified nearby pharmacies within 3 km, lock stock for 60 minutes with a single-use **Smart Reserve QR**, or choose **45-minute express delivery** - while independent medical stores receive local orders with **zero catalog upload** and **0% counter pickup commission**.

---

## Quick Start for Hackathon Judges (1 Command)

Clone the repository and run a single command:

```bash
docker compose up
```

Once started, every MedNivo surface and admin panel is live immediately and synced through a shared real-time SaaS store:

### Product Surface Links

| Surface | Live URL | Description |
|---|---|---|
| **Mobile App (Patient)** | [http://localhost:3000/](http://localhost:3000/) | Mobile-first onboarding, voice/camera/Rx search, nearby live stock, Smart Reserve QR & cart |
| **Website (Patient & Partner)** | [http://localhost:3001/](http://localhost:3001/) | Marketing landing page (Patient & Pharmacy modes) + full Desktop Patient Workspace |
| **Pharmacy Software (POS)** | [http://localhost:3002/](http://localhost:3002/) | Live Pharmacy Counter POS billing, HITL enquiry approvals, draft bills & GST invoices |

### Admin Panel Links & Credentials

> Shared default password for all admin portals: **`MedNivo@123`** (a one-click **Auto-Fill Credentials** button is also available on each login screen).

| Admin Panel | Live URL | Username | Purpose |
|---|---|---|---|
| **Owner Admin** | [http://localhost:3002/OwnerAdmin](http://localhost:3002/OwnerAdmin) | `MedNivo Owner Admin` *(or `branch_01` .. `branch_08`)* | Pharmacy inventory, batch/expiry FEFO, purchases, MedRoute orders, staff, branches & GST returns (also supports registering a new pharmacy tenant) |
| **Super Staff Admin** | [http://localhost:3002/SuperStaffAdmin](http://localhost:3002/SuperStaffAdmin) | `MedNivo SuperStaff Admin` | Pharmacy license approvals, encrypted profile ops & omni-channel support desk |
| **Super Admin** | [http://localhost:3002/SuperAdmin](http://localhost:3002/SuperAdmin) | `MedNivo Super Admin` | Founder executive console: open/closed pharmacies, consumer adoption, zero-PII telemetry & live revenue charts |

### Suggested 3-Minute Judge Demo Flow

1. **Patient Mobile App (`:3000`) or Website (`:3001`)**: Complete quick language/location onboarding (or click **Get Your Medicine**), search for `Dolo 650` / `Augmentin 625 Duo`, or send a **Request** to nearby pharmacies.
2. **Pharmacy Software (`:3002`)**: View incoming patient orders/requests in real time, confirm stock, and generate a GST counter invoice.
3. **Owner Admin (`:3002/OwnerAdmin`)**: Log in with `MedNivo Owner Admin` / `MedNivo@123` (or register a brand-new store), add/adjust stock, and see it reflect immediately across `:3000` and `:3001`.
4. **Super Staff & Super Admin (`:3002/SuperStaffAdmin`, `:3002/SuperAdmin`)**: Inspect pharmacy verification approvals, encrypted tenant telemetry, and live platform revenue analytics.

### Android APK & Domain Test Suite

- **Direct Android APK Download (from GitHub)**: [`MedNivo.apk` (Click to Download)](https://github.com/Aryansoni326/MedNivo/raw/main/MedNivo.apk)
- **Android APK Download (when Docker is running)**:
  - Download Page: [http://localhost:3001/download-app](http://localhost:3001/download-app)
  - Direct APK File: [http://localhost:3001/MedNivo.apk](http://localhost:3001/MedNivo.apk)
- **Run backend domain tests in Docker**:
  ```bash
  docker compose --profile test run --rm api-tests
  ```
- **Stop containers**:
  ```bash
  docker compose down
  ```

---

## Product Architecture

| Module | Description | Location |
|---|---|---|
| **Patient Website & Auth** | Marketing landing page (Patient & Pharmacy modes) and desktop login | [apps/mobile-web/src/surfaces/website/](apps/mobile-web/src/surfaces/website/) |
| **Patient Desktop Workspace** | Full-screen patient hub (search, live location, scanner, Rx flow, cart, profile) | [apps/mobile-web/src/surfaces/patient-desktop/](apps/mobile-web/src/surfaces/patient-desktop/) |
| **Patient Mobile Experience** | Mobile-first onboarding, auth, home feed, categories, directory, and cart | [apps/mobile-web/src/surfaces/patient-mobile/](apps/mobile-web/src/surfaces/patient-mobile/) |
| **Pharmacy Software & Admins** | Counter POS billing, Owner Admin, Super Staff Admin & Super Admin consoles | [apps/mobile-web/src/surfaces/pharmacy-partner/](apps/mobile-web/src/surfaces/pharmacy-partner/) |
| **Shared Patient Features** | Feature screens shared across Mobile Web and Patient Desktop | [apps/mobile-web/src/shared/screens/](apps/mobile-web/src/shared/screens/) |
| **Backend Domain Services** | Search, pharmacy, reservation, order, vision/OCR, OTP, consent & support logic | [apps/api/src/](apps/api/src/) |
| **Shared Packages** | Monorepo types/catalogues, i18n (`en`/`hi`/`gu`), and UI primitives | [packages/types/](packages/types/), [packages/i18n/](packages/i18n/), [packages/ui/](packages/ui/) |

---

## Technology Stack

- **Monorepo**: `pnpm` workspaces (`apps/*`, `packages/*`) + TypeScript
- **Frontend**: React 18, Vite 5, Tailwind CSS, Lucide Icons
- **Backend / Domain Layer**: TypeScript service modules (`apps/api/src`) with Node 24 native TypeScript test runner (`--experimental-strip-types`)
- **Cross-Surface Real-Time Sync**: Shared SaaS store (`mednivoSaasDb.ts`) synced across all ports via Vite middleware (`/__mednivo_saas_db`) + `BroadcastChannel` + `localStorage`
- **Containerization**: Docker + Docker Compose (`node:24-alpine`)

---

## Local Development (Without Docker)

```bash
pnpm install
pnpm dev      # Starts @mednivo/mobile-web on http://localhost:3000
pnpm build    # Builds production bundle
pnpm test     # Runs all backend domain tests in @mednivo/api
```
