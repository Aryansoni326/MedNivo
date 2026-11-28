# MedNivo — Permanent Architectural, Product & Design Rules

> **Product Scope:** MedNivo Consumer Application (Product 1 of 4: Discover, Reserve & Fulfill).  
> **Exclusion Notice:** This repository is strictly for the consumer app. It is NOT TeroMed (Pharmacy POS/ERP), DisMed (Distributor OS), or TeroDeal (B2B Procurement). Never build pharmacy POS billing, inventory administration consoles, distributor catalogs, or manufacturer screens here.

---

## 1. Product Rules

### 1.1 Consumer-First, Mobile-First, Trust-Focused
- **Context & Empathy:** MedNivo is designed for patients and caregivers navigating high-stress, time-critical healthcare needs across Indian cities, towns, and rural hubs. Simplicity, emotional reassurance, clarity, and zero ambiguity take precedence over feature bloat.
- **Primary Ergonomics:** Every user flow is designed mobile-first with one-handed thumb-zone reachability for all primary call-to-actions.

### 1.2 Multilingual from Day One (Gujarati, Hindi, English)
- **Strict i18n Mandate:** Zero hard-coded user-facing strings anywhere in the codebase (JSX, TSX, templates, toasts, error messages, or accessibility labels).
- **Languages:** English (`en`), Hindi (`hi`), and Gujarati (`gu`) are first-class launch citizens.
- **Typography & Script Integrity:** Ensure proper font metrics, line-height compensation (1.5x minimum), and baseline alignment for Gujarati and Devanagari scripts to prevent clipping of diacritics (*matras* and conjuncts).
- **Dynamic Localization:** Number formatting (e.g., `₹ 1,450.00`), metric distances (`1.2 કિમી` / `1.2 किमी` / `1.2 km`), and relative timestamps must use locale-aware formatters.

### 1.3 Truth in Availability: No Stale Stock as Live
Medicine stock availability must never deceive the user. Every stock display must be explicitly labeled with one of the five canonical availability statuses:

| Status Tier | UI Indicator | Meaning & Criteria | User Promise |
| :--- | :--- | :--- | :--- |
| **Live Synced** | `🟢 Emerald Green` | Inventory synced from connected pharmacy POS within < 30 minutes. | Highest confidence. Displays "Synced Xm ago". |
| **Recently Confirmed** | `🔵 Cyan / Slate` | Pharmacist confirmed availability within the last 2 hours. | High confidence. Displays "Confirmed at [Time]". |
| **Confirmation Required** | `🟡 Warm Amber` | Stock data is older (> 2 hours) or unverified. | User is explicitly warned to request confirmation before traveling. |
| **Out of Stock** | `🔴 Muted Red` | Pharmacy reported 0 quantity or reservation declined. | Clear alternative options or "Notify when in stock" CTA. |
| **Unknown** | `⚪ Neutral Slate` | Pharmacy exists in catalog but inventory link is offline/unsupported. | "Verification Required — Call or Request Check". |

*Rule:* Always display the explicit synchronization timestamp (e.g., "Updated 12 mins ago") adjacent to the availability badge.

### 1.4 Zero Silent Substitutions & Exact Formulations
- **Never Auto-Substitute:** Never replace a searched brand or prescribed formulation without explicit, transparent, and verified user awareness.
- **Mandatory Granular Metadata:** Every medicine card, search item, and detail view must clearly display:
  1. **Brand Name** (e.g., *Augmentin 625 Duo*)
  2. **Active Salt / Generic Composition** (e.g., *Amoxicillin (500mg) + Clavulanic Acid (125mg)*)
  3. **Exact Strength & Dosage Form** (e.g., *500mg / 125mg Tablet, Dispersible, Extended Release, Syrup*)
  4. **Pack Size & Packaging** (e.g., *Strip of 10 Tablets, 100ml Bottle*)
  5. **Manufacturer** (e.g., *GlaxoSmithKline Pharmaceuticals Ltd*)
- **Alternative Brands:** If the exact prescribed medicine is out of stock, matching salt alternatives may only be displayed under a distinct section titled `"Equivalent Salt Options — Consult Pharmacist/Doctor"`.

