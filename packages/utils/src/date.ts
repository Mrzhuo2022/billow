/**
 * Format a date string for display
 */
export function formatDate(dateString: string | null, locale: string = 'en-US'): string {
  if (!dateString) return '—';

  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(dateString));
  } catch {
    return '—';
  }
}

/**
 * Format date with fallback message
 */
export function safeFormatDate(
  value?: string,
  locale: string = 'en-US',
  fallback?: string
): string {
  const resolvedFallback =
    fallback ?? (locale.toLowerCase().startsWith('zh') ? '暂无续费日期' : 'No renewal date');

  if (!value) return resolvedFallback;

  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(value));
  } catch {
    return resolvedFallback;
  }
}

/**
 * Get days until renewal date
 */
export function getDaysUntilRenewal(nextRenewalAt: string | null | undefined): number | null {
  if (!nextRenewalAt) return null;
  const now = new Date();
  const renewal = new Date(nextRenewalAt);
  const diff = renewal.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/**
 * Get renewal label based on days until renewal
 */
export function getRenewalLabel(nextRenewalAt: string | null, locale: string = 'en'): string {
  const days = getDaysUntilRenewal(nextRenewalAt);
  const isZh = locale.toLowerCase().startsWith('zh');

  if (days === null) return isZh ? '暂无续费日期' : 'No renewal date';
  if (days < 0) return isZh ? `已逾期 ${Math.abs(days)} 天` : `Overdue ${Math.abs(days)}d`;
  if (days === 0) return isZh ? '今天到期' : 'Due today';
  if (days === 1) return isZh ? '明天到期' : 'Due tomorrow';
  return isZh ? `${days} 天后到期` : `Due in ${days}d`;
}

/**
 * Advance an ISO renewal date by one renewal period. Unknown/custom types
 * default to one month so a "mark as paid" action always moves forward.
 */
export function calculateNextRenewalDate(nextRenewalDate: string, renewalType: string): string {
  const next = new Date(nextRenewalDate);

  switch (renewalType) {
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'semiannual':
      next.setMonth(next.getMonth() + 6);
      break;
    case 'annual':
      next.setFullYear(next.getFullYear() + 1);
      break;
    case 'monthly':
    case 'custom':
    default:
      next.setMonth(next.getMonth() + 1);
      break;
  }

  return next.toISOString();
}

/**
 * Calculate next renewal date based on current date and renewal type
 */
export function calculateNextRenewal(baseDate: Date, renewalType: string): Date {
  const next = new Date(baseDate);

  switch (renewalType) {
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'semiannual':
      next.setMonth(next.getMonth() + 6);
      break;
    case 'annual':
      next.setFullYear(next.getFullYear() + 1);
      break;
    default:
      // For custom, don't auto-calculate
      break;
  }

  return next;
}
