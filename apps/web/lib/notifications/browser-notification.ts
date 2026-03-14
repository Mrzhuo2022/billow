/**
 * 浏览器原生通知服务
 * 
 * 提供订阅续费提醒的弹窗通知功能
 */

import { createTranslator, type TranslationKeys } from '@/i18n';
import { logger } from '@/lib/logger';

export type NotificationPermission = 'granted' | 'denied' | 'default';

type NotificationTranslationKey = TranslationKeys<'notification'>;

/**
 * 通知配置
 */
export interface NotificationConfig {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, unknown>;
  requireInteraction?: boolean;
  silent?: boolean;
}

/**
 * 订阅通知数据
 */
export interface SubscriptionNotificationData {
  subscriptionId: string;
  subscriptionName: string;
  amount: number;
  currency: string;
  nextRenewalAt: string;
  daysUntilRenewal: number;
  reminderLeadTimeDays: number;
  autoRenewal: boolean;
}

/**
 * 通知服务类
 */
class BrowserNotificationService {
  private static instance: BrowserNotificationService;
  
  private constructor() {
    // 私有构造函数，单例模式
  }

  /**
   * 获取通知服务单例
   */
  public static getInstance(): BrowserNotificationService {
    if (!BrowserNotificationService.instance) {
      BrowserNotificationService.instance = new BrowserNotificationService();
    }
    return BrowserNotificationService.instance;
  }

  /**
   * 检查浏览器是否支持通知
   */
  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  /**
   * 获取当前通知权限状态
   */
  public getPermission(): NotificationPermission {
    if (!this.isSupported()) {
      return 'denied';
    }
    return Notification.permission as NotificationPermission;
  }

