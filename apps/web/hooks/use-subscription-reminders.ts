/**
 * 订阅提醒通知 Hook
 * 
 * 检查即将到期的订阅并发送浏览器通知
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';

import { useSettings } from './use-settings';

import type { Subscription } from '@/lib/subscriptions/types';

import { logger } from '@/lib/logger';
import { 
  notificationService, 
  type SubscriptionNotificationData 
} from '@/lib/notifications/browser-notification';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * 检查间隔（毫秒）
 * 默认每小时检查一次
 */
const CHECK_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

/**
 * 计算距离续费的天数
 */
function getDaysUntilRenewal(nextRenewalAt: string | null): number {
  if (!nextRenewalAt) return Infinity;
  
  const now = new Date();
  const renewalDate = new Date(nextRenewalAt);
  const diffMs = renewalDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / MS_PER_DAY);
  
  return diffDays;
}

/**
 * 判断订阅是否需要提醒
 */
function shouldNotifySubscription(subscription: Subscription): boolean {
  const { nextRenewalAt, reminderLeadTimeDays } = subscription;
  
  // 没有设置提醒或没有续费日期
  if (reminderLeadTimeDays === null || reminderLeadTimeDays === undefined || !nextRenewalAt) {
    return false;
  }

  const daysUntilRenewal = getDaysUntilRenewal(nextRenewalAt);
  
  // 如果已过期，不提醒
  if (daysUntilRenewal < 0) {
    return false;
  }

  // 如果距离续费的天数小于等于提醒天数，则需要提醒
  return daysUntilRenewal <= reminderLeadTimeDays;
}

/**
 * 构建通知数据
 */
function buildNotificationData(subscription: Subscription): SubscriptionNotificationData | null {
  const { id, name, amount, currency, nextRenewalAt, reminderLeadTimeDays, autoRenewal, isPaid } = subscription;
  
  // 如果已标记为已续费，不提醒
  if (isPaid) {
    return null;
  }
  
  if (!nextRenewalAt || reminderLeadTimeDays === null || reminderLeadTimeDays === undefined) {
    return null;
  }

  const daysUntilRenewal = getDaysUntilRenewal(nextRenewalAt);

  return {
    subscriptionId: id,
    subscriptionName: name,
    amount,
    currency,
    nextRenewalAt,
    daysUntilRenewal,
    reminderLeadTimeDays,
    autoRenewal,
  };
}

interface UseSubscriptionRemindersOptions {
  /**
   * 订阅列表
   */
  subscriptions: Subscription[];
  
  /**
   * 是否启用自动检查
   * @default true
   */
  enabled?: boolean;
  
  /**
   * 检查间隔（毫秒）
   * @default 3600000 (1 hour)
   */
  checkInterval?: number;
  
  /**
   * 通知回调（可选）
   */
  onNotificationSent?: (subscription: Subscription) => void;
}

interface UseSubscriptionRemindersReturn {
  /**
   * 需要提醒的订阅数量
   */
  pendingRemindersCount: number;
  
  /**
   * 需要提醒的订阅列表
   */
  pendingReminders: Subscription[];
  
  /**
   * 手动检查并发送通知
   */
  checkAndNotify: () => Promise<void>;
  
  /**
   * 请求通知权限
   */
  requestPermission: () => Promise<NotificationPermission>;
  
  /**
   * 通知权限状态
   */
  permissionStatus: NotificationPermission;
}

/**
 * 订阅提醒通知 Hook
 * 
 * @example
 * ```tsx
 * const { subscriptions } = useSubscriptions();
 * const { pendingRemindersCount, checkAndNotify, requestPermission } = useSubscriptionReminders({
 *   subscriptions,
 *   enabled: reminderChannels.includes('push'),
 * });
 * ```
 */
