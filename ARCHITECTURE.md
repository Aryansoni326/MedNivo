# MedNivo - Enterprise Solution Architecture & Engineering Blueprint

> **Role Context:** Principal Solution Architect & Staff Backend Engineer (Healthcare Marketplaces, PostGIS & Privacy Engineering)
> **Target Scope:** Product 1 (MedNivo Consumer Experience: Discover, Reserve & Fulfill). Excludes TeroMed (Pharmacy POS), DisMed (Distributor OS), and TeroDeal (Procurement).

---

## 1. System Topology & Architectural Overview

MedNivo is engineered as a privacy-first, offline-resilient healthcare discovery and reservation marketplace. The system connects patient and caregiver demand with real-time pharmacy inventory signals while enforcing strict tenant isolation and data minimization under India's Digital Personal Data Protection (DPDP) Act 2023.

```mermaid
flowchart TB
    subgraph ClientLayer["Client Layer (apps/mobile-web)"]
        MobileApp["Expo iOS & Android\n(Native Navigation, Offline Cache)"]
        WebApp["Web Desktop & Mobile\n(Responsive Split-View, SSR/PWA)"]
    end

    subgraph EdgeLayer["Edge & Security Layer"]
        CDN["Cloud CDN / Cloudflare"]
        WAF["Rate Limiting & DDOS Guard"]
        APIGateway["NestJS API Gateway\n(Fastify, JWT & OTP Auth)"]
    end

    subgraph ServiceLayer["Core Domain Services (apps/api)"]
        AuthService["Auth & Identity Service\n(OTP, Consent, Sessions)"]
        SearchService["Geospatial & Search Engine\n(PostGIS + pg_trgm + FTS)"]
        InventoryEngine["LiveStock & Freshness Engine\n(5-Tier Freshness Rules)"]
        ReservationSM["Smart Reserve State Machine\n(Atomic Hold & Timeout)"]
        QREngine["Cryptographic QR Engine\n(Ed25519 Single-Use Tokens)"]
        PrescriptionService["Secure Rx & OCR Gateway\n(AES-256, Pre-signed URLs)"]
    end

    subgraph IntegrationLayer["Ecosystem Integration Layer"]
        TeroMedAdapter["ITeroMedInventoryAdapter\n(Standard POS Sync Interface)"]
        MockAdapter["MockTeroMedAdapter\n(Chaos & Stale Stock Testing)"]
    end

    subgraph StorageLayer["Persistence & Caching"]
        Postgres[("PostgreSQL 16 + PostGIS\n(Spatial, Trigram, JSONB)")]
        RedisCache[("Redis 7.2 Cluster\n(OTP, Sliding Rate Limits, Session Locks)")]
        S3Rx[("Encrypted Blob Storage\n(AES-256 SSE-KMS, 15m Pre-signed URLs)")]
    end

    ClientLayer -->|HTTPS / WSS| CDN
    CDN --> WAF
    WAF --> APIGateway
    APIGateway --> AuthService
    APIGateway --> SearchService
    APIGateway --> InventoryEngine
    APIGateway --> ReservationSM
    APIGateway --> QREngine
    APIGateway --> PrescriptionService

    InventoryEngine --> TeroMedAdapter
    TeroMedAdapter -.-> MockAdapter

    ServiceLayer --> Postgres
    ServiceLayer --> RedisCache
    PrescriptionService --> S3Rx
```

---

## 2. Monorepo Structure & Module Boundaries

The project is structured as a high-performance monorepo using **pnpm workspaces** and **Turborepo** for optimized caching, strict boundaries, and seamless cross-platform sharing.

