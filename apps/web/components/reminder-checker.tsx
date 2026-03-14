/**
 * 订阅提醒检查组件
 * 
 * 在应用加载时自动检查并发送浏览器通知
 */

"use client";

import { useEffect } from "react";

import { useSettings } from "@/hooks/use-settings";
import { useSubscriptionReminders } from "@/hooks/use-subscription-reminders";
import { useSubscriptions } from "@/hooks/use-subscriptions";
import { logger } from "@/lib/logger";

/**
 * 提醒检查组件
 * 
 * 此组件无 UI，仅负责后台检查提醒并发送通知
 */
export function ReminderChecker() {
  const reminderChannels = useSettings((state) => state.reminderChannels);
  const isPushEnabled = reminderChannels.includes("push");
  const { data: subscriptions = [] } = useSubscriptions();

  const {
    pendingRemindersCount,
    checkAndNotify,
    permissionStatus,
  } = useSubscriptionReminders({
    subscriptions,
    enabled: isPushEnabled,
    checkInterval: 60 * 60 * 1000, // 每小时检查一次
  });

  useEffect(() => {
    if (!isPushEnabled || subscriptions.length === 0) return;

    // Delay initial check to avoid blocking page load
    const timer = setTimeout(() => {
      void checkAndNotify();
    }, 5000);

    return () => clearTimeout(timer);
  }, [checkAndNotify, isPushEnabled, subscriptions.length]);

  // 日志输出（开发环境）
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      logger.debug("[ReminderChecker] Status:", {
        subscriptionsCount: subscriptions.length,
        pendingRemindersCount,
        permissionStatus,
        isPushEnabled,
      });
    }
  }, [subscriptions.length, pendingRemindersCount, permissionStatus, isPushEnabled]);

  return null;
}
