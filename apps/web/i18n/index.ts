// The canonical dictionaries and translator live in @billow/i18n (shared with
// mobile). This module re-exports them so existing `@/i18n` imports keep working.
export {
  createTranslator,
  ZH_DICTIONARY,
  EN_DICTIONARY,
  type TranslationSection,
  type TranslationKeys,
} from '@billow/i18n';
