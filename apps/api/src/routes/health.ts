import { pool } from '../db';

import type { FastifyPluginAsync } from 'fastify';


const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/healthz', async (request, reply) => {
    const q = (request.query ?? {}) as Record<string, string | undefined>;
    const deep = q.deep === '1' || q.deep === 'true';
    let db: { ok: boolean } | undefined;
    if (deep) {
      try {
        const r = await pool.query<{ ok: number }>('SELECT 1 as ok');
        db = { ok: r.rows[0]?.ok === 1 };
      } catch {
        db = { ok: false };
      }
    }

    return reply.send({
      status: 'ok',
      service: 'billow-api',
      version: process.env.npm_package_version ?? '0.0.0',
      ...(deep ? { db } : {}),
    });
  });
};

export default healthRoutes;