```
mednivo/
├── .agent/
│   └── rules/
│       └── mednivo-rules.md         # Permanent product, design & architectural rules
├── apps/
│   ├── mobile-web/                  # Expo SDK 51+ with Expo Router v3
│   │   ├── app/                     # File-based routing (tabs, modals, stacks)
│   │   │   ├── (tabs)/              # Discover, Prescriptions, Orders, Profile
│   │   │   ├── medicine/[id].tsx    # Detailed medicine profile & alternatives
│   │   │   ├── pharmacy/[id].tsx    # Pharmacy profile & inventory roster
│   │   │   ├── reserve/[id].tsx     # Smart Reserve flow & hold timer
│   │   │   ├── qr/[token].tsx       # Secure QR display with countdown
│   │   │   └── _layout.tsx          # Root provider (theme, auth, i18n, offline)
│   │   ├── components/              # Responsive split-views (Desktop master-detail)
│   │   ├── hooks/                   # useGeolocation, useOfflineSync, useDebounce
│   │   ├── app.json                 # Native iOS/Android & Web PWA configuration
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── api/                         # NestJS 10+ Enterprise API
│       ├── src/
│       │   ├── modules/
│       │   │   ├── auth/            # Phone OTP, sessions, refresh tokens, consent
│       │   │   ├── medicines/       # Fuzzy search, catalog, salt composition
│       │   │   ├── pharmacies/      # Spatial discovery, branches, operating hours
│       │   │   ├── inventory/       # LiveStock signal processor & freshness engine
│       │   │   ├── reservations/    # Smart Reserve state machine & stock holds
│       │   │   ├── qr/              # Cryptographic single-use token issuance & verify
│       │   │   ├── prescriptions/   # Upload, pre-signed URLs, OCR review
│       │   │   └── audit/           # Tamper-evident HIPAA/DPDP audit trails
│       │   ├── integrations/
│       │   │   └── teromed/         # ITeroMedInventoryAdapter & Mock implementation
│       │   ├── database/            # PostGIS TypeORM / Kysely migrations & seeds
│       │   ├── main.ts              # Fastify bootstrap with Swagger OpenAPI 3.1
│       │   └── app.module.ts
│       ├── test/                    # Unit, integration & e2e test suites
│       ├── package.json
│       └── tsconfig.json
│
├── packages/
│   ├── ui/                          # Design System Primitives & Vernacular Components
│   │   ├── src/
│   │   │   ├── tokens/              # Colors, spacing, radii, typography (from /design-system)
│   │   │   ├── components/          # AvailabilityBadge, MedicineCard, PharmacyRow,
│   │   │   │                        # HoldCountdown, QrCard, ResponsiveSplitView
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── types/                       # Universal TypeScript Domain Models & Contracts
│   │   ├── src/
│   │   │   ├── domain/              # Medicine, Pharmacy, InventorySignal, Reservation
│   │   │   ├── api/                 # Request/Response DTOs, OpenAPI schemas
│   │   │   ├── enums/               # AvailabilityStatus, ReservationStatus, Role
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── i18n/                        # Multilingual Dictionaries & Locale Formatters
│       ├── src/
│       │   ├── locales/
│       │   │   ├── en/              # English dictionaries (search, reserve, errors)
│       │   │   ├── hi/              # Hindi dictionaries (Devanagari scripts)
│       │   │   └── gu/              # Gujarati dictionaries (Gujarati scripts)
│       │   ├── formatters.ts        # Currency (₹), Metric distance, Relative time
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
│
├── design-system/                   # Master design tokens & styling specs
│   ├── tokens.ts
│   └── DESIGN_SYSTEM.md
├── docs/
│   ├── MEDNIVO_SPEC.md              # Master Product Specification
│   └── ARCHITECTURE.md              # This document
├── turbo.json                       # Turborepo task pipeline configuration
├── pnpm-workspace.yaml              # Monorepo package registry
└── package.json
```

---

## 3. Database Schema (PostgreSQL 16 + PostGIS)

The database utilizes PostGIS for sub-millisecond geographic proximity queries, `pg_trgm` for fault-tolerant Gujarati/English medicine search, and strict foreign-key integrity.

```mermaid
erDiagram
    users ||--o{ patient_profiles : "manages"
    users ||--o{ sessions : "owns"
    users ||--o{ consents : "grants"
    patient_profiles ||--o{ caregiver_relationships : "grants access"
    patient_profiles ||--o{ reservations : "places"
    patient_profiles ||--o{ medicine_requests : "initiates"

    brands ||--o{ medicine_products : "manufactures"
    compositions ||--o{ medicine_products : "contains salt"
    medicine_products ||--o{ inventory_signals : "stocked as"
    medicine_products ||--o{ reservation_items : "reserved in"

    pharmacies ||--o{ branches : "operates"
    branches ||--o{ inventory_signals : "reports"
    branches ||--o{ reservations : "fulfills"

    reservations ||--|{ reservation_items : "contains"
    reservations ||--o| qr_tokens : "secured by"
    reservations ||--o| orders : "converts to"

    users ||--o{ support_tickets : "files"
    users ||--o{ audit_logs : "triggers"
```

### 3.1 DDL Schema Specification

