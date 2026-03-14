import { pool } from './db';

let ensuredSubscriptionIconColumn = false;
let ensuredReminderRuleActiveColumn = false;
let ensuredReminderRuleUniqueConstraint = false;

export const ensureSubscriptionIconColumn = async () => {
  if (ensuredSubscriptionIconColumn) {
    return;
  }

  const checkQuery = `
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'subscriptions'
      AND column_name = 'icon'
    LIMIT 1
  `;

  const { rowCount } = await pool.query(checkQuery);

  if (rowCount === 0) {
    await pool.query(`ALTER TABLE subscriptions ADD COLUMN icon TEXT`);
  }

  ensuredSubscriptionIconColumn = true;
};

export const ensureReminderRuleActiveColumn = async () => {
  if (ensuredReminderRuleActiveColumn) {
    return;
  }

  const checkQuery = `
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'reminder_rules'
      AND column_name = 'active'
    LIMIT 1
  `;

  const { rowCount } = await pool.query(checkQuery);

  if (rowCount === 0) {
    await pool.query(`ALTER TABLE reminder_rules ADD COLUMN active BOOLEAN DEFAULT true`);
    await pool.query(`UPDATE reminder_rules SET active = true WHERE active IS NULL`);
  }

  ensuredReminderRuleActiveColumn = true;
};

export const ensureReminderRuleLeadTimeConstraint = async () => {
  if (ensuredReminderRuleUniqueConstraint) {
    return;
  }

  const checkQuery = `
    SELECT 1
    FROM pg_catalog.pg_constraint c
    JOIN pg_catalog.pg_class t ON c.conrelid = t.oid
    JOIN pg_catalog.pg_namespace n ON t.relnamespace = n.oid
    WHERE t.relname = 'reminder_rules'
      AND n.nspname = current_schema()
      AND c.contype = 'u'
      AND c.conname = 'reminder_rules_subscription_id_lead_time_days_key'
    LIMIT 1
  `;

  const { rowCount } = await pool.query(checkQuery);

  if (rowCount === 0) {
    try {
      await pool.query(
        `ALTER TABLE reminder_rules ADD CONSTRAINT reminder_rules_subscription_id_lead_time_days_key UNIQUE (subscription_id, lead_time_days)`,
      );
    } catch (e: unknown) {
      const code = (e as { code?: string }).code;
      // 42P07 = relation already exists (e.g. Prisma created the unique index)
      if (code !== '42P07') throw e;
    }
  }

  ensuredReminderRuleUniqueConstraint = true;
};
