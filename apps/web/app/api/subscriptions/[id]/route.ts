import { NextResponse } from "next/server";

import type { SubscriptionIconValue, UpdateSubscriptionInput } from "@/lib/subscriptions/types";

import { logger } from "@/lib/logger";
import { getCurrentUser } from "@/lib/server/auth";
import { getSqlClient } from "@/lib/server/db";
import { errorResponse, unauthorizedResponse } from "@/lib/server/responses";
import { mapRowToSubscription, normalizeNextRenewalInput, type SubscriptionRow } from "@/lib/server/subscriptions";
import { SUBSCRIPTION_ICON_VALUES } from "@/lib/subscriptions/constants";

export const dynamic = "force-dynamic";

/**
 * Build update statement fragment
 */
function buildUpdateFragments(input: UpdateSubscriptionInput): {
  fragments: string[];
  values: unknown[];
  error?: string;
} {
  const fragments: string[] = [];
  const values: unknown[] = [];
  let parameterIndex = 1;

  if (input.name !== undefined) {
    if (typeof input.name !== "string" || !input.name.trim()) {
      return { fragments: [], values: [], error: "Invalid subscription name" };
    }
    fragments.push(`name = $${parameterIndex}`);
    values.push(input.name.trim());
    parameterIndex += 1;
  }

  if (input.category !== undefined) {
    if (typeof input.category !== "string" || !input.category.trim()) {
      return { fragments: [], values: [], error: "Invalid subscription category" };
    }
    fragments.push(`category = $${parameterIndex}`);
    values.push(input.category.trim());
    parameterIndex += 1;
  }

  if (input.icon !== undefined) {
    const trimmedIcon = input.icon && typeof input.icon === "string" ? input.icon.trim() : null;
    if (trimmedIcon && !SUBSCRIPTION_ICON_VALUES.includes(trimmedIcon as SubscriptionIconValue)) {
      return { fragments: [], values: [], error: "Invalid subscription icon" };
    }
    fragments.push(`icon = $${parameterIndex}`);
    values.push(trimmedIcon);
    parameterIndex += 1;
  }

  if (input.amount !== undefined) {
    if (typeof input.amount !== "number" || Number.isNaN(input.amount)) {
      return { fragments: [], values: [], error: "Invalid subscription amount" };
    }
    fragments.push(`amount = $${parameterIndex}`);
    values.push(input.amount);
    parameterIndex += 1;
  }

  if (input.currency !== undefined) {
    if (typeof input.currency !== "string" || !input.currency.trim()) {
      return { fragments: [], values: [], error: "Invalid subscription currency" };
    }
    fragments.push(`currency = $${parameterIndex}`);
    values.push(input.currency.trim());
    parameterIndex += 1;
  }

  if (input.renewalType !== undefined) {
    if (typeof input.renewalType !== "string" || !input.renewalType.trim()) {
      return { fragments: [], values: [], error: "Invalid subscription renewal type" };
    }
    fragments.push(`renewal_type = $${parameterIndex}`);
    values.push(input.renewalType.trim());
    parameterIndex += 1;
  }

  if (input.nextRenewalAt !== undefined) {
    const { normalized, error } = normalizeNextRenewalInput(input.nextRenewalAt);
    if (error) {
      return { fragments: [], values: [], error };
    }
    fragments.push(`next_renewal_at = $${parameterIndex}`);
    values.push(normalized);
    parameterIndex += 1;
  }

  if (input.essential !== undefined) {
    if (typeof input.essential !== "boolean") {
      return { fragments: [], values: [], error: "Invalid subscription essential flag" };
    }
    fragments.push(`essential = $${parameterIndex}`);
    values.push(input.essential);
    parameterIndex += 1;
  }

  if (input.autoRenewal !== undefined) {
    if (typeof input.autoRenewal !== "boolean") {
      return { fragments: [], values: [], error: "Invalid subscription auto-renewal flag" };
    }
    fragments.push(`auto_renewal = $${parameterIndex}`);
    values.push(input.autoRenewal);
    parameterIndex += 1;
  }

  if (input.isPaid !== undefined) {
    if (typeof input.isPaid !== "boolean") {
      return { fragments: [], values: [], error: "Invalid subscription paid flag" };
    }
    fragments.push(`is_paid = $${parameterIndex}`);
    values.push(input.isPaid);
    parameterIndex += 1;
  }

  if (input.status !== undefined) {
    if (typeof input.status !== "string" || !input.status.trim()) {
      return { fragments: [], values: [], error: "Invalid subscription status" };
    }
    fragments.push(`status = $${parameterIndex}`);
    values.push(input.status.trim());
    parameterIndex += 1;
  }

  if (input.reminderLeadTimeDays !== undefined) {
    if (input.reminderLeadTimeDays === null) {
      fragments.push(`reminder_lead_time_days = $${parameterIndex}`);
      values.push(null);
      parameterIndex += 1;
    } else if (typeof input.reminderLeadTimeDays === "number" && !Number.isNaN(input.reminderLeadTimeDays)) {
      fragments.push(`reminder_lead_time_days = $${parameterIndex}`);
      values.push(input.reminderLeadTimeDays);
      parameterIndex += 1;
    } else {
      return { fragments: [], values: [], error: "Invalid reminder lead time days" };
    }
  }

  return { fragments, values };
}