```sql
-- Enable Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- ==========================================
-- 1. Identity, Access & Privacy (DPDP 2023)
-- ==========================================

CREATE TYPE user_role AS ENUM ('PATIENT', 'CAREGIVER', 'PHARMACY_STAFF', 'PHARMACY_ADMIN', 'SYSTEM_ADMIN', 'AUDITOR');
CREATE TYPE auth_provider AS ENUM ('PHONE_OTP', 'ABHA', 'SYSTEM');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_hash VARCHAR(64) UNIQUE NOT NULL, -- SHA-256 of normalized E.164 phone
    encrypted_phone BYTEA NOT NULL,         -- AES-256 encrypted phone number
    role user_role NOT NULL DEFAULT 'PATIENT',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE patient_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    primary_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alias_name VARCHAR(100) NOT NULL,       -- Pseudonym/Initials (e.g., "Parent - Heart Care")
    birth_year INT CHECK (birth_year BETWEEN 1900 AND 2100),
    gender VARCHAR(20),
    emergency_contact_masked VARCHAR(20),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE caregiver_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_profile_id UUID NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
    caregiver_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission_level VARCHAR(30) NOT NULL DEFAULT 'VIEW_AND_RESERVE', -- VIEW, RESERVE, FULL
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_caregiver_patient UNIQUE(patient_profile_id, caregiver_user_id)
);

CREATE TABLE consents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consent_purpose VARCHAR(100) NOT NULL, -- "MEDICINE_SEARCH", "PRESCRIPTION_OCR", "RESERVATION_FULFILLMENT"
    version VARCHAR(20) NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    withdrawn_at TIMESTAMPTZ,
    ip_hash VARCHAR(64)
);

CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash VARCHAR(128) NOT NULL,
    device_info JSONB,
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 2. Medicine Catalog & Compositions
-- ==========================================

CREATE TABLE brands (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    manufacturer_name VARCHAR(255) NOT NULL,
    country_of_origin VARCHAR(50) DEFAULT 'India',
    is_verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE compositions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    generic_name VARCHAR(255) NOT NULL,     -- e.g., "Amoxicillin + Clavulanic Acid"
    short_code VARCHAR(100),
    therapeutic_category VARCHAR(100),       -- e.g., "Antibiotic / Beta-lactamase inhibitor"
    schedule_type VARCHAR(20) DEFAULT 'H',  -- OTC, H, H1, X
    is_dpco_capped BOOLEAN DEFAULT FALSE,    -- Drug Price Control Order ceiling
    dpco_ceiling_price_inr NUMERIC(10, 2)
);

CREATE TABLE medicine_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    brand_id UUID NOT NULL REFERENCES brands(id),
    composition_id UUID NOT NULL REFERENCES compositions(id),
    product_name VARCHAR(255) NOT NULL,      -- e.g., "Augmentin 625 Duo"
    strength VARCHAR(100) NOT NULL,          -- e.g., "500mg/125mg"
    dosage_form VARCHAR(50) NOT NULL,        -- e.g., "Tablet", "Syrup", "Injection", "Gel"
    pack_size VARCHAR(50) NOT NULL,          -- e.g., "Strip of 10 Tablets"
    mrp_inr NUMERIC(10, 2) NOT NULL,
    barcode VARCHAR(64),                     -- EAN-13 / GS1 DataBar
    storage_conditions VARCHAR(100),         -- e.g., "Store below 25°C in dry place"
    rx_required BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    search_vector TSVECTOR,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 3. Pharmacies & PostGIS Branches
-- ==========================================

CREATE TABLE pharmacies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    legal_name VARCHAR(255) NOT NULL,
    trade_name VARCHAR(255) NOT NULL,
    gstin VARCHAR(15),
    drug_license_no_form20 VARCHAR(100) NOT NULL,
    drug_license_no_form21 VARCHAR(100) NOT NULL,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pharmacy_id UUID NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
    branch_name VARCHAR(255) NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL, -- Longitude / Latitude coordinates (SRID 4326)
    address_line1 TEXT NOT NULL,
    locality VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,              -- Ahmedabad, Surat, Vadodara, Rajkot
    pincode VARCHAR(10) NOT NULL,
    state VARCHAR(50) NOT NULL DEFAULT 'Gujarat',
    contact_phone_masked VARCHAR(20) NOT NULL,
    opening_time TIME NOT NULL DEFAULT '09:00:00',
    closing_time TIME NOT NULL DEFAULT '22:00:00',
    is_24x7 BOOLEAN NOT NULL DEFAULT FALSE,
    has_cold_chain BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    pos_adapter_type VARCHAR(50) DEFAULT 'TEROMED_SYNC',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 4. LiveStock Signals & Freshness Tiers
-- ==========================================

CREATE TYPE confidence_tier AS ENUM (
    'LIVE_SYNCED',
    'RECENTLY_CONFIRMED',
    'CONFIRMATION_REQUIRED',
    'OUT_OF_STOCK',
    'UNKNOWN'
);

CREATE TABLE inventory_signals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES medicine_products(id) ON DELETE CASCADE,
    batch_number VARCHAR(64),
    expiry_date DATE,
    total_stock_quantity INT NOT NULL DEFAULT 0 CHECK (total_stock_quantity >= 0),
    allocated_quantity INT NOT NULL DEFAULT 0 CHECK (allocated_quantity >= 0),
    selling_price_inr NUMERIC(10, 2) NOT NULL,
    last_synced_at TIMESTAMPTZ NOT NULL,
    last_confirmed_at TIMESTAMPTZ,
    confidence_tier confidence_tier NOT NULL DEFAULT 'UNKNOWN',
    sync_source VARCHAR(50) NOT NULL DEFAULT 'TEROMED_POS',
    CONSTRAINT chk_stock_balance CHECK (allocated_quantity <= total_stock_quantity),
    CONSTRAINT uq_branch_product_batch UNIQUE (branch_id, product_id, batch_number)
);

-- ==========================================
-- 5. Smart Reserve & Cryptographic QR Tokens
-- ==========================================

CREATE TYPE reservation_status AS ENUM (
    'DRAFT',
    'REQUESTED',
    'PENDING_PHARMACY',
    'CONFIRMED',
    'REJECTED',
    'CANCELLED',
    'EXPIRED',
    'READY_FOR_PICKUP',
    'DISPENSED'
);

CREATE TABLE reservations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reservation_code VARCHAR(20) UNIQUE NOT NULL, -- e.g. "RES-7829-X"
    patient_profile_id UUID NOT NULL REFERENCES patient_profiles(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    status reservation_status NOT NULL DEFAULT 'REQUESTED',
    hold_window_minutes INT NOT NULL DEFAULT 60,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ,
    hold_expires_at TIMESTAMPTZ,
    dispensed_at TIMESTAMPTZ,
    rejection_reason TEXT,
    prescription_doc_id UUID, -- Reference to encrypted document
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reservation_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reservation_id UUID NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES medicine_products(id),
    batch_number VARCHAR(64),
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price_inr NUMERIC(10, 2) NOT NULL,
    total_price_inr NUMERIC(10, 2) NOT NULL
);

CREATE TABLE qr_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reservation_id UUID UNIQUE NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
    token_jti VARCHAR(64) UNIQUE NOT NULL,   -- Cryptographic unique nonce
    signature VARCHAR(256) NOT NULL,         -- Ed25519/HMAC signature
    expires_at TIMESTAMPTZ NOT NULL,
    is_redeemed BOOLEAN NOT NULL DEFAULT FALSE,
    redeemed_at TIMESTAMPTZ,
    redeemed_by_staff_id UUID,
    rejection_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 6. Orders, Requests, Tickets & Audit Logs
-- ==========================================

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reservation_id UUID REFERENCES reservations(id),
    order_number VARCHAR(32) UNIQUE NOT NULL,
    total_amount_inr NUMERIC(10, 2) NOT NULL,
    payment_mode VARCHAR(30) NOT NULL DEFAULT 'PAY_AT_COUNTER', -- PAY_AT_COUNTER, UPI
    fulfillment_type VARCHAR(30) NOT NULL DEFAULT 'PICKUP',     -- PICKUP, AUTHORIZED_DELIVERY
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE medicine_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_profile_id UUID NOT NULL REFERENCES patient_profiles(id),
    requested_medicine_name VARCHAR(255) NOT NULL,
    approximate_location GEOGRAPHY(Point, 4326) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN', -- OPEN, SOURCED, CLOSED
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    body TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,              -- STOCK_ALERT, HOLD_EXPIRY, CONFIRMATION
    metadata JSONB,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE support_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    reservation_id UUID REFERENCES reservations(id),
    category VARCHAR(50) NOT NULL,          -- STOCK_MISMATCH, PHARMACY_CLOSED, BILLING
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE issue_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID REFERENCES branches(id),
    product_id UUID REFERENCES medicine_products(id),
    reporter_user_id UUID NOT NULL REFERENCES users(id),
    issue_type VARCHAR(50) NOT NULL,        -- INCORRECT_PRICE, OUT_OF_STOCK_FALSE_POSITIVE
    comments TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_id UUID,
    actor_role VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL,           -- e.g., "RESERVATION.ALLOCATE", "QR.REDEEM"
    entity_name VARCHAR(50) NOT NULL,
    entity_id UUID,
    ip_address_hash VARCHAR(64),
    changes_json JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==========================================
-- 7. High-Performance Search & Spatial Indexes
-- ==========================================

-- PostGIS Geospatial Spatial Index (sub-millisecond ST_DWithin radius searches)
CREATE INDEX idx_branches_location ON branches USING GIST (location);

-- Trigram Fuzzy Indexes for Medicine & Generic Salt Lookups
CREATE INDEX idx_medicine_product_name_trgm ON medicine_products USING GIN (product_name gin_trgm_ops);
CREATE INDEX idx_compositions_generic_trgm ON compositions USING GIN (generic_name gin_trgm_ops);
CREATE INDEX idx_brands_name_trgm ON brands USING GIN (name gin_trgm_ops);

-- Full-Text Search TSVector Index
CREATE INDEX idx_medicine_search_vector ON medicine_products USING GIN (search_vector);

-- Inventory Lookup Composite Indexes
CREATE INDEX idx_inventory_branch_product ON inventory_signals (branch_id, product_id);
CREATE INDEX idx_inventory_confidence_tier ON inventory_signals (confidence_tier);
CREATE INDEX idx_inventory_sync_freshness ON inventory_signals (last_synced_at DESC);

-- Reservation State Machine Concurrency Indexes
CREATE INDEX idx_reservations_status_expiry ON reservations (status, hold_expires_at)
WHERE status = 'CONFIRMED';
CREATE INDEX idx_qr_tokens_jti ON qr_tokens (token_jti);
```

