import { en } from './locales/en';
import { hi } from './locales/hi';
import { gu } from './locales/gu';
import { SupportedLanguage } from '@mednivo/types';

export const dictionaries = {
  en,
  hi,
  gu,
} as const;

export type TranslationKeys = typeof en;

export function getDictionary(lang: SupportedLanguage): TranslationKeys {
  return dictionaries[lang] || dictionaries.en;
}

export * from './formatters';
export { en, hi, gu };
