import { afterAll, beforeAll, describe, expect, test } from "vitest";

import { buildServer, type AppInstance } from "../../src/server";
import { cleanupAuthFixture, createAuthFixture } from "../helpers/auth";

describe("Reminder rule lifecycle", () => {
  const suffix = `-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  let app: AppInstance;
  let auth: { userId: string; authHeaders: { authorization: string } };
  let subscriptionId: string;
  let reminderRuleId: string;

  beforeAll(async () => {
    app = buildServer();
    await app.ready();
    auth = await createAuthFixture("reminder");

    const subscriptionResponse = await app.inject({
      method: "POST",
      url: "/subscriptions",
      headers: auth.authHeaders,
      payload: {
        name: `Linear${suffix}`,
        category: "work",
        amount: 150,
        currency: "USD",
        renewalType: "monthly",
        nextRenewalAt: "2025-10-01T08:00:00.000Z",
        essential: true,
      },
    });

    expect(subscriptionResponse.statusCode).toBe(201);
    subscriptionId = (subscriptionResponse.json() as { id: string }).id;
  });

  afterAll(async () => {
    await app.close();
    await cleanupAuthFixture(auth.userId);
  });

  test("creates, reads, and deletes reminder rules", async () => {
    const createResponse = await app.inject({
      method: "POST",
      url: "/reminder-rules",
      headers: auth.authHeaders,
      payload: {
        subscriptionId,
        leadTimeDays: 5,
        channels: ["push", "email"],
      },
    });

    expect(createResponse.statusCode).toBe(201);
    const created = createResponse.json() as { id: string; leadTimeDays: number };
    reminderRuleId = created.id;
    expect(created.leadTimeDays).toBe(5);

    const listResponse = await app.inject({
      method: "GET",
      url: `/reminder-rules?subscriptionId=${subscriptionId}`,
      headers: auth.authHeaders,
    });

    expect(listResponse.statusCode).toBe(200);
    const listPayload = listResponse.json() as { data: Array<{ id: string; leadTimeDays: number }> };
    expect(listPayload.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: reminderRuleId, leadTimeDays: 5 }),
      ]),
    );

    const deleteResponse = await app.inject({
      method: "DELETE",
      url: `/reminder-rules/${reminderRuleId}`,
      headers: auth.authHeaders,
    });
    expect(deleteResponse.statusCode).toBe(204);

    const emptyResponse = await app.inject({
      method: "GET",
      url: `/reminder-rules?subscriptionId=${subscriptionId}`,
      headers: auth.authHeaders,
    });
    expect(emptyResponse.statusCode).toBe(200);
    const emptyPayload = emptyResponse.json() as { data: unknown[] };
    expect(emptyPayload.data).toHaveLength(0);
  });
});
