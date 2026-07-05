import { pool } from './db';

import type { FastifyReply, FastifyRequest } from 'fastify';

/**
 * Resolve the authenticated user's id from the request.
 *
 * Auth flow: clients (currently the mobile app) sign in via Better Auth
 * (`/api/auth/sign-in/email`, proxied through this API to the web app) and
 * receive a session token. That token is sent as `Authorization: Bearer <token>`
 * and maps 1:1 to a row in `auth_sessions` (Better Auth's `bearer()` plugin).
 *
 * This function looks the token up, validates expiry, and returns the owning
 * `user_id`. It performs NO caching — every call hits the DB so tokens are
 * revoked the moment their session row is removed/expired.
 */
const BEARER_PATTERN = /^\s*Bearer\s+([^\s]+)\s*$/i;

export const resolveUserIdFromRequest = async (
  request: FastifyRequest,
): Promise<string | null> => {
  const header = request.headers.authorization;
  if (typeof header !== 'string') {
    return null;
  }

  const match = header.match(BEARER_PATTERN);
  if (!match) {
    return null;
  }
  const token = match[1];
  if (!token) {
    return null;
  }

  const { rows } = await pool.query<{ userId: string }>(
    'SELECT "userId" FROM auth_sessions WHERE token = $1 AND "expiresAt" > NOW() LIMIT 1',
    [token],
  );

  return rows[0]?.userId ?? null;
};

/**
 * Resolve the authenticated user's id, replying 401 if the request is not
 * authenticated. Routes should call this instead of the raw resolver.
 */
export const requireUserId = async (
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<string | null> => {
  const userId = await resolveUserIdFromRequest(request);
  if (!userId) {
    await reply.code(401).send({ message: 'Authentication required' });
    return null;
  }
  return userId;
};
