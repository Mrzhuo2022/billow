"use client";

import clsx from "clsx";
import { BadgeCheck, BellRing, Check, RefreshCw } from "lucide-react";

import {
  CATEGORY_ICON_MAP,
  CATEGORY_TRANSLATION_KEYS,
  ICON_SELECTIONS,
  ICON_TRANSLATION_KEYS,
  RENEWAL_LABELS,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_CURRENCIES,
  SUBSCRIPTION_ICON_MAP,
  getCurrencySymbol,
  normalizeToMonthly,
  type CommonTranslator,
  type HomeTranslator,
  type ReminderOption,
  type RenewalLanguageKey,
  type SubscriptionCategoryOption,
  type SubscriptionCurrencyCode,
  type SubscriptionFormValues,
} from "../_constants";

import { IconPicker } from "./icon-picker";

import type { ChangeEvent, FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type SubscriptionFormProps = {
  formValues: SubscriptionFormValues;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onIconSelect: (value: string) => void;
  onReminderSelect: (leadTimeDays: number | null) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  isSubmitting: boolean;
  creationError: Error | null;
  creationErrorMessage: string | null;
  reminderOptions: ReminderOption[];
  language: string;
  formatIn: (value: number, currency: string) => string;
  formatDate: (value?: string) => string;
  translateHome: HomeTranslator;
  translateCommon: CommonTranslator;
};

export function SubscriptionForm({
  formValues,
  onChange,
  onIconSelect,
  onReminderSelect,
  onSubmit,
  onClose,
  isSubmitting,
  creationError,
  creationErrorMessage,
  reminderOptions,
  language,
  formatIn,
  formatDate,
  translateHome,
  translateCommon,
}: SubscriptionFormProps) {
  const Shapes = CATEGORY_ICON_MAP['other'];
  const renewalLanguage: RenewalLanguageKey = language === 'zh' ? 'zh' : 'en';

  const parsedAmount = Number.parseFloat(formValues.amount || '0');
  // Preview shows the subscription's own currency (monthly-normalized), matching
  // how each card renders; conversion only applies to aggregate totals.
  const originalMonthlyAmount = normalizeToMonthly(
    Number.isFinite(parsedAmount) ? parsedAmount : 0,
    formValues.renewalType,
  );
  const displayAmount = formatIn(Number.isFinite(originalMonthlyAmount) ? originalMonthlyAmount : 0, formValues.currency);
  const currencySymbol = getCurrencySymbol(formValues.currency);

  const categoryKey = CATEGORY_TRANSLATION_KEYS[formValues.category];
  const categoryFallback = formValues.category;
  const categoryLabel = categoryKey
    ? translateCommon(categoryKey, categoryFallback)
    : categoryFallback;

  const iconOption = ICON_SELECTIONS.find((o) => o.value === formValues.icon) ?? null;
  const getIconLabel = (value: string, fallback: string) => {
    const key = ICON_TRANSLATION_KEYS[value];
    return key ? translateCommon(key, fallback) : fallback;
  };
  const iconLabel = iconOption
    ? getIconLabel(iconOption.value, iconOption.label)
    : getIconLabel(formValues.icon, categoryLabel);

  const PreviewIcon =
    formValues.icon !== 'auto'
      ? SUBSCRIPTION_ICON_MAP[formValues.icon] ?? Shapes
      : CATEGORY_ICON_MAP[formValues.category] ?? Shapes;

  const renewalLabel = formatDate(formValues.nextRenewalAt || undefined);
  const startLabel = formValues.startedAt
    ? formatDate(formValues.startedAt)
    : translateCommon('noStartDate', 'No start date');
  const nameFallback = translateHome('previewNewSubscriptionFallback', 'New subscription');
  const essentialLabel = formValues.essential
    ? translateCommon('essentialChip', 'Essential')
    : translateCommon('optionalChip', 'Optional');
  const renewalTypeLabel =
    RENEWAL_LABELS[formValues.renewalType]?.[renewalLanguage] ?? formValues.renewalType;
  const reminderLabel = getReminderLabel(formValues.reminderLeadTimeDays, translateHome);
  const reminderActive = formValues.reminderLeadTimeDays !== null;
  const originalAmountDisplay = Number.isFinite(parsedAmount)
    ? `${currencySymbol}${parsedAmount.toFixed(2)}`
    : `${currencySymbol}0.00`;

  return (
    <form onSubmit={onSubmit} className="animate-in grid gap-6">
      <Card className="overflow-hidden border border-border/40 bg-gradient-to-br from-background via-background to-primary/5 shadow-lg">
        <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-5 p-6">
            <header>
              <span className="form-label-text tracking-[0.34em]">
                {translateCommon('addSubscription', 'Add subscription')}
              </span>
            </header>

            <div className="space-y-4">
              {/* Row 1: Name, Category, Essential, Auto-renewal */}
              <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                <label className="form-field">
                  <span className="form-label-text">{translateCommon('name', 'Name')}</span>
                  <input
                    data-testid="subscription-form-name"
                    type="text"
                    name="name"
                    required
                    value={formValues.name}
                    onChange={onChange}
                    className="form-input"
                  />
                </label>

                <label className="form-field">
                  <span className="form-label-text">{translateCommon('category', 'Category')}</span>
                  <select
                    data-testid="subscription-form-category"
                    name="category"
                    value={formValues.category}
                    onChange={onChange}
                    className="form-input"
                  >
                    {SUBSCRIPTION_CATEGORIES.map((cat: SubscriptionCategoryOption) => {
                      const key = CATEGORY_TRANSLATION_KEYS[cat.value];
                      const label = key ? translateCommon(key, cat.label) : cat.label;
                      return (
                        <option key={cat.value} value={cat.value}>{label}</option>
                      );
                    })}
                  </select>
                </label>

                <ToggleField
                  id="new-subscription-essential"
                  testId="subscription-form-essential"
                  name="essential"
                  checked={formValues.essential}
                  onChange={onChange}
                  label={translateCommon('essentialChip', 'Essential')}
                  ariaLabel={translateCommon('toggleEssential', 'Toggle essential subscription state')}
                  icon={<BadgeCheck className={clsx("h-4 w-4 transition-colors", formValues.essential ? "text-primary" : "text-muted-foreground")} />}
                  statusLabel={formValues.essential ? translateCommon('essentialEnabled', 'Enabled') : translateCommon('essentialDisabled', 'Disabled')}
                />

                <ToggleField
                  id="new-subscription-auto-renewal"
                  testId="subscription-form-auto-renewal"
                  name="autoRenewal"
                  checked={formValues.autoRenewal}
                  onChange={onChange}
                  label={translateHome('dialogAutoRenewalLabel', 'Auto-renewal')}
                  ariaLabel={translateHome('dialogAutoRenewalLabel', 'Toggle auto-renewal state')}
                  icon={<RefreshCw className={clsx("h-4 w-4 transition-colors", formValues.autoRenewal ? "text-primary" : "text-muted-foreground")} />}
                  statusLabel={formValues.autoRenewal ? translateCommon('essentialEnabled', 'Enabled') : translateCommon('essentialDisabled', 'Disabled')}
                />

                <div className="md:col-span-2 xl:col-span-3">
                  <IconPicker
                    id="new-subscription-icon"
                    value={formValues.icon}
                    onChange={onIconSelect}
                    testId="subscription-form-icon"
                    translateCommon={translateCommon}
                  />
                </div>
              </div>

              {/* Row 2: Amount, Currency, Renewal type */}
              <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                <label className="form-field">
                  <span className="form-label-text">{translateCommon('amount', 'Amount')}</span>
                  <div className="relative mt-1">
                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
                      {currencySymbol}
                    </span>
                    <input
                      data-testid="subscription-form-amount"
                      type="number"
                      min="0"
                      step="0.01"
                      name="amount"
                      value={formValues.amount}
                      onChange={onChange}
                      className="form-input pl-9"
                    />
                  </div>
                </label>

                <label className="form-field">
                  <span className="form-label-text">{translateCommon('currency', 'Currency')}</span>
                  <select
                    data-testid="subscription-form-currency"
                    name="currency"
                    value={formValues.currency}
                    onChange={onChange}
                    className="form-input"
                  >
                    {SUBSCRIPTION_CURRENCIES.map((c: SubscriptionCurrencyCode) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  <span className="form-label-text">{translateCommon('renewalType', 'Renewal type')}</span>
                  <select
                    data-testid="subscription-form-renewal-type"
                    name="renewalType"
                    value={formValues.renewalType}
                    onChange={onChange}
                    className="form-input"
                  >
                    <option value="monthly">{RENEWAL_LABELS.monthly[renewalLanguage]}</option>
                    <option value="quarterly">{RENEWAL_LABELS.quarterly[renewalLanguage]}</option>
                    <option value="semiannual">{RENEWAL_LABELS.semiannual[renewalLanguage]}</option>
                    <option value="annual">{RENEWAL_LABELS.annual[renewalLanguage]}</option>
                    <option value="custom">{RENEWAL_LABELS.custom[renewalLanguage]}</option>
                  </select>
                </label>
              </div>

              {/* Row 3: Dates */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="form-field">
                  <span className="form-label-text">{translateCommon('startDate', 'Started on')}</span>
                  <input
                    data-testid="subscription-form-started-at"
                    type="date"
                    name="startedAt"
                    value={formValues.startedAt}
                    onChange={onChange}
                    className="form-input"
                  />
                </label>
                <label className="form-field">
                  <span className="form-label-text">{translateCommon('nextRenewal', 'Next renewal')}</span>
                  <input
                    data-testid="subscription-form-next-renewal"
                    type="date"
                    name="nextRenewalAt"
                    value={formValues.nextRenewalAt}
                    onChange={onChange}
                    className="form-input"
                  />
                </label>
              </div>

              {/* Reminder section */}
              <section className="form-field p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="form-label-text">
                      {translateHome('reminderSectionTitle', 'Renewal reminders')}
                    </span>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {translateHome('reminderSectionDescription', 'Pick when Billow should remind you before a renewal.')}
                    </p>
                  </div>
                </div>
                <div
                  className="mt-3 flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label={translateHome('reminderSectionTitle', 'Renewal reminders')}
                  data-testid="subscription-form-reminder"
                >
                  {reminderOptions.map((option) => {
                    const selected = formValues.reminderLeadTimeDays === option.leadTimeDays;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onReminderSelect(option.leadTimeDays)}
                        className={clsx(
                          'rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200',
                          selected
                            ? 'border-primary bg-primary/15 text-primary shadow-sm'
                            : 'border-border/40 bg-card/70 text-muted-foreground hover:border-primary/50 hover:text-primary',
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-1">
                <Button type="button" variant="outline" onClick={onClose}>
                  {translateCommon('cancel', 'Cancel')}
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? translateCommon('saving', 'Saving…')
                    : translateCommon('saveSubscription', 'Save subscription')}
                </Button>
              </div>

              {(creationError || creationErrorMessage) && (
                <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                  <p>{translateHome('creationErrorMessage', 'Failed to create subscription')}</p>
                  {creationErrorMessage && (
                    <p className="mt-1 text-xs text-destructive/80">{creationErrorMessage}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Preview sidebar */}
          <aside className="flex min-h-full flex-col border-t border-border/30 bg-muted/20 p-6 md:border-l md:border-t-0">
            <div className="relative overflow-hidden rounded-2xl border border-border/30 bg-gradient-to-br from-primary/8 via-background to-background p-5">
              <div className="pointer-events-none absolute -right-12 -top-12 h-28 w-28 rounded-full bg-primary/15 blur-3xl" aria-hidden />
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <PreviewIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{formValues.name || nameFallback}</p>
                  <p className="text-xs text-muted-foreground">{categoryLabel}</p>
                </div>
              </div>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">{translateCommon('plannedSpend', 'Planned spend')}</dt>
                  <dd className="font-semibold">{displayAmount}</dd>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <dt>{translateCommon('originalAmount', 'Original amount')}</dt>
                  <dd>{originalAmountDisplay}</dd>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <dt>{translateCommon('nextRenewal', 'Next renewal')}</dt>
                  <dd className="text-right">{renewalLabel}</dd>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <dt>{translateCommon('startDate', 'Start date')}</dt>
                  <dd className="text-right">{startLabel}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <span className={clsx(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
                  formValues.essential
                    ? 'bg-emerald-800/10 dark:bg-emerald-300/10 text-emerald-800 dark:text-emerald-300 ring-emerald-800/20 dark:ring-emerald-300/20'
                    : 'bg-muted/50 text-muted-foreground ring-muted-foreground/20',
                )}>
                  {essentialLabel}
                </span>
                <span className="rounded-full bg-muted/50 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground ring-1 ring-inset ring-muted-foreground/20">
                  {renewalTypeLabel}
                </span>
                <span className={clsx(
                  'flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
                  reminderActive
                    ? 'bg-primary/12 text-primary ring-primary/25'
                    : 'bg-muted/40 text-muted-foreground ring-muted-foreground/20',
                )}>
                  <BellRing className="h-3 w-3" />
                  {reminderLabel}
                </span>
                <span className="rounded-full bg-muted/40 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground ring-1 ring-inset ring-muted-foreground/15">
                  {iconLabel}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </Card>
    </form>
  );
}

function getReminderLabel(leadTimeDays: number | null | undefined, translateHome: HomeTranslator): string {
  if (leadTimeDays === null || leadTimeDays === undefined) {
    return translateHome('reminderOptionNone', 'No reminder');
  }
  if (leadTimeDays === 0) {
    return translateHome('reminderOptionSameDay', 'Reminder on renewal day');
  }
  return translateHome('reminderOptionDaysBefore', 'Reminder {{days}} days before', { days: leadTimeDays });
}

type ToggleFieldProps = {
  id: string;
  testId: string;
  name: string;
  checked: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  label: string;
  ariaLabel: string;
  icon: React.ReactNode;
  statusLabel: string;
};

function ToggleField({ id, testId, name, checked, onChange, label, ariaLabel, icon, statusLabel }: ToggleFieldProps) {
  return (
    <div className="form-field">
      <span className="form-label-text">{label}</span>
      <div className="flex items-center justify-between rounded-xl border border-border/40 bg-background px-3 py-2 text-sm font-medium">
        <span className="flex items-center gap-2">
          {icon}
          <span className="text-xs text-muted-foreground">{statusLabel}</span>
        </span>
        <div className="relative inline-flex items-center">
          <input
            id={id}
            data-testid={testId}
            type="checkbox"
            name={name}
            checked={checked}
            onChange={onChange}
            className="peer sr-only"
          />
          <label
            htmlFor={id}
            aria-label={ariaLabel}
            className={clsx(
              "flex h-5 w-5 cursor-pointer items-center justify-center rounded-md border border-border/60 bg-muted transition",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary",
              "peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground",
            )}
          >
            <Check className="h-3.5 w-3.5 opacity-0 transition-opacity duration-150 peer-checked:opacity-100" />
          </label>
        </div>
      </div>
    </div>
  );
}
