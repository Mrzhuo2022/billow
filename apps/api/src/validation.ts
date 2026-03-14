export const ALLOWED_SUBSCRIPTION_ICONS = new Set([
  'layoutDashboard',
  'server',
  'wallet',
  'megaphone',
  'pieChart',
  'clapperboard',
  'heartPulse',
  'handshake',
  'code',
  'globe',
  'graduationCap',
  'sparkles',
  'rocket',
  'bell',
  'calendar',
]);

export const validateIcon = (
  icon: string | null | undefined,
): { value: string | null } | { error: string } => {
  if (icon === null || icon === undefined) {
    return { value: null };
  }

  if (typeof icon === 'string') {
    const trimmed = icon.trim();
    if (trimmed.length === 0) {
      return { value: null };
    }
    if (!ALLOWED_SUBSCRIPTION_ICONS.has(trimmed)) {
      return { error: 'Invalid subscription icon' };
    }
    return { value: trimmed };
  }

  return { error: 'Invalid subscription icon' };
};

export const normalizeDate = (
  value: string | null | undefined,
  fieldName: string,
): { value: string | null } | { error: string } => {
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return { error: `Invalid subscription ${fieldName}` };
    }
    return { value: parsed.toISOString() };
  }

  if (value === null || value === undefined) {
    return { value: null };
  }

  return { error: `Invalid subscription ${fieldName}` };
};
