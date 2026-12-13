# MedNivo — 5-Minute Live Hackathon Judge Script

**Live URLs (or local equivalents):**
- **Patient Discover:** `https://mednivo-discover.onrender.com`
- **PharmaOS Dashboard:** `https://mednivo-pharmaos.onrender.com`
- **Backend API Health:** `https://mednivo-api.onrender.com/health`

**Demo Credentials (Seeded):**
- **Patient:** `patient@mednivo.com` / `MedNivo@123`
- **Pharmacy Owner (Apollo - branch_01):** `owner.apollo@mednivo.com` / `MedNivo@123`
- **Super Admin (for Reset Demo):** `superadmin@mednivo.com` / `MedNivo@123`

> **Before starting:** Warm up `https://mednivo-api.onrender.com/health` and click **Reset Demo** (or call `POST /admin/reset-demo`) so `req_seed_001` is at clean **Plan v1** and `RACE-1-UNIT` has `qty = 1, reservedQty = 0`.

---

## Minute 0:00–1:00 — Problem & Dual-Sided Architecture
- Show **Discover** (patient) and **PharmaOS** (pharmacy) side-by-side.
- Emphasize that both run against **one shared Supabase PostgreSQL source of truth** via Prisma (`SELECT ... FOR UPDATE`), not separate mock stores.

## Minute 1:00–2:15 — (a) Atomic Concurrency Test (Scenario D)
Run the one-command live concurrency proof against the live API:
```powershell
pnpm --filter @mednivo/api exec tsx ../../scripts/concurrency-demo.ts
```
*(Set `$env:MEDNIVO_API_URL="https://mednivo-api.onrender.com"` to run against production Render!)*
- **What judges see:** 3 simultaneous `POST /reservations` requests hit `branch_05` (`med_001`, only **1 unit** in `RACE-1-UNIT`).
- **Expected result:** **Exactly 1 returns `201 Created`** (with HMAC-SHA256 QR), **2 return `409 Conflict`**, and `reserved_qty` never exceeds `qty` (`CHECK` constraint + row lock).

## Minute 2:15–3:30 — (b) 7-Agent Orchestrator & Live Trace
1. On **Discover** (logged in as `patient@mednivo.com`), expand **7-Agent Execution Trace** in the **Live Prescription Fulfilment (`req_seed_001`)** card and click **Run 7-Agent Trace**.
2. **What judges see:** All 7 agents stream live over SSE (`PrescriptionAgent` → `MedicineMatchingAgent` → `ComplianceSafetyAgent` → `AvailabilityAgent` → `FulfilmentOptimizationAgent` → `PharmacyCoordinationAgent` → `FollowThroughAgent`) with exact `durationMs`, `COMPLETED` badges, structured outputs, and **Download trace JSON**.

## Minute 3:30–4:45 — (c) Pharmacist Rejection → Automatic Replan → Live Patient SSE Update (Scenario B)
1. Keep **Discover** visible on one half of the screen and **PharmaOS** (`superadmin@mednivo.com`) on the other half.
2. In **PharmaOS**, under **Live Replan Engine (`req_seed_001`)**, click **Reject Item** on an assigned medicine (e.g. `Augmentin 625 Duo`).
3. **What judges see (zero page refresh!):**
   - Backend runs one atomic transaction: marks `REJECTED`, releases reserved stock, re-runs deterministic `optimizeFulfilment`, creates **Plan v2**, reserves stock at the alternate pharmacy, logs `FollowThroughAgent`, and pushes `plan_replanned` over SSE.
   - **Discover** updates immediately and displays the amber **"What Changed & Why (Auto-Replanned Live)"** banner explaining which pharmacy rejected it, which pharmacy took over, and the new total `₹`.
4. Click **Reset Demo** in PharmaOS to reset back to Plan v1 in one click for the next judge.

## Minute 4:45–5:00 — Summary & Business Model
- Point out **PharmaOS AI Assistant** (grounded strictly in tenant DB queries) and **4-tier Pharmacy SaaS pricing** (`₹499`, `₹1,099`, `₹1,999`, Custom).