---

## 4. Availability State Machine & Freshness Engine

MedNivo treats inventory freshness as an absolute contract with the user. Stale inventory is never represented as guaranteed live stock.

```mermaid
stateDiagram-v2
    [*] --> UNKNOWN : Signal Ingested or Branch Linked

    UNKNOWN --> LIVE_SYNCED : POS Sync Received (age <= 30m)
    UNKNOWN --> CONFIRMATION_REQUIRED : Manual sync or Sync age (30m - 24h)

    LIVE_SYNCED --> RECENTLY_CONFIRMED : Pharmacist Manual Check (age <= 2h)
    LIVE_SYNCED --> CONFIRMATION_REQUIRED : Sync age exceeds 30 mins
    LIVE_SYNCED --> OUT_OF_STOCK : Stock Decremented to 0

    RECENTLY_CONFIRMED --> CONFIRMATION_REQUIRED : Confirmation age exceeds 2 hours
    RECENTLY_CONFIRMED --> OUT_OF_STOCK : Stock Sold Out

    CONFIRMATION_REQUIRED --> UNKNOWN : Sync age exceeds 24 hours
    CONFIRMATION_REQUIRED --> LIVE_SYNCED : New POS Sync Received (age <= 30m)
    CONFIRMATION_REQUIRED --> OUT_OF_STOCK : Confirmed Unavailable

    OUT_OF_STOCK --> LIVE_SYNCED : Restock Ingested via POS
    OUT_OF_STOCK --> RECENTLY_CONFIRMED : Pharmacist Marks Available
```

