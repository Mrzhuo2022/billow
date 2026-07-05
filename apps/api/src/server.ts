import 'dotenv/config';

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import sensible from '@fastify/sensible';
import Fastify from 'fastify';
import pino from 'pino';

import { pool } from './db';
import {
  ensureReminderRuleActiveColumn,
  ensureReminderRuleLeadTimeConstraint,
  ensureSubscriptionIconColumn,
} from './migrations';
import analyticsRoutes from './routes/analytics';
import authProxyRoutes from './routes/auth-proxy';
import healthRoutes from './routes/health';
import reminderRuleRoutes from './routes/reminder-rules';
import subscriptionRoutes from './routes/subscriptions';
import { getDecoratedApp } from './types';

const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  redact: {
    paths: ['req.headers.authorization', 'headers.authorization', 'request.headers.authorization'],
    remove: true,
  },
});

const buildServer = () => {
  const app = Fastify({
    logger,
  });

  app.addHook('onReady', async () => {
    try {
      await ensureSubscriptionIconColumn();
      await ensureReminderRuleActiveColumn();
      await ensureReminderRuleLeadTimeConstraint();
    } catch (error) {
      app.log.error({ err: error }, 'Failed to run startup schema checks');
      throw error;
    }
  });

  // Mark testing start for scoping analytics in test mode
  getDecoratedApp(app).testingStartedAt = new Date().toISOString();
  getDecoratedApp(app).testingInsertedIds = [];

  // Security & utilities
  try {
    app.register(helmet);
  } catch (e) {
    app.log.warn({ err: e }, 'Helmet plugin disabled due to version mismatch');
  }
  app.register(sensible);

  const configuredOrigins =
    process.env.CORS_ORIGIN
      ?.split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0) ?? [];

  const isProduction = process.env.NODE_ENV === 'production';

  // Fail closed on CORS. The API carries `Authorization` headers (and the
  // auth-proxy forwards cookies), so reflecting any origin — the previous
  // behaviour — let any site make credentialed requests. Only an explicit
  // allow-list is honoured; in dev we additionally permit localhost origins
  // so a missing CORS_ORIGIN doesn't break local development, but production
  // with no allow-list rejects cross-origin requests entirely.
  const localhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
  const corsOrigin = configuredOrigins && configuredOrigins.length > 0
    ? configuredOrigins
    : isProduction
      ? false
      : (origin: string | undefined, cb: (err: Error | null, ok: boolean) => void) => {
          if (!origin || localhost.test(origin)) {
            cb(null, true);
          } else {
            cb(new Error('Origin not allowed'), false);
          }
        };

  if (configuredOrigins.length === 0 && isProduction) {
    app.log.warn(
      'CORS_ORIGIN is not configured in production — cross-origin requests will be rejected',
    );
  }

  app.register(cors, {
    origin: corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Route plugins
  app.register(healthRoutes);
  app.register(authProxyRoutes);
  app.register(subscriptionRoutes);
  app.register(reminderRuleRoutes);
  app.register(analyticsRoutes);

  return app;
};

const start = async () => {
  const app = buildServer();
  const port = Number(process.env.PORT ?? 4000);
  const host = process.env.HOST ?? '0.0.0.0';

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    try {
      app.log.info({ signal }, 'Shutting down...');
      // Close HTTP server first
      await app.close();
    } catch (e) {
      app.log.error(e, 'Error during server close');
    }
    try {
      // Close DB pool
      await pool.end();
    } catch (e) {
      app.log.error(e, 'Error during DB pool close');
    }
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('uncaughtException', (err) => {
    app.log.error({ err }, 'Uncaught exception');
    void shutdown('uncaughtException').catch(() => process.exit(1));
  });
  process.on('unhandledRejection', (reason) => {
    app.log.error({ reason }, 'Unhandled rejection');
    void shutdown('unhandledRejection').catch(() => process.exit(1));
  });

  try {
    await app.listen({ port, host });
    logger.info({ port, host }, 'API server listening');
  } catch (error) {
    app.log.error(error, 'Failed to start API server');
    process.exitCode = 1;
  }
};

const candidateModuleUrls = process.argv
  .slice(1)
  .filter(
    (arg) =>
      !arg.startsWith('-') &&
      arg !== 'watch' &&
      arg !== 'dev' &&
      /\.(?:[cm]?js|ts|tsx)$/.test(arg),
  )
  .map((arg) => {
    try {
      return pathToFileURL(resolve(arg)).href;
    } catch {
      return undefined;
    }
  })
  .filter((url): url is string => Boolean(url));

if (candidateModuleUrls.includes(import.meta.url)) {
  void start();
}

export type AppInstance = ReturnType<typeof buildServer> extends Promise<infer U>
  ? U
  : ReturnType<typeof buildServer>;

export { buildServer };
