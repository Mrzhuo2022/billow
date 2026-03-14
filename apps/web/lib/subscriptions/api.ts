import type { CreateSubscriptionInput, ReminderRule, Subscription, UpdateSubscriptionInput } from "./types";

import { SETTINGS_DEFAULTS, useSettings } from "@/hooks/use-settings";
import { API_BASE_URL } from "@/lib/config";

const headers = { "Content-Type": "application/json" } as const;

const withDefaults = (
  init: Parameters<typeof fetch>[1] = {},
): Parameters<typeof fetch>[1] => ({
  credentials: "include",
  ...init,
  headers: {
    ...headers,
    ...(init?.headers ?? {}),
  },
});

export async function getSubscriptions(signal?: AbortSignal): Promise<Subscription[]> {
  const response = await fetch(
    `${API_BASE_URL}/subscriptions`,
    withDefaults({
      cache: "no-store",
      signal,
    }),
  );

  if (!response.ok) {
    throw new Error(`Failed to load subscriptions (${response.status})`);
  }

  const payload = (await response.json()) as { data?: Subscription[] };
  return payload.data ?? [];
}

type ReminderPreferenceShape = {
  leadTimeDays: number | null | undefined;
  channels?: string[];
};

const getPreferredReminderChannels = (): string[] => {
  try {
    const { reminderChannels } = useSettings.getState();
    if (Array.isArray(reminderChannels) && reminderChannels.length > 0) {
      return reminderChannels;
    }
  } catch {
    // Zustand store might be unavailable in non-browser context; fall back to defaults.
  }
  return SETTINGS_DEFAULTS.reminderChannels;
};

const applyReminderPreference = async (
  subscriptionId: string,
  preference: ReminderPreferenceShape | undefined,
  existingRuleId?: string | null,
): Promise<void> => {
  if (!preference) {
    return;
  }

  const leadTime = preference.leadTimeDays;
  if (leadTime === null || leadTime === undefined) {
    if (existingRuleId) {
      await deleteReminderRule(existingRuleId);
    }
    return;
  }

  const channelSource = Array.isArray(preference.channels) ? preference.channels : getPreferredReminderChannels();
  const channels = channelSource.length > 0 ? Array.from(new Set(channelSource)) : getPreferredReminderChannels();

  if (existingRuleId) {
    await deleteReminderRule(existingRuleId).catch(() => undefined);
  }

  await createReminderRule(subscriptionId, leadTime, channels);
};

export async function createSubscription(input: CreateSubscriptionInput): Promise<Subscription> {
  const { reminderPreference, ...payload } = input;
  const response = await fetch(
    `${API_BASE_URL}/subscriptions`,
    withDefaults({
      method: "POST",
      body: JSON.stringify(payload),
    }),
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Failed to create subscription (${response.status}): ${body}`);
  }

  const subscription = (await response.json()) as Subscription;

  await applyReminderPreference(subscription.id, reminderPreference, subscription.reminderRuleId ?? undefined);

  return subscription;
}

export async function getSubscription(id: string, signal?: AbortSignal): Promise<Subscription> {
  const response = await fetch(
    `${API_BASE_URL}/subscriptions/${id}`,
    withDefaults({
      cache: "no-store",
      signal,
    }),
  );

  if (!response.ok) {
    throw new Error(`Failed to load subscription (${response.status})`);
  }

  return (await response.json()) as Subscription;
}

export async function updateSubscription(
  id: string,
  input: UpdateSubscriptionInput,
  existingReminderRuleId?: string | null,
): Promise<Subscription> {
  const { reminderPreference, ...payload } = input;
  const response = await fetch(
    `${API_BASE_URL}/subscriptions/${id}`,
    withDefaults({
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Failed to update subscription (${response.status}): ${body}`);
  }

  const subscription = (await response.json()) as Subscription;

  await applyReminderPreference(
    subscription.id,
    reminderPreference ?? undefined,
    existingReminderRuleId ?? subscription.reminderRuleId ?? undefined,
  );

  return subscription;
}

export async function deleteSubscription(id: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/subscriptions/${id}`,
    withDefaults({
      method: "DELETE",
    }),
  );

  if (!response.ok && response.status !== 204) {
    const body = await response.text().catch(() => "");
    throw new Error(`Failed to delete subscription (${response.status}): ${body}`);
  }
}

export async function listReminderRules(subscriptionId: string): Promise<ReminderRule[]> {
  const response = await fetch(
    `${API_BASE_URL}/reminder-rules?subscriptionId=${subscriptionId}`,
    withDefaults({
      cache: "no-store",
    }),
  );

  if (!response.ok) {
    throw new Error(`Failed to load reminder rules (${response.status})`);
  }

  const payload = (await response.json()) as { data?: ReminderRule[] };
  return payload.data ?? [];
}

export async function createReminderRule(
  subscriptionId: string,
  leadTimeDays: number,
  channels: string[],
): Promise<ReminderRule> {
  const response = await fetch(
    `${API_BASE_URL}/reminder-rules`,
    withDefaults({
      method: "POST",
      body: JSON.stringify({ subscriptionId, leadTimeDays, channels }),
    }),
  );

  if (!response.ok) {
    throw new Error(`Failed to create reminder rule (${response.status})`);
  }

  return (await response.json()) as ReminderRule;
}

export async function deleteReminderRule(id: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/reminder-rules/${id}`,
    withDefaults({
      method: "DELETE",
    }),
  );

  if (!response.ok && response.status !== 204) {
    throw new Error(`Failed to delete reminder rule (${response.status})`);
  }
}