### 4.1 Freshness Rule Engine Specification

```typescript
export interface FreshnessConfig {
  liveSyncMaxAgeMinutes: number; // Default: 30 minutes
  recentConfirmationMaxAgeMinutes: number; // Default: 120 minutes (2 hours)
  staleThresholdHours: number; // Default: 24 hours
  minimumConfidenceThreshold: number; // 0.0 to 1.0
}

export function evaluateAvailabilityStatus(
  signal: {
    totalStockQuantity: number;
    allocatedQuantity: number;
    lastSyncedAt: Date;
    lastConfirmedAt: Date | null;
  },
  config: FreshnessConfig,
  currentTime: Date = new Date(),
): {
  status: AvailabilityStatus;
  availableQuantity: number;
  freshnessLabel: string;
} {
  const availableQuantity = Math.max(
    0,
    signal.totalStockQuantity - signal.allocatedQuantity,
  );

  if (availableQuantity <= 0) {
    return {
      status: AvailabilityStatus.OUT_OF_STOCK,
      availableQuantity: 0,
      freshnessLabel: "Out of Stock",
    };
  }

  const syncAgeMinutes =
    (currentTime.getTime() - signal.lastSyncedAt.getTime()) / (1000 * 60);
  const confirmationAgeMinutes = signal.lastConfirmedAt
    ? (currentTime.getTime() - signal.lastConfirmedAt.getTime()) / (1000 * 60)
    : Number.MAX_SAFE_INTEGER;

  // 1. Live Synced Tier
  if (syncAgeMinutes <= config.liveSyncMaxAgeMinutes) {
    return {
      status: AvailabilityStatus.LIVE_SYNCED,
      availableQuantity,
      freshnessLabel: `Live Synced (${Math.round(syncAgeMinutes)}m ago)`,
    };
  }

  // 2. Recently Confirmed Tier
  if (confirmationAgeMinutes <= config.recentConfirmationMaxAgeMinutes) {
    return {
      status: AvailabilityStatus.RECENTLY_CONFIRMED,
      availableQuantity,
      freshnessLabel: `Recently Confirmed (${Math.round(confirmationAgeMinutes)}m ago)`,
    };
  }

  // 3. Confirmation Required Tier
  if (syncAgeMinutes <= config.staleThresholdHours * 60) {
    return {
      status: AvailabilityStatus.CONFIRMATION_REQUIRED,
      availableQuantity,
      freshnessLabel: "Confirmation Required before travel",
    };
  }

  // 4. Stale fallback -> Unknown
  return {
    status: AvailabilityStatus.UNKNOWN,
    availableQuantity,
    freshnessLabel: "Stock Status Unverified",
  };
}
```

