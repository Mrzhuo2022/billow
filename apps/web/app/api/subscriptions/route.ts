import { NextResponse } from "next/server";

import type { CreateSubscriptionInput, SubscriptionIconValue } from "@/lib/subscriptions/types";

import { logger } from "@/lib/logger";
import { getCurrentUser } from "@/lib/server/auth";
import { getSqlClient } from "@/lib/server/db";
import { errorResponse, unauthorizedResponse } from "@/lib/server/responses";
import { mapRowToSubscription, normalizeNextRenewalInput, type SubscriptionRow } from "@/lib/server/subscriptions";
import { SUBSCRIPTION_ICON_VALUES } from "@/lib/subscriptions/constants";

export const dynamic = "force-dynamic";

/**
 * Validate subscription data
 */
function validateSubscriptionInput(payload: unknown): { 
  data?: CreateSubscriptionInput; 
  error?: string 
} {
  if (!payload || typeof payload !== "object") {
    return { error: "Invalid request body" };
  }

  const {
    name,
    category,
    amount,
    currency,
    renewalType,
    nextRenewalAt,
    essential,
    autoRenewal,
    isPaid,
    icon,
    createdAt,
    reminderPreference,
  } = payload as Record<string, unknown>;

  // Validate required fields
  if (!name || typeof name !== "string" || !name.trim()) {
    return { error: "Subscription name is required" };
  }

  if (!category || typeof category !== "string" || !category.trim()) {
    return { error: "Subscription category is required" };
  }

  if (typeof amount !== "number" || Number.isNaN(amount)) {
    return { error: "Subscription amount must be a valid number" };
  }

  if (!currency || typeof currency !== "string" || !currency.trim()) {
    return { error: "Subscription currency is required" };
  }

  // Validate optional fields
  const trimmedIcon = icon && typeof icon === "string" ? icon.trim() : null;
  if (trimmedIcon && !SUBSCRIPTION_ICON_VALUES.includes(trimmedIcon as SubscriptionIconValue)) {
    return { error: "Invalid subscription icon" };
  }

  // Validate renewal date
  const { normalized: normalizedRenewalDate, error: renewalError } = normalizeNextRenewalInput(nextRenewalAt);
  if (renewalError) {
    return { error: renewalError };
  }

  // Validate creation date
  let normalizedCreatedAt: string | null = null;
  if (createdAt) {
    if (typeof createdAt === "string") {
      const parsed = new Date(createdAt);
      if (Number.isNaN(parsed.getTime())) {
        return { error: "Invalid creation date" };
      }
      normalizedCreatedAt = parsed.toISOString();
    } else {
      return { error: "Invalid creation date format" };
    }
  }

  // Parse reminder settings
  let reminderLeadTimeDays: number | null = null;
  if (reminderPreference && typeof reminderPreference === "object") {
    const pref = reminderPreference as { leadTimeDays?: unknown };
    if (pref.leadTimeDays === null) {
      reminderLeadTimeDays = null;
    } else if (typeof pref.leadTimeDays === "number" && !Number.isNaN(pref.leadTimeDays)) {
      reminderLeadTimeDays = pref.leadTimeDays;
    }
  }

  return {
    data: {
      name: name.trim(),
      category: category.trim(),
      icon: trimmedIcon,
      amount,
      currency: currency.trim(),
      renewalType: renewalType && typeof renewalType === "string" ? renewalType.trim() : "monthly",
      nextRenewalAt: normalizedRenewalDate,
      essential: typeof essential === "boolean" ? essential : false,
      autoRenewal: typeof autoRenewal === "boolean" ? autoRenewal : false,
      isPaid: typeof isPaid === "boolean" ? isPaid : false,
      createdAt: normalizedCreatedAt,
      reminderPreference: reminderLeadTimeDays !== null ? { leadTimeDays: reminderLeadTimeDays } : undefined,
    },
  };
}

/**
 * GET /api/subscriptions
 * Get all subscriptions for current user
 */
export async function GET() {
  try {
    logger.debug("[API] GET /api/subscriptions - Start");

    const user = await getCurrentUser();
    if (!user) {
      return unauthorizedResponse();
    }

    logger.debug("[API] User authenticated:", user.id);

    const sql = getSqlClient();

    const rows = await sql`
      SELECT 
        id, name, category, icon, amount, currency, 
        renewal_type, next_renewal_at, essential, auto_renewal, is_paid, status,
        reminder_lead_time_days, created_at, updated_at
      FROM subscriptions
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC
    ` as SubscriptionRow[];

    logger.debug("[API] Found", rows.length, "subscriptions");

    const subscriptions = rows.map(mapRowToSubscription);
    return NextResponse.json({ data: subscriptions }, {
      headers: {
        "Cache-Control": "private, max-age=60, stale-while-revalidate=300",
      },
    });

  } catch (error) {
    return errorResponse(500, "Failed to fetch subscriptions", error, "[API] GET /api/subscriptions");
  }
}

/**
 * POST /api/subscriptions
 * Create new subscription
 */
export async function POST(request: Request) {
  try {
    logger.debug("[API] POST /api/subscriptions - Start");

    const user = await getCurrentUser();
    if (!user) {
      return unauthorizedResponse();
    }

    logger.debug("[API] User authenticated:", user.id);

    const payload = await request.json().catch(() => null);
    if (!payload) {
      return errorResponse(400, "Invalid request body");
    }

    const { data, error } = validateSubscriptionInput(payload);
    if (error || !data) {
      logger.debug("[API] Validation error:", error);
      return errorResponse(400, error ?? "Invalid subscription data");
    }

    logger.debug("[API] Creating subscription:", data.name);

    const sql = getSqlClient();

    const reminderLeadDays = data.reminderPreference?.leadTimeDays ?? null;
    const rows = await sql`
      INSERT INTO subscriptions (
        id, user_id, name, category, icon, amount, currency, 
        renewal_type, next_renewal_at, essential, auto_renewal, is_paid, status, 
        reminder_lead_time_days, created_at, updated_at
      )
      VALUES (
        gen_random_uuid(),
        ${user.id}, ${data.name}, ${data.category}, ${data.icon}, 
        ${data.amount}, ${data.currency}, ${data.renewalType}, 
        ${data.nextRenewalAt}, ${data.essential}, ${data.autoRenewal}, ${data.isPaid}, 'active',
        ${reminderLeadDays},
        COALESCE(${data.createdAt}::timestamptz, NOW()),
        NOW()
      )
      RETURNING 
        id, name, category, icon, amount, currency, 
        renewal_type, next_renewal_at, essential, auto_renewal, is_paid, status,
        reminder_lead_time_days, created_at, updated_at
    ` as SubscriptionRow[];

    const row = rows[0];
    if (!row) {
      throw new Error("Failed to create subscription - no data returned");
    }

    logger.debug("[API] Subscription created:", row.id);

    const subscription = mapRowToSubscription(row);
    return NextResponse.json(subscription, { status: 201 });

  } catch (error) {
    return errorResponse(500, "Failed to create subscription", error, "[API] POST /api/subscriptions");
  }
}