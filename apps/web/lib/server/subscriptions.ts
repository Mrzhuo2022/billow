import type { Subscription } from "@/lib/subscriptions/types";

export type SubscriptionRow = {
  id: string;
  name: string;
  category: string;
  icon: string | null;
  amount: string;
  currency: string;
  renewal_type: string;
  next_renewal_at: string | null;
  essential: boolean;
  auto_renewal: boolean;
  is_paid: boolean;
  status: string;
  reminder_lead_time_days: number | null;
  created_at: string;
  updated_at: string;
};

export const subscriptionColumns = [
  "id",
  "name",
  "category",
  "icon",
  "amount",
  "currency",
  "renewal_type",
  "next_renewal_at",
  "essential",
  "auto_renewal",
  "is_paid",
  "status",
  "reminder_lead_time_days",
  "created_at",
  "updated_at",
] as const;

export const subscriptionColumnSelection = subscriptionColumns.join(", ");

export const mapRowToSubscription = (row: SubscriptionRow): Subscription => ({
  id: row.id,
  name: row.name,
  category: row.category,
  icon: row.icon,
  amount: Number.parseFloat(row.amount),
  currency: row.currency,
  renewalType: row.renewal_type,
  nextRenewalAt: row.next_renewal_at ?? undefined,
  essential: row.essential,
  autoRenewal: row.auto_renewal,
  isPaid: row.is_paid,
  status: row.status,
  reminderLeadTimeDays: row.reminder_lead_time_days ?? undefined,
  createdAt: new Date(row.created_at).toISOString(),
  updatedAt: new Date(row.updated_at).toISOString(),
});

export const normalizeNextRenewalInput = (
  value: unknown,
): { normalized: string | null; error?: string } => {
  if (typeof value === "string" && value.trim().length > 0) {
    const trimmed = value.trim();
    
    // If it's already in ISO format (includes time), use as is
    if (trimmed.includes('T') || trimmed.includes('t')) {
      const parsed = new Date(trimmed);
      if (Number.isNaN(parsed.getTime())) {
        return { normalized: null, error: "Invalid subscription next renewal date" };
      }
      return { normalized: parsed.toISOString() };
    }
    
    // For date-only strings (YYYY-MM-DD), preserve the date without timezone conversion
    const dateOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (dateOnlyRegex.test(trimmed)) {
      // Validate the date is valid
      const parsed = new Date(trimmed + 'T00:00:00.000Z');
      if (Number.isNaN(parsed.getTime())) {
        return { normalized: null, error: "Invalid subscription next renewal date" };
      }
      // Return ISO string at midnight UTC to preserve the date
      return { normalized: trimmed + 'T00:00:00.000Z' };
    }
    
    // Fallback for other formats
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
      return { normalized: null, error: "Invalid subscription next renewal date" };
    }

    return { normalized: parsed.toISOString() };
  }

  if (value === null || value === undefined) {
    return { normalized: null };
  }

  return { normalized: null, error: "Invalid subscription next renewal date" };
};
