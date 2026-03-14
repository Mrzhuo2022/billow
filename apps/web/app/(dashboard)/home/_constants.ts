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