  /**
   * 请求通知权限
   */
  public async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) {
      logger.warn('[Notification] Browser does not support notifications');
      return 'denied';
    }

    if (this.getPermission() === 'granted') {
      return 'granted';
    }

    try {
      const permission = await Notification.requestPermission();
      logger.info('[Notification] Permission request result:', permission);
      return permission as NotificationPermission;
    } catch (error) {
      logger.error('[Notification] Failed to request permission:', error);
      return 'denied';
    }
  }

  /**
   * 显示通知
   */
  public async show(config: NotificationConfig): Promise<Notification | null> {
    if (!this.isSupported()) {
      logger.warn('[Notification] Browser does not support notifications');
      return null;
    }

    const permission = this.getPermission();
    
    if (permission === 'denied') {
      logger.warn('[Notification] Permission denied');
      return null;
    }

    if (permission === 'default') {
      const newPermission = await this.requestPermission();
      if (newPermission !== 'granted') {
        logger.warn('[Notification] Permission not granted');
        return null;
      }
    }

    try {
      const notification = new Notification(config.title, {
        body: config.body,
        icon: config.icon || '/icons/icon-192x192.png',
        badge: config.badge || '/icons/icon-96x96.png',
        tag: config.tag,
        data: config.data,
        requireInteraction: config.requireInteraction ?? false,
        silent: config.silent ?? false,
      });

      logger.debug('[Notification] Notification shown:', config.title);

      // 点击通知时聚焦到窗口
      notification.onclick = () => {
        window.focus();
        notification.close();
        
        // 如果有自定义数据，可以触发导航
        if (config.data?.url) {
          window.location.href = config.data.url as string;
        }
      };

      return notification;
    } catch (error) {
      logger.error('[Notification] Failed to show notification:', error);
      return null;
    }
  }

  /**
   * 显示订阅续费提醒通知
   */
  public async showSubscriptionReminder(
    data: SubscriptionNotificationData,
    language: string = 'en'
  ): Promise<Notification | null> {
    const { 
      subscriptionId,
      subscriptionName, 
      amount, 
      currency, 
      daysUntilRenewal,
      reminderLeadTimeDays,
      autoRenewal,
    } = data;

    // 创建翻译器
    const translate = createTranslator(language);

    // 格式化金额
    const formattedAmount = amount.toFixed(2);

    // 根据是否自动续费选择不同的翻译键后缀
    const keySuffix = autoRenewal ? 'Auto' : '';

    // 构建通知标题和内容
    let title: string;
    let body: string;

    if (daysUntilRenewal === 0) {
      // 今天续费/扣费
      const titleKey = `renewalTodayTitle${keySuffix}` as NotificationTranslationKey;
      const bodyKey = `renewalTodayBody${keySuffix}` as NotificationTranslationKey;
      
      title = translate(
        'notification',
        titleKey,
        autoRenewal 
          ? `💳 Auto-charge Today: ${subscriptionName}`
          : `🔔 Renewal Due Today: ${subscriptionName}`,
        { name: subscriptionName }
      );
      body = translate(
        'notification',
        bodyKey,
        autoRenewal
          ? `Will be auto-charged ${currency} ${formattedAmount} today`
          : `Your subscription renews today for ${currency} ${formattedAmount}`,
        { currency, amount: formattedAmount }
      );
    } else if (daysUntilRenewal === 1) {
      // 明天续费/扣费
      const titleKey = `renewalTomorrowTitle${keySuffix}` as NotificationTranslationKey;
      const bodyKey = `renewalTomorrowBody${keySuffix}` as NotificationTranslationKey;
      
      title = translate(
        'notification',
        titleKey,
        autoRenewal
          ? `⏰ Auto-charge Tomorrow: ${subscriptionName}`
          : `⏰ Renewal Due Tomorrow: ${subscriptionName}`,
        { name: subscriptionName }
      );
      body = translate(
        'notification',
        bodyKey,
        autoRenewal
          ? `Will be auto-charged ${currency} ${formattedAmount} tomorrow`
          : `Your subscription renews tomorrow for ${currency} ${formattedAmount}`,
        { currency, amount: formattedAmount }
      );
    } else {
      // 多天后续费/扣费
      const titleKey = `renewalUpcomingTitle${keySuffix}` as NotificationTranslationKey;
      const bodyKey = `renewalUpcomingBody${keySuffix}` as NotificationTranslationKey;
      
      title = translate(
        'notification',
        titleKey,
        autoRenewal
          ? `📅 Upcoming Auto-charge: ${subscriptionName}`
          : `📅 Upcoming Renewal: ${subscriptionName}`,
        { name: subscriptionName }
      );
      body = translate(
        'notification',
        bodyKey,
        autoRenewal
          ? `Auto-charge in ${daysUntilRenewal} days for ${currency} ${formattedAmount}`
          : `Renews in ${daysUntilRenewal} days for ${currency} ${formattedAmount}`,
        { days: daysUntilRenewal.toString(), currency, amount: formattedAmount }
      );
    }

    // 添加提醒设置说明
    if (reminderLeadTimeDays > 0) {
      const reminderNote = translate(
        'notification',
        'reminderNote',
        `\n\n(Reminder set for ${reminderLeadTimeDays} days before)`,
        { days: reminderLeadTimeDays.toString() }
      );
      body += reminderNote;
    } else if (reminderLeadTimeDays === 0) {
      const reminderNote = translate(
        'notification',
        'reminderNoteSameDay',
        '\n\n(Same day reminder)'
      );
      body += reminderNote;
    }

    return this.show({
      title,
      body,
      tag: `subscription-reminder-${subscriptionId}`,
      data: {
        subscriptionId,
        type: 'subscription-reminder',
        url: '/home',
      },
      requireInteraction: true, // 需要用户交互才关闭
    });
  }

  /**
   * 批量显示多个订阅提醒
   */
  public async showMultipleReminders(
    subscriptions: SubscriptionNotificationData[],
    language: string = 'en'
  ): Promise<Notification[]> {
    const results = await Promise.allSettled(
      subscriptions.map(sub => this.showSubscriptionReminder(sub, language))
    );

    return results
      .filter((r): r is PromiseFulfilledResult<Notification | null> => 
        r.status === 'fulfilled' && r.value !== null
      )
      .map(r => r.value!);
  }

  /**
   * 关闭指定标签的通知
   */
  public closeByTag(tag: string): void {
    // 浏览器原生 API 不支持直接通过 tag 关闭
    // 此方法仅用于文档说明
    logger.debug('[Notification] Cannot close by tag in native API:', tag);
  }
}

/**
 * 导出单例实例
 */
export const notificationService = BrowserNotificationService.getInstance();

/**
 * 便捷方法：请求通知权限
 */
export const requestNotificationPermission = () => {
  if (typeof window === 'undefined') {
    return Promise.resolve('denied' as NotificationPermission);
  }
  return notificationService.requestPermission();
};

/**
 * 便捷方法：检查是否支持通知
 */
export const isNotificationSupported = () => {
  if (typeof window === 'undefined') {
    return false;
  }
  return notificationService.isSupported();
};

/**
 * 便捷方法：获取通知权限状态
 */
export const getNotificationPermission = () => {
  if (typeof window === 'undefined') {
    return 'denied' as NotificationPermission;
  }
  return notificationService.getPermission();
};
