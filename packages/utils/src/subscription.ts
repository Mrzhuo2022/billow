import type { Subscription } from '@billow/types';

import { getDaysUntilRenewal } from './date';

/**
 * Check if a subscription is due soon (within 7 days)
 */
export function isDueSoon(subscription: Subscription): boolean {
  const days = getDaysUntilRenewal(subscription.nextRenewalAt);
  return days !== null && days >= 0 && days <= 7;
}

/**
 * Check if a subscription is overdue
 */
export function isOverdue(subscription: Subscription): boolean {
  const days = getDaysUntilRenewal(subscription.nextRenewalAt);
  return days !== null && days < 0;
}

/**
 * Sort subscriptions by priority (essential first, then by renewal date)
 */
export function sortSubscriptions(subscriptions: Subscription[]): Subscription[] {
  return [...subscriptions].sort((a, b) => {
    // Essential subscriptions first
    if (a.essential !== b.essential) {
      return a.essential ? -1 : 1;
    }

    // Then by renewal date
    const daysA = getDaysUntilRenewal(a.nextRenewalAt) ?? Infinity;
    const daysB = getDaysUntilRenewal(b.nextRenewalAt) ?? Infinity;

    return daysA - daysB;
  });
}

/**
 * Filter subscriptions by category
 */
export function filterByCategory(
  subscriptions: Subscription[],
  category: string | null
): Subscription[] {
  if (!category) return subscriptions;
  return subscriptions.filter((s) => s.category === category);
}

/**
 * Filter active subscriptions
 */
export function filterActive(subscriptions: Subscription[]): Subscription[] {
  return subscriptions.filter((s) => s.status === 'active');
}

/**
 * Get unique categories from subscriptions
 */
export function getCategories(subscriptions: Subscription[]): string[] {
  return [...new Set(subscriptions.map((s) => s.category))];
}