export function useSubscriptionReminders(
  options: UseSubscriptionRemindersOptions
): UseSubscriptionRemindersReturn {
  const { 
    subscriptions, 
    enabled = true, 
    checkInterval = CHECK_INTERVAL_MS,
    onNotificationSent,
  } = options;

  const reminderChannels = useSettings((state) => state.reminderChannels);
  const language = useSettings((state) => state.language);
  const isPushEnabled = reminderChannels.includes('push');

  // 记录已发送通知的订阅 ID（使用 localStorage 持久化）
  const notifiedIdsRef = useRef<Set<string>>(new Set());
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // 从 localStorage 加载已通知记录
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    
    const stored = localStorage.getItem('billow-notified-subscriptions');
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as { ids: string[]; date: string };
        const storedDate = new Date(parsed.date);
        const today = new Date();
        
        // 如果是今天的记录，恢复；否则清空
        if (storedDate.toDateString() === today.toDateString()) {
          notifiedIdsRef.current = new Set(parsed.ids);
        } else {
          localStorage.removeItem('billow-notified-subscriptions');
        }
      } catch {
        // 解析失败，清空
        localStorage.removeItem('billow-notified-subscriptions');
      }
    }
  }, []);

  // 保存已通知记录到 localStorage
  const saveNotifiedIds = useCallback(() => {
    if (typeof window === 'undefined') {
      return;
    }
    
    const data = {
      ids: Array.from(notifiedIdsRef.current),
      date: new Date().toISOString(),
    };
    localStorage.setItem('billow-notified-subscriptions', JSON.stringify(data));
  }, []);

  // 计算需要提醒的订阅
  const pendingReminders = useMemo(() => {
    return subscriptions.filter(shouldNotifySubscription);
  }, [subscriptions]);

  const pendingRemindersCount = pendingReminders.length;

  // 获取权限状态
  const permissionStatus = notificationService.getPermission();

  // 请求权限
  const requestPermission = useCallback(async () => {
    return notificationService.requestPermission();
  }, []);

  // 检查并发送通知
  const checkAndNotify = useCallback(async () => {
    if (!enabled || !isPushEnabled) {
      logger.debug('[Reminders] Check skipped - disabled or push not enabled');
      return;
    }

    if (!notificationService.isSupported()) {
      logger.warn('[Reminders] Browser notifications not supported');
      return;
    }

    const permission = notificationService.getPermission();
    if (permission !== 'granted') {
      logger.warn('[Reminders] Notification permission not granted:', permission);
      return;
    }

    // 过滤出今天还未通知的订阅
    const toNotify = pendingReminders.filter(
      (sub) => !notifiedIdsRef.current.has(sub.id)
    );

    if (toNotify.length === 0) {
      logger.debug('[Reminders] No pending reminders to send');
      return;
    }

    logger.debug(`[Reminders] Sending ${toNotify.length} reminder(s)`);

    // 构建通知数据
    const notificationDataList = toNotify
      .map(buildNotificationData)
      .filter((data): data is SubscriptionNotificationData => data !== null);

    if (notificationDataList.length === 0) {
      return;
    }

    // 发送通知
    try {
      await notificationService.showMultipleReminders(notificationDataList, language);

      // 记录已通知的订阅
      toNotify.forEach((sub) => {
        notifiedIdsRef.current.add(sub.id);
        onNotificationSent?.(sub);
      });

      // 保存到 localStorage
      saveNotifiedIds();

      logger.debug('[Reminders] Notifications sent successfully');
    } catch (error) {
      logger.error('[Reminders] Failed to send notifications:', error);
    }
  }, [enabled, isPushEnabled, pendingReminders, onNotificationSent, saveNotifiedIds, language]);

  // 自动检查 - 初次加载时立即检查，之后按间隔检查
  useEffect(() => {
    if (!enabled || !isPushEnabled) {
      return;
    }

    // 初次检查（延迟 5 秒，避免页面加载时立即弹窗）
    const initialTimeout = setTimeout(() => {
      checkAndNotify();
    }, 5000);

    // 定期检查
    intervalRef.current = setInterval(() => {
      checkAndNotify();
    }, checkInterval);

    return () => {
      clearTimeout(initialTimeout);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, isPushEnabled, checkInterval, checkAndNotify]);

  return {
    pendingRemindersCount,
    pendingReminders,
    checkAndNotify,
    requestPermission,
    permissionStatus,
  };
}
