import { pool } from './db';

export const GUEST_USER_ID = 'billow-guest-user';
export const GUEST_EMAIL = 'guest@billow.local';

let cachedDefaultUserId: string | null = null;

/**
 * Resolve a user_id for API requests.
 * Returns the first existing user, or creates a guest user if none exist.
 */
export const resolveUserId = async (): Promise<string> => {
  if (cachedDefaultUserId) return cachedDefaultUserId;

  const { rows } = await pool.query<{ id: string }>(
    'SELECT id FROM auth_users ORDER BY "createdAt" ASC LIMIT 1',
  );

  if (rows[0]) {
    cachedDefaultUserId = rows[0].id;
    return cachedDefaultUserId;
  }

  await pool.query(
    `INSERT INTO auth_users (id, email, name, "emailVerified", "createdAt", "updatedAt")
     VALUES ($1, $2, 'Guest', true, NOW(), NOW())
     ON CONFLICT (id) DO NOTHING`,
    [GUEST_USER_ID, GUEST_EMAIL],
  );
  cachedDefaultUserId = GUEST_USER_ID;
  return cachedDefaultUserId;
};
