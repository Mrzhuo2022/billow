import { APIClient } from '@billow/api-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL } from './config';

import type { Subscription, ReminderRule, CreateSubscriptionInput, UpdateSubscriptionInput, AnalyticsSummary } from '@billow/types';


const REQUEST_TIMEOUT_MS = 10_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Request timeout')), ms);
    promise.then(
      (val) => { clearTimeout(timer); resolve(val); },
      (err) => { clearTimeout(timer); reject(err); },
    );
  });
}

// Log API URL for debugging
console.log('[Billow] API_URL:', API_URL);

// Create API client instance
export const apiClient = new APIClient(
  API_URL,
  async () => await AsyncStorage.getItem('auth_token') || undefined
);

// Export API methods with timeout protection
export const api = {
  subscriptions: {
    list: () => withTimeout(apiClient.subscriptions.list(), REQUEST_TIMEOUT_MS),
    get: (id: string) => withTimeout(apiClient.subscriptions.get(id), REQUEST_TIMEOUT_MS),
    create: (input: CreateSubscriptionInput) => withTimeout(apiClient.subscriptions.create(input), REQUEST_TIMEOUT_MS),
    update: (id: string, input: UpdateSubscriptionInput) => withTimeout(apiClient.subscriptions.update(id, input), REQUEST_TIMEOUT_MS),
    delete: (id: string) => withTimeout(apiClient.subscriptions.delete(id), REQUEST_TIMEOUT_MS),
  },
  reminderRules: {
    list: (subscriptionId?: string) => withTimeout(apiClient.reminderRules.list(subscriptionId), REQUEST_TIMEOUT_MS),
    create: (subscriptionId: string, leadTimeDays: number, channels: string[]) =>
      withTimeout(apiClient.reminderRules.create(subscriptionId, leadTimeDays, channels), REQUEST_TIMEOUT_MS),
    delete: (id: string) => withTimeout(apiClient.reminderRules.delete(id), REQUEST_TIMEOUT_MS),
  },
  analytics: {
    summary: (period: 'monthly' | 'yearly' = 'monthly') => withTimeout(apiClient.analytics.summary(period), REQUEST_TIMEOUT_MS),
  },
};

// Re-export types
export type { Subscription, ReminderRule, CreateSubscriptionInput, UpdateSubscriptionInput, AnalyticsSummary };
