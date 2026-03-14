import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { buildServer, type AppInstance } from '../../src/server';

type CurrencyRateSnapshot = {
  base: string;
  rates: Record<string, number>;
};

describe('Analytics RMB normalization', () => {
  const suffix = `-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let app: AppInstance;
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
        payload,
      });

      expect(response.statusCode).toBe(201);
    }

    const summaryResponse = await app.inject({
      method: 'GET',
      url: '/analytics/summary',
      query: {
        period: 'monthly',
      },
    });

    expect(summaryResponse.statusCode).toBe(200);

    const summary = summaryResponse.json() as {
      period: { start: string; end: string };
      totals: { totalMinor: number };
      breakdown: Array<{ category: string; amountMinor: number }>;
    };

    const expectedTotalMinor =
      Math.round(subscriptions[0].amount * fxRates.rates.USD * 100) +
      Math.round(subscriptions[1].amount * fxRates.rates.CNY * 100) +
      Math.round(subscriptions[2].amount * fxRates.rates.EUR * 100);

    expect(summary.totals.totalMinor).toBe(expectedTotalMinor);
    expect(new Date(summary.period.start).getTime()).not.toBeNaN();
    expect(new Date(summary.period.end).getTime()).not.toBeNaN();

    const breakdownByCategory = Object.fromEntries(
      summary.breakdown.map((entry) => [entry.category, entry.amountMinor]),
    );

    const expectedSaasMinor =
      Math.round(subscriptions[0].amount * fxRates.rates.USD * 100) +
      Math.round(subscriptions[2].amount * fxRates.rates.EUR * 100);
    const expectedMembershipMinor = Math.round(subscriptions[1].amount * fxRates.rates.CNY * 100);

    expect(breakdownByCategory['work']).toBe(expectedSaasMinor);
    expect(breakdownByCategory['media']).toBe(expectedMembershipMinor);
  });
});
