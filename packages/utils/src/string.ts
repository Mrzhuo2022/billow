/**
 * Convert a string to a test ID (lowercase, hyphen-separated)
 */
export function toTestId(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/**
 * Truncate a string to a maximum length
 */
export function truncate(str: string, maxLength: number, suffix: string = '...'): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - suffix.length) + suffix;
}

/**
 * Capitalize the first letter of a string
 */
export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format renewal type for display
 */
export function formatRenewalType(type: string): string {
  const labels: Record<string, string> = {
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    semiannual: 'Semi-Annual',
    annual: 'Annual',
    custom: 'Custom',
  };
  return labels[type] ?? type;
}
