// Configuration Constants
export const SUBSCRIPTION_CATEGORIES = [
  { value: 'work', label: 'Productivity' },
  { value: 'ops', label: 'Cloud & Hosting' },
  { value: 'finance', label: 'Finance' },
  { value: 'growth', label: 'Marketing' },
  { value: 'media', label: 'Entertainment' },
  { value: 'ai', label: 'AI' },
  { value: 'personal', label: 'Lifestyle' },
  { value: 'education', label: 'Education' },
  { value: 'custom', label: 'Custom' },
  { value: 'other', label: 'Other' },
] as const;

export type SubscriptionCategoryValue = (typeof SUBSCRIPTION_CATEGORIES)[number]['value'];

export const SUBSCRIPTION_CURRENCIES = ['CNY', 'USD', 'EUR', 'HKD', 'JPY', 'SGD', 'GBP'] as const;
export type SubscriptionCurrency = (typeof SUBSCRIPTION_CURRENCIES)[number];

export const RMB_CONVERSION_RATES: Record<string, number> = {
  CNY: 1,
  USD: 7.2,
  EUR: 7.8,
  GBP: 9,
  HKD: 0.92,
  JPY: 0.051,
  SGD: 5.3,
};

export const RENEWAL_TYPES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'semiannual', label: 'Semi-Annual' },
  { value: 'annual', label: 'Annual' },
  { value: 'custom', label: 'Custom' },
] as const;

export type RenewalTypeValue = (typeof RENEWAL_TYPES)[number]['value'];

export const RENEWAL_DIVISORS: Record<string, number> = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  annual: 12,
  custom: 1,
};

export const REMINDER_CHANNELS = ['push', 'email'] as const;
export type ReminderChannel = (typeof REMINDER_CHANNELS)[number];

export const SUBSCRIPTION_STATUSES = ['active', 'cancelled', 'expired', 'pending'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

// Icon options with labels for UI
export const SUBSCRIPTION_ICON_OPTIONS = [
  { value: 'briefcase', label: 'Productivity' },
  { value: 'cloud', label: 'Cloud' },
  { value: 'creditCard', label: 'Finance' },
  { value: 'trendingUp', label: 'Marketing' },
  { value: 'tv', label: 'Entertainment' },
  { value: 'sparkles', label: 'AI' },
  { value: 'heart', label: 'Lifestyle' },
  { value: 'graduationCap', label: 'Education' },
  { value: 'code', label: 'Developer' },
  { value: 'globe', label: 'Web' },
  { value: 'music', label: 'Music' },
  { value: 'gamepad', label: 'Gaming' },
  { value: 'shield', label: 'Security' },
  { value: 'camera', label: 'Photo & Video' },
  { value: 'shoppingBag', label: 'Shopping' },
  { value: 'shapes', label: 'Other' },
] as const;

export type SubscriptionIconValue = (typeof SUBSCRIPTION_ICON_OPTIONS)[number]['value'];
