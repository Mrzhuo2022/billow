import { randomUUID } from 'node:crypto';

import { RMB_CONVERSION_RATES } from '@billow/types';

import { pool, subscriptionColumns, type SubscriptionRow } from '../db';
import { mapRowToSubscription } from '../mappers';
import { getDecoratedApp } from '../types';
import { requireUserId } from '../user';

import type { AnalyticsSummary } from '@billow/types';
import type { ExportJobRecord } from '../types';
import type { FastifyPluginAsync } from 'fastify';

const analyticsRoutes: FastifyPluginAsync = async (fastify) => {
  const localExportJobs = new Map<string, ExportJobRecord>();

  const setExportJob = (id: string, job: ExportJobRecord) => {
    const decorated = getDecoratedApp(fastify);
    if (decorated.testingExportJobs) {
      decorated.testingExportJobs[id] = job;
    } else {
      localExportJobs.set(id, job);
    }
  };

  const getExportJob = (id: string): ExportJobRecord | undefined => {
    const decorated = getDecoratedApp(fastify);
    if (decorated.testingExportJobs) {
      return decorated.testingExportJobs[id];
    }

    return localExportJobs.get(id);
  };

  fastify.get('/analytics/summary', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;

    const decorated = getDecoratedApp(fastify);
    // Prefer test-injected FX rates, then the canonical rate table that ships
    // with @billow/types, then the (CNY-only) fallback. The fallback is
    // intentionally minimal — every supported currency exists in
    // RMB_CONVERSION_RATES, so reaching it means something is misconfigured.
    const fxRates = decorated.testingFxRates ?? {
      base: 'CNY',
      rates: RMB_CONVERSION_RATES,
    };
    const q = (request.query ?? {}) as Record<string, string | undefined>;
    const period = q.period ?? 'monthly';

    let rows: SubscriptionRow[];
    if (period === 'monthly') {
      const now = new Date();
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
      const { rows: result } = await pool.query<SubscriptionRow>(
        `SELECT ${subscriptionColumns} FROM subscriptions WHERE user_id = $1 AND created_at >= $2 AND created_at < $3`,
        [userId, start.toISOString(), next.toISOString()],
      );
      rows = result;
    } else {
      const { rows: result } = await pool.query<SubscriptionRow>(
        `SELECT ${subscriptionColumns} FROM subscriptions WHERE user_id = $1`,
        [userId],
      );
      rows = result;
    }

    let totalMonthly = 0;
    let totalYearly = 0;
    let activeCount = 0;
    let essentialCount = 0;
    let dueSoonCount = 0;
    const byCategory: Record<string, { count: number; total: number }> = {};
    const byCurrency: Record<string, { count: number; total: number }> = {};

    const now = Date.now();
    const dueSoonWindowMs = 7 * 24 * 60 * 60 * 1000;

    for (const row of rows) {
      const subscription = mapRowToSubscription(row);
      const rate = fxRates.rates[subscription.currency] ?? 1;
      // Normalize every amount to CNY minor units for a single comparable total.
      const amountMinor = Math.round(subscription.amount * rate * 100);

      totalMonthly += amountMinor;
      totalYearly += amountMinor * 12;

      if (subscription.status === 'active') {
        activeCount += 1;
      }
      if (subscription.essential) {
        essentialCount += 1;
      }
      if (subscription.nextRenewalAt) {
        const renewalMs = new Date(subscription.nextRenewalAt).getTime();
        if (renewalMs >= now && renewalMs - now <= dueSoonWindowMs) {
          dueSoonCount += 1;
        }
      }

      const categoryBucket = (byCategory[subscription.category] ??= { count: 0, total: 0 });
      categoryBucket.count += 1;
      categoryBucket.total += amountMinor;

      const currencyBucket = (byCurrency[subscription.currency] ??= { count: 0, total: 0 });
      currencyBucket.count += 1;
      currencyBucket.total += amountMinor;
    }

    const summary: AnalyticsSummary = {
      totalMonthly,
      totalYearly,
      activeCount,
      essentialCount,
      dueSoonCount,
      byCategory,
      byCurrency,
    };

    return reply.send(summary);
  });

  fastify.post('/exports/subscriptions', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;

    const jobId = randomUUID();

    setExportJob(jobId, { status: 'processing' });

    const decorated = getDecoratedApp(fastify);
    const queue = decorated.exportQueue;
    if (queue?.add) {
      await queue.add('exports:subscriptions', { jobId, userId });
    }

    return reply.code(202).send({ jobId });
  });

  fastify.get('/exports/subscriptions/:jobId', async (request, reply) => {
    const userId = await requireUserId(request, reply);
    if (!userId) return;

    const { jobId } = request.params as { jobId?: string };

    if (!jobId) {
      return reply.code(400).send({ message: 'Job id is required' });
    }

    const job = getExportJob(jobId);

    if (!job) {
      return reply.code(404).send({ message: 'Export job not found' });
    }

    if ('downloadUrl' in job) {
      return reply.code(200).send(job);
    }

    if (job.status === 'failed') {
      return reply.code(200).send(job);
    }

    return reply.code(202).send({ status: job.status });
  });
};

export default analyticsRoutes;
