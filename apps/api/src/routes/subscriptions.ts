
import { pool, subscriptionColumns, type SubscriptionRow } from '../db';
import { mapRowToSubscription } from '../mappers';
import { getDecoratedApp } from '../types';
import { resolveUserId } from '../user';
import { normalizeDate, validateIcon } from '../validation';

import type { SubscriptionPayload, SubscriptionRecord, SubscriptionUpdatePayload } from '../types';
import type { FastifyPluginAsync } from 'fastify';

const subscriptionRoutes: FastifyPluginAsync = async (fastify) => {
  const getSubscriptionById = async (id: string): Promise<SubscriptionRecord | undefined> => {
    const query = `SELECT ${subscriptionColumns} FROM subscriptions WHERE id = $1 LIMIT 1`;
    const { rows } = await pool.query<SubscriptionRow>(query, [id]);
    const row = rows[0];
    return row ? mapRowToSubscription(row) : undefined;
  };

  fastify.post('/subscriptions', async (request, reply) => {
    const payload = request.body as SubscriptionPayload | undefined;

    if (
      !payload ||
      typeof payload.name !== 'string' ||
      !payload.name.trim() ||
      typeof payload.category !== 'string' ||
      typeof payload.amount !== 'number' ||
      Number.isNaN(payload.amount) ||
      typeof payload.currency !== 'string'
    ) {
      return reply.code(400).send({ message: 'Invalid subscription payload' });
    }

    const nextRenewalResult = normalizeDate(payload.nextRenewalAt, 'next renewal date');
    if ('error' in nextRenewalResult) {
      return reply.code(400).send({ message: nextRenewalResult.error });
    }
    const normalizedNextRenewal = nextRenewalResult.value;

    const iconResult = validateIcon(payload.icon as string | null | undefined);
    if ('error' in iconResult) {
      return reply.code(422).send({ message: iconResult.error });
    }
    const iconValue = iconResult.value;

    let normalizedCreatedAt: string | null = null;
    if (Object.prototype.hasOwnProperty.call(payload, 'createdAt')) {
      const createdAtResult = normalizeDate(payload.createdAt, 'creation date');
      if ('error' in createdAtResult) {
        return reply.code(400).send({ message: createdAtResult.error });
      }
      normalizedCreatedAt = createdAtResult.value;
    }

    const userId = await resolveUserId();

    const insertQuery = `
      INSERT INTO subscriptions (id, user_id, name, category, icon, amount, currency, renewal_type, next_renewal_at, essential, status, created_at, updated_at)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, COALESCE($11::timestamptz, NOW()), NOW())
      RETURNING ${subscriptionColumns};
    `;

    const values = [
      userId,
      payload.name.trim(),
      payload.category,
      iconValue,
      payload.amount,
      payload.currency,
      payload.renewalType ?? 'monthly',
      normalizedNextRenewal,
      payload.essential ?? false,
      payload.status ?? 'active',
      normalizedCreatedAt,
    ];

    const { rows } = await pool.query<SubscriptionRow>(insertQuery, values);
    const row = rows[0];

    if (!row) {
      return reply.code(500).send({ message: 'Failed to create subscription' });
    }

    const record = mapRowToSubscription(row);
    const decorated = getDecoratedApp(fastify);
    if (decorated.testingInsertedIds) {
      decorated.testingInsertedIds.push(record.id);
    }
    return reply.code(201).send(record);
  });

  fastify.get('/subscriptions', async (request, reply) => {
    const userId = await resolveUserId();
    const { rows } = await pool.query<SubscriptionRow>(
      `SELECT ${subscriptionColumns} FROM subscriptions WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId],
    );

    return reply.send({ data: rows.map(mapRowToSubscription) });
  });

  fastify.get('/subscriptions/:id', async (request, reply) => {
    const { id } = request.params as { id?: string };

    if (!id) {
      return reply.code(400).send({ message: 'Subscription id is required' });
    }

    const subscription = await getSubscriptionById(id);

    if (!subscription) {
      return reply.code(404).send({ message: 'Subscription not found' });
    }

    return reply.send(subscription);
  });

  fastify.patch('/subscriptions/:id', async (request, reply) => {
    const { id } = request.params as { id?: string };
    const payload = request.body as SubscriptionUpdatePayload | undefined;

    if (!id) {
      return reply.code(400).send({ message: 'Subscription id is required' });
    }

    if (!payload || Object.keys(payload).length === 0) {
      return reply.code(400).send({ message: 'No fields provided for update' });
    }

    const setFragments: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (Object.prototype.hasOwnProperty.call(payload, 'name')) {
      if (typeof payload.name !== 'string' || !payload.name.trim()) {
        return reply.code(400).send({ message: 'Invalid subscription name' });
      }

      setFragments.push(`name = $${paramIndex}`);
      values.push(payload.name.trim());
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'category')) {
      if (typeof payload.category !== 'string' || !payload.category.trim()) {
        return reply.code(400).send({ message: 'Invalid subscription category' });
      }

      setFragments.push(`category = $${paramIndex}`);
      values.push(payload.category.trim());
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'icon')) {
      // Explicit undefined with hasOwnProperty means malformed payload
      if (payload.icon === undefined) {
        return reply.code(400).send({ message: 'Invalid subscription icon' });
      }
      const iconResult = validateIcon(payload.icon);
      if ('error' in iconResult) {
        return reply.code(422).send({ message: iconResult.error });
      }

      setFragments.push(`icon = $${paramIndex}`);
      values.push(iconResult.value);
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'amount')) {
      if (typeof payload.amount !== 'number' || Number.isNaN(payload.amount)) {
        return reply.code(400).send({ message: 'Invalid subscription amount' });
      }

      setFragments.push(`amount = $${paramIndex}`);
      values.push(payload.amount);
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'currency')) {
      if (typeof payload.currency !== 'string' || !payload.currency.trim()) {
        return reply.code(400).send({ message: 'Invalid subscription currency' });
      }

      setFragments.push(`currency = $${paramIndex}`);
      values.push(payload.currency.trim());
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'renewalType')) {
      if (typeof payload.renewalType !== 'string' || !payload.renewalType.trim()) {
        return reply.code(400).send({ message: 'Invalid subscription renewal type' });
      }

      setFragments.push(`renewal_type = $${paramIndex}`);
      values.push(payload.renewalType.trim());
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'nextRenewalAt')) {
      const nextRenewalResult = normalizeDate(payload.nextRenewalAt, 'next renewal date');
      if ('error' in nextRenewalResult) {
        return reply.code(400).send({ message: nextRenewalResult.error });
      }

      setFragments.push(`next_renewal_at = $${paramIndex}`);
      values.push(nextRenewalResult.value);
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'essential')) {
      if (typeof payload.essential !== 'boolean') {
        return reply.code(400).send({ message: 'Invalid subscription essential flag' });
      }

      setFragments.push(`essential = $${paramIndex}`);
      values.push(payload.essential);
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'status')) {
      if (typeof payload.status !== 'string' || !payload.status.trim()) {
        return reply.code(400).send({ message: 'Invalid subscription status' });
      }

      setFragments.push(`status = $${paramIndex}`);
      values.push(payload.status.trim());
      paramIndex += 1;
    }

    if (Object.prototype.hasOwnProperty.call(payload, 'createdAt')) {
      if (payload.createdAt === null) {
        setFragments.push('created_at = NOW()');
      } else {
        const createdAtResult = normalizeDate(payload.createdAt, 'creation date');
        if ('error' in createdAtResult) {
          return reply.code(400).send({ message: createdAtResult.error });
        }
        if (createdAtResult.value !== null) {
          setFragments.push(`created_at = $${paramIndex}`);
          values.push(createdAtResult.value);
          paramIndex += 1;
        }
      }
    }

    if (setFragments.length === 0) {
      return reply.code(400).send({ message: 'No valid fields provided for update' });
    }

    setFragments.push('updated_at = NOW()');

    const updateQuery = `
      UPDATE subscriptions
      SET ${setFragments.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING ${subscriptionColumns};
    `;

    values.push(id);

    const { rows } = await pool.query<SubscriptionRow>(updateQuery, values);
    const row = rows[0];

    if (!row) {
      return reply.code(404).send({ message: 'Subscription not found' });
    }

    return reply.send(mapRowToSubscription(row));
  });

  fastify.delete('/subscriptions/:id', async (request, reply) => {
    const { id } = request.params as { id?: string };

    if (!id) {
      return reply.code(400).send({ message: 'Subscription id is required' });
    }

    const { rowCount } = await pool.query(`DELETE FROM subscriptions WHERE id = $1`, [id]);

    if (rowCount === 0) {
      return reply.code(404).send({ message: 'Subscription not found' });
    }

    return reply.code(204).send();
  });
};

export default subscriptionRoutes;