/**
 * GET /api/subscriptions/[id]
 * Get single subscription
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.debug("[API] GET /api/subscriptions/[id] - Start:", id);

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
      WHERE id = ${id} AND user_id = ${user.id}
      LIMIT 1
    ` as SubscriptionRow[];

    const row = rows[0];
    if (!row) {
      return errorResponse(404, "Subscription not found");
    }

    logger.debug("[API] Subscription found:", row.id);

    const subscription = mapRowToSubscription(row);
    return NextResponse.json(subscription);

  } catch (error) {
    return errorResponse(500, "Failed to fetch subscription", error, "[API] GET /api/subscriptions/[id]");
  }
}

/**
 * PATCH /api/subscriptions/[id]
 * Update subscription
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.debug("[API] PATCH /api/subscriptions/[id] - Start:", id);

    const user = await getCurrentUser();
    if (!user) {
      return unauthorizedResponse();
    }

    logger.debug("[API] User authenticated:", user.id);

    const payload = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Object.keys(payload).length === 0) {
      return errorResponse(400, "No fields provided for update");
    }

    const { fragments, values, error } = buildUpdateFragments(payload as UpdateSubscriptionInput);
    if (error) {
      logger.debug("[API] Validation error:", error);
      return errorResponse(400, error);
    }

    if (fragments.length === 0) {
      return errorResponse(400, "No valid fields provided for update");
    }

    logger.debug("[API] Updating subscription:", id);

    fragments.push(`updated_at = NOW()`);

    const sql = getSqlClient();

    const parameterIndexForId = values.length + 1;
    const parameterIndexForUserId = values.length + 2;

    const updateQuery = `
      UPDATE subscriptions
      SET ${fragments.join(", ")}
      WHERE id = $${parameterIndexForId} AND user_id = $${parameterIndexForUserId}
      RETURNING 
        id, name, category, icon, amount, currency, 
        renewal_type, next_renewal_at, essential, auto_renewal, is_paid, status,
        reminder_lead_time_days, created_at, updated_at
    `;

    const rows = await sql(updateQuery, [...values, id, user.id]) as SubscriptionRow[];

    const row = rows[0];
    if (!row) {
      return errorResponse(404, "Subscription not found");
    }

    logger.debug("[API] Subscription updated:", row.id);

    const subscription = mapRowToSubscription(row);
    return NextResponse.json(subscription);

  } catch (error) {
    return errorResponse(500, "Failed to update subscription", error, "[API] PATCH /api/subscriptions/[id]");
  }
}

/**
 * DELETE /api/subscriptions/[id]
 * Delete subscription
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    logger.debug("[API] DELETE /api/subscriptions/[id] - Start:", id);

    const user = await getCurrentUser();
    if (!user) {
      return unauthorizedResponse();
    }

    logger.debug("[API] User authenticated:", user.id);

    const sql = getSqlClient();

    const rows = await sql`
      DELETE FROM subscriptions
      WHERE id = ${id} AND user_id = ${user.id}
      RETURNING id
    ` as { id: string }[];

    if (rows.length === 0) {
      return errorResponse(404, "Subscription not found");
    }

    logger.debug("[API] Subscription deleted:", rows[0].id);

    return new NextResponse(null, { status: 204 });

  } catch (error) {
    return errorResponse(500, "Failed to delete subscription", error, "[API] DELETE /api/subscriptions/[id]");
  }
}