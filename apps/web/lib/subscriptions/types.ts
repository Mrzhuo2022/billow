// Re-export shared types from @billow/types
export type {
  Subscription,
  ReminderRule,
  CreateSubscriptionInput,
  UpdateSubscriptionInput,
  AnalyticsSummary,
  User,
  Session,
  SubscriptionIconValue,
} from '@billow/types';

// Web-specific types (not in shared package yet)
export type ReminderPreferenceInput = {
  leadTimeDays: number | null;
  channels?: string[];
};
