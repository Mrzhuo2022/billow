// Re-export shared constants from @billow/types
export {
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_CURRENCIES,
  RMB_CONVERSION_RATES,
  RENEWAL_TYPES,
  RENEWAL_DIVISORS,
  REMINDER_CHANNELS,
  SUBSCRIPTION_STATUSES,
  SUBSCRIPTION_ICON_OPTIONS,
} from '@billow/types';

export type {
  SubscriptionCategoryValue,
  SubscriptionCurrency,
  RenewalTypeValue,
  ReminderChannel,
  SubscriptionStatus,
  SubscriptionIconValue,
} from '@billow/types';

import { SUBSCRIPTION_ICON_OPTIONS, type SubscriptionCurrency, type SubscriptionIconValue } from '@billow/types';

// Web-specific constants
export const SUBSCRIPTION_CATEGORY_ENUM = [
  "work",
  "ops",
  "finance",
  "growth",
  "media",
  "ai",
  "personal",
  "custom",
  "other",
] as const;

export const SUBSCRIPTION_ICON_VALUES: SubscriptionIconValue[] = SUBSCRIPTION_ICON_OPTIONS.map((option) => option.value);

export const CURRENCY_LABEL_MAP: Record<SubscriptionCurrency, string> = {
  CNY: "CNY — Chinese Yuan",
  USD: "USD — US Dollar",
  EUR: "EUR — Euro",
  HKD: "HKD — Hong Kong Dollar",
  JPY: "JPY — Japanese Yen",
  SGD: "SGD — Singapore Dollar",
  GBP: "GBP — British Pound",
};

export const SUBSCRIPTIONS_QUERY_KEY = ["subscriptions"] as const;
