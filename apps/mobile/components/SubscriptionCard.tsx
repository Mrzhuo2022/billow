import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Subscription } from '@/lib/api';
import type { TranslationKeys } from '@billow/i18n';

import { getCategoryLabel, useTranslation } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { formatCurrency, getRenewalLabel, getDaysUntilRenewal } from '@/lib/utils';

type Props = {
  subscription: Subscription;
  onPress: () => void;
  onDelete: () => void;
  onToggleEssential: () => void;
  onTogglePaid?: () => void;
};

function getIconName(category: string): keyof typeof Ionicons.glyphMap {
  const map: Record<string, keyof typeof Ionicons.glyphMap> = {
    work: 'briefcase',
    ops: 'server',
    finance: 'wallet',
    growth: 'trending-up',
    media: 'film',
    ai: 'hardware-chip',
    personal: 'heart',
    education: 'school',
    custom: 'star',
    other: 'grid',
  };
  return map[category] ?? 'apps';
}

export function SubscriptionCard({ subscription, onPress, onDelete, onToggleEssential, onTogglePaid }: Props) {
  const { colors, isDark } = useTheme();
  const { t, language } = useTranslation();
  const renewalLabel = getRenewalLabel(subscription.nextRenewalAt ?? null, language);

  const renewalColor = useMemo(() => {
    const days = getDaysUntilRenewal(subscription.nextRenewalAt ?? null);
    if (days === null) return colors.textMuted;
    if (days < 0) return colors.danger;
    if (days <= 7) return colors.warning;
    return colors.textSecondary;
  }, [subscription.nextRenewalAt, colors]);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.borderLight,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
      onPress={onPress}
    >
      <View style={styles.left}>
        <View style={[styles.iconContainer, { backgroundColor: colors.primaryLight }]}>
          <Ionicons name={getIconName(subscription.category)} size={20} color={colors.primary} />
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
              {subscription.name}
            </Text>
            {subscription.essential && (
              <View style={[styles.badge, { backgroundColor: isDark ? '#453a14' : '#fef3c7' }]}>
                <Text style={[styles.badgeText, { color: isDark ? '#fcd34d' : '#92400e' }]}>
                  {t('common', 'essentialChip', 'Essential')}
                </Text>
              </View>
            )}
            {subscription.isPaid && (
              <View style={[styles.badge, { backgroundColor: isDark ? '#123d2e' : '#d1fae5' }]}>
                <Text style={[styles.badgeText, { color: isDark ? '#5eead4' : '#065f46' }]}>
                  {t('common', 'paidLabel', 'Paid')}
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.category, { color: colors.textMuted }]}>
            {getCategoryLabel(subscription.category, t)}
          </Text>
          <Text style={[styles.renewal, { color: renewalColor }]}>{renewalLabel}</Text>
        </View>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: colors.text }]}>
          {formatCurrency(subscription.amount, subscription.currency)}
        </Text>
        <Text style={[styles.period, { color: colors.textMuted }]}>
          /{t('renewalLabels', subscription.renewalType as TranslationKeys<'renewalLabels'>, subscription.renewalType)}
        </Text>
        <View style={styles.actions}>
          {onTogglePaid && (
            <Pressable onPress={onTogglePaid} style={styles.actionBtn} hitSlop={8}>
              <Ionicons
                name={subscription.isPaid ? 'checkmark-circle' : 'checkmark-circle-outline'}
                size={16}
                color={subscription.isPaid ? colors.success : colors.textMuted}
              />
            </Pressable>
          )}
          <Pressable onPress={onToggleEssential} style={styles.actionBtn} hitSlop={8}>
            <Ionicons
              name={subscription.essential ? 'star' : 'star-outline'}
              size={16}
              color={subscription.essential ? colors.warning : colors.textMuted}
            />
          </Pressable>
          <Pressable onPress={onDelete} style={styles.actionBtn} hitSlop={8}>
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  badge: {
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { fontSize: 10, fontWeight: '600' },
  category: { fontSize: 12 },
  renewal: { fontSize: 12, fontWeight: '500' },
  right: { alignItems: 'flex-end', gap: 2 },
  amount: { fontSize: 15, fontWeight: '700' },
  period: { fontSize: 11 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  actionBtn: { padding: 4 },
});
