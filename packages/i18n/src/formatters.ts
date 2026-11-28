import { SupportedLanguage } from '@mednivo/types';

export function formatCurrencyINR(amount: number, locale: SupportedLanguage = 'en'): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);

  if (locale === 'gu') {
    return formatted.replace('₹', '₹ ');
  }
  return formatted;
}

export function formatDistanceKm(distanceKm: number, locale: SupportedLanguage = 'en'): string {
  const rounded = distanceKm.toFixed(1);
  if (locale === 'gu') return `${rounded} કિમી`;
  if (locale === 'hi') return `${rounded} किमी`;
  return `${rounded} km`;
}

export function formatRelativeMinutes(minutes: number, locale: SupportedLanguage = 'en'): string {
  if (locale === 'gu') return `${minutes} મિ. પહેલાં`;
  if (locale === 'hi') return `${minutes} मि. पहले`;
  return `${minutes}m ago`;
}
