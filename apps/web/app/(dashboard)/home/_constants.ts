import {
  Briefcase,
  Camera,
  Cloud,
  Code2,
  CreditCard,
  Gamepad2,
  Globe,
  GraduationCap,
  Heart,
  Music,
  Shapes,
  Shield,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Tv,
  type LucideIcon,
} from "lucide-react";

import type { Subscription } from "@/lib/subscriptions/types";

import { ZH_DICTIONARY, type TranslationKeys } from "@/i18n";
import {
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_CURRENCIES,
  SUBSCRIPTION_ICON_OPTIONS,
} from "@/lib/subscriptions/constants";

export { SUBSCRIPTION_CATEGORIES, SUBSCRIPTION_CURRENCIES };
export type { LucideIcon, Subscription, TranslationKeys };

export type SubscriptionFormValues = {
  name: string;
  category: string;
  icon: string;
  amount: string;
  currency: string;
  renewalType: string;
  nextRenewalAt: string;
  startedAt: string;
  essential: boolean;
  autoRenewal: boolean;
  isPaid: boolean;
  reminderLeadTimeDays: number | null;
};

export const MS_PER_DAY = 1000 * 60 * 60 * 24;
export const DUE_SOON_THRESHOLD_DAYS = 7;
export const REMINDER_DAY_PRESETS = [3, 5, 10, 15, 30] as const;
export const DEFAULT_REMINDER_LEAD_DAYS = 5;

export type ReminderOption = {
  key: string;
  leadTimeDays: number | null;
  label: string;
};

export type TranslationReplacements = Record<string, string | number>;
export type TranslationFunction<TSection extends "common" | "home"> = <K extends TranslationKeys<TSection>>(
  key: K,
  fallback: string,
  replacements?: TranslationReplacements,
) => string;
export type CommonTranslator = TranslationFunction<"common">;
export type HomeTranslator = TranslationFunction<"home">;

export const CATEGORY_LABEL_MAP = SUBSCRIPTION_CATEGORIES.reduce<Record<string, string>>((map, category) => {
  map[category.value] = category.label;
  return map;
}, {});

export const CATEGORY_TRANSLATION_KEYS: Record<string, TranslationKeys<'common'>> = {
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

export const ICON_TRANSLATION_KEYS: Record<string, TranslationKeys<'common'>> = {
  auto: 'iconLabelAuto',
  briefcase: 'iconLabelBriefcase',
  cloud: 'iconLabelCloud',
  creditCard: 'iconLabelCreditCard',
  trendingUp: 'iconLabelTrendingUp',
  tv: 'iconLabelTv',
  sparkles: 'iconLabelSparkles',
  heart: 'iconLabelHeart',
  graduationCap: 'iconLabelGraduationCap',
  code: 'iconLabelCode',
  globe: 'iconLabelGlobe',
  music: 'iconLabelMusic',
  gamepad: 'iconLabelGamepad',
  shield: 'iconLabelShield',
  camera: 'iconLabelCamera',
  shoppingBag: 'iconLabelShoppingBag',
  shapes: 'iconLabelShapes',
};

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  work: Briefcase,
  ops: Cloud,
  finance: CreditCard,
  growth: TrendingUp,
  media: Tv,
  ai: Sparkles,
  personal: Heart,
  custom: GraduationCap,
  other: Shapes,
};

/**
 * Per-category color identity. Each category gets a stable tint so the home
 * grid/list isn't a wall of identical indigo tiles — the eye gets rhythm.
 * Colors mirror the analytics donut palette (CHART_COLORS) so a category
 * looks the same across Home and Analytics. Tailwind utility strings so they
 * drop straight into className; the `accent` is used for left-borders / blobs.
 */
export type CategoryColor = { tile: string; text: string; accent: string; blob: string };

