import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is required to start the API");
}

// TLS is opt-in via the connection string (`sslmode=require`), as Neon and
// other hosted Postgres providers require. When the flag is present we verify
// the server certificate (rejectUnauthorized: true) rather than disabling
// verification — the old `rejectUnauthorized: false` enabled MITM attacks.
// Local dev without TLS in the connection string gets `ssl: undefined`, so a
// plain local Postgres still works.
const enableSsl = connectionString.includes("sslmode=require");

export const pool = new Pool({
  connectionString,
  ssl: enableSsl ? { rejectUnauthorized: true } : undefined,
});

export type SubscriptionRow = {
  id: string;
  user_id: string;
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
  reminder_lead_time_days: number | null;
  status: string;
  created_at: string;
  updated_at: string;
};

export const subscriptionColumns = [
  "id",
  "user_id",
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
  "reminder_lead_time_days",
  "status",
  "created_at",
  "updated_at",
].join(", ");

export type ReminderRuleRow = {
  id: string;
  subscription_id: string;
  lead_time_days: number;
  channels: string[];
  active: boolean;
  created_at: string;
  updated_at: string;
};

export const reminderRuleColumns = [
  "id",
  "subscription_id",
  "lead_time_days",
  "channels",
  "active",
  "created_at",
  "updated_at",
].join(", ");
