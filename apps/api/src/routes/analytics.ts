import { randomUUID } from 'node:crypto';

import { RMB_CONVERSION_RATES } from '@billow/types';

import { pool } from '../db';
import { getDecoratedApp } from '../types';
import { requireUserId } from '../user';

import type { ExportJobRecord } from '../types';
import type { AnalyticsSummary } from '@billow/types';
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

    const conditions = ['user_id = $1'];
    const values: unknown[] = [userId, JSON.stringify(fxRates.rates)];
    if (period === 'monthly') {
      const now = new Date();
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
      values.push(start.toISOString(), next.toISOString());
      conditions.push('created_at >= $3', 'created_at < $4');
    }

    // Aggregation is pushed down to Postgres. Amounts are normalized to CNY
    // minor units per row (ROUND(amount * rate * 100)) — matching the previous
    // JS Math.round-per-row behaviour — then summed. GROUPING SETS yields the
    // grand total plus per-category and per-currency breakdowns in one scan.
    type AggregateRow = {
      g_cat: number;
      g_cur: number;
      category: string | null;
      currency: string | null;
      count: number;
      total_minor: string;
      active_count: number | null;
      essential_count: number | null;
      due_soon_count: number | null;
    };

    const { rows } = await pool.query<AggregateRow>(
      `
      SELECT
        GROUPING(category)::int AS g_cat,
        GROUPING(currency)::int AS g_cur,
        category,
        currency,
        COUNT(*)::int AS count,
        COALESCE(SUM(ROUND(amount * COALESCE(($2::jsonb ->> currency)::numeric, 1) * 100)), 0)::bigint AS total_minor,
        COUNT(*) FILTER (WHERE status = 'active')::int AS active_count,
        COUNT(*) FILTER (WHERE essential)::int AS essential_count,
        COUNT(*) FILTER (
          WHERE next_renewal_at >= NOW() AND next_renewal_at <= NOW() + interval '7 days'
        )::int AS due_soon_count
      FROM subscriptions
      WHERE ${conditions.join(' AND ')}
      GROUP BY GROUPING SETS ((), (category), (currency))
      `,
      values,
    );

    let totalMonthly = 0;
    let activeCount = 0;
    let essentialCount = 0;
    let dueSoonCount = 0;
    const byCategory: Record<string, { count: number; total: number }> = {};
    const byCurrency: Record<string, { count: number; total: number }> = {};

    for (const row of rows) {
      const total = Number(row.total_minor);
      if (row.g_cat === 1 && row.g_cur === 1) {
        // Grand total row.
        totalMonthly = total;
        activeCount = row.active_count ?? 0;
        essentialCount = row.essential_count ?? 0;
        dueSoonCount = row.due_soon_count ?? 0;
      } else if (row.g_cat === 0 && row.category !== null) {
        byCategory[row.category] = { count: row.count, total };
      } else if (row.g_cur === 0 && row.currency !== null) {
        byCurrency[row.currency] = { count: row.count, total };
      }
    }

    const summary: AnalyticsSummary = {
      totalMonthly,
      totalYearly: totalMonthly * 12,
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
