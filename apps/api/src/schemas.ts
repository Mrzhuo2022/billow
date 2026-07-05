import {
  RENEWAL_TYPES,
  SUBSCRIPTION_CURRENCIES,
  SUBSCRIPTION_STATUSES,
} from '@billow/types';

import { z } from 'zod';

// Schemas derived from the @billow/types enums so the API cannot drift from
// the canonical set of currencies / renewal types / statuses the rest of the
// monorepo ships with. Each tuple is frozen (`as const`), so z.enum narrows
// to exactly those members at compile time.

const currencies = z.enum(SUBSCRIPTION_CURRENCIES);
const renewalTypes = z.enum(RENEWAL_TYPES.map((r) => r.value) as [string, ...string[]]);
const statuses = z.enum(SUBSCRIPTION_STATUSES);

// Icons are validated by `validateIcon` in the route layer (it enforces the
// preset allow-list and returns a 422 for unknown values, which the web app
// relies on). Here we only assert shape: a string, null (to clear), or
// absent. The enum membership check happens after Zod passes.
const icon = z.union([z.string(), z.null()]).optional();

export const createSubscriptionSchema = z.object({
  name: z.string().trim().min(1, 'Invalid subscription name'),
  category: z.string().trim().min(1, 'Invalid subscription category'),
  icon,
  amount: z.number().finite().nonnegative(),
  currency: currencies,
  renewalType: renewalTypes.optional(),
  // Loose string here on purpose: `normalizeDate` (route layer) handles the
  // detailed parsing so existing clients sending non-strict ISO strings keep
  // working. The Zod layer only enforces "it's a string".
  nextRenewalAt: z.string().optional(),
  essential: z.boolean().optional(),
  autoRenewal: z.boolean().optional(),
  isPaid: z.boolean().optional(),
  status: statuses.optional(),
  createdAt: z.union([z.string(), z.null()]).optional(),
});

export const updateSubscriptionSchema = z
  .object({
    name: z.string().trim().min(1, 'Invalid subscription name'),
    category: z.string().trim().min(1, 'Invalid subscription category'),
    icon,
    amount: z.number().finite().nonnegative(),
    currency: currencies,
    renewalType: renewalTypes,
    nextRenewalAt: z.union([z.string(), z.null()]),
    essential: z.boolean(),
    autoRenewal: z.boolean(),
    isPaid: z.boolean(),
    status: statuses,
    createdAt: z.union([z.string(), z.null()]),
  })
  .partial();

export const createReminderRuleSchema = z.object({
  subscriptionId: z.string().min(1, 'Invalid reminder rule payload'),
  leadTimeDays: z.number().int().min(0).max(90).optional(),
  channels: z.array(z.enum(['push', 'email'])).optional(),
});

export const previewReminderSchema = z.object({
  subscriptionId: z.string().min(1, 'Invalid preview payload'),
  reminderRuleId: z.string().optional(),
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
export type CreateReminderRuleInput = z.infer<typeof createReminderRuleSchema>;
export type PreviewReminderInput = z.infer<typeof previewReminderSchema>;

/**
 * Run a Zod schema and return either the parsed value or the first human-
 * readable error message. Routes use this in place of the old hand-rolled
 * `typeof` checks; field-specific normalization (dates, icons) still happens
 * afterwards against the now-typed value.
 */
export const validate = <T>(
  schema: z.ZodType<T>,
  value: unknown,
):
  | { ok: true; value: T }
  | { ok: false; status: 400; message: string } => {
  const result = schema.safeParse(value);
  if (result.success) {
    return { ok: true, value: result.data };
  }
  const firstIssue = result.error.issues[0];
  const message = firstIssue?.message ?? 'Invalid request payload';
  return { ok: false, status: 400, message };
};