---

## 5. Smart Reserve State Machine & Double-Allocation Guard

The Smart Reserve system ensures that when a reservation is confirmed, stock is immediately allocated and protected from competing reservations, while guaranteeing automated release upon cancellation or hold timeout.

```mermaid
stateDiagram-v2
    [*] --> DRAFT : User builds cart
    DRAFT --> REQUESTED : User submits Smart Reserve

    REQUESTED --> PENDING_PHARMACY : Routed to Branch

    PENDING_PHARMACY --> CONFIRMED : Pharmacist Approves (Atomic Stock Hold)
    PENDING_PHARMACY --> REJECTED : Pharmacist Declines / OOS
    PENDING_PHARMACY --> CANCELLED : Patient Aborts Request

    CONFIRMED --> READY_FOR_PICKUP : Packaged with QR Code Generated
    CONFIRMED --> CANCELLED : Patient Cancels (Stock Released)
    CONFIRMED --> EXPIRED : Hold Window Timeout (Stock Auto-Released)

    READY_FOR_PICKUP --> DISPENSED : QR Scanned & Rx Verified at Counter
    READY_FOR_PICKUP --> EXPIRED : Unclaimed within Hold Window

    DISPENSED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
    EXPIRED --> [*]
```

### 5.1 Atomic Stock Allocation Algorithm (PostgreSQL Isolation)

```sql
-- Executed inside a SERIALIZABLE or REPEATABLE READ transaction with Row Lock
CREATE OR REPLACE FUNCTION allocate_reservation_stock(
    p_branch_id UUID,
    p_product_id UUID,
    p_quantity INT,
    p_reservation_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
    v_available INT;
BEGIN
    -- Acquire exclusive row lock on the inventory record
    SELECT (total_stock_quantity - allocated_quantity)
    INTO v_available
    FROM inventory_signals
    WHERE branch_id = p_branch_id
      AND product_id = p_product_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Inventory record not found';
    END IF;

    -- Guard against double allocation
    IF v_available >= p_quantity THEN
        UPDATE inventory_signals
        SET allocated_quantity = allocated_quantity + p_quantity
        WHERE branch_id = p_branch_id
          AND product_id = p_product_id;
        RETURN TRUE;
    ELSE
        RETURN FALSE;
    END IF;
END;
$$ LANGUAGE plpgsql;
```

---

## 6. Cryptographic Single-Use QR Design

The Smart Reserve verification token prevents replay attacks, token forgery, screenshot fraud, and unauthorized snooping.

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient (App)
    participant API as MedNivo API (QREngine)
    participant DB as Postgres (qr_tokens)
    actor Pharmacist as Pharmacist (Counter Scanner)

    Patient->>API: Request QR Code (Bearer JWT, reservationId)
    API->>DB: Check reservation status == CONFIRMED
    API->>API: Generate cryptographically signed token (Ed25519)
    API->>DB: Store token_jti, nonce, exp, is_redeemed=false
    API-->>Patient: Render dynamic QR (with 15m sliding refresh)

    Patient->>Pharmacist: Presents QR at Pharmacy Counter
    Pharmacist->>API: POST /pharmacy/reservations/verify-qr (QR Token Payload)

    rect rgb(240, 248, 255)
        Note over API,DB: Replay & Integrity Verification
        API->>API: Verify Ed25519 signature
        API->>DB: SELECT FOR UPDATE WHERE token_jti = :jti
        alt Token expired
            API-->>Pharmacist: 400 ERROR: Token Expired
        else Token already redeemed
            API-->>Pharmacist: 409 ERROR: Token Already Redeemed (Replay Detected)
        else Valid Token
            API->>DB: UPDATE qr_tokens SET is_redeemed=true, redeemed_at=NOW()
            API->>DB: UPDATE reservations SET status='DISPENSED'
            API->>DB: Decrement inventory_signals (total_stock & allocated)
            API-->>Pharmacist: 200 SUCCESS: Dispense Authorized (Medicine, Qty, Patient Alias)
            API-->>Patient: Push Notification: "Medicine Dispensed Successfully"
        end
    end
