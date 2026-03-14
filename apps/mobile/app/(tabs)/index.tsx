import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  Alert,
  Animated,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SubscriptionCard } from '@/components/SubscriptionCard';
import { SubscriptionForm } from '@/components/SubscriptionForm';
import { SummaryCard } from '@/components/SummaryCard';
import { api, type Subscription } from '@/lib/api';
import { getCategoryLabel, useTranslation } from '@/lib/i18n';
import { useTheme, type ThemeColors } from '@/lib/theme';
import { convertCurrency, formatCurrency, getDaysUntilRenewal, calculateNextRenewal } from '@/lib/utils';
import { useSettingsStore } from '@/store/settings';

const MONTHLY_FACTORS: Record<string, number> = {
  monthly: 1,
  quarterly: 1 / 3,
  semiannual: 1 / 6,
  annual: 1 / 12,
};

function SkeletonCard({ colors }: { colors: ThemeColors }) {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, [opacity]);
  return (
    <Animated.View style={[skeletonStyles.card, { backgroundColor: colors.card, opacity }]}>
      <View style={styles.left}>
        <View style={[skeletonStyles.iconPlaceholder, { backgroundColor: colors.borderLight }]} />
        <View style={skeletonStyles.textBlock}>
          <View style={[skeletonStyles.line, { width: '60%', backgroundColor: colors.borderLight }]} />
          <View style={[skeletonStyles.lineShort, { width: '40%', backgroundColor: colors.borderLight }]} />
        </View>
      </View>
    </Animated.View>
  );
}

