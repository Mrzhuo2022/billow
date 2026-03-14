import zhTranslations from './locales/zh.json';
import enTranslations from './locales/en.json';

type Dictionary = typeof zhTranslations;
type ReplacementValues = Record<string, string | number>;

export type TranslationSection = keyof Dictionary;
export type TranslationKeys<TSection extends TranslationSection> = keyof Dictionary[TSection];

const applyReplacements = (input: string, replacements?: ReplacementValues) => {
  if (!replacements) {
    return input;
  }

  return Object.entries(replacements).reduce((result, [token, value]) => {
    const pattern = new RegExp(`\\{\\{${token}\\}\\}`, 'g');
    return result.replace(pattern, String(value));
  }, input);
};

const locales: Record<string, Dictionary> = {
  zh: zhTranslations,
  en: enTranslations,
};

export type SupportedLocale = keyof typeof locales;

export const createTranslator = (language: string) => {
  const dictionary = locales[language] || enTranslations;

  return <TSection extends TranslationSection, TKey extends TranslationKeys<TSection>>(
    section: TSection,
    key: TKey,
    fallback: string,
    replacements?: ReplacementValues
  ): string => {
    const sectionDictionary = dictionary[section];
    const value = sectionDictionary?.[key as keyof typeof sectionDictionary];

    if (typeof value === 'string') {
      return applyReplacements(value, replacements);
    }

    return applyReplacements(fallback, replacements);
  };
};

// Export dictionaries for backward compatibility
export const ZH_DICTIONARY = zhTranslations;
export const EN_DICTIONARY = enTranslations;

// Supported locales list
export const SUPPORTED_LOCALES: SupportedLocale[] = ['zh', 'en'];

// Get locale display name
export const getLocaleDisplayName = (locale: SupportedLocale): string => {
  const names: Record<SupportedLocale, string> = {
    zh: '简体中文',
    en: 'English',
  };
  return names[locale] || locale;
};

// Check if locale is supported
export const isLocaleSupported = (locale: string): locale is SupportedLocale => {
  return locale in locales;
};

// Get default locale
export const getDefaultLocale = (): SupportedLocale => 'zh';

// Resolve locale (fallback to default if not supported)
export const resolveLocale = (locale: string | undefined | null): SupportedLocale => {
  if (!locale) return getDefaultLocale();
  if (isLocaleSupported(locale)) return locale;
  return getDefaultLocale();
};
