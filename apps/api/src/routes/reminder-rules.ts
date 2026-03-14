
import { pool, reminderRuleColumns, subscriptionColumns, type ReminderRuleRow, type SubscriptionRow } from '../db';
import { mapReminderRuleRow, mapRowToSubscription } from '../mappers';
import { getDecoratedApp } from '../types';

import type { ReminderRulePayload, ReminderRuleRecord, SubscriptionRecord } from '../types';
import type { FastifyPluginAsync } from 'fastify';

const reminderRuleRoutes: FastifyPluginAsync = async (fastify) => {
  const getSubscriptionById = async (id: string): Promise<SubscriptionRecord | undefined> => {
    const query = `SELECT ${subscriptionColumns} FROM subscriptions WHERE id = $1 LIMIT 1`;
    const { rows } = await pool.query<SubscriptionRow>(query, [id]);
    const row = rows[0];
    return row ? mapRowToSubscription(row) : undefined;
  };

  const getReminderRuleById = async (id: string): Promise<ReminderRuleRecord | undefined> => {
    const query = `SELECT ${reminderRuleColumns} FROM reminder_rules WHERE id = $1 LIMIT 1`;
    const { rows } = await pool.query<ReminderRuleRow>(query, [id]);
    const row = rows[0];
    return row ? mapReminderRuleRow(row) : undefined;
  };

  const getLatestReminderRuleForSubscription = async (
    subscriptionId: string,
  ): Promise<ReminderRuleRecord | undefined> => {
    const query = `
      SELECT ${reminderRuleColumns}
      FROM reminder_rules
      WHERE subscription_id = $1
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const { rows } = await pool.query<ReminderRuleRow>(query, [subscriptionId]);
    const row = rows[0];
    return row ? mapReminderRuleRow(row) : undefined;
  };

  fastify.get('/reminder-rules', async (request, reply) => {
    const query = (request.query ?? {}) as { subscriptionId?: string };
    const values: unknown[] = [];
    const conditions: string[] = [];

    if (query.subscriptionId) {
      conditions.push(`subscription_id = $${values.length + 1}`);
      values.push(query.subscriptionId);
    }

    conditions.push('active = true');

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const statement = `SELECT ${reminderRuleColumns} FROM reminder_rules ${whereClause} ORDER BY created_at DESC`;

    const { rows } = await pool.query<ReminderRuleRow>(statement, values);
    const mapped = rows.map(mapReminderRuleRow);

    return reply.send({ data: mapped });
  });

  fastify.post('/reminder-rules', async (request, reply) => {
    const payload = request.body as ReminderRulePayload | undefined;

    if (!payload || typeof payload.subscriptionId !== 'string') {
      return reply.code(400).send({ message: 'Invalid reminder rule payload' });
    }

    const subscription = await getSubscriptionById(payload.subscriptionId);
    if (!subscription) {
      return reply.code(404).send({ message: 'Subscription not found' });
    }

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

    const { rowCount } = await pool.query('DELETE FROM reminder_rules WHERE id = $1', [id]);

    if (rowCount === 0) {
      return reply.code(404).send({ message: 'Reminder rule not found' });
    }

    return reply.code(204).send();
  });

  fastify.post('/reminders/preview', async (request, reply) => {
    const payload = request.body as { subscriptionId?: string; reminderRuleId?: string } | undefined;

    if (!payload || typeof payload.subscriptionId !== 'string') {
      return reply.code(400).send({ message: 'Invalid preview payload' });
    }

    const subscription = await getSubscriptionById(payload.subscriptionId);
    if (!subscription) {
      return reply.code(404).send({ message: 'Subscription not found' });
    }

    let rule: ReminderRuleRecord | undefined;
    if (payload.reminderRuleId) {
      rule = await getReminderRuleById(payload.reminderRuleId);
    }

    if (!rule) {
      rule = await getLatestReminderRuleForSubscription(subscription.id);
    }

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
