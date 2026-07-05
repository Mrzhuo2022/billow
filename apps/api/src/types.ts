export type SubscriptionPayload = {
  name: string;
  category: string;
  icon?: string | null;
  amount: number;
  currency: string;
  renewalType?: string;
  nextRenewalAt?: string;
  essential?: boolean;
  autoRenewal?: boolean;
  isPaid?: boolean;
  status?: string;
  createdAt?: string | null;
};

export type SubscriptionUpdatePayload = {
  name?: string;
  category?: string;
  icon?: string | null;
  amount?: number;
  currency?: string;
  renewalType?: string;
  nextRenewalAt?: string | null;
  essential?: boolean;
  autoRenewal?: boolean;
  isPaid?: boolean;
  status?: string;
  createdAt?: string | null;
};

export type SubscriptionRecord = {
  id: string;
  name: string;
  category: string;
  icon?: string | null;
  amount: number;
  currency: string;
  renewalType: string;
  nextRenewalAt?: string;
  essential: boolean;
  autoRenewal: boolean;
  isPaid: boolean;
  reminderLeadTimeDays?: number | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type ReminderRulePayload = {
  subscriptionId: string;
  leadTimeDays?: number;
  channels?: string[];
};

export type ReminderRuleRecord = {
  id: string;
  subscriptionId: string;
  leadTimeDays: number;
  channels: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ExportJobRecord =
  | { status: 'pending' | 'processing' }
  | { status: 'failed'; reason: string }
  | { status: 'completed'; downloadUrl: string; expiresAt: string };

export type CurrencyRateSnapshot = {
  base: string;
  rates: Record<string, number>;
};

export type AppDecorations = {
  reminderQueue?: {
    add: (name: string, data: Record<string, unknown>) => Promise<void> | void;
  };
  exportQueue?: {
    add: (name: string, data: Record<string, unknown>) => Promise<void> | void;
  };
  testingFxRates?: CurrencyRateSnapshot;
  testingExportJobs?: Record<string, ExportJobRecord>;
  testingStartedAt?: string;
  testingInsertedIds?: string[];
};

export const defaultFxRates: CurrencyRateSnapshot = {
  base: 'CNY',
  rates: {
    CNY: 1,
  },
};

export const getDecoratedApp = (app: unknown): AppDecorations => app as AppDecorations;