### 1.5 AI Assistance Only (Strict Human-in-the-Loop)
- **Advisory Role:** AI Packaging Scanner and Prescription OCR are strictly input-assistance utilities. They never diagnose, prescribe, or independently decide dispensing.
- **Mandatory User Verification:** Every extracted medicine name, strength, dosage schedule, and quantity must be presented on an editable review screen requiring explicit user verification and confirmation.
- **Strict Anti-Hallucination Policy:** **NEVER guess an unreadable, smudged, or ambiguous dosage or medicine name.** If confidence falls below 95%, mark the field as `"Needs Clarification / Unclear in Image"` and prompt the user to type it or seek pharmacist assistance.
- **Regulatory Disclaimers:** Display statutory digital health disclaimers prominently during AI workflows per Indian Drugs and Cosmetics Act and CDSCO recommendations.

### 1.6 Reservation Requests ≠ Confirmed Reservations
- **State Machine Integrity:** A user-initiated Smart Reserve is strictly a **"Reservation Request"** until the pharmacy explicitly accepts it.
- **State Progression:**
  $$\text{Draft} \longrightarrow \text{Request Sent} \longrightarrow \begin{cases} \text{Accepted (Hold Active, QR Generated)} \\ \text{Declined (Reason Provided)} \\ \text{Expired (Auto-timeout)} \end{cases} \longrightarrow \text{Dispensed at Counter}$$
- **Hold Window:** Confirmed reservations carry an explicit countdown timer (standard: 60 minutes) and an automated cancellation policy if unclaimed.
- **Counter Dispensing:** A reservation does not bypass statutory prescription verification at the retail counter.

### 1.7 Absolute Privacy & Data Minimization
- **No Patient PII to Business Users:** Pharmacies and distributors must NEVER see patient identities, contact details, home addresses, or personal medical histories.
- **Ephemeral Pseudonymous Tokens:** All reservations and counter pickups are mediated via one-time cryptographically secure Reservation Tokens and QR codes (e.g., `RES-4092-TK`).
- **Encrypted & Ephemeral Prescriptions:** Prescription images are encrypted at rest (AES-256) and in transit (TLS 1.3). Access is time-bound and strictly minimized.

---

## 2. Design Rules (Non-Negotiable)

### 2.1 Anti-Generic, Signature Aesthetic
- **Zero Generic Template Look:** Absolute ban on standard Bootstrap tables, default Tailwind/Material cards, raw unstyled ShadCN templates, or generic white-screen/blue-button UI.
- **Visual Identity:** MedNivo must feel custom-crafted, calming, clinical, deeply authoritative, and unmistakably distinct:
  - **Clinical Teal (`#0F4C5C`) & Healing Emerald (`#0A3A46`)**: Evoking medical precision, reliability, and peace of mind.
  - **Warm Terracotta Accent (`#E36414`)**: For high-priority actions, urgent stock alerts, and warm Indian context.
  - **Restorative Surfaces (`#F8FAFC`, `#FFFFFF`, `#F1F5F9`)**: Clean, breathable, high-contrast, paper-like tactile feel.
  - **Deep Twilight Dark Mode (`#090D16`, `#111827`)**: Native, contrast-certified OLED dark mode.

