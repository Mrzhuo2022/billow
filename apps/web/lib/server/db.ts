import { neon } from "@neondatabase/serverless";

import { logger } from "@/lib/logger";

let cachedSql: ReturnType<typeof neon> | null = null;

const sanitizeConnectionString = (connectionString: string) => {
  try {
    const url = new URL(connectionString);
    if (url.searchParams.has("channel_binding")) {
      url.searchParams.delete("channel_binding");
      return url.toString();
    }

    return connectionString;
  } catch (error) {
    logger.warn("Failed to sanitize database connection string", error);
    return connectionString.replace(/([?&])channel_binding=require&?/i, "$1").replace(/([?&])$/, "");
  }
};

export const getSqlClient = () => {
  if (cachedSql) {
    return cachedSql;
  }

  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is required to query the database");
  }

  const sanitized = sanitizeConnectionString(connectionString);

  cachedSql = neon(sanitized);
  return cachedSql;
};
