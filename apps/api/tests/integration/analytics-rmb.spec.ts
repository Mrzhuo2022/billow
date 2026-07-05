import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { buildServer, type AppInstance } from '../../src/server';
import { cleanupAuthFixture, createAuthFixture } from '../helpers/auth';

type CurrencyRateSnapshot = {
  base: string;
  rates: Record<string, number>;
};

describe('Analytics RMB normalization', () => {
  const suffix = `-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let app: AppInstance;
  let auth: { userId: string; authHeaders: { authorization: string } };
  const fxRates: CurrencyRateSnapshot = {
    base: 'CNY',
    rates: {
      CNY: 1,
      USD: 7.2,
      EUR: 7.8,
    },
  };

  beforeAll(async () => {
    app = buildServer();
    auth = await createAuthFixture('analytics');

    if ('decorate' in app && typeof app.decorate === 'function') {
      app.decorate('testingFxRates', fxRates);
    } else {
      // Fastify typings don't expose decorate on the inferred AppInstance earlier in the project lifecycle.
      (app as unknown as { testingFxRates: CurrencyRateSnapshot }).testingFxRates = fxRates;
    }

    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await cleanupAuthFixture(auth.userId);
  });

  test('aggregates mixed currencies into RMB totals and category breakdowns', async () => {
    const subscriptions = [
      {
        name: `Linear${suffix}`,
        category: 'work',
        amount: 120,
        currency: 'USD',
        renewalType: 'monthly',
        essential: true,
      },
      {
        name: `Tencent Video${suffix}`,
        category: 'media',
        amount: 88,
        currency: 'CNY',
        renewalType: 'monthly',
        essential: false,
      },
      {
        name: `Notion${suffix}`,
        category: 'work',
        amount: 75,
        currency: 'EUR',
        renewalType: 'monthly',
        essential: true,
      },
    ];

    for (const payload of subscriptions) {
      const response = await app.inject({
        method: 'POST',
        url: '/subscriptions',
        headers: auth.authHeaders,
        payload,
      });

      expect(response.statusCode).toBe(201);
    }

    const summaryResponse = await app.inject({
      method: 'GET',
      url: '/analytics/summary',
      headers: auth.authHeaders,
      query: {
        period: 'monthly',
      },
    });

    expect(summaryResponse.statusCode).toBe(200);

    const summary = summaryResponse.json() as {
      totalMonthly: number;
      totalYearly: number;
      activeCount: number;
      essentialCount: number;
      byCategory: Record<string, { count: number; total: number }>;
      byCurrency: Record<string, { count: number; total: number }>;
    };

    const expectedTotalMinor =
      Math.round(subscriptions[0].amount * fxRates.rates.USD * 100) +
      Math.round(subscriptions[1].amount * fxRates.rates.CNY * 100) +
      Math.round(subscriptions[2].amount * fxRates.rates.EUR * 100);

    // All three subscriptions default to status: 'active', so activeCount is 3.
    expect(summary.activeCount).toBe(3);
    expect(summary.essentialCount).toBe(2);

    expect(summary.totalMonthly).toBe(expectedTotalMinor);
    expect(summary.totalYearly).toBe(expectedTotalMinor * 12);

    const expectedWorkMinor =
      Math.round(subscriptions[0].amount * fxRates.rates.USD * 100) +
      Math.round(subscriptions[2].amount * fxRates.rates.EUR * 100);
    const expectedMediaMinor = Math.round(subscriptions[1].amount * fxRates.rates.CNY * 100);

    expect(summary.byCategory['work']).toEqual({ count: 2, total: expectedWorkMinor });
    expect(summary.byCategory['media']).toEqual({ count: 1, total: expectedMediaMinor });

    expect(summary.byCurrency['USD']).toEqual({
      count: 1,
      total: Math.round(subscriptions[0].amount * fxRates.rates.USD * 100),
    });
    expect(summary.byCurrency['CNY']).toEqual({
      count: 1,
      total: Math.round(subscriptions[1].amount * fxRates.rates.CNY * 100),
    });
    expect(summary.byCurrency['EUR']).toEqual({
      count: 1,
      total: Math.round(subscriptions[2].amount * fxRates.rates.EUR * 100),
    });
  });
});
