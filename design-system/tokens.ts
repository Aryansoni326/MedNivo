/**
 * MedNivo Core Design System Tokens
 * Source of truth for all colours, typography, spacing, radii, elevations, and status indicators.
 * Strictly enforced across all screens. Ad-hoc tokens are prohibited.
 */

export const colors = {
  // Brand
  brand: {
    primary: '#0F4C5C',       // Clinical Teal
    primaryHover: '#0A3A46',
    primarySubtle: '#E6F4F1',
    accent: '#E36414',        // Warm Terracotta (Action & Urgent Highlights)
    accentHover: '#C8520A',
    accentSubtle: '#FDF2E9',
    gold: '#FB8B24',          // Saffron Gold
  },

  // 5 Canonical Availability Status Tiers
  availability: {
    liveSynced: {
      text: '#137A47',
      bg: '#E8F5E9',
      border: '#A5D6A7',
      dot: '#10B981',
      label: 'Live Synced',
    },
    recentlyConfirmed: {
      text: '#0284C7',
      bg: '#E0F2FE',
      border: '#BAE6FD',
      dot: '#0EA5E9',
      label: 'Recently Confirmed',
    },
    confirmationRequired: {
      text: '#D97706',
      bg: '#FEF3C7',
      border: '#FDE68A',
      dot: '#F59E0B',
      label: 'Confirmation Required',
    },
    outOfStock: {
      text: '#DC2626',
      bg: '#FEE2E2',
      border: '#FECACA',
      dot: '#EF4444',
      label: 'Out of Stock',
    },
    unknown: {
      text: '#4B5563',
      bg: '#F3F4F6',
      border: '#E5E7EB',
      dot: '#9CA3AF',
      label: 'Unknown',
    },
  },

  // Light Mode Surfaces
  light: {
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceSubtle: '#F1F5F9',
    border: '#E2E8F0',
    borderSubtle: '#F1F5F9',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    cardShadow: '0 2px 8px -2px rgba(15, 23, 42, 0.05), 0 4px 16px -4px rgba(15, 23, 42, 0.08)',
  },

  // Dark Mode Surfaces
  dark: {
    background: '#090D16',
    surface: '#111827',
    surfaceSubtle: '#1E293B',
    border: '#334155',
    borderSubtle: '#1F2937',
    textPrimary: '#F8FAFC',
    textSecondary: '#CBD5E1',
    textMuted: '#64748B',
    cardShadow: '0 2px 10px -2px rgba(0, 0, 0, 0.4), 0 4px 20px -4px rgba(0, 0, 0, 0.5)',
  },
} as const;

export const spacing = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
} as const;

export const radii = {
  none: '0px',
  sm: '6px',
  md: '10px',
  lg: '14px',
  xl: '20px',
  '2xl': '28px',
  full: '9999px',
} as const;

export const shadows = {
  sm: '0 1px 3px rgba(0, 0, 0, 0.05), 0 1px 2px rgba(0, 0, 0, 0.06)',
  md: '0 4px 12px -2px rgba(15, 76, 92, 0.08), 0 2px 6px -1px rgba(15, 76, 92, 0.05)',
  lg: '0 10px 25px -3px rgba(15, 76, 92, 0.12), 0 4px 10px -2px rgba(15, 76, 92, 0.06)',
  xl: '0 20px 35px -5px rgba(15, 76, 92, 0.18), 0 10px 15px -5px rgba(15, 76, 92, 0.08)',
} as const;

export const typography = {
  fontFamilies: {
    sans: 'Inter, system-ui, -apple-system, sans-serif',
    hindi: '"Noto Sans Devanagari", sans-serif',
    gujarati: '"Noto Sans Gujarati", sans-serif',
    mono: 'JetBrains Mono, monospace',
  },
  sizes: {
    display: { size: '32px', lineHeight: '40px', weight: 700 },
    h1: { size: '24px', lineHeight: '32px', weight: 700 },
    h2: { size: '20px', lineHeight: '28px', weight: 600 },
    h3: { size: '18px', lineHeight: '24px', weight: 600 },
    bodyLg: { size: '16px', lineHeight: '24px', weight: 400 },
    bodyLgMedium: { size: '16px', lineHeight: '24px', weight: 500 },
    bodyMd: { size: '14px', lineHeight: '20px', weight: 400 },
    bodyMdMedium: { size: '14px', lineHeight: '20px', weight: 500 },
    caption: { size: '12px', lineHeight: '16px', weight: 500 },
    badge: { size: '11px', lineHeight: '14px', weight: 600 },
  },
} as const;

export const touchTargets = {
  minimum: '48px',
  comfortable: '56px',
} as const;

export const breakpoints = {
  mobileMax: '640px',
  tabletMin: '641px',
  tabletMax: '1024px',
  desktopMin: '1025px',
} as const;