export const CATEGORY_COLOR_MAP: Record<string, CategoryColor> = {
  work: { tile: 'bg-indigo-500/12', text: 'text-indigo-600 dark:text-indigo-400', accent: 'border-l-indigo-500', blob: 'bg-indigo-500/15' },
  ops: { tile: 'bg-cyan-500/12', text: 'text-cyan-600 dark:text-cyan-400', accent: 'border-l-cyan-500', blob: 'bg-cyan-500/15' },
  finance: { tile: 'bg-violet-500/12', text: 'text-violet-600 dark:text-violet-400', accent: 'border-l-violet-500', blob: 'bg-violet-500/15' },
  growth: { tile: 'bg-pink-500/12', text: 'text-pink-600 dark:text-pink-400', accent: 'border-l-pink-500', blob: 'bg-pink-500/15' },
  media: { tile: 'bg-orange-500/12', text: 'text-orange-600 dark:text-orange-400', accent: 'border-l-orange-500', blob: 'bg-orange-500/15' },
  ai: { tile: 'bg-teal-500/12', text: 'text-teal-600 dark:text-teal-400', accent: 'border-l-teal-500', blob: 'bg-teal-500/15' },
  personal: { tile: 'bg-sky-500/12', text: 'text-sky-600 dark:text-sky-400', accent: 'border-l-sky-500', blob: 'bg-sky-500/15' },
  education: { tile: 'bg-amber-500/12', text: 'text-amber-600 dark:text-amber-400', accent: 'border-l-amber-500', blob: 'bg-amber-500/15' },
  custom: { tile: 'bg-primary/12', text: 'text-primary', accent: 'border-l-primary', blob: 'bg-primary/10' },
  other: { tile: 'bg-slate-500/12', text: 'text-slate-600 dark:text-slate-400', accent: 'border-l-slate-500', blob: 'bg-slate-500/15' },
};

export const getCategoryColor = (category: string): CategoryColor =>
  CATEGORY_COLOR_MAP[category] ?? CATEGORY_COLOR_MAP.other;

export type AccentVisual = {
  /** left-border / blob color class */
  accent: string;
  /** icon tile background class */
  tile: string;
  /** icon text color class */
  text: string;
};

/**
 * Resolve the visual treatment for a subscription. Status takes priority over
 * category color so semantic states (overdue / due-soon) always read first;
 * otherwise the card is tinted by its category for visual rhythm.
 */
export const getAccentVisual = (subscription: {
  isOverdue: boolean;
  isDueSoon: boolean;
  category: string;
}): AccentVisual => {
  if (subscription.isOverdue) {
    return { accent: 'border-l-destructive', tile: 'bg-destructive/10', text: 'text-destructive' };
  }
  if (subscription.isDueSoon) {
    return { accent: 'border-l-amber-500', tile: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400' };
  }
  const color = getCategoryColor(subscription.category);
  return { accent: color.accent, tile: color.tile, text: color.text };
};

export const SUBSCRIPTION_ICON_MAP: Record<string, LucideIcon> = {
  briefcase: Briefcase,
  cloud: Cloud,
  creditCard: CreditCard,
  trendingUp: TrendingUp,
  tv: Tv,
  sparkles: Sparkles,
  heart: Heart,
  graduationCap: GraduationCap,
  code: Code2,
  globe: Globe,
  music: Music,
  gamepad: Gamepad2,
  shield: Shield,
  camera: Camera,
  shoppingBag: ShoppingBag,
  shapes: Shapes,
};

export const CURRENCY_SYMBOLS: Record<string, string> = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  HKD: 'HK$',
  JPY: '¥',
  SGD: 'S$',
  GBP: '£',
};

export const getCurrencySymbol = (currency: string): string => CURRENCY_SYMBOLS[currency] ?? currency;

export type IconSelection = {
  value: string;
  label: string;
  Icon: LucideIcon;
};

export type SubscriptionCategoryOption = (typeof SUBSCRIPTION_CATEGORIES)[number];
export type SubscriptionCurrencyCode = (typeof SUBSCRIPTION_CURRENCIES)[number];
export type RenewalLanguageKey = keyof (typeof RENEWAL_LABELS)['monthly'];
export type SubscriptionIconOption = (typeof SUBSCRIPTION_ICON_OPTIONS)[number];

export const ICON_SELECTIONS: IconSelection[] = [
  { value: 'auto', label: 'Auto (Follow category)', Icon: Shapes },
  ...SUBSCRIPTION_ICON_OPTIONS.map((option: SubscriptionIconOption) => ({
    value: option.value,
    label: option.label,
    Icon: SUBSCRIPTION_ICON_MAP[option.value] ?? Shapes,
  })),
];

