import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState, useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import { api } from '@/lib/api';
import { getCategoryLabel, useTranslation } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { convertCurrency, formatCurrency, getDaysUntilRenewal, formatDate } from '@/lib/utils';
import { useSettingsStore } from '@/store/settings';

type TimeframeValue = 'month' | 'year' | 'all';

const MONTHLY_FACTORS: Record<string, number> = {
  monthly: 1,
  quarterly: 1 / 3,
  semiannual: 1 / 6,
  annual: 1 / 12,
};

const CATEGORY_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b'];

function getTimeframeMultiplier(tf: TimeframeValue): number {
  switch (tf) {
    case 'month': return 1;
    case 'year': return 12;
    case 'all': return 12;
  }
}

function DonutChart({ data, totalSpend, formatAmount, categoryCountLabel, textColor, mutedColor }: {
  data: { category: string; amount: number; percentage: number }[];
  totalSpend: number;
  formatAmount: (n: number) => string;
  categoryCountLabel: string;
  textColor: string;
  mutedColor: string;
}) {
  const size = 160;
  const strokeWidth = 20;
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animValue, {
      toValue: 1,
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [animValue]);

  let cumulativeOffset = 0;
  const segments = data.map((item, i) => {
    const segmentLength = (item.percentage / 100) * circumference;
    const offset = circumference - cumulativeOffset;
    cumulativeOffset += segmentLength;
    return {
      color: CATEGORY_COLORS[i % CATEGORY_COLORS.length]!,
      dashArray: `${segmentLength} ${circumference - segmentLength}`,
      dashOffset: offset,
    };
  });

  return (
    <View style={donutStyles.wrapper}>
      <Animated.View style={[donutStyles.svgContainer, { opacity: animValue, transform: [{ scale: animValue }] }]}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <G rotation="-90" origin={`${center}, ${center}`}>
            {segments.map((seg, i) => (
              <Circle
                key={i}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
              />
            ))}
          </G>
        </Svg>
        <View style={donutStyles.centerLabel}>
          <Text style={[donutStyles.centerAmount, { color: textColor }]}>{formatAmount(totalSpend)}</Text>
          <Text style={[donutStyles.centerSub, { color: mutedColor }]}>{categoryCountLabel}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const donutStyles = StyleSheet.create({
  wrapper: { alignItems: 'center', marginBottom: 8 },
  svgContainer: { width: 160, height: 160, justifyContent: 'center', alignItems: 'center' },
  centerLabel: { position: 'absolute', alignItems: 'center' },
  centerAmount: { fontSize: 16, fontWeight: '700' },
  centerSub: { fontSize: 11, marginTop: 2 },
});

export default function AnalyticsScreen() {
  const { data: subscriptions = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: api.subscriptions.list,
  });
  const { t } = useTranslation();
  const { colors } = useTheme();
  const currency = useSettingsStore((s) => s.currency);

  const [timeframe, setTimeframe] = useState<TimeframeValue>('month');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const active = useMemo(() => {
    const a = subscriptions.filter((s) => s.status === 'active');
    return categoryFilter ? a.filter((s) => s.category === categoryFilter) : a;
  }, [subscriptions, categoryFilter]);

  const analytics = useMemo(() => {
    const mult = getTimeframeMultiplier(timeframe);
    let totalSpend = 0;
    let essentialSpend = 0;
    let essentialCount = 0;
    let optionalCount = 0;

    const categoryMap: Record<string, { amount: number; count: number }> = {};

    for (const sub of active) {
      const factor = MONTHLY_FACTORS[sub.renewalType] ?? 1;
      const converted = convertCurrency(sub.amount, sub.currency, currency);
      const monthlyVal = converted * factor;
      const periodVal = monthlyVal * mult;

      totalSpend += periodVal;
      if (sub.essential) {
        essentialSpend += periodVal;
        essentialCount += 1;
      } else {
        optionalCount += 1;
      }

      if (!categoryMap[sub.category]) {
        categoryMap[sub.category] = { amount: 0, count: 0 };
      }
      categoryMap[sub.category]!.amount += periodVal;
      categoryMap[sub.category]!.count += 1;
    }

    const categoryBreakdown = Object.entries(categoryMap)
      .map(([cat, data]) => ({
        category: cat,
        amount: data.amount,
        count: data.count,
        percentage: totalSpend > 0 ? (data.amount / totalSpend) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const upcomingRenewals = active
      .filter((s) => s.nextRenewalAt)
      .sort((a, b) => {
        if (!a.nextRenewalAt || !b.nextRenewalAt) return 0;
        return new Date(a.nextRenewalAt).getTime() - new Date(b.nextRenewalAt).getTime();
      })
      .slice(0, 4);

    return {
      totalSpend,
      essentialSpend,
      optionalSpend: totalSpend - essentialSpend,
      essentialCount,
      optionalCount,
      categoryBreakdown,
      upcomingRenewals,
    };
  }, [active, timeframe, currency]);

  const categories = useMemo(
    () => [...new Set(subscriptions.filter((s) => s.status === 'active').map((s) => s.category))],
    [subscriptions],
  );

  const timeframeOptions: { value: TimeframeValue; label: string }[] = [
    { value: 'month', label: t('analytics', 'timeframeOptionMonth', 'This Month') },
    { value: 'year', label: t('analytics', 'timeframeOptionYear', 'This Year') },
    { value: 'all', label: t('analytics', 'timeframeOptionAll', 'All Time') },
  ];

  const fmt = (amount: number) => formatCurrency(amount, currency);

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          {t('analytics', 'loadingState', 'Calculating latest data…')}
        </Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Ionicons name="cloud-offline-outline" size={48} color={colors.textMuted} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>
          {t('common', 'loadFailed', 'Failed to load data')}
        </Text>
        <Pressable
          style={[styles.retryBtn, { backgroundColor: colors.primary }]}
          onPress={() => refetch()}
        >
          <Text style={styles.retryText}>{t('common', 'retry', 'Retry')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      {/* Timeframe Toggle */}
      <View style={styles.timeframeRow}>
        {timeframeOptions.map((opt) => (
          <Pressable
            key={opt.value}
            style={[
              styles.timeframeBtn,
              { backgroundColor: colors.borderLight, borderColor: colors.border },
              timeframe === opt.value && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => setTimeframe(opt.value)}
          >
            <Text style={[
              styles.timeframeText,
              { color: colors.textSecondary },
              timeframe === opt.value && styles.timeframeTextActive,
            ]}>
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Category Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
        <View style={styles.filterRow}>
          <Pressable
            style={[
              styles.filterChip,
              { backgroundColor: colors.borderLight, borderColor: colors.border },
              !categoryFilter && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
            ]}
            onPress={() => setCategoryFilter(null)}
          >
            <Text style={[
              styles.filterText,
              { color: colors.textSecondary },
              !categoryFilter && { color: colors.primary },
            ]}>
              {t('common', 'allCategories', 'All')}
            </Text>
          </Pressable>
          {categories.map((cat) => (
            <Pressable
              key={cat}
              style={[
                styles.filterChip,
                { backgroundColor: colors.borderLight, borderColor: colors.border },
                categoryFilter === cat && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
              ]}
              onPress={() => setCategoryFilter(cat === categoryFilter ? null : cat)}
            >
              <Text style={[
                styles.filterText,
                { color: colors.textSecondary },
                categoryFilter === cat && { color: colors.primary },
              ]}>
                {getCategoryLabel(cat, t)}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {active.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="analytics-outline" size={48} color={colors.border} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {t('analytics', 'noSubscriptionsState', 'No subscriptions yet.')}
          </Text>
        </View>
      ) : (
        <>
          {/* Summary Card */}
          <View style={[styles.summaryCard, { backgroundColor: colors.primary }]}>
            <Text style={styles.summaryLabel}>
              {t('analytics', 'cardTotalSpendTitle', 'Total Spend')}
            </Text>
            <Text style={styles.summaryValue} adjustsFontSizeToFit numberOfLines={1}>{fmt(analytics.totalSpend)}</Text>
            <Text style={styles.summarySubtitle}>
              {t('analytics', 'cardSubscriptionCount', '{{count}} subscriptions', {
                count: active.length,
              })}
            </Text>
          </View>

          {/* Metric Cards */}
          <View style={styles.row}>
            <View style={[styles.miniCard, { flex: 1, backgroundColor: colors.card }]}>
              <Text style={[styles.miniLabel, { color: colors.textMuted }]}>
                {t('analytics', 'cardEssentialSpendTitle', 'Essential')}
              </Text>
              <Text style={[styles.miniValue, { color: '#f59e0b' }]} numberOfLines={1} adjustsFontSizeToFit>{fmt(analytics.essentialSpend)}</Text>
              <Text style={[styles.miniSub, { color: colors.textMuted }]} numberOfLines={1}>
                {analytics.essentialCount} {t('analytics', 'subscriptionUnit', 'subs')}
              </Text>
            </View>
            <View style={[styles.miniCard, { flex: 1, backgroundColor: colors.card }]}>
              <Text style={[styles.miniLabel, { color: colors.textMuted }]}>
                {t('analytics', 'cardOptionalSpendTitle', 'Optional')}
              </Text>
              <Text style={[styles.miniValue, { color: colors.primary }]} numberOfLines={1} adjustsFontSizeToFit>{fmt(analytics.optionalSpend)}</Text>
              <Text style={[styles.miniSub, { color: colors.textMuted }]} numberOfLines={1}>
                {analytics.optionalCount} {t('analytics', 'subscriptionUnit', 'subs')}
              </Text>
            </View>
            <View style={[styles.miniCard, { flex: 1, backgroundColor: colors.card }]}>
              <Text style={[styles.miniLabel, { color: colors.textMuted }]}>
                {t('analytics', 'cardActiveMixTitle', 'Active Mix')}
              </Text>
              <Text style={[styles.miniValue, { color: '#10b981' }]} numberOfLines={1} adjustsFontSizeToFit>{active.length}</Text>
              <Text style={[styles.miniSub, { color: colors.textMuted }]} numberOfLines={1}>
                {t('analytics', 'activeMixValue', '{{essentialCount}} essential • {{optionalCount}} optional', {
                  essentialCount: analytics.essentialCount,
                  optionalCount: analytics.optionalCount,
                })}
              </Text>
            </View>
          </View>

          {/* Category Breakdown */}
          {analytics.categoryBreakdown.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t('analytics', 'categoryAllocationTitle', 'Category Distribution')}
              </Text>

              <DonutChart
                data={analytics.categoryBreakdown}
                totalSpend={analytics.totalSpend}
                formatAmount={fmt}
                categoryCountLabel={t('analytics', 'cardSubscriptionCount', '{{count}} categories', {
                  count: analytics.categoryBreakdown.length,
                })}
                textColor={colors.text}
                mutedColor={colors.textMuted}
              />

              {analytics.categoryBreakdown.map((item, idx) => (
                <View key={item.category} style={styles.categoryRow}>
                  <View style={styles.categoryInfo}>
                    <View style={styles.categoryNameRow}>
                      <View style={[styles.categoryDot, { backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }]} />
                      <Text style={[styles.categoryName, { color: colors.text }]}>
                        {getCategoryLabel(item.category, t)}
                      </Text>
                    </View>
                    <Text style={[styles.categoryCount, { color: colors.textMuted }]}>
                      {item.count} {t('analytics', 'subscriptionUnit', 'subs')}
                    </Text>
                  </View>
                  <View style={[styles.categoryBar, { backgroundColor: colors.borderLight }]}>
                    <View
                      style={[
                        styles.categoryBarFill,
                        { width: `${Math.min(item.percentage, 100)}%`, backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] },
                      ]}
                    />
                  </View>
                  <View style={styles.categoryAmounts}>
                    <Text style={[styles.categoryAmount, { color: colors.text }]}>{fmt(item.amount)}</Text>
                    <Text style={[styles.categoryPct, { color: colors.textMuted }]}>{item.percentage.toFixed(0)}%</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Upcoming Renewals */}
          {analytics.upcomingRenewals.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.card }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t('analytics', 'upcomingRenewalsTitle', 'Upcoming Renewals')}
              </Text>
              {analytics.upcomingRenewals.map((sub) => {
                const days = getDaysUntilRenewal(sub.nextRenewalAt ?? null);
                const dayColor = days !== null && days < 0
                  ? '#ef4444'
                  : days !== null && days <= 7
                    ? '#f59e0b'
                    : colors.textSecondary;
                return (
                  <View key={sub.id} style={[styles.renewalRow, { borderBottomColor: colors.borderLight }]}>
                    <View style={styles.renewalInfo}>
                      <Text style={[styles.renewalName, { color: colors.text }]} numberOfLines={1}>{sub.name}</Text>
                      <Text style={[styles.renewalDate, { color: colors.textMuted }]}>
                        {formatDate(sub.nextRenewalAt ?? '')}
                      </Text>
                    </View>
                    <View style={styles.renewalRight}>
                      <Text style={[styles.renewalAmount, { color: colors.text }]}>
                        {formatCurrency(sub.amount, sub.currency)}
                      </Text>
                      {days !== null && (
                        <Text style={[styles.renewalDays, { color: dayColor }]}>
                          {days < 0
                            ? `${Math.abs(days)} ${t('analytics', 'overdueLabel', 'overdue')}`
                            : days === 0
                              ? t('analytics', 'todayLabel', 'Today')
                              : t('analytics', 'daysShort', '{{days}}d', { days })}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14 },
  retryBtn: {
    marginTop: 4,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  timeframeRow: { flexDirection: 'row', gap: 8 },
  timeframeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
  },
  timeframeText: { fontSize: 13, fontWeight: '600' },
  timeframeTextActive: { color: '#fff' },
  filterScroll: { marginVertical: -4, marginHorizontal: -16 },
  filterRow: { flexDirection: 'row', gap: 8, paddingVertical: 4, paddingHorizontal: 16 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontWeight: '500' },
  summaryCard: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  summaryLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '500' },
  summaryValue: { color: '#fff', fontSize: 28, fontWeight: '800', marginTop: 4 },
  summarySubtitle: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 6 },
  row: { flexDirection: 'row', gap: 10 },
  miniCard: {
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  miniLabel: { fontSize: 11, fontWeight: '500' },
  miniValue: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  miniSub: { fontSize: 9, marginTop: 2, textAlign: 'center' },
  section: {
    borderRadius: 12,
    padding: 16,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  categoryRow: { gap: 6 },
  categoryInfo: { flexDirection: 'row', justifyContent: 'space-between' },
  categoryNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  categoryDot: { width: 8, height: 8, borderRadius: 4 },
  categoryName: { fontSize: 14, fontWeight: '600' },
  categoryCount: { fontSize: 12 },
  categoryBar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  categoryBarFill: { height: '100%', borderRadius: 3 },
  categoryAmounts: { flexDirection: 'row', justifyContent: 'space-between' },
  categoryAmount: { fontSize: 13, fontWeight: '600' },
  categoryPct: { fontSize: 12 },
  renewalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  renewalInfo: { flex: 1, gap: 2 },
  renewalName: { fontSize: 14, fontWeight: '600' },
  renewalDate: { fontSize: 12 },
  renewalRight: { alignItems: 'flex-end', gap: 2 },
  renewalAmount: { fontSize: 14, fontWeight: '600' },
  renewalDays: { fontSize: 11, fontWeight: '600' },
  empty: { alignItems: 'center', padding: 40, gap: 12 },
  emptyText: { fontSize: 14, textAlign: 'center' },
});
