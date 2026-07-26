import { RENEWAL_DIVISORS, RMB_CONVERSION_RATES } from '@billow/types';

/**
 * Convert amount from one currency to another
 */
export function convertCurrency(amount: number, fromCurrency: string, toCurrency: string): number {
  const fromRate = RMB_CONVERSION_RATES[fromCurrency] ?? 1;
  const toRate = RMB_CONVERSION_RATES[toCurrency] ?? 1;

  if (fromRate <= 0 || toRate <= 0) {
    return amount;
  }

  const valueInBase = amount * fromRate;
  const converted = valueInBase / toRate;

  return Number.isFinite(converted) ? converted : amount;
}

/**
 * Calculate monthly CNY equivalent from any currency and renewal type
 */
export function toMonthlyCNY(amount: number, currency: string, renewalType: string): number {
  const rate = RMB_CONVERSION_RATES[currency] ?? 1;
  const divisor = getRenewalDivisor(renewalType);
  return (amount * rate) / divisor;
}

/**
 * Get divisor for renewal type (to calculate monthly equivalent)
 */
export function getRenewalDivisor(renewalType: string): number {
  return RENEWAL_DIVISORS[renewalType] ?? 1;
}

/**
 * Multiplicative factors mapping a renewal-period amount to its monthly
 * equivalent (inverse of RENEWAL_DIVISORS). Shared by web and mobile
 * analytics so the normalisation stays consistent across clients.
 */
export const MONTHLY_FACTORS: Record<string, number> = Object.fromEntries(
  Object.entries(RENEWAL_DIVISORS).map(([key, divisor]) => [key, 1 / divisor]),
);

/**
 * Normalize an amount for a given renewal type to its monthly equivalent
 */
export function normalizeToMonthly(amount: number, renewalType: string): number {
  return amount / getRenewalDivisor(renewalType);
}

/**
 * Format currency amount for display
 */
export function formatCurrency(amount: number, currency: string, locale: string = 'en-US'): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
