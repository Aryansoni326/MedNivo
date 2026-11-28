# MedNivo — Medicine Near You

> **Product Built by TechTeros**

**MedNivo** is a hyperlocal medicine discovery, prescription fulfillment, and pharmacy-partner platform. Patients can search medicines or upload prescriptions, receive real-time shelf confirmations from verified nearby pharmacies within 3 km, lock stock for 60 minutes with a single-use **Smart Reserve QR**, or choose **45-minute express delivery**—while independent medical stores receive local orders with **zero catalog upload** and **0% counter pickup commission**.

---

## Product Surfaces

| Surface | Description | Location |
|---|---|---|
| **Patient Website & Auth** | Marketing landing page (Patient & Pharmacy modes) and desktop login | `apps/mobile-web/src/surfaces/website/` |
| **Patient Desktop Workspace** | Full-screen patient hub (search, live location, scanner, Rx flow, cart, profile) | `apps/mobile-web/src/surfaces/patient-desktop/` |
| **Patient Mobile Experience** | Mobile-first onboarding, auth, home feed, categories, directory, and cart | `apps/mobile-web/src/surfaces/patient-mobile/` |
| **Pharmacy Partner Software** | Partner Pharmacy Desk for live enquiries, quotes, stock/expiry & QR verification | `apps/mobile-web/src/surfaces/pharmacy-partner/` |
| **Shared Patient Features** | Feature screens shared across Mobile Web and Patient Desktop | `apps/mobile-web/src/shared/screens/` |
| **Backend Domain Services** | Search, pharmacy, reservation, order, vision/OCR, OTP, consent & support logic | `apps/api/src/` |
| **Shared Packages** | Monorepo types/catalogues, i18n (`en`/`hi`/`gu`), and UI primitives | `packages/types/`, `packages/i18n/`, `packages/ui/` |

---

## Technology Stack

- **Monorepo**: `pnpm` workspaces (`apps/*`, `packages/*`) + TypeScript
- **Frontend**: React 18, Vite 5, Tailwind CSS, Lucide Icons
- **Backend / Domain Layer**: TypeScript service modules (`apps/api/src`) with Node 24 native TypeScript test runner (`--experimental-strip-types`)
- **Containerization**: Docker + Docker Compose (`node:24-alpine`)

---

## How Frontend & Backend Communicate

`apps/api` is a pure TypeScript domain-service library (seeded in-memory data via `@mednivo/types` + browser `localStorage` state) with no separate HTTP server or external database. `apps/mobile-web` imports and bundles these services directly via Vite—meaning zero network hops or database setup are required to run the full application.

---

## Quick Start with Docker Compose

Run the complete application with a single command:

```bash
docker compose up
```

- **Frontend URL**: [http://localhost:3000](http://localhost:3000)
- **Stop containers**: `docker compose down`
- **Run backend domain tests in Docker**:
  ```bash
  docker compose --profile test run --rm api-tests
  ```

### Local Development (Without Docker)

```bash
pnpm install
pnpm dev      # Starts @mednivo/mobile-web on http://localhost:3000
pnpm build    # Builds production bundle
pnpm test     # Runs 94 backend domain tests in @mednivo/api
```
