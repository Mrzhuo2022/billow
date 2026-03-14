/**
 * 存储适配器 - 纯云端模式
 * 所有操作直接与数据库交互（需要登录）
 */

import type {
  CreateSubscriptionInput,
  Subscription,
  UpdateSubscriptionInput,
} from "@/lib/subscriptions/types";

import {
  createSubscription,
  deleteSubscription,
  getSubscriptions,
  updateSubscription,
} from "@/lib/subscriptions/api";

/**
 * 订阅API客户端接口
 */
export interface SubscriptionAPIClient {
  getAll(signal?: AbortSignal): Promise<Subscription[]>;
  create(input: CreateSubscriptionInput): Promise<Subscription>;
  update(
    id: string,
    input: UpdateSubscriptionInput,
    options?: {
      reminderRuleId?: string | null;
    },
  ): Promise<Subscription>;
  delete(id: string): Promise<void>;
}

/**
 * 获取API客户端（唯一的存储方式）
 * 需要用户登录，所有操作直接与数据库交互
 */
export function getStorageAdapter(): SubscriptionAPIClient {
  return createAPIClient();
}

/**
 * 创建API客户端实现
 */
export function createAPIClient(): SubscriptionAPIClient {
  return {
    async getAll(signal?: AbortSignal): Promise<Subscription[]> {
      return getSubscriptions(signal);
    },

    async create(input: CreateSubscriptionInput): Promise<Subscription> {
      return createSubscription(input);
    },

    async update(id: string, input: UpdateSubscriptionInput, options?: { reminderRuleId?: string | null }) {
      return updateSubscription(id, input, options?.reminderRuleId ?? undefined);
    },

    async delete(id: string): Promise<void> {
      return deleteSubscription(id);
    },
  };
}