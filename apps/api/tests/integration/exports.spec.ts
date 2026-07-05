import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';

import { buildServer, type AppInstance } from '../../src/server';
import { cleanupAuthFixture, createAuthFixture } from '../helpers/auth';

type ExportJobRecord =
  | { status: 'pending' | 'processing' }
  | { status: 'failed'; reason: string }
  | { status: 'completed'; downloadUrl: string; expiresAt: string };

describe('Subscription exports', () => {
  let app: AppInstance;
  let auth: { userId: string; authHeaders: { authorization: string } };
  const enqueuedJobs: Array<{ name: string; data: Record<string, unknown> }> = [];
  const exportJobs: Record<string, ExportJobRecord> = {};

  beforeAll(async () => {
    app = buildServer();
    auth = await createAuthFixture('exports');

    if ('decorate' in app && typeof app.decorate === 'function') {
      app.decorate('testingExportJobs', exportJobs);
      app.decorate('exportQueue', {
        add: vi.fn(async (name: string, data: Record<string, unknown>) => {
          enqueuedJobs.push({ name, data });
          if (typeof data?.jobId === 'string') {
            exportJobs[data.jobId] = { status: 'processing' };
          }
        }),
      });
    } else {
      (app as unknown as {
        testingExportJobs: typeof exportJobs;
        exportQueue: {
          add: (name: string, data: Record<string, unknown>) => Promise<void>;
        };
      }).testingExportJobs = exportJobs;

      (app as unknown as {
        testingExportJobs: typeof exportJobs;
        exportQueue: {
          add: (name: string, data: Record<string, unknown>) => Promise<void>;
        };
      }).exportQueue = {
        add: vi.fn(async (name: string, data: Record<string, unknown>) => {
          enqueuedJobs.push({ name, data });
          if (typeof data?.jobId === 'string') {
            exportJobs[data.jobId] = { status: 'processing' };
          }
        }),
      };
    }

    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    await cleanupAuthFixture(auth.userId);
  });

  test('queues a CSV export job and surfaces status transitions', async () => {
    const exportResponse = await app.inject({
      method: 'POST',
      url: '/exports/subscriptions',
      headers: auth.authHeaders,
    });

    expect(exportResponse.statusCode).toBe(202);

    const body = exportResponse.json() as { jobId: string };
    expect(body).toBeDefined();
    expect(typeof body.jobId).toBe('string');
    expect(body.jobId).toMatch(/[a-z0-9-]{10,}/);

    expect(enqueuedJobs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'exports:subscriptions',
          data: expect.objectContaining({ jobId: body.jobId }),
        }),
      ]),
    );

    const initialStatusResponse = await app.inject({
      method: 'GET',
      url: `/exports/subscriptions/${body.jobId}`,
      headers: auth.authHeaders,
    });

    expect(initialStatusResponse.statusCode).toBe(202);
    const initialStatus = initialStatusResponse.json() as { status: string };
    expect(initialStatus.status).toBe('processing');

    const downloadUrl = `https://cdn.billow.app/exports/${body.jobId}.csv`;
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    exportJobs[body.jobId] = {
      status: 'completed',
      downloadUrl,
      expiresAt,
    };

    const completedStatusResponse = await app.inject({
      method: 'GET',
      url: `/exports/subscriptions/${body.jobId}`,
      headers: auth.authHeaders,
    });

    expect(completedStatusResponse.statusCode).toBe(200);

    expect(completedStatusResponse.json()).toEqual({
      status: 'completed',
      downloadUrl,
      expiresAt,
    });
  });
});
