
import { pool, reminderRuleColumns, subscriptionColumns, type ReminderRuleRow, type SubscriptionRow } from '../db';
import { mapReminderRuleRow, mapRowToSubscription } from '../mappers';
import { getDecoratedApp } from '../types';
import { requireUserId } from '../user';

import type { ReminderRulePayload, ReminderRuleRecord } from '../types';
import type { FastifyPluginAsync } from 'fastify';

// `reminderRuleColumns` is the bare, un-aliased list used for single-table
// queries. When we JOIN subscriptions to enforce ownership, both tables share
// column names (id, created_at, updated_at) and Postgres rejects a bare `id`
// as ambiguous. This prefixed list keeps the SELECT deterministic under JOIN.
const reminderRuleColumnsAliased = [
  'reminder_rules.id',
  'reminder_rules.subscription_id',
  'reminder_rules.lead_time_days',
  'reminder_rules.channels',
  'reminder_rules.active',
  'reminder_rules.created_at',
  'reminder_rules.updated_at',
].join(', ');

const reminderRuleRoutes: FastifyPluginAsync = async (fastify) => {
  // Resolve a subscription only if it belongs to the caller. Returns undefined
  // for both "not found" and "belongs to someone else" so IDOR attempts yield
  // the same 404 as a missing row.
  const getSubscriptionForUser = async (
    id: string,
    userId: string,
  ): Promise<SubscriptionRow | undefined> => {
    const query = `SELECT ${subscriptionColumns} FROM subscriptions WHERE id = $1 AND user_id = $2 LIMIT 1`;
    const { rows } = await pool.query<SubscriptionRow>(query, [id, userId]);
    return rows[0];
  };

  const getReminderRuleForUser = async (
    id: string,
    userId: string,
  ): Promise<ReminderRuleRow | undefined> => {
    // Join through subscriptions so callers can only fetch rules attached to
    // their own subscriptions.
    const query = `
      SELECT ${reminderRuleColumnsAliased}
      FROM reminder_rules
      JOIN subscriptions ON subscriptions.id = reminder_rules.subscription_id
      WHERE reminder_rules.id = $1 AND subscriptions.user_id = $2
      LIMIT 1
    `;
    const { rows } = await pool.query<ReminderRuleRow>(query, [id, userId]);
    return rows[0];
  };

  const getLatestReminderRuleForSubscription = async (
    subscriptionId: string,
    userId: string,
  ): Promise<ReminderRuleRow | undefined> => {
    const query = `
      SELECT ${reminderRuleColumnsAliased}
      FROM reminder_rules
      JOIN subscriptions ON subscriptions.id = reminder_rules.subscription_id
      WHERE reminder_rules.subscription_id = $1 AND subscriptions.user_id = $2
      ORDER BY reminder_rules.created_at DESC
      LIMIT 1
    `;
    const { rows } = await pool.query<ReminderRuleRow>(query, [subscriptionId, userId]);
    return rows[0];
  };

  fastify.get('/reminder-rules', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;

    const query = (request.query ?? {}) as { subscriptionId?: string };
    const values: unknown[] = [userId];
    const conditions: string[] = ['subscriptions.user_id = $1'];

    if (query.subscriptionId) {
      values.push(query.subscriptionId);
      conditions.push(`reminder_rules.subscription_id = $${values.length}`);
    }

    conditions.push('reminder_rules.active = true');

    const statement = `
      SELECT ${reminderRuleColumnsAliased}
      FROM reminder_rules
      JOIN subscriptions ON subscriptions.id = reminder_rules.subscription_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY reminder_rules.created_at DESC
    `;

    const { rows } = await pool.query<ReminderRuleRow>(statement, values);
    const mapped = rows.map(mapReminderRuleRow);

    return reply.send({ data: mapped });
  });

  fastify.post('/reminder-rules', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;

    const payload = request.body as ReminderRulePayload | undefined;

    if (!payload || typeof payload.subscriptionId !== 'string') {
      return reply.code(400).send({ message: 'Invalid reminder rule payload' });
    }

    const subscriptionRow = await getSubscriptionForUser(payload.subscriptionId, userId);
    if (!subscriptionRow) {
      return reply.code(404).send({ message: 'Subscription not found' });
    }
    const subscription = mapRowToSubscription(subscriptionRow);

    const leadTimeDays = typeof payload.leadTimeDays === 'number' ? payload.leadTimeDays : 0;
    if (!Number.isInteger(leadTimeDays) || leadTimeDays < 0 || leadTimeDays > 90) {
      return reply.code(400).send({ message: 'Invalid reminder lead time' });
    }
    const requestedChannels = Array.isArray(payload.channels) ? payload.channels : [];
    const filteredChannels = requestedChannels.filter((channel) => channel === 'push' || channel === 'email');
    const channels = filteredChannels.length > 0 ? filteredChannels : ['push'];

    const insertQuery = `
      INSERT INTO reminder_rules (id, subscription_id, lead_time_days, channels, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, NOW())
      ON CONFLICT (subscription_id, lead_time_days)
      DO UPDATE SET channels = EXCLUDED.channels, updated_at = NOW(), active = true
      RETURNING ${reminderRuleColumns};
    `;

    const { rows } = await pool.query<ReminderRuleRow>(insertQuery, [subscription.id, leadTimeDays, channels]);
    const row = rows[0];

    if (!row) {
      return reply.code(500).send({ message: 'Failed to create reminder rule' });
    }

    return reply.code(201).send(mapReminderRuleRow(row));
  });

  fastify.delete('/reminder-rules/:id', async (request, reply) => {
    const { id } = request.params as { id?: string };

    if (!id) {
      return reply.code(400).send({ message: 'Reminder rule id is required' });
    }

    const userId = await requireUserId(request, reply);
    if (!userId) return;

    // Delete scoped to the caller's subscriptions; a rule that belongs to
    // another user is treated as "not found".
    const { rowCount } = await pool.query(
      `DELETE FROM reminder_rules
       WHERE id = $1
         AND EXISTS (
           SELECT 1 FROM subscriptions
           WHERE subscriptions.id = reminder_rules.subscription_id
             AND subscriptions.user_id = $2
         )`,
      [id, userId],
    );

    if (rowCount === 0) {
      return reply.code(404).send({ message: 'Reminder rule not found' });
    }

    return reply.code(204).send();
  });

  fastify.post('/reminders/preview', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;

    const payload = request.body as { subscriptionId?: string; reminderRuleId?: string } | undefined;

    if (!payload || typeof payload.subscriptionId !== 'string') {
      return reply.code(400).send({ message: 'Invalid preview payload' });
    }

    const subscriptionRow = await getSubscriptionForUser(payload.subscriptionId, userId);
    if (!subscriptionRow) {
      return reply.code(404).send({ message: 'Subscription not found' });
    }
    const subscription = mapRowToSubscription(subscriptionRow);

    let ruleRow: ReminderRuleRow | undefined;
    if (payload.reminderRuleId) {
      ruleRow = await getReminderRuleForUser(payload.reminderRuleId, userId);
    }

    if (!ruleRow) {
      ruleRow = await getLatestReminderRuleForSubscription(subscription.id, userId);
    }

    const rule: ReminderRuleRecord | undefined = ruleRow ? mapReminderRuleRow(ruleRow) : undefined;

    const channels = rule?.channels ?? ['push'];
    const reminderRuleId = rule?.id ?? payload.reminderRuleId ?? null;
    const renewalDateSegment = subscription.nextRenewalAt
      ? new Date(subscription.nextRenewalAt).toISOString().slice(0, 10)
      : 'soon';

    const subject = `Reminder: ${subscription.name} renews soon`;
    const bodyParts = [
      `Your subscription ${subscription.name} renews on ${renewalDateSegment}.`,
      `Amount: ${subscription.amount} ${subscription.currency}.`,
      `Channels: ${channels.join(', ')}.`,
    ];
    const body = bodyParts.join(' ');

    const decorated = getDecoratedApp(fastify);
    const queue = decorated.reminderQueue;
    if (queue?.add) {
      await queue.add('reminder:dispatch', {
        subscriptionId: subscription.id,
        reminderRuleId,
        channels,
        nextRenewalAt: subscription.nextRenewalAt,
      });
    }

    return reply.send({ channels, subject, body });
  });
};

export default reminderRuleRoutes;
