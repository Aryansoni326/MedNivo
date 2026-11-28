# MedNivo Development Guide

## Where Code Lives

- **Website & Desktop Login**: `apps/mobile-web/src/surfaces/website/`
- **Patient Desktop Workspace**: `apps/mobile-web/src/surfaces/patient-desktop/`
- **Patient Mobile App**: `apps/mobile-web/src/surfaces/patient-mobile/`
- **Pharmacy Partner Desk**: `apps/mobile-web/src/surfaces/pharmacy-partner/`
- **Shared Feature Screens** (used by both Mobile & Desktop): `apps/mobile-web/src/shared/screens/`
- **Shared UI Components**: `apps/mobile-web/src/components/`
- **Backend Domain Services & Tests**: `apps/api/src/`
- **Shared Types & Seed Data**: `packages/types/src/`
- **Translations (`en`, `hi`, `gu`)**: `packages/i18n/src/`

---

## Common Development Tasks

### Adding a New Mobile Screen
1. Create your component in `apps/mobile-web/src/surfaces/patient-mobile/screens/MyNewScreen.tsx`.
2. Add the view key to `AppView` and wire it in `apps/mobile-web/src/App.tsx`.

### Adding a New Website Section or Page
1. Edit `apps/mobile-web/src/surfaces/website/DesktopLandingPage.tsx` (or add a new file in `surfaces/website/`).
2. Wire any new route/state in `apps/mobile-web/src/App.tsx`.

### Adding a New Pharmacy Partner Feature
1. Update or add modules in `apps/mobile-web/src/surfaces/pharmacy-partner/PartnerPharmacyDashboard.tsx`.
2. Reuse domain services from `apps/api/src/` and shared types from `@mednivo/types`.

### Adding a Shared Patient Feature (Mobile + Desktop)
1. Create the screen in `apps/mobile-web/src/shared/screens/`.
2. Import and render it in both `apps/mobile-web/src/App.tsx` and `apps/mobile-web/src/surfaces/patient-desktop/DesktopAppLayout.tsx`.

### Adding a Backend Service
1. Create `apps/api/src/<feature>.service.ts` and matching tests in `apps/api/src/<feature>.spec.mjs`.
2. Import shared types from `@mednivo/types`.
3. Run `pnpm --filter @mednivo/api test` to verify.

### Using Shared Types
Import directly from `@mednivo/types`:
```ts
import { Medicine, PharmacyBranch, SupportedLanguage } from '@mednivo/types';
```

---

## Verification Commands

```bash
# Build frontend (verifies all TypeScript & Vite imports)
pnpm --filter @mednivo/mobile-web build

# Run all 94 backend domain tests
pnpm --filter @mednivo/api test

# Run via Docker Compose
docker compose up
docker compose --profile test run --rm api-tests
```

---

## Git Workflow

1. Create a feature branch from `main`: `git checkout -b feat/<short-description>`.
2. Keep surface-specific changes inside their respective `surfaces/*` folder.
3. Run `pnpm --filter @mednivo/mobile-web build` and `pnpm --filter @mednivo/api test` before opening a Pull Request.
