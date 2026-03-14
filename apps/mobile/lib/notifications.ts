import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import type { Subscription } from '@/lib/api';

// Lazy-load expo-notifications to avoid crash in Expo Go
let Notifications: typeof import('expo-notifications') | null = null;

function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

async function getNotifications() {
  if (Notifications) return Notifications;
  if (isExpoGo()) return null;
  try {
    Notifications = await import('expo-notifications');
    // Configure foreground notification behavior
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    return Notifications;
  } catch {
    console.warn('[Notifications] expo-notifications not available in this environment');
    return null;
  }
}

/**
 * Request notification permissions. Returns true if granted.
 * Gracefully returns false in Expo Go.
 */
export async function requestPermissions(): Promise<boolean> {
  const N = await getNotifications();
  if (!N) return false;

  if (!Device.isDevice) {
    console.warn('[Notifications] Must use physical device for push notifications');
    return false;
  }

  try {
    if (Platform.OS === 'android') {
      await N.setNotificationChannelAsync('renewals', {
        name: 'Renewal Reminders',
        importance: N.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#6366f1',
      });
    }

    const { status: existing } = await N.getPermissionsAsync();
    if (existing === 'granted') return true;

    const { status } = await N.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

/**
 * Check current permission status without prompting.
 */
export async function getPermissionStatus(): Promise<boolean> {
  const N = await getNotifications();
  if (!N) return false;
  try {
    const { status } = await N.getPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

/**
 * Schedule a local renewal reminder notification for a subscription.
 */
export async function scheduleRenewalReminder(
  subscription: Subscription,
  leadTimeDays: number,
  isZh: boolean,
): Promise<string | null> {
  const N = await getNotifications();
  if (!N || !subscription.nextRenewalAt) return null;

  const renewalDate = new Date(subscription.nextRenewalAt);
  const triggerDate = new Date(renewalDate);
  triggerDate.setDate(triggerDate.getDate() - leadTimeDays);

  if (triggerDate.getTime() <= Date.now()) return null;

  await cancelSubscriptionNotifications(subscription.id);

  const title = leadTimeDays === 0
    ? (isZh ? `🔔 今日需要续费：${subscription.name}` : `🔔 Renewal due today: ${subscription.name}`)
    : leadTimeDays === 1
      ? (isZh ? `⏰ 明日需要续费：${subscription.name}` : `⏰ Renewal due tomorrow: ${subscription.name}`)
      : (isZh ? `📅 即将续费：${subscription.name}` : `📅 Renewal upcoming: ${subscription.name}`);

  const body = isZh
    ? `${subscription.currency} ${subscription.amount}${leadTimeDays > 0 ? `（提前 ${leadTimeDays} 天提醒）` : '（当天提醒）'}`
    : `${subscription.currency} ${subscription.amount}${leadTimeDays > 0 ? ` (${leadTimeDays} days advance reminder)` : ' (Same-day reminder)'}`;

  try {
    const id = await N.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { subscriptionId: subscription.id },
        ...(Platform.OS === 'android' ? { channelId: 'renewals' } : {}),
      },
      trigger: {
        type: N.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
      identifier: `renewal-${subscription.id}`,
    });
    return id;
  } catch {
    return null;
  }
}

/**
 * Cancel all scheduled notifications for a specific subscription.
 */
export async function cancelSubscriptionNotifications(subscriptionId: string): Promise<void> {
  const N = await getNotifications();
  if (!N) return;
  try {
    await N.cancelScheduledNotificationAsync(`renewal-${subscriptionId}`);
  } catch {
    // Notification may not exist
  }
}

/**
 * Cancel all scheduled notifications.
 */
export async function cancelAllNotifications(): Promise<void> {
  const N = await getNotifications();
  if (!N) return;
  try {
    await N.cancelAllScheduledNotificationsAsync();
  } catch {
    // ignore
  }
}

/**
 * Get count of pending scheduled notifications.
 */
export async function getPendingCount(): Promise<number> {
  const N = await getNotifications();
  if (!N) return 0;
  try {
    const pending = await N.getAllScheduledNotificationsAsync();
    return pending.length;
  } catch {
    return 0;
  }
}

/**
 * Schedule reminders for all subscriptions that have reminder settings.
 */
export async function scheduleAllReminders(
  subscriptions: Subscription[],
  isZh: boolean,
): Promise<number> {
  const N = await getNotifications();
  if (!N) return 0;

  await cancelAllNotifications();

  let scheduled = 0;
  for (const sub of subscriptions) {
    if (
      sub.status === 'active' &&
      sub.nextRenewalAt &&
      sub.reminderLeadTimeDays != null &&
      sub.reminderLeadTimeDays >= 0
    ) {
      const id = await scheduleRenewalReminder(sub, sub.reminderLeadTimeDays, isZh);
      if (id) scheduled++;
    }
  }
  return scheduled;
}
