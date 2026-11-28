# MedNivo Design System Specification

## 1. Philosophy & Aesthetic Identity
MedNivo is a mission-critical consumer healthcare product designed for patients and caregivers in India.
It must never look like a generic dashboard, a bootstrap template, or a cold corporate utility.

- **Tone:** Reassuring, authoritative, precision-engineered, warm, and deeply human.
- **Brand Palette:**
  - **Clinical Teal (`#0F4C5C`)**: Anchor of trust, medical professionalism, calm certainty.
  - **Warm Terracotta (`#E36414`)**: Action trigger, urgency highlight, rooted in Indian warmth.
  - **Saffron Gold (`#FB8B24`)**: Guidance, attention, warm notification accents.
  - **Restorative Off-White (`#F8FAFC`) / OLED Deep Twilight (`#090D16`)**: Eye-strain-free reading backgrounds.

---

## 2. Canonical Availability Tier System
Stock availability must strictly use these exact tokens:

1. **Live Synced (`liveSynced`)**:
   - Color: `#137A47` text, `#E8F5E9` background, `#A5D6A7` border, `#10B981` dot.
   - Requirement: Stock sync < 30 minutes old. Display: "Synced X mins ago".
2. **Recently Confirmed (`recentlyConfirmed`)**:
   - Color: `#0284C7` text, `#E0F2FE` background, `#BAE6FD` border, `#0EA5E9` dot.
   - Requirement: Stock verified by pharmacist < 2 hours old. Display: "Confirmed at [Time]".
3. **Confirmation Required (`confirmationRequired`)**:
   - Color: `#D97706` text, `#FEF3C7` background, `#FDE68A` border, `#F59E0B` dot.
   - Requirement: Stock sync older or unverified. Display: "Verification Needed".
4. **Out of Stock (`outOfStock`)**:
   - Color: `#DC2626` text, `#FEE2E2` background, `#FECACA` border, `#EF4444` dot.
   - Requirement: 0 inventory reported.
5. **Unknown (`unknown`)**:
   - Color: `#4B5563` text, `#F3F4F6` background, `#E5E7EB` border, `#9CA3AF` dot.
   - Requirement: Pharmacy listed but inventory channel offline.

---

## 3. Typography & Multilingual Support
- **English**: Inter / Plus Jakarta Sans
- **Hindi**: Noto Sans Devanagari (Line height min 1.5x, vertical padding compensation)
- **Gujarati**: Noto Sans Gujarati (Line height min 1.5x, vertical padding compensation)

---

## 4. Required Layouts
- **Mobile (< 640px)**:
  - Bottom navigation / contextual sticky bottom sheet for primary actions.
  - 48px+ minimum touch targets.
  - Generous padding around inputs for one-handed thumb interaction.
- **Desktop (>= 1025px)**:
  - Resilient master-detail split screens.
  - Left: Interactive search, filter stack, and verified pharmacy roster.
  - Center/Right: Detailed medicine profile, dosage & salt equivalence inspector, interactive route map, and reservation confirmation drawer.
