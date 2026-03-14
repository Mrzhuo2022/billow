import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";

/**
 * 构建统一的错误响应
 */
export function errorResponse(
  status: number,
  message: string,
  error?: unknown,
  label?: string,
) {
  if (error) {
    logger.error(label ?? message, error);
  }

  const errorMessage = error instanceof Error ? error.message : undefined;

  return NextResponse.json(
    {
      error: status === 401 ? "Unauthorized"
        : status === 400 ? "Bad Request"
        : status === 404 ? "Not Found"
        : "Internal Server Error",
      message,
      details: process.env.NODE_ENV === "development" ? errorMessage : undefined,
    },
    { status },
  );
}

/**
 * 未认证响应
 */
export function unauthorizedResponse() {
  return errorResponse(401, "Please sign in to continue");
}