export default function HomeScreen() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const { t, language } = useTranslation();
  const { colors, isDark } = useTheme();
  const currency = useSettingsStore((s) => s.currency);
  const reminderChannels = useSettingsStore((s) => s.reminderChannels);
  const fabScale = useRef(new Animated.Value(1)).current;

  const { data: subscriptions = [], isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: api.subscriptions.list,
  });

  // Schedule local notifications when subscriptions data changes
  useEffect(() => {
    if (subscriptions.length > 0 && reminderChannels.includes('push')) {
      import('@/lib/notifications')
        .then(async ({ getPermissionStatus: getPerms, scheduleAllReminders: scheduleAll }) => {
          const granted = await getPerms();
          if (granted) {
            await scheduleAll(subscriptions, language === 'zh');
          }
        })
        .catch(() => {});
    }
  }, [subscriptions, reminderChannels, language]);

  const deleteMutation = useMutation({
    mutationFn: api.subscriptions.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subscriptions'] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof api.subscriptions.update>[1] }) =>
      api.subscriptions.update(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subscriptions'] }),
  });

  const handleDelete = (sub: Subscription) => {
    Alert.alert(
      t('common', 'delete', 'Delete'),
      `${t('common', 'delete', 'Delete')} "${sub.name}"?`,
      [
        { text: t('common', 'cancel', 'Cancel'), style: 'cancel' },
        {
          text: t('common', 'delete', 'Delete'),
          style: 'destructive',
          onPress: () => deleteMutation.mutate(sub.id),
        },
      ],
    );
  };

  const handleToggleEssential = (sub: Subscription) => {
    updateMutation.mutate({ id: sub.id, input: { essential: !sub.essential } });
  };

  const handleTogglePaid = (sub: Subscription) => {
    const nextRenewal = sub.isPaid && sub.nextRenewalAt
      ? calculateNextRenewal(new Date(sub.nextRenewalAt), sub.renewalType).toISOString()
      : undefined;
    updateMutation.mutate({
      id: sub.id,
      input: {
        isPaid: !sub.isPaid,
        ...(nextRenewal ? { nextRenewalAt: nextRenewal } : {}),
      },
    });
  };

  const activeSubscriptions = subscriptions.filter((s) => s.status === 'active');
  const filtered = filterCategory
    ? activeSubscriptions.filter((s) => s.category === filterCategory)
    : activeSubscriptions;

  const sortedSubscriptions = [...filtered].sort((a, b) => {
    if (a.essential !== b.essential) return a.essential ? -1 : 1;
    const daysA = getDaysUntilRenewal(a.nextRenewalAt) ?? Infinity;
    const daysB = getDaysUntilRenewal(b.nextRenewalAt) ?? Infinity;
    return daysA - daysB;
  });

  const totalMonthly = useMemo(
    () =>
      activeSubscriptions.reduce((sum, s) => {
        const factor = MONTHLY_FACTORS[s.renewalType] ?? 1;
        return sum + convertCurrency(s.amount, s.currency, currency) * factor;
      }, 0),
    [activeSubscriptions, currency],
  );

  const essentialCount = activeSubscriptions.filter((s) => s.essential).length;

  const dueSoonSubs = activeSubscriptions.filter((s) => {
    const days = getDaysUntilRenewal(s.nextRenewalAt);
    return days !== null && days >= 0 && days <= 7;
  });
  const overdueSubs = activeSubscriptions.filter((s) => {
    const days = getDaysUntilRenewal(s.nextRenewalAt);
    return days !== null && days < 0;
  });

  const categories = [...new Set(activeSubscriptions.map((s) => s.category))];

  const handleFormClose = useCallback(() => {
    setShowForm(false);
    setEditing(null);
  }, []);

  const handleAddNew = useCallback(() => {
    setEditing(null);
    setShowForm(true);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        style={styles.scroll}
        data={!isLoading && !isError ? sortedSubscriptions : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item: sub, index }) => (
          <View style={[styles.listItemWrapper, index === 0 && styles.listItemFirst]}>
            <SubscriptionCard
              subscription={sub}
              onPress={() => {
                setEditing(sub);
                setShowForm(true);
              }}
              onDelete={() => handleDelete(sub)}
              onToggleEssential={() => handleToggleEssential(sub)}
              onTogglePaid={() => handleTogglePaid(sub)}
            />
          </View>
        )}
        refreshing={isRefetching}
        onRefresh={refetch}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListHeaderComponent={
          <>
            {/* Due Soon Alert */}
            {(dueSoonSubs.length > 0 || overdueSubs.length > 0) && (
              <View style={[styles.alertBanner, { backgroundColor: isDark ? '#422006' : '#fef3c7', borderColor: isDark ? '#854d0e' : '#fde68a' }]}>
                <Ionicons name="alert-circle" size={18} color={isDark ? '#fbbf24' : '#92400e'} />
                <Text style={[styles.alertText, { color: isDark ? '#fbbf24' : '#92400e' }]}>
                  {t('home', 'summaryDueStatus', 'Due Soon: {{dueSoon}} · Overdue: {{overdue}}', {
                    dueSoon: dueSoonSubs.length,
                    overdue: overdueSubs.length,
                  })}
                </Text>
              </View>
            )}

            {/* Summary Cards */}
            <View style={styles.summaryRow}>
              <SummaryCard
                title={t('home', 'summaryMonthlySpendTitle', `Monthly (${currency})`)}
                value={formatCurrency(totalMonthly, currency)}
                subtitle={`${activeSubscriptions.length} ${t('common', 'amount', 'active')}`}
              />
              <SummaryCard
                title={t('home', 'summaryEssentialTitle', 'Essential')}
                value={String(essentialCount)}
                subtitle={`of ${activeSubscriptions.length}`}
                accent="#f59e0b"
              />
              <SummaryCard
                title={t('home', 'dueSoonSectionTitle', 'Due Soon')}
                value={String(dueSoonSubs.length)}
                subtitle={t('common', 'duePrefix', 'within 7 days')}
                accent={dueSoonSubs.length > 0 ? '#ef4444' : '#10b981'}
              />
            </View>

            {/* Category Filter */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterScroll}
              contentContainerStyle={styles.filterContent}
            >
              <Pressable
                style={[styles.filterChip, { backgroundColor: colors.borderLight, borderColor: colors.border }, !filterCategory && { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
                onPress={() => setFilterCategory(null)}
              >
                <Text style={[styles.filterText, { color: colors.textSecondary }, !filterCategory && { color: colors.primary }]}>
                  {t('common', 'allCategories', 'All')}
                </Text>
              </Pressable>
              {categories.map((cat) => (
                <Pressable
                  key={cat}
                  style={[styles.filterChip, { backgroundColor: colors.borderLight, borderColor: colors.border }, filterCategory === cat && { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
                  onPress={() => setFilterCategory(cat === filterCategory ? null : cat)}
                >
                  <Text
                    style={[styles.filterText, { color: colors.textSecondary }, filterCategory === cat && { color: colors.primary }]}
                  >
                    {getCategoryLabel(cat, t)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Section Header */}
            <View style={[styles.sectionHeader, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {filterCategory
                  ? `${getCategoryLabel(filterCategory, t)} (${sortedSubscriptions.length})`
                  : `${t('home', 'title', 'Subscriptions')} (${sortedSubscriptions.length})`}
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.list}>
              {[0, 1, 2, 3].map((i) => (
                <SkeletonCard key={i} colors={colors} />
              ))}
            </View>
          ) : isError ? (
            <View style={styles.empty}>
              <Ionicons name="cloud-offline-outline" size={48} color={colors.border} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {t('common', 'loadFailed', 'Failed to load data')}
              </Text>
              <Pressable
                style={[styles.retryBtn, { backgroundColor: colors.primary }]}
                onPress={() => refetch()}
              >
                <Text style={styles.retryText}>{t('common', 'retry', 'Retry')}</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="list-outline" size={48} color={colors.border} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {t('home', 'emptyStateAll', 'No subscriptions yet')}
              </Text>
            </View>
          )
        }
      />

      {/* FAB */}
      <Animated.View style={[styles.fab, { backgroundColor: colors.primary, shadowColor: colors.primary, transform: [{ scale: fabScale }] }]}>
        <Pressable
          style={styles.fabInner}
          onPress={handleAddNew}
          onPressIn={() => {
            Animated.spring(fabScale, { toValue: 0.9, useNativeDriver: true }).start();
          }}
          onPressOut={() => {
            Animated.spring(fabScale, { toValue: 1.0, useNativeDriver: true }).start();
          }}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </Pressable>
      </Animated.View>

      {/* Form Modal */}
      <Modal visible={showForm} animationType="slide" presentationStyle="pageSheet">
        <SubscriptionForm
          initial={editing ?? undefined}
          onClose={handleFormClose}
          onSaved={() => {
            queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
            handleFormClose();
          }}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  alertText: { fontSize: 13, fontWeight: '600', flex: 1 },
  summaryRow: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 8 },
  filterScroll: { marginBottom: 0 },
  filterContent: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontWeight: '500' },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  sectionTitle: { fontSize: 14, fontWeight: '600' },
  list: { padding: 16, paddingBottom: 0 },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  listItemWrapper: { paddingHorizontal: 16 },
  listItemFirst: { marginTop: 16 },
  center: { padding: 40, alignItems: 'center' },
  empty: { padding: 40, alignItems: 'center', gap: 8 },
  emptyText: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  retryBtn: {
    marginTop: 12,
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  fabInner: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

const skeletonStyles = StyleSheet.create({
  card: { flexDirection: 'row', borderRadius: 12, padding: 16, marginBottom: 10, marginHorizontal: 16 },
  iconPlaceholder: { width: 44, height: 44, borderRadius: 12 },
  textBlock: { flex: 1, marginLeft: 12, gap: 8, justifyContent: 'center' },
  line: { height: 14, borderRadius: 4 },
  lineShort: { height: 10, borderRadius: 4 },
});