```

### 6.1 Cryptographic Token Claims Structure

```json
{
  "header": {
    "alg": "EdDSA",
    "typ": "JWT"
  },
  "payload": {
    "iss": "https://api.mednivo.in",
    "sub": "res_84920489-3df2",
    "aud": "pharmacy_branch_7891",
    "jti": "d3b07384d113edec49eaa6238ad5ff00",
    "iat": 1795493000,
    "exp": 1795493900,
    "res_code": "RES-8924-X",
    "items_hash": "sha256:7c9e...38b1"
  }
}
```

---

## 7. OpenAPI 3.1 REST API Specification (MVP Endpoints)

| Method | Endpoint                                      | Description                                        | Auth Required          |
| :----- | :-------------------------------------------- | :------------------------------------------------- | :--------------------- |
| `POST` | `/api/v1/auth/otp/request`                    | Request 6-digit phone verification OTP             | Public (Rate Limited)  |
| `POST` | `/api/v1/auth/otp/verify`                     | Verify OTP and issue JWT access/refresh pair       | Public (Rate Limited)  |
| `POST` | `/api/v1/auth/refresh`                        | Rotate refresh token and issue new access token    | Refresh Token          |
| `GET`  | `/api/v1/medicines/search`                    | Multilingual fuzzy search (brand, salt, strength)  | Optional / Public      |
| `GET`  | `/api/v1/medicines/{id}`                      | Medicine profile, compositions, packaging, MRP     | Optional / Public      |
| `GET`  | `/api/v1/pharmacies/nearby`                   | PostGIS geospatial search with stock status filter | Optional / Public      |
| `POST` | `/api/v1/reservations/request`                | Submit Smart Reserve request to branch             | `PATIENT`, `CAREGIVER` |
| `GET`  | `/api/v1/reservations/{id}`                   | Get reservation status and hold window countdown   | `PATIENT`, `CAREGIVER` |
| `POST` | `/api/v1/reservations/{id}/cancel`            | Cancel active reservation and release hold         | `PATIENT`, `CAREGIVER` |
| `GET`  | `/api/v1/reservations/{id}/qr`                | Generate signed single-use verification QR         | `PATIENT`, `CAREGIVER` |
| `POST` | `/api/v1/pharmacy/reservations/verify-qr`     | Scan and redeem QR token at retail counter         | `PHARMACY_STAFF`       |
| `POST` | `/api/v1/pharmacy/reservations/{id}/dispense` | Complete dispensing workflow                       | `PHARMACY_STAFF`       |
| `POST` | `/api/v1/prescriptions/upload-url`            | Generate pre-signed secure S3 upload URL           | `PATIENT`, `CAREGIVER` |
| `POST` | `/api/v1/prescriptions/{id}/ocr-extract`      | Extract items for user confirmation                | `PATIENT`, `CAREGIVER` |

---

## 8. TeroMed Integration Interface & Adapter Contract

To maintain clean decoupling between MedNivo and future pharmacy POS systems (TeroMed, Marg, MedPlus, etc.), all inventory and fulfillment interactions are mediated via the `ITeroMedInventoryAdapter` interface.

```typescript
export interface StockCheckQuery {
  branchId: string;
  productId: string;
  requestedQuantity: number;
}

export interface StockCheckResult {
  isAvailable: boolean;
  currentStock: number;
  confidence:
    | "LIVE_SYNCED"
    | "RECENTLY_CONFIRMED"
    | "CONFIRMATION_REQUIRED"
    | "OUT_OF_STOCK";
  unitPriceINR: number;
  lastSyncedTimestamp: string;
}

export interface HoldStockRequest {
  reservationId: string;
  branchId: string;
  productId: string;
  batchNumber?: string;
  quantity: number;
  holdWindowMinutes: number;
}

export interface HoldStockResult {
  isSuccess: boolean;
  holdId: string;
  expiresAt: string;
  failureReason?: string;
}

export interface ITeroMedInventoryAdapter {
  /**
   * Syncs catalog and real-time inventory levels from branch POS
   */
  syncBranchInventory(
    branchId: string,
  ): Promise<{ syncedCount: number; timestamp: string }>;

  /**
   * Queries real-time stock availability prior to reservation submission
   */
  checkStock(query: StockCheckQuery): Promise<StockCheckResult>;

