import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildServer } from '../../src/server';

let app: ReturnType<typeof buildServer> extends Promise<infer U> ? U : ReturnType<typeof buildServer>;

describe('/healthz', () => {
  beforeAll(async () => {
    app = buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns ok with basic info', async () => {
    const res = await app.inject({ method: 'GET', url: '/healthz' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
  expect(body).toMatchObject({ status: 'ok', service: 'billow-api' });
  });

  it('returns db check when deep=true', async () => {
    const res = await app.inject({ method: 'GET', url: '/healthz?deep=true' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toHaveProperty('db');
  });
});
