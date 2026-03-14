import enTranslations from "./locales/en.json";
import zhTranslations from "./locales/zh.json";

type Dictionary = typeof zhTranslations;
type ReplacementValues = Record<string, string | number>;

export type TranslationSection = keyof Dictionary;
export type TranslationKeys<TSection extends TranslationSection> = keyof Dictionary[TSection];

const applyReplacements = (input: string, replacements?: ReplacementValues) => {
  if (!replacements) {
    return input;
  }

  return Object.entries(replacements).reduce((result, [token, value]) => {
    const pattern = new RegExp(`\\{\\{${token}\\}}`, "g");
    return result.replace(pattern, String(value));
  }, input);
};

const locales: Record<string, Dictionary> = {
  zh: zhTranslations,
  en: enTranslations,
};

export const createTranslator = (language: string) => {
  const dictionary = locales[language] || enTranslations;

  return <TSection extends TranslationSection, TKey extends TranslationKeys<TSection>>(
    section: TSection,
    key: TKey,
    fallback: string,
    replacements?: ReplacementValues,
  ): string => {
    const sectionDictionary = dictionary[section];
    const value = sectionDictionary?.[key as keyof typeof sectionDictionary];

    if (typeof value === "string") {
      return applyReplacements(value, replacements);
    }

    return applyReplacements(fallback, replacements);
  };
};

// Export for backward compatibility
export const ZH_DICTIONARY = zhTranslations;
export const EN_DICTIONARY = enTranslations;