  /**
   * Acquires atomic inventory hold on branch POS for Smart Reserve
   */
  acquireHold(request: HoldStockRequest): Promise<HoldStockResult>;

  /**
   * Releases inventory hold upon reservation timeout or cancellation
   */
  releaseHold(holdId: string, branchId: string): Promise<boolean>;

  /**
   * Finalizes stock deduction upon physical counter pickup
   */
  commitDispense(reservationId: string, qrSignature: string): Promise<boolean>;
}
```

The system provides `MockTeroMedAdapter` out of the box with configurable latency simulation (50ms–500ms) and chaos testing for stockout edge cases.

---

## 9. Realistic Gujarat Seed Dataset Specification

The seed pipeline generates:

- **200+ Standardized Medicines:**
  - **Chronic Disease Essentials:** Telmisartan 40mg/80mg (Telma, Micardis), Amlodipine 5mg, Metformin 500mg/850mg/1000mg ER (Glycomet), Glimepiride 1mg/2mg (Amaryl), Rosuvastatin 10mg/20mg (Rosuvas), Atorvastatin (Lipitor), Thyroxine Sodium 25mcg–125mcg (Thyronorm), Montelukast + Levocetirizine (Montair LC).
  - **Acute & Critical Care:** Amoxicillin + Potassium Clavulanate 625mg (Augmentin Duo), Azithromycin 500mg (Azee), Paracetamol 650mg (Dolo 650), Pantoprazole 40mg (Pan 40), Cefixime 200mg (Taxim-O).
  - **Emergency & Specialty:** Human Insulin Glargine (Lantus Solostar), Enoxaparin Sodium Injections (Clexane), Budesonide Inhaler (Budecort Respules), Human Albumin 20%.
  - Full metadata: Salt compositions, dosage formulations, pack sizes, manufacturers, Schedule H/H1 tags, DPCO price caps.
- **30 Verified Pharmacies Across Major Gujarat Hubs:**
  - **Ahmedabad (10 branches):** Navrangpura, Satellite, Bodakdev, SG Highway, Maninagar, Chandkheda, Paldi, Vastrapur, Ashram Road, Naranpura.
  - **Surat (8 branches):** Athwa Lines, Adajan, Vesu, City Light, Varachha, Katargam, Piplod, Ring Road.
  - **Vadodara (6 branches):** Alkapuri, Sayajigunj, Gotri Road, Fatehgunj, Manjalpur, Akota.
  - **Rajkot (6 branches):** Kalawad Road, Yagnik Road, University Road, Bhaktinagar, 150 Feet Ring Road, Kotecha Chowk.
- **Varied Stock Freshness Distribution:**
  - 40% `LIVE_SYNCED` (updated 2–15 mins ago)
  - 30% `RECENTLY_CONFIRMED` (pharmacist confirmed 25–90 mins ago)
  - 15% `CONFIRMATION_REQUIRED` (sync age 4–18 hours old)
  - 10% `OUT_OF_STOCK`
  - 5% `UNKNOWN` (unreachable network)

---

## 10. Security, Privacy & Compliance Baseline (DPDP 2023)

1. **Authentication & Identity:**
   - Stateless 6-digit phone OTP via SMS gateway adapter with rate-limiting guard (max 3 attempts per 10 mins).
   - High-entropy JWT Access Tokens (15-minute lifespan) paired with cryptographically rotated Refresh Tokens (7-day lifespan) stored in `httpOnly`, `Secure`, `SameSite=Strict` cookies.
2. **Role-Based Access Control (RBAC):**
   - Fine-grained guard decorators enforcing tenant boundaries: `@Roles('PATIENT', 'CAREGIVER')`, `@Roles('PHARMACY_STAFF')`.
   - Caregivers can only access profiles explicitly delegated via `caregiver_relationships`.
3. **Prescription Security & Encryption:**
   - Direct-to-storage upload via pre-signed S3/GCS PUT URLs (15-minute expiration).
   - Server-Side Encryption with Customer-Managed Keys (AES-256 SSE-KMS).
   - Image access mediated strictly through time-limited pre-signed GET URLs; no public access permissions.
4. **Data Minimization & Tokenization:**
   - Pharmacy staff only view the pseudonymous Reservation Code (`RES-XXXX`), Patient Alias, and Prescription Document Reference.
   - Zero exposure of patient phone numbers, residential addresses, or diagnostic history to retail pharmacy counters.
5. **Tamper-Evident Audit Logging:**
   - Append-only `audit_logs` tracking user actions, state machine transitions, and QR redemptions with SHA-256 hashed IP addresses and user agents.