export const RENEWAL_LABELS: Record<string, { en: string; zh: string }> = {
  monthly: { en: "Monthly", zh: ZH_DICTIONARY.renewalLabels.monthly },
  quarterly: { en: "Quarterly", zh: ZH_DICTIONARY.renewalLabels.quarterly },
  semiannual: { en: "Semiannual", zh: ZH_DICTIONARY.renewalLabels.semiannual },
  annual: { en: "Annual", zh: ZH_DICTIONARY.renewalLabels.annual },
  custom: { en: "Custom", zh: ZH_DICTIONARY.renewalLabels.custom },
};

export const formatRenewalCountdown = (daysUntil: number | null, translateHome: HomeTranslator): string => {
  if (daysUntil === null) {
    return translateHome('countdownNoRenewal', 'No renewal date');
  }
  if (daysUntil < 0) {
    const daysOverdue = Math.abs(daysUntil);
    if (daysOverdue === 1) {
      return translateHome('countdownOverdueSingle', 'Overdue by 1 day');
    }
    return translateHome('countdownOverduePlural', 'Overdue by {{days}} days', { days: daysOverdue });
  }
  if (daysUntil === 0) {
    return translateHome('countdownDueToday', 'Due today');
  }
  if (daysUntil === 1) {
    return translateHome('countdownDueTomorrow', 'Due tomorrow');
  }
  return translateHome('countdownInDays', 'Due in {{days}} days', { days: daysUntil });
};

export const getDaysUntilRenewal = (isoDate: string | null): number | null => {
  if (!isoDate) {
    return null;
  }
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) {
    return null;
  }
  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const targetDate = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diffMs = targetDate.getTime() - startOfToday.getTime();
  return Math.round(diffMs / MS_PER_DAY);
};

export type DecoratedSubscription = Subscription & {
  normalizedAmount: number;
  monthlyAmount: number;
  displayAmount: string;
  categoryLabel: string;
  CategoryIcon: LucideIcon;
  daysUntilRenewal: number | null;
  isDueSoon: boolean;
  isOverdue: boolean;
  renewalCountdownLabel: string;
  renewalTypeLabel: string;
};

/**
 * 将订阅金额归一化到月度
 * @param amount 金额
 * @param renewalType 续费类型
 * @returns 月度金额
 */
export const normalizeToMonthly = (amount: number, renewalType: string): number => {
  switch (renewalType) {
    case 'monthly':
      return amount;
    case 'quarterly':
      return amount / 3;
    case 'semiannual':
      return amount / 6;
    case 'annual':
      return amount / 12;
    default:
      return amount;
  }
};

export const getTodayDateInputValue = () => new Date().toISOString().slice(0, 10);

/**
 * 根据续费类型计算下次续费日期
 * @param nextRenewalDate 当前的下次续费日期
 * @param renewalType 续费类型（monthly/quarterly/semiannual/annual）
 * @returns 延长一个周期后的新续费日期
 */
export const calculateNextRenewalDate = (nextRenewalDate: string, renewalType: string): string => {
  const current = new Date(nextRenewalDate);
  const next = new Date(current);

  switch (renewalType) {
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'semiannual':
      next.setMonth(next.getMonth() + 6);
      break;
    case 'annual':
      next.setFullYear(next.getFullYear() + 1);
      break;
    case 'custom':
      // 自定义周期默认按月处理
      next.setMonth(next.getMonth() + 1);
      break;
    default:
      next.setMonth(next.getMonth() + 1);
  }

  return next.toISOString();
};

export const createInitialFormValues = (): SubscriptionFormValues => ({
  name: '',
  category: 'work',
  icon: 'auto',
  amount: '99',
  currency: 'CNY',
  renewalType: 'monthly',
  nextRenewalAt: '',
  startedAt: getTodayDateInputValue(),
  essential: true,
  autoRenewal: false,
  isPaid: false,
  reminderLeadTimeDays: DEFAULT_REMINDER_LEAD_DAYS,
});
