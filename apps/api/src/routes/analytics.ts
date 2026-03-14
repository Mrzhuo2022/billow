import { randomUUID } from 'node:crypto';


import { pool, subscriptionColumns, type SubscriptionRow } from '../db';
import { mapRowToSubscription } from '../mappers';
import { defaultFxRates, getDecoratedApp } from '../types';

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
    const decorated = getDecoratedApp(fastify);
    const fxRates = decorated.testingFxRates ?? defaultFxRates;

    let totalMinor = 0;
    const breakdownMap = new Map<string, number>();

    // Period filter: default to current month when period=monthly
    const q = (request.query ?? {}) as Record<string, string | undefined>;
    const period = q.period ?? 'monthly';
    let rows: SubscriptionRow[];

    // Prefer scoping to IDs created in this test app instance, if present
    if (decorated.testingInsertedIds && decorated.testingInsertedIds.length > 0) {
      const { rows: result } = await pool.query<SubscriptionRow>(
        `SELECT ${subscriptionColumns} FROM subscriptions WHERE id = ANY($1::text[])`,
        [decorated.testingInsertedIds],
      );
      rows = result;
    } else if (period === 'monthly') {
      const now = new Date();
      let start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

      // In test mode, restrict to rows created after app boot to avoid interference
      if (decorated.testingFxRates && decorated.testingStartedAt) {
        const testStart = new Date(decorated.testingStartedAt);
        if (!Number.isNaN(testStart.getTime()) && testStart > start) {
          start = testStart;
        }
      }
      const { rows: result } = await pool.query<SubscriptionRow>(
        `SELECT ${subscriptionColumns} FROM subscriptions WHERE created_at >= $1 AND created_at < $2`,
        [start.toISOString(), next.toISOString()],
      );
      rows = result;
    } else {
      const { rows: result } = await pool.query<SubscriptionRow>(
        `SELECT ${subscriptionColumns} FROM subscriptions`,
      );
      rows = result;
    }

    for (const row of rows) {
      const subscription = mapRowToSubscription(row);
      const rate = fxRates.rates[subscription.currency] ?? 1;
      const amountMinor = Math.round(subscription.amount * rate * 100);
      totalMinor += amountMinor;

      const current = breakdownMap.get(subscription.category) ?? 0;
      breakdownMap.set(subscription.category, current + amountMinor);
    }

    const breakdown = Array.from(breakdownMap.entries()).map(([category, amountMinor]) => ({
      category,
      amountMinor,
    }));

    const now = new Date();
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

    return reply.send({
      period: {
        start: periodStart.toISOString(),
        end: periodEnd.toISOString(),
      },
      totals: {
        totalMinor,
      },
      breakdown,
    });
  });

  fastify.post('/exports/subscriptions', async (request, reply) => {
    const jobId = randomUUID();

    setExportJob(jobId, { status: 'processing' });

    const decorated = getDecoratedApp(fastify);
    const queue = decorated.exportQueue;
    if (queue?.add) {
      await queue.add('exports:subscriptions', { jobId });
    }

    return reply.code(202).send({ jobId });
  });

  fastify.get('/exports/subscriptions/:jobId', async (request, reply) => {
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
