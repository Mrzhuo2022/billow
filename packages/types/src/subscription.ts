import type {
  ReminderChannel,
  RenewalTypeValue,
  SubscriptionCategoryValue,
  SubscriptionCurrency,
  SubscriptionIconValue,
  SubscriptionStatus,
} from './config';

// Subscription Types
export type Subscription = {
  id: string;
  name: string;
  category: SubscriptionCategoryValue | (string & {});
  icon?: SubscriptionIconValue | (string & {}) | null;
  amount: number;
  currency: SubscriptionCurrency | (string & {});
  renewalType: RenewalTypeValue | (string & {});
  nextRenewalAt?: string;
  essential: boolean;
  autoRenewal: boolean;
  isPaid: boolean;
  status: SubscriptionStatus | (string & {});
  createdAt: string;
  updatedAt: string;
  reminderRuleId?: string | null;
  reminderLeadTimeDays?: number | null;
  reminderChannels?: ReminderChannel[] | null;
};

export type ReminderRule = {
  id: string;
  subscriptionId: string;
  leadTimeDays: number;
  channels: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ReminderPreferenceInput = {
  leadTimeDays: number | null;
  channels?: string[];
};

export type CreateSubscriptionInput = {
  name: string;
  category: string;
  icon?: string | null;
  amount: number;
  currency: string;
  renewalType: string;
  nextRenewalAt?: string | null;
  essential: boolean;
  autoRenewal: boolean;
  isPaid: boolean;
  createdAt?: string | null;
  reminderPreference?: ReminderPreferenceInput;
};

export type UpdateSubscriptionInput = Partial<{
  name: string;
  category: string;
  icon: string | null;
  amount: number;
  currency: string;
  renewalType: string;
  nextRenewalAt: string | null;
  essential: boolean;
  autoRenewal: boolean;
  isPaid: boolean;
  status: string;
  createdAt?: string | null;
  reminderLeadTimeDays?: number | null;
  reminderPreference?: ReminderPreferenceInput | null;
}>;

// Analytics Types
export type AnalyticsSummary = {
  totalMonthly: number;
  totalYearly: number;
  activeCount: number;
  essentialCount: number;
  dueSoonCount: number;
  byCategory: Record<string, { count: number; total: number }>;
  byCurrency: Record<string, { count: number; total: number }>;
};
