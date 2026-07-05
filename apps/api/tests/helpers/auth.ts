import { randomUUID } from 'node:crypto';

import { pool } from '../../src/db';

/**
 * Test-only auth fixture. Creates (or reuses) an `auth_users` row plus an
 * unexpired `auth_sessions` row whose `token` the API's bearer auth will
 * accept, and returns everything a test needs to make authenticated requests.
 *
 * This mirrors what Better Auth writes when the mobile client calls
 * `/api/auth/sign-in/email` — the API resolves `userId` by looking the bearer
 * token up in `auth_sessions` (see `src/user.ts`).
 */
export type AuthFixture = {
  userId: string;
  token: string;
  /** Headers to spread into `app.inject({ headers: authHeaders })`. */
  authHeaders: { authorization: string };
};

let counter = 0;

export const createAuthFixture = async (
  emailHint = 'test',
): Promise<AuthFixture> => {
  counter += 1;
  const unique = `${Date.now()}-${counter}-${randomUUID()}`;
  const userId = `test-user-${unique}`;
  const email = `${emailHint}+${unique}@billow.test`;
  const token = `test-token-${unique}`;

  await pool.query(
    `INSERT INTO auth_users (id, email, name, "emailVerified", "createdAt", "updatedAt")
     VALUES ($1, $2, 'Test User', true, NOW(), NOW())
     ON CONFLICT (id) DO NOTHING`,
    [userId, email],
  );

  await pool.query(
    `INSERT INTO auth_sessions (id, token, "userId", "expiresAt", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, NOW() + INTERVAL '1 day', NOW(), NOW())
     ON CONFLICT (token) DO NOTHING`,
    [`test-session-${unique}`, token, userId],
  );

  return {
    userId,
    token,
    authHeaders: { authorization: `Bearer ${token}` },
  };
};

/**
 * Remove the fixture user and any session/subscription rows tied to it.
 * Call from `afterAll` to keep the test DB clean between runs.
 */
export const cleanupAuthFixture = async (userId: string): Promise<void> => {
  // Subscriptions cascade-delete reminder_rules per the Prisma schema; sessions
  // cascade from auth_users. Deleting the user fans out to both.
  await pool.query('DELETE FROM auth_users WHERE id = $1', [userId]);
};
