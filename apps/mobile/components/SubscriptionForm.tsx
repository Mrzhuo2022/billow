import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { TranslationKeys } from '@billow/i18n';

import { api, type Subscription } from '@/lib/api';
import {
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_CURRENCIES,
  RENEWAL_TYPES,
} from '@/lib/constants';
import { getCategoryLabel, useTranslation } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

type Props = {
  initial?: Subscription;
  onClose: () => void;
  onSaved: () => void;
};

const STATUS_I18N_KEYS: Record<string, string> = {
  active: 'statusActive',
  paused: 'statusPaused',
  archived: 'statusArchived',
};

export function SubscriptionForm({ initial, onClose, onSaved }: Props) {
  const isEditing = !!initial;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [name, setName] = useState(initial?.name ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'other');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [currency, setCurrency] = useState(initial?.currency ?? 'CNY');
  const [renewalType, setRenewalType] = useState(initial?.renewalType ?? 'monthly');
  const [nextRenewalDate, setNextRenewalDate] = useState<Date | null>(
    initial?.nextRenewalAt ? new Date(initial.nextRenewalAt) : null,
  );
  const [startedDate, setStartedDate] = useState<Date | null>(
    initial?.createdAt ? new Date(initial.createdAt) : null,
  );
  const [showPicker, setShowPicker] = useState<'nextRenewal' | 'startedAt' | null>(null);
  const [essential, setEssential] = useState(initial?.essential ?? false);
  const [autoRenewal, setAutoRenewal] = useState(initial?.autoRenewal ?? true);
  const [status, setStatus] = useState(initial?.status ?? 'active');
  const [reminderDays, setReminderDays] = useState<number | null>(
    initial?.reminderLeadTimeDays ?? null,
  );
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const REMINDER_PRESETS = [
    { value: null, label: t('home', 'reminderOptionNone', 'No Reminder') },
    { value: 0, label: t('home', 'reminderOptionSameDay', 'Renewal Day') },
    { value: 3, label: t('home', 'reminderOptionDaysBefore', '3 days before', { days: 3 }) },
    { value: 5, label: t('home', 'reminderOptionDaysBefore', '5 days before', { days: 5 }) },
    { value: 10, label: t('home', 'reminderOptionDaysBefore', '10 days before', { days: 10 }) },
    { value: 15, label: t('home', 'reminderOptionDaysBefore', '15 days before', { days: 15 }) },
    { value: 30, label: t('home', 'reminderOptionDaysBefore', '30 days before', { days: 30 }) },
  ];

  const createMutation = useMutation({
    mutationFn: api.subscriptions.create,
    onSuccess: onSaved,
    onError: (err) =>
      Alert.alert(
        t('common', 'error', 'Error'),
        err instanceof Error ? err.message : t('home', 'saveFailed', 'Failed to save'),
      ),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Parameters<typeof api.subscriptions.update>[1] }) =>
      api.subscriptions.update(id, input),
    onSuccess: onSaved,
    onError: (err) =>
      Alert.alert(
        t('common', 'error', 'Error'),
        err instanceof Error ? err.message : t('home', 'saveFailed', 'Failed to save'),
      ),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert(t('common', 'error', 'Error'), t('home', 'validationNameRequired', 'Name is required'));
      return;
    }
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount < 0) {
      Alert.alert(t('common', 'error', 'Error'), t('home', 'validationAmountInvalid', 'Enter a valid amount'));
      return;
    }

    const nextRenewalStr = nextRenewalDate ? nextRenewalDate.toISOString().slice(0, 10) : null;
    const startedAtStr = startedDate ? startedDate.toISOString().slice(0, 10) : null;

    const payload = {
      name: name.trim(),
      category,
      amount: parsedAmount,
      currency,
      renewalType,
      nextRenewalAt: nextRenewalStr,
      essential,
      autoRenewal,
      status,
      isPaid: false,
    };

    if (isEditing && initial) {
      updateMutation.mutate({
        id: initial.id,
        input: {
          ...payload,
          ...(startedAtStr ? { createdAt: startedAtStr } : {}),
          reminderLeadTimeDays: reminderDays,
        },
      });
    } else {
      createMutation.mutate({
        ...payload,
        icon: null,
        ...(startedAtStr ? { createdAt: startedAtStr } : {}),
        reminderPreference: reminderDays !== null
          ? { leadTimeDays: reminderDays, channels: ['push'] }
          : undefined,
      });
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.headerBg, borderBottomColor: colors.border }]}>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={colors.textSecondary} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {isEditing
            ? t('home', 'dialogEditTitle', 'Edit Subscription')
            : t('common', 'addSubscription', 'Add Subscription')}
        </Text>
        <Pressable
          style={[styles.saveBtn, { backgroundColor: colors.primary, shadowColor: colors.primary }, isPending && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={isPending}
        >
          {isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>{t('common', 'saveChanges', 'Save')}</Text>
          )}
        </Pressable>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Name */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>{t('common', 'name', 'Name')} *</Text>
          <TextInput
            style={[styles.input, { borderColor: focusedField === 'name' ? colors.primary : colors.border, backgroundColor: colors.card, color: colors.text }]}
            value={name}
            onChangeText={setName}
            placeholder={t('home', 'placeholderName', 'e.g. Netflix')}
            placeholderTextColor={colors.textMuted}
            onFocus={() => setFocusedField('name')}
            onBlur={() => setFocusedField(null)}
          />
        </View>

        {/* Category */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>{t('common', 'category', 'Category')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.chips}>
              {SUBSCRIPTION_CATEGORIES.map((cat) => (
                <Pressable
                  key={cat.value}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.borderLight, borderColor: colors.border },
                    category === cat.value && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                  ]}
                  onPress={() => setCategory(cat.value)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: colors.textSecondary },
                      category === cat.value && { color: colors.primary },
                    ]}
                  >
                    {getCategoryLabel(cat.value, t)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Amount & Currency */}
        <View style={styles.row}>
          <View style={[styles.field, { flex: 2 }]}>
            <Text style={[styles.label, { color: colors.text }]}>{t('common', 'amount', 'Amount')} *</Text>
            <TextInput
              style={[styles.input, { borderColor: focusedField === 'amount' ? colors.primary : colors.border, backgroundColor: colors.card, color: colors.text }]}
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              onFocus={() => setFocusedField('amount')}
              onBlur={() => setFocusedField(null)}
            />
          </View>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={[styles.label, { color: colors.text }]}>{t('common', 'currency', 'Currency')}</Text>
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
                    onPress={() => setCurrency(cur)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: colors.textSecondary },
                        currency === cur && { color: colors.primary },
                      ]}
                    >
                      {cur}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>

        {/* Renewal Type */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>{t('common', 'renewalType', 'Renewal')}</Text>
          <View style={styles.chips}>
            {RENEWAL_TYPES.map((rt) => (
              <Pressable
                key={rt.value}
                style={[
                  styles.chip,
                  { backgroundColor: colors.borderLight, borderColor: colors.border },
                  renewalType === rt.value && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                ]}
                onPress={() => setRenewalType(rt.value)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textSecondary },
                    renewalType === rt.value && { color: colors.primary },
                  ]}
                >
                  {t('renewalLabels', rt.value as TranslationKeys<'renewalLabels'>, rt.label)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Next Renewal Date */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>{t('common', 'nextRenewal', 'Next Renewal Date')}</Text>
          <Pressable
            style={[styles.dateBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
            onPress={() => setShowPicker('nextRenewal')}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.dateBtnText, { color: nextRenewalDate ? colors.text : colors.textMuted }]}>
              {nextRenewalDate ? nextRenewalDate.toISOString().slice(0, 10) : t('common', 'noStartDate', 'Select date')}
            </Text>
            {nextRenewalDate && (
              <Pressable onPress={() => setNextRenewalDate(null)} hitSlop={8} style={styles.dateClear}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            )}
          </Pressable>
          {showPicker === 'nextRenewal' && (
            <DateTimePicker
              value={nextRenewalDate ?? new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_event, date) => {
                if (Platform.OS === 'android') setShowPicker(null);
                if (date) setNextRenewalDate(date);
              }}
            />
          )}
          {showPicker === 'nextRenewal' && Platform.OS === 'ios' && (
            <Pressable
              style={[styles.datePickerDone, { backgroundColor: colors.primary }]}
              onPress={() => setShowPicker(null)}
            >
              <Text style={styles.datePickerDoneText}>{t('common', 'saveChanges', 'Done')}</Text>
            </Pressable>
          )}
        </View>

        {/* Started On */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>{t('common', 'startDate', 'Start Date')}</Text>
          <Pressable
            style={[styles.dateBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
            onPress={() => setShowPicker('startedAt')}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.dateBtnText, { color: startedDate ? colors.text : colors.textMuted }]}>
              {startedDate ? startedDate.toISOString().slice(0, 10) : t('common', 'noStartDate', 'Select date')}
            </Text>
            {startedDate && (
              <Pressable onPress={() => setStartedDate(null)} hitSlop={8} style={styles.dateClear}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            )}
          </Pressable>
          {showPicker === 'startedAt' && (
            <DateTimePicker
              value={startedDate ?? new Date()}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_event, date) => {
                if (Platform.OS === 'android') setShowPicker(null);
                if (date) setStartedDate(date);
              }}
            />
          )}
          {showPicker === 'startedAt' && Platform.OS === 'ios' && (
            <Pressable
              style={[styles.datePickerDone, { backgroundColor: colors.primary }]}
              onPress={() => setShowPicker(null)}
            >
              <Text style={styles.datePickerDoneText}>{t('common', 'saveChanges', 'Done')}</Text>
            </Pressable>
          )}
        </View>

        {/* Essential Toggle */}
        <View style={styles.field}>
          <Pressable style={styles.toggleRow} onPress={() => setEssential(!essential)}>
            <View style={styles.toggleInfo}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('common', 'essentialChip', 'Essential')}
              </Text>
              <Text style={[styles.toggleSub, { color: colors.textMuted }]}>
                {t('home', 'dialogEssentialLabel', 'Mark as essential')}
              </Text>
            </View>
            <View
              style={[styles.toggle, { backgroundColor: colors.border }, essential && { backgroundColor: colors.primary }]}
            >
              <View style={[styles.toggleThumb, { backgroundColor: colors.card }, essential && styles.toggleThumbActive]} />
            </View>
          </Pressable>
        </View>

        {/* Auto-Renewal Toggle */}
        <View style={styles.field}>
          <Pressable style={styles.toggleRow} onPress={() => setAutoRenewal(!autoRenewal)}>
            <View style={styles.toggleInfo}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t('home', 'dialogAutoRenewalLabel', 'Auto-Renewal')}
              </Text>
              <Text style={[styles.toggleSub, { color: colors.textMuted }]}>
                {t('home', 'dialogAutoRenewalHint', 'Will be charged automatically')}
              </Text>
            </View>
            <View
              style={[styles.toggle, { backgroundColor: colors.border }, autoRenewal && { backgroundColor: colors.primary }]}
            >
              <View style={[styles.toggleThumb, { backgroundColor: colors.card }, autoRenewal && styles.toggleThumbActive]} />
            </View>
          </Pressable>
        </View>

        {/* Renewal Reminder */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>
            {t('home', 'reminderSectionTitle', 'Renewal Reminder')}
          </Text>
          <Text style={[styles.toggleSub, { color: colors.textMuted }]}>
            {t('home', 'reminderSectionDescription', 'Set reminders in advance to avoid missing renewal bills.')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 4 }}>
            <View style={styles.chips}>
              {REMINDER_PRESETS.map((preset) => (
                <Pressable
                  key={String(preset.value)}
                  style={[
                    styles.chip,
                    { backgroundColor: colors.borderLight, borderColor: colors.border },
                    reminderDays === preset.value && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                  ]}
                  onPress={() => setReminderDays(preset.value)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: colors.textSecondary },
                      reminderDays === preset.value && { color: colors.primary },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Status */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.text }]}>{t('common', 'status', 'Status')}</Text>
          <View style={styles.chips}>
            {['active', 'paused', 'archived'].map((s) => (
              <Pressable
                key={s}
                style={[
                  styles.chip,
                  { backgroundColor: colors.borderLight, borderColor: colors.border },
                  status === s && { backgroundColor: colors.primaryLight, borderColor: colors.primary },
                ]}
                onPress={() => setStatus(s)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.textSecondary },
                    status === s && { color: colors.primary },
                  ]}
                >
                  {t('common', STATUS_I18N_KEYS[s] as TranslationKeys<'common'>, s.charAt(0).toUpperCase() + s.slice(1))}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  closeBtn: { padding: 4 },
  saveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 20, paddingBottom: 40 },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  dateBtnText: { flex: 1, fontSize: 16 },
  dateClear: { padding: 2 },
  datePickerDone: {
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 4,
  },
  datePickerDoneText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  row: { flexDirection: 'row', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '500' },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleInfo: { flex: 1, marginRight: 12 },
  toggleSub: { fontSize: 12, marginTop: 2 },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    padding: 2,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleThumbActive: { transform: [{ translateX: 20 }] },
});
