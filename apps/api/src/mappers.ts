import type { ReminderRuleRow, SubscriptionRow } from './db';
import type { ReminderRuleRecord, SubscriptionRecord } from './types';

export const mapRowToSubscription = (row: SubscriptionRow): SubscriptionRecord => ({
  id: row.id,
  name: row.name,
  category: row.category,
  icon: row.icon ?? undefined,
  amount: Number.parseFloat(row.amount),
  currency: row.currency,
  renewalType: row.renewal_type,
  nextRenewalAt: row.next_renewal_at ? new Date(row.next_renewal_at).toISOString() : undefined,
  essential: row.essential,
  autoRenewal: row.auto_renewal,
  isPaid: row.is_paid,
  reminderLeadTimeDays: row.reminder_lead_time_days,
  status: row.status,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
});

export const mapReminderRuleRow = (row: ReminderRuleRow): ReminderRuleRecord => ({
  id: row.id,
  subscriptionId: row.subscription_id,
  leadTimeDays: row.lead_time_days,
  channels: Array.isArray(row.channels) ? row.channels : [],
  active: row.active,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
});
