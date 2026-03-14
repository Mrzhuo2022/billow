import { createTranslator, type TranslationSection, type TranslationKeys } from '@billow/i18n';
import { useMemo, useCallback } from 'react';

import { SUBSCRIPTION_CATEGORIES } from '@/lib/constants';
import { useSettingsStore } from '@/store/settings';

export function useTranslation() {
  const language = useSettingsStore((s) => s.language);
  const translate = useMemo(() => createTranslator(language), [language]);

  const t = useCallback(
    <TSection extends TranslationSection>(
      section: TSection,
      key: TranslationKeys<TSection>,
      fallback: string,
      replacements?: Record<string, string | number>,
    ) => translate(section, key, fallback, replacements),
    [translate],
  );

  return { t, language };
}

const CATEGORY_I18N_KEYS: Record<string, string> = {
  work: 'categoryLabelWork',
  ops: 'categoryLabelOps',
  finance: 'categoryLabelFinance',
  growth: 'categoryLabelGrowth',
  media: 'categoryLabelMedia',
  ai: 'categoryLabelAi',
  personal: 'categoryLabelPersonal',
  education: 'categoryLabelEducation',
  custom: 'categoryLabelCustom',
  other: 'categoryLabelOther',
};

type TranslateFn = ReturnType<typeof useTranslation>['t'];

export function getCategoryLabel(value: string, t: TranslateFn): string {
  const key = CATEGORY_I18N_KEYS[value];
  const fallback = SUBSCRIPTION_CATEGORIES.find((c) => c.value === value)?.label ?? value;
  if (key) {
    return t('common', key as TranslationKeys<'common'>, fallback);
  }
  return fallback;
}
