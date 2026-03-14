import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { getSqlClient } from "@/lib/server/db";

export const dynamic = "force-dynamic";

type ReminderQueryRow = {
  id: string;
  reminder_lead_time_days: number | null;
  created_at: string;
  updated_at: string;
};

export async function GET(request: NextRequest) {
  try {
    const sql = getSqlClient();
    const searchParams = request.nextUrl.searchParams;
    const subscriptionId = searchParams.get("subscriptionId");

    if (!subscriptionId) {
      return NextResponse.json({ message: "subscriptionId is required" }, { status: 400 });
    }

    const rows = (await sql`
      SELECT id, reminder_lead_time_days, created_at, updated_at
      FROM subscriptions
      WHERE id = ${subscriptionId}
    `) as ReminderQueryRow[];

    const subscription = rows[0];

    if (!subscription) {
      return NextResponse.json({ data: [] });
    }

    // Map subscription's reminder field to a pseudo reminder rule
    if (subscription.reminder_lead_time_days !== null) {
      const rule = {
        id: `${subscriptionId}-reminder`,
        subscriptionId,
        leadTimeDays: subscription.reminder_lead_time_days,
        channels: ["push", "email"],
        active: true,
        createdAt: new Date(subscription.created_at).toISOString(),
        updatedAt: new Date(subscription.updated_at).toISOString(),
      };
      return NextResponse.json({ data: [rule] });
    }

    return NextResponse.json({ data: [] });
  } catch (error) {
    logger.error("Failed to load reminder rules", error);
    return NextResponse.json({ message: "Failed to load reminder rules" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const sql = getSqlClient();
    const payload = await request.json().catch(() => undefined);

    if (!payload || typeof payload !== "object") {
      return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
    }

    const { subscriptionId, leadTimeDays } = payload as {
      subscriptionId?: string;
      leadTimeDays?: number;
      channels?: string[];
    };

    if (!subscriptionId || typeof subscriptionId !== "string") {
      return NextResponse.json({ message: "subscriptionId is required" }, { status: 400 });
    }

    if (typeof leadTimeDays !== "number") {
      return NextResponse.json({ message: "leadTimeDays must be a number" }, { status: 400 });
    }

    // Update subscription's reminder_lead_time_days field
    const rows = (await sql`
      UPDATE subscriptions
      SET reminder_lead_time_days = ${leadTimeDays}, updated_at = NOW()
      WHERE id = ${subscriptionId}
      RETURNING id, reminder_lead_time_days, created_at, updated_at
    `) as ReminderQueryRow[];

    const row = rows[0];

    if (!row) {
      return NextResponse.json({ message: "Subscription not found" }, { status: 404 });
    }

    const rule = {
      id: `${subscriptionId}-reminder`,
      subscriptionId,
      leadTimeDays: row.reminder_lead_time_days ?? 0,
      channels: ["push", "email"],
      active: true,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };

    return NextResponse.json(rule, { status: 201 });
  } catch (error) {
    logger.error("Failed to create reminder rule", error);
    return NextResponse.json({ message: "Failed to create reminder rule" }, { status: 500 });
  }
}


