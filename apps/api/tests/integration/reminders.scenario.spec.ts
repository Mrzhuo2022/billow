import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';

import { buildServer, type AppInstance } from '../../src/server';
import { cleanupAuthFixture, createAuthFixture } from '../helpers/auth';

interface FakeQueueJob {
  name: string;
  data: Record<string, unknown>;
}

describe('Reminder notifications', () => {
  const suffix = `-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let app: AppInstance;
  let auth: { userId: string; authHeaders: { authorization: string } };
  const reminderJobs: FakeQueueJob[] = [];

  beforeAll(async () => {
    app = buildServer();
    auth = await createAuthFixture('reminder-scenario');

    // Decorate a fake BullMQ-compatible queue for future implementations to use.
    // Once the real reminder scheduler registers, it should call `app.reminderQueue.add`.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (app as any).reminderQueue = {
      add: vi.fn(async (name: string, data: Record<string, unknown>) => {
        reminderJobs.push({ name, data });
      }),
    };

    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await cleanupAuthFixture(auth.userId);
  });

  test('schedules push and email dispatch jobs when a subscription enters the reminder window', async () => {
    const subscriptionResponse = await app.inject({
      method: 'POST',
      url: '/subscriptions',
      headers: auth.authHeaders,
      payload: {
        name: `Figma Professional${suffix}`,
        category: 'work',
        amount: 299,
        currency: 'USD',
        renewalType: 'annual',
        nextRenewalAt: '2025-10-01T08:00:00.000Z',
        essential: true,
      },
    });

    expect(subscriptionResponse.statusCode).toBe(201);
    const subscription = subscriptionResponse.json() as { id: string };

    const ruleResponse = await app.inject({
      method: 'POST',
      url: '/reminder-rules',
      headers: auth.authHeaders,
      payload: {
        subscriptionId: subscription.id,
        leadTimeDays: 7,
        channels: ['push', 'email'],
      },
    });

    expect(ruleResponse.statusCode).toBe(201);
    const reminderRule = ruleResponse.json() as { id: string };

    const dispatchResponse = await app.inject({
      method: 'POST',
      url: '/reminders/preview',
      headers: auth.authHeaders,
      payload: {
        subscriptionId: subscription.id,
        reminderRuleId: reminderRule.id,
      },
    });

    expect(dispatchResponse.statusCode).toBe(200);
    const preview = dispatchResponse.json() as {
      channels: string[];
      subject: string;
      body: string;
    };

    expect(preview.channels).toEqual(['push', 'email']);
    expect(preview.subject.toLowerCase()).toContain('figma');
    expect(preview.body).toContain('2025-10-01');

    expect(reminderJobs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'reminder:dispatch',
          data: expect.objectContaining({
            subscriptionId: subscription.id,
            reminderRuleId: reminderRule.id,
            channels: expect.arrayContaining(['push', 'email']),
          }),
        }),
      ]),
    );
  });
});