### 2.2 Design System Adherence (`/design-system`)
- **Strict Token Usage:** Only utilize tokens defined in `/design-system`. Never invent ad-hoc hex colors, arbitrary pixel paddings, or one-off font sizes.
- **Spatial Grid:** Strict 4px/8px modular scale (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`, `48px`, `64px`).
- **Elevation & Depth:** Soft atmospheric shadows and borders (`border-slate-200/80` or `border-slate-800`), avoiding heavy muddy drop shadows.

### 2.3 Compulsory Screen States & Micro-Interactions
Every screen and component must account for the five canonical UX states:
1. **Ideal State:** High-hierarchy content layout with clear primary action.
2. **Loading State:** Bespoke skeleton shimmer matching exact layout geometry (never full-screen blocking spinners).
3. **Empty State:** Thoughtful illustrated empty state, empathetic copy, and an immediate clear next step.
4. **Error State:** Humanized, non-technical explanation with an actionable recovery button ("Retry", "Change Location", "Offline Mode").
5. **Offline/Degraded State:** Persistent non-intrusive status bar indicating cache freshness with instant retry.

### 2.4 Tactility, Accessibility & Motion
- **Thumb-Friendly Mobile UX:** Primary actions anchored at bottom sheet or bottom nav bar; min 48×48px tap targets.
- **Purposeful Motion:** 150ms–300ms cubic-bezier transitions for sheet expansions, filter pills, and reservation confirmations. No gratuitous animations.
- **Haptic & Sound-Free:** Haptic micro-feedback on confirmation, barcode scan, and pull-to-refresh. No sound alerts.
- **Accessibility:** Strict WCAG 2.1 AA compliance (minimum 4.5:1 text contrast). Full support for OS-level dynamic font scaling without layout clipping.

### 2.5 True Desktop Web Architecture
- Web desktop must **NEVER** be a narrow mobile container stretched across a 27-inch monitor.
- Required desktop layout:
  - Dual/Triple-panel split view (Master list on left, detailed medicine/pharmacy profile in center, interactive spatial map / reservation drawer on right).
  - Keyboard shortcuts (`/` to search, `Esc` to close modal, `Ctrl+K` command palette).
  - Responsive ergonomics that maximize desktop productivity for caregivers and multi-item prescription fulfillments.

---

## 3. Engineering Rules

### 3.1 Strict TypeScript & Code Quality
- `strict: true`, `noImplicitAny: true`, `noUncheckedIndexedAccess: true`.
- Zero usage of `any`. When types are unknown at the boundary (e.g., API payloads, OCR output), use `unknown` with runtime validation (e.g., Zod schemas).
- No duplicated business logic. Reusable validators, math, formatters, and coordinate calculations must reside in centralized core utilities.

### 3.2 Feature-Based Architecture
Directory structure organized strictly by business domain:
```
src/
├── app/                  # Application routing, providers, layouts
├── assets/               # Brand vectors, illustrations, icons
├── design-system/        # Pure tokens, primitives, typography, theme
│   ├── tokens/           # Colors, spacing, radii, typography
│   └── components/       # Button, Card, Badge, Input, Sheet, Modal
├── features/             # Domain-driven features
│   ├── search/           # Medicine search, autocomplete, salt index
│   ├── scanner/          # AI packaging recognition & OCR review
│   ├── pharmacies/       # Discovery, spatial distance, stock indicators
│   ├── reservations/     # Smart Reserve state machine, QR codes
│   ├── prescriptions/    # Upload, multi-item fulfillment calculator
│   └── reminders/        # Patient refill schedules (offline-first)
├── shared/               # Cross-cutting concerns
│   ├── hooks/            # useDebounce, useGeolocation, useNetworkStatus
│   ├── i18n/             # Translations (en.json, hi.json, gu.json)
│   ├── types/            # Global domain contracts
│   └── utils/            # Formatters, crypto, security helpers
```

### 3.3 Offline-First Resilience & Network Handling
- Cache medicine lookups, recent searches, and active reservations using IndexedDB / secure local storage.
- Optimistic UI permitted ONLY for non-transactional actions (e.g., bookmarking a pharmacy, toggling search filters).
- **Prohibited:** Never apply optimistic UI to stock availability, reservation approvals, or prescription dispatch.
- Graceful degradation on flaky 2G/3G/4G connections with automatic exponential backoff.

### 3.4 Error Boundaries & Audit-Friendly Telemetry
- All feature modules must be wrapped in localized React Error Boundaries to prevent a failure in OCR or Maps from crashing the core search or reservation flow.
- Audit logging for all critical operations (search query latency, stock freshness tier viewed, reservation state transitions).
- **Zero PII Logging:** Sanitize all logs. Never log patient names, phone numbers, addresses, or prescription images to telemetry or analytics.

### 3.5 Automated Verification & Unit Tests
- Business-critical logic must have automated unit tests:
  - Stock Freshness classifier (ensuring stale timestamps map strictly to `Confirmation Required` or `Unknown`).
  - Prescription multi-pharmacy fulfillment solver.
  - Price comparison math and packaging normalization.
  - Reservation state machine transitions.
  - i18n completeness checker (ensuring parity across `en`, `hi`, `gu`).

---

## 4. Mandatory Task Completion Protocol

Every task executed on MedNivo must end with a structured 5-point report:
1. **What was built:** Clear, concise executive summary of features and capabilities added.
2. **Files changed/created:** Explicit file tree with clickable relative paths.
3. **How to run and verify:** Exact terminal commands and visual testing steps.
4. **What is mocked vs live:** Explicit accounting of mocked APIs, stubbed data, or live services.
5. **Next recommended step:** High-leverage follow-up aligned with the MedNivo roadmap.
