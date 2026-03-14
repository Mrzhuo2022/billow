import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { getSqlClient } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const sql = getSqlClient();
    // Extract subscription ID from pseudo-reminder ID format: {subscriptionId}-reminder
    const subscriptionId = id.replace(/-reminder$/, "");

    const rows = (await sql`
      UPDATE subscriptions
      SET reminder_lead_time_days = NULL, updated_at = NOW()
      WHERE id = ${subscriptionId}
      RETURNING id
    `) as { id: string }[];

    if (rows.length === 0) {
      return NextResponse.json({ message: "Subscription not found" }, { status: 404 });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    logger.error("Failed to delete reminder rule", error);
    return NextResponse.json({ message: "Failed to delete reminder rule" }, { status: 500 });
  }
}

