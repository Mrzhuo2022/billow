import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import type { SubscriptionCategory, RenewalType } from "@prisma/client";

import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { getSqlClient } from "@/lib/server/db";

const SUBSCRIPTION_CATEGORY_VALUES: SubscriptionCategory[] = [
  "work",
  "ops",
  "finance",
  "growth",
  "media",
  "ai",
  "personal",
  "custom",
  "other",
];

const RENEWAL_TYPE_VALUES: RenewalType[] = ["monthly", "quarterly", "semiannual", "annual", "custom"];

const toSubscriptionCategory = (value: string): SubscriptionCategory =>
  SUBSCRIPTION_CATEGORY_VALUES.includes(value as SubscriptionCategory) ? (value as SubscriptionCategory) : "other";

const toRenewalType = (value: string): RenewalType =>
  RENEWAL_TYPE_VALUES.includes(value as RenewalType) ? (value as RenewalType) : "monthly";

type SyncSubscription = {
  name: string;
  category: string;
  icon?: string;
  amount: number;
  currency: string;
  renewalType: string;
  nextRenewalAt?: string;
  essential: boolean;
  status: string;
  createdAt?: string;
};

const STATUS_MAP: Record<string, string> = {
  active: "active",
  paused: "paused",
  archived: "archived",
};

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { subscriptions } = body as { subscriptions: SyncSubscription[] };

    if (!Array.isArray(subscriptions) || subscriptions.length === 0) {
      return NextResponse.json({ error: "Invalid data format" }, { status: 400 });
    }

    const sql = getSqlClient();
    const userId = session.user.id;
    const now = new Date().toISOString();

    // Build batch values for a single INSERT ... ON CONFLICT
    const valuePlaceholders: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    for (const sub of subscriptions) {
      const category = toSubscriptionCategory(sub.category);
      const status = STATUS_MAP[sub.status] || "active";
      const renewalType = toRenewalType(sub.renewalType);
      const nextRenewal = sub.nextRenewalAt ? new Date(sub.nextRenewalAt).toISOString() : null;
      const createdAt = sub.createdAt ? new Date(sub.createdAt).toISOString() : now;

      valuePlaceholders.push(
        `(gen_random_uuid(), $${idx}, $${idx + 1}, $${idx + 2}, $${idx + 3}, $${idx + 4}, $${idx + 5}, $${idx + 6}, $${idx + 7}::timestamptz, $${idx + 8}, false, false, $${idx + 9}, $${idx + 10}::timestamptz, NOW())`
      );
      params.push(
        userId, sub.name, category, sub.icon ?? null, sub.amount,
        sub.currency, renewalType, nextRenewal, sub.essential,
        status, createdAt,
      );
      idx += 11;
    }

    const query = `
      INSERT INTO subscriptions (
        id, user_id, name, category, icon, amount, currency,
        renewal_type, next_renewal_at, essential, auto_renewal, is_paid, status, created_at, updated_at
      ) VALUES ${valuePlaceholders.join(", ")}
      ON CONFLICT (user_id, name) DO UPDATE SET
        category = EXCLUDED.category,
        icon = EXCLUDED.icon,
        amount = EXCLUDED.amount,
        currency = EXCLUDED.currency,
        renewal_type = EXCLUDED.renewal_type,
        next_renewal_at = EXCLUDED.next_renewal_at,
        essential = EXCLUDED.essential,
        status = EXCLUDED.status,
        updated_at = NOW()
    `;

    await sql(query, params);

    return NextResponse.json({
      success: true,
      synced: subscriptions.length,
      message: `Successfully synced ${subscriptions.length} subscriptions`,
    });
  } catch (error) {
    logger.error("[Sync] Sync error:", error);
    return NextResponse.json({ error: "Sync failed, please try again" }, { status: 500 });
  }
}

// GET: Fetch data from cloud
export async function GET() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const subscriptions = await prisma.subscription.findMany({
      where: {
        userId: session.user.id,
      },
      select: {
        id: true,
        name: true,
        category: true,
        icon: true,
        amount: true,
        currency: true,
        renewalType: true,
        nextRenewalAt: true,
        essential: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const formatted = subscriptions.map((sub) => ({
      id: sub.id,
      name: sub.name,
      category: sub.category,
      icon: sub.icon,
      amount: sub.amount,
      currency: sub.currency,
      renewalType: sub.renewalType,
      nextRenewalAt: sub.nextRenewalAt?.toISOString(),
      essential: sub.essential,
      status: sub.status,
      createdAt: sub.createdAt.toISOString(),
      updatedAt: sub.updatedAt.toISOString(),
    }));

    return NextResponse.json({
      success: true,
      subscriptions: formatted,
    });
  } catch (error) {
    logger.error("[Sync] Fetch error:", error);
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  }
}
