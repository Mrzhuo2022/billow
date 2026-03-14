import { headers } from "next/headers";
import { cache } from "react";

import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";

/**
 * 验证并获取当前登录用户（同一请求内缓存结果）
 */
export const getCurrentUser = cache(async () => {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user?.id) {
      return null;
    }

    return session.user;
  } catch (error) {
    logger.error("[Auth] Failed to get session:", error);
    return null;
  }
});
