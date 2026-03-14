import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRef, useEffect } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/lib/api';
import { useTranslation } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { formatDate, getDaysUntilRenewal } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';

export default function ProfileScreen() {
  const { user } = useAuthStore();
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, [fadeAnim]);
  const { data: subscriptions = [] } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: api.subscriptions.list,
  });

  const active = subscriptions.filter((s) => s.status === 'active').length;
  const essential = subscriptions.filter((s) => s.essential).length;
  const optional = subscriptions.length - essential;

  const recentSubs = [...subscriptions]
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 5);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
      <Animated.View style={{ opacity: fadeAnim, gap: 24 }}>
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={[styles.avatarRing, { borderColor: colors.primary + '40' }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>
              {user?.name?.[0]?.toUpperCase() ?? '?'}
            </Text>
          </View>
        </View>
        <Text style={[styles.name, { color: colors.text }]}>{user?.name ?? 'User'}</Text>
        <Text style={[styles.email, { color: colors.textSecondary }]}>{user?.email ?? ''}</Text>
      </View>

      {/* Stats */}
      <View style={[styles.statsRow, { backgroundColor: colors.card }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{subscriptions.length}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('profile', 'summaryTotal', 'Total')}
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{essential}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('profile', 'summaryEssential', 'Essential')}
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>{optional}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>
            {t('profile', 'summaryOptional', 'Optional')}
          </Text>
        </View>
      </View>

      {/* Account Info */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('common', 'account', 'Account')}</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.menuItem}>
            <Ionicons name="mail-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.menuLabel, { color: colors.text }]}>Email</Text>
            <Text style={[styles.menuValue, { color: colors.textMuted }]}>{user?.email}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />
          <View style={styles.menuItem}>
            <Ionicons name="list-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.menuLabel, { color: colors.text }]}>
              {t('common', 'statusActive', 'Active')}
            </Text>
            <Text style={[styles.menuValue, { color: colors.textMuted }]}>{active}</Text>
          </View>
        </View>
      </View>

      {/* Recent Subscriptions */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {t('profile', 'recentTitle', 'Recently Added')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {recentSubs.length === 0 ? (
            <View style={styles.menuItem}>
              <Ionicons name="document-text-outline" size={20} color={colors.border} />
              <Text style={[styles.menuLabel, { color: colors.textMuted }]}>
                {t('profile', 'recentEmpty', 'No subscriptions yet.')}
              </Text>
            </View>
          ) : (
            recentSubs.map((sub, idx) => {
              const days = getDaysUntilRenewal(sub.nextRenewalAt ?? null);
              const renewalDateStr = sub.nextRenewalAt
                ? formatDate(sub.nextRenewalAt)
                : '—';
              return (
                <View key={sub.id}>
                  {idx > 0 && <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />}
                  <View style={styles.menuItem}>
                    <View style={[styles.recentDot, { backgroundColor: colors.primary }]} />
                    <View style={styles.recentInfo}>
                      <Text style={[styles.recentName, { color: colors.text }]} numberOfLines={1}>
                        {sub.name}
                      </Text>
                      <Text style={[styles.recentRenewal, { color: colors.textMuted }]}>
                        {t('profile', 'recentNextRenewal', 'Next renewal: {{date}}', {
                          date: renewalDateStr,
                        })}
                      </Text>
                    </View>
                    {days !== null && days <= 7 && days >= 0 && (
                      <View style={[styles.dueBadge, { backgroundColor: isDark ? '#422006' : '#fef3c7' }]}>
                        <Text style={[styles.dueBadgeText, { color: isDark ? '#fbbf24' : '#92400e' }]}>{days}d</Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </View>

      {/* About */}
      <View style={styles.section}>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.menuItem}>
            <Ionicons name="information-circle-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.menuLabel, { color: colors.text }]}>Version</Text>
            <Text style={[styles.menuValue, { color: colors.textMuted }]}>0.1.0</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />
          <View style={styles.menuItem}>
            <Ionicons name="code-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.menuLabel, { color: colors.text }]}>Built with</Text>
            <Text style={[styles.menuValue, { color: colors.textMuted }]}>Expo + React Native</Text>
          </View>
        </View>
      </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 24, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff' },
  name: { fontSize: 22, fontWeight: '700' },
  email: { fontSize: 14 },
  statsRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 16,
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statItem: { alignItems: 'center', gap: 4 },
  statValue: { fontSize: 28, fontWeight: '700' },
  statLabel: { fontSize: 12 },
  statDivider: { width: 1 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 14, fontWeight: '600', paddingHorizontal: 4 },
  card: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '500' },
  menuValue: { fontSize: 14 },
  divider: { height: 1, marginHorizontal: 16 },
  recentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  recentInfo: { flex: 1, gap: 2 },
  recentName: { fontSize: 15, fontWeight: '600' },
  recentRenewal: { fontSize: 12 },
  dueBadge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dueBadgeText: { fontSize: 11, fontWeight: '700' },
});
