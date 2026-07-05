import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { buildServer, type AppInstance } from '../../src/server';
import { cleanupAuthFixture, createAuthFixture } from '../helpers/auth';

describe('Subscription icon presets', () => {
  const suffix = `-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let app: AppInstance;
  let auth: { userId: string; authHeaders: { authorization: string } };

  beforeAll(async () => {
    app = buildServer();
    await app.ready();
    auth = await createAuthFixture('icon');
  });

  afterAll(async () => {
    await app.close();
    await cleanupAuthFixture(auth.userId);
  });

  test('accepts preset icons when creating a subscription', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/subscriptions',
      headers: auth.authHeaders,
      payload: {
        name: `Iconic Service${suffix}`,
        category: 'work',
        icon: 'rocket',
        amount: 99,
        currency: 'USD',
        renewalType: 'monthly',
        essential: true,
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json() as { id: string; icon?: string };
    expect(body.icon).toBe('rocket');
  });

  test('rejects invalid icon values with a validation error', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/subscriptions',
      headers: auth.authHeaders,
      payload: {
        name: `Invalid Icon${suffix}`,
        category: 'work',
        icon: 'not-a-real-icon',
        amount: 50,
        currency: 'USD',
        renewalType: 'monthly',
        essential: false,
      },
    });

    expect(response.statusCode).toBe(422);
    const body = response.json() as { message?: string };
    expect(body.message ?? '').toContain('Invalid subscription icon');
  });

  test('allows clearing an existing icon on update', async () => {
    const createResponse = await app.inject({
      method: 'POST',
      url: '/subscriptions',
      headers: auth.authHeaders,
      payload: {
        name: `Clear Icon${suffix}`,
        category: 'work',
        icon: 'bell',
        amount: 10,
        currency: 'USD',
        renewalType: 'monthly',
        essential: false,
      },
    });

    expect(createResponse.statusCode).toBe(201);
    const created = createResponse.json() as { id: string; icon?: string };
    expect(created.icon).toBe('bell');

    const updateResponse = await app.inject({
      method: 'PATCH',
      url: `/subscriptions/${created.id}`,
      headers: auth.authHeaders,
      payload: {
        icon: null,
      },
    });

    expect(updateResponse.statusCode).toBe(200);
    const updated = updateResponse.json() as { icon?: string };
    expect(updated.icon).toBeUndefined();
  });
});
