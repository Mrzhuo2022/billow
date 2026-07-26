import { Ionicons } from '@expo/vector-icons';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import {
  SUBSCRIPTION_CURRENCIES,
  type SubscriptionCurrency,
  type ReminderChannel,
} from '@/lib/constants';
import { useTranslation } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { useAuthStore } from '@/store/auth';
import { useSettingsStore, type ThemeOption } from '@/store/settings';

const THEME_OPTIONS: { value: ThemeOption; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'system', icon: 'phone-portrait-outline' },
  { value: 'light', icon: 'sunny-outline' },
  { value: 'dark', icon: 'moon-outline' },
];

const REMINDER_CHANNEL_OPTIONS: { value: ReminderChannel; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'push', icon: 'notifications-outline' },
  { value: 'email', icon: 'mail-outline' },
];

export default function SettingsScreen() {
  const { user, signOut } = useAuthStore();
  const {
    language, setLanguage,
    currency, setCurrency,
    theme, setTheme,
    reminderChannels, setReminderChannels,
  } = useSettingsStore();
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();

  const handleSignOut = () => {
    Alert.alert(
      t('common', 'signOut', 'Sign Out'),
      t('common', 'signOutConfirm', 'Are you sure you want to sign out?'),
      [
        { text: t('common', 'cancel', 'Cancel'), style: 'cancel' },
        {
          text: t('common', 'signOut', 'Sign Out'),
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch {
              Alert.alert(t('common', 'error', 'Error'), t('common', 'signOutError', 'Failed to sign out'));
            }
          },
        },
      ],
    );
  };

  const toggleReminderChannel = async (channel: ReminderChannel) => {
    if (reminderChannels.includes(channel)) {
      const updated = reminderChannels.filter((c) => c !== channel);
      setReminderChannels(updated);
      if (channel === 'push') {
        import('@/lib/notifications')
          .then((m) => m.cancelAllNotifications())
          .catch(() => {});
      }
    } else {
      if (channel === 'push') {
        try {
          const { requestPermissions } = await import('@/lib/notifications');
          const granted = await requestPermissions();
          if (!granted) {
            // Still save preference — notifications will activate when using a dev build
            setReminderChannels([...reminderChannels, channel]);
            return;
          }
        } catch {
          // Notifications not available (e.g. Expo Go), save preference anyway
        }
      }
      setReminderChannels([...reminderChannels, channel]);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
      {/* Account */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {t('common', 'account', 'Account').toUpperCase()}
        </Text>
        <View style={[styles.item, { borderBottomColor: colors.borderLight }]}>
          <View style={styles.itemLeft}>
            <Ionicons name="person-outline" size={22} color={colors.textSecondary} />
            <Text style={[styles.itemLabel, { color: colors.text }]}>{t('common', 'name', 'Name')}</Text>
          </View>
          <Text style={[styles.itemValue, { color: colors.textSecondary }]}>{user?.name || 'Not set'}</Text>
        </View>
        <View style={[styles.item, { borderBottomColor: colors.borderLight }]}>
          <View style={styles.itemLeft}>
            <Ionicons name="mail-outline" size={22} color={colors.textSecondary} />
            <Text style={[styles.itemLabel, { color: colors.text }]}>{t('common', 'email', 'Email')}</Text>
          </View>
          <Text style={[styles.itemValue, { color: colors.textSecondary }]}>{user?.email}</Text>
        </View>
      </View>

      {/* Display Currency */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {t('profile', 'preferencesTitle', 'Preferences').toUpperCase()}
        </Text>

        <View style={[styles.prefCard, { borderBottomColor: colors.borderLight }]}>
          <View style={styles.prefHeader}>
            <Ionicons name="wallet-outline" size={20} color={colors.textSecondary} />
            <View style={styles.prefHeaderText}>
              <Text style={[styles.prefTitle, { color: colors.text }]}>
                {t('profile', 'preferenceCurrencyTitle', 'Display Currency')}
              </Text>
              <Text style={[styles.prefDesc, { color: colors.textMuted }]}>
                {t('profile', 'preferenceCurrencyDescription', 'Select currency for unified subscription calculations.')}
              </Text>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chips}>
              {SUBSCRIPTION_CURRENCIES.map((cur) => (
                <Pressable
                  key={cur}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.borderLight, borderColor: colors.border },
                    currency === cur && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                  ]}
                  onPress={() => setCurrency(cur as SubscriptionCurrency)}
                >
                  <Text style={[styles.chipText, { color: colors.textSecondary }, currency === cur && { color: colors.primary }]}>
                    {cur}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Language */}
        <View style={[styles.prefCard, { borderBottomColor: colors.borderLight }]}>
          <View style={styles.prefHeader}>
            <Ionicons name="language-outline" size={20} color={colors.textSecondary} />
            <View style={styles.prefHeaderText}>
              <Text style={[styles.prefTitle, { color: colors.text }]}>
                {t('profile', 'preferenceLanguageTitle', 'Language')}
              </Text>
              <Text style={[styles.prefDesc, { color: colors.textMuted }]}>
                {t('profile', 'preferenceLanguageDescription', 'Switch between English and Simplified Chinese.')}
              </Text>
            </View>
          </View>
          <View style={styles.chips}>
            <Pressable
              style={[
                styles.chip,
                { backgroundColor: colors.borderLight, borderColor: colors.border },
                language === 'en' && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
              ]}
              onPress={() => setLanguage('en')}
            >
              <Text style={[styles.chipText, { color: colors.textSecondary }, language === 'en' && { color: colors.primary }]}>
                {t('profile', 'languageOptionEnglish', 'English')}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.chip,
                { backgroundColor: colors.borderLight, borderColor: colors.border },
                language === 'zh' && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
              ]}
              onPress={() => setLanguage('zh')}
            >
              <Text style={[styles.chipText, { color: colors.textSecondary }, language === 'zh' && { color: colors.primary }]}>
                {t('profile', 'languageOptionChinese', '简体中文')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Theme */}
        <View style={[styles.prefCard, { borderBottomColor: colors.borderLight }]}>
          <View style={styles.prefHeader}>
            <Ionicons name="color-palette-outline" size={20} color={colors.textSecondary} />
            <View style={styles.prefHeaderText}>
              <Text style={[styles.prefTitle, { color: colors.text }]}>
                {t('profile', 'preferenceThemeTitle', 'Theme')}
              </Text>
              <Text style={[styles.prefDesc, { color: colors.textMuted }]}>
                {t('profile', 'preferenceThemeDescription', 'Set a fixed theme or follow system preference.')}
              </Text>
            </View>
          </View>
          <View style={styles.chips}>
            {THEME_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                style={[
                  styles.chip,
                  { backgroundColor: colors.borderLight, borderColor: colors.border },
                  theme === opt.value && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                ]}
                onPress={() => setTheme(opt.value)}
              >
                <View style={styles.chipWithIcon}>
                  <Ionicons
                    name={opt.icon}
                    size={14}
                    color={theme === opt.value ? colors.primary : colors.textSecondary}
                  />
                  <Text style={[styles.chipText, { color: colors.textSecondary }, theme === opt.value && { color: colors.primary }]}>
                    {opt.value === 'system'
                      ? t('profile', 'themeOptionSystem', 'System')
                      : opt.value === 'light'
                        ? t('profile', 'themeOptionLight', 'Light')
                        : t('profile', 'themeOptionDark', 'Dark')}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Reminder Channels */}
        <View style={[styles.prefCard, { borderBottomColor: colors.borderLight }]}>
          <View style={styles.prefHeader}>
            <Ionicons name="notifications-outline" size={20} color={colors.textSecondary} />
            <View style={styles.prefHeaderText}>
              <Text style={[styles.prefTitle, { color: colors.text }]}>
                {t('profile', 'reminderChannelTitle', 'Reminder Channels')}
              </Text>
              <Text style={[styles.prefDesc, { color: colors.textMuted }]}>
                {t('profile', 'reminderChannelDescription', 'Choose how Billow sends renewal reminders.')}
              </Text>
            </View>
          </View>
          {REMINDER_CHANNEL_OPTIONS.map((ch) => (
            <View key={ch.value} style={styles.switchRow}>
              <View style={styles.switchLeft}>
                <Ionicons name={ch.icon} size={20} color={colors.textSecondary} />
                <Text style={[styles.switchLabel, { color: colors.text }]}>
                  {ch.value === 'push'
                    ? t('profile', 'reminderChannelPush', 'Push Notification')
                    : t('profile', 'reminderChannelEmail', 'Email Reminder')}
                </Text>
              </View>
              <Switch
                value={reminderChannels.includes(ch.value)}
                onValueChange={() => toggleReminderChannel(ch.value)}
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={reminderChannels.includes(ch.value) ? colors.primary : '#f4f4f5'}
              />
            </View>
          ))}
        </View>
      </View>

      {/* About */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {t('common', 'about', 'About').toUpperCase()}
        </Text>
        <View style={[styles.item, { borderBottomColor: colors.borderLight }]}>
          <View style={styles.itemLeft}>
            <Ionicons name="information-circle-outline" size={22} color={colors.textSecondary} />
            <Text style={[styles.itemLabel, { color: colors.text }]}>{t('common', 'version', 'Version')}</Text>
          </View>
          <Text style={[styles.itemValue, { color: colors.textSecondary }]}>0.1.0</Text>
        </View>
      </View>

      {/* Sign Out */}
      <Pressable
        style={[styles.signOutButton, { backgroundColor: isDark ? '#450a0a' : '#fef2f2', borderColor: isDark ? '#7f1d1d' : '#fee2e2' }]}
        onPress={handleSignOut}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text style={[styles.signOutText, { color: colors.danger }]}>{t('common', 'signOut', 'Sign Out')}</Text>
      </Pressable>

      <View style={styles.bottomPad} />
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  scrollContent: { paddingBottom: 16 },
  section: {
    marginTop: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemLabel: { fontSize: 15 },
  itemValue: { fontSize: 15 },
  prefCard: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  prefHeader: { flexDirection: 'row', gap: 12 },
  prefHeaderText: { flex: 1, gap: 2 },
  prefTitle: { fontSize: 15, fontWeight: '600' },
  prefDesc: { fontSize: 12, lineHeight: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipWithIcon: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipText: { fontSize: 13, fontWeight: '500' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  switchLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  switchLabel: { fontSize: 14 },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    margin: 16,
    marginTop: 24,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
  },
  signOutText: { fontSize: 16, fontWeight: '600' },
  bottomPad: { height: 32 },
});
