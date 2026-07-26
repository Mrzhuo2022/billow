"use client";

import { Inbox } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { CreateSubscriptionPanel } from "./_components/create-subscription-panel";
import { DueSoonAlert } from "./_components/due-soon-alert";
import { EditSubscriptionPanel } from "./_components/edit-subscription-panel";
import { FilterBar, type ViewMode } from "./_components/filter-bar";
import { SubscriptionCard } from "./_components/subscription-card";
import { SubscriptionGridCard } from "./_components/subscription-grid-card";
import { SummaryCards } from "./_components/summary-cards";
import {
  CATEGORY_ICON_MAP,
  CATEGORY_LABEL_MAP,
  CATEGORY_TRANSLATION_KEYS,
  DUE_SOON_THRESHOLD_DAYS,
  REMINDER_DAY_PRESETS,
  RENEWAL_LABELS,
  SUBSCRIPTION_ICON_MAP,
  calculateNextRenewalDate,
  formatRenewalCountdown,
  getDaysUntilRenewal,
  normalizeToMonthly,
} from "./_constants";

import type {
  CommonTranslator,
  DecoratedSubscription,
  HomeTranslator,
  ReminderOption,
  RenewalLanguageKey,
  Subscription,
} from "./_constants";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useCurrency } from "@/hooks/use-currency";
import { useDeleteSubscription, useSubscriptions, useUpdateSubscription } from "@/hooks/use-subscriptions";
import { createTranslator } from "@/i18n";

const ListSkeleton = () => (
  <>
    {Array.from({ length: 4 }).map((_, i) => (
      <div
        key={i}
        className="flex items-center gap-3 rounded-xl border border-border/40 bg-card/60 px-3 py-3.5 sm:gap-4 sm:px-4"
      >
        <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-muted" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="h-3 w-52 animate-pulse rounded bg-muted/70" />
        </div>
        <div className="h-5 w-16 shrink-0 animate-pulse rounded bg-muted" />
      </div>
    ))}
  </>
);

export default function HomeDashboardPage() {
  const { toast, Toast, ToastViewport } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [onlyEssential, setOnlyEssential] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const { convert, format, formatIn, formatDate, language } = useCurrency();
  const translate = useMemo(() => createTranslator(language), [language]);

  const translateCommon = useCallback<CommonTranslator>(
    (key, fallback, replacements) => translate('common', key, fallback, replacements),
    [translate],
  );

  const translateHome = useCallback<HomeTranslator>(
    (key, fallback, replacements) => translate('home', key, fallback, replacements),
    [translate],
  );

  const getReminderLabel = useCallback(
    (leadTimeDays: number | null | undefined) => {
      if (leadTimeDays === null || leadTimeDays === undefined) {
        return translateHome('reminderOptionNone', 'No reminder');
      }
      if (leadTimeDays === 0) {
        return translateHome('reminderOptionSameDay', 'Reminder on renewal day');
      }
      return translateHome('reminderOptionDaysBefore', 'Reminder {{days}} days before', { days: leadTimeDays });
    },
    [translateHome],
  );

  const reminderOptions = useMemo<ReminderOption[]>(() => {
    return [
      { key: 'none', leadTimeDays: null, label: getReminderLabel(null) },
      { key: '0', leadTimeDays: 0, label: getReminderLabel(0) },
      ...REMINDER_DAY_PRESETS.map((days) => ({
        key: String(days),
        leadTimeDays: days,
        label: getReminderLabel(days),
      })),
    ];
  }, [getReminderLabel]);

  const {
    data: subscriptions = [],
    isPending: isLoading,
    error: subscriptionsError,
    refetch,
  } = useSubscriptions();

  const { mutateAsync: updateSub } = useUpdateSubscription();
  const { mutateAsync: removeSub } = useDeleteSubscription();

  const FallbackIcon = CATEGORY_ICON_MAP['other'];

  const computedSubscriptions = useMemo<DecoratedSubscription[]>(() => {
    return subscriptions.map((subscription: Subscription) => {
      const normalizedAmount = convert(subscription.amount, subscription.currency);
      const categoryTranslationKey = CATEGORY_TRANSLATION_KEYS[subscription.category];
      const categoryLabelFallback = CATEGORY_LABEL_MAP[subscription.category] ?? subscription.category;
      const categoryLabel = categoryTranslationKey
        ? translateCommon(categoryTranslationKey, categoryLabelFallback)
        : categoryLabelFallback;
      const presetIcon = subscription.icon ? SUBSCRIPTION_ICON_MAP[subscription.icon] : undefined;
      const CategoryIcon = presetIcon ?? CATEGORY_ICON_MAP[subscription.category] ?? FallbackIcon;
      const daysUntilRenewal = getDaysUntilRenewal(subscription.nextRenewalAt ?? null);
      const isOverdue = typeof daysUntilRenewal === 'number' && daysUntilRenewal < 0;
      const isDueSoon = typeof daysUntilRenewal === 'number' && !isOverdue && daysUntilRenewal <= DUE_SOON_THRESHOLD_DAYS;

      // Auto-renewal subscriptions show "Auto-Renewal" instead of countdown
      const renewalCountdownLabel = subscription.autoRenewal
        ? translateHome('countdownAutoRenewal', 'Auto-Renewal')
        : formatRenewalCountdown(daysUntilRenewal, translateHome);

      const renewalLanguage: RenewalLanguageKey = language === 'zh' ? 'zh' : 'en';
      const renewalTypeLabel =
        RENEWAL_LABELS[subscription.renewalType]?.[renewalLanguage] ?? subscription.renewalType;

      const monthlyAmount = normalizeToMonthly(normalizedAmount, subscription.renewalType);
      // Per-card display uses the subscription's OWN currency (monthly-normalized),
      // not the display currency — conversion only happens for the aggregate total.
      const originalMonthlyAmount = normalizeToMonthly(subscription.amount, subscription.renewalType);

      return {
        ...subscription,
        normalizedAmount,
        monthlyAmount,
        displayAmount: formatIn(originalMonthlyAmount, subscription.currency),
        categoryLabel,
        CategoryIcon,
        daysUntilRenewal,
        isDueSoon,
        isOverdue,
        renewalCountdownLabel,
        renewalTypeLabel,
      };
    });
  }, [subscriptions, convert, formatIn, translateCommon, translateHome, language, FallbackIcon]);

  const visibleSubscriptions = useMemo(() => {
    const filtered = computedSubscriptions.filter((subscription) => {
      if (onlyEssential && !subscription.essential) {
        return false;
      }
      if (categoryFilter !== 'all' && subscription.category !== categoryFilter) {
        return false;
      }
      return true;
    });

    const getPriority = (subscription: DecoratedSubscription) => {
      if (subscription.isOverdue) return 0;
      if (subscription.isDueSoon) return 1;
      return 2;
    };

    return filtered.slice().sort((a, b) => {
      // Essential subscriptions first
      if (a.essential !== b.essential) {
        return a.essential ? -1 : 1;
      }

      const priorityDifference = getPriority(a) - getPriority(b);
      if (priorityDifference !== 0) {
        return priorityDifference;
      }

      const daysA = a.daysUntilRenewal ?? Number.POSITIVE_INFINITY;
      const daysB = b.daysUntilRenewal ?? Number.POSITIVE_INFINITY;
      return daysA - daysB;
    });
  }, [computedSubscriptions, onlyEssential, categoryFilter]);

  const summary = useMemo(() => {
    const totalAmount = computedSubscriptions.reduce((sum, item) => sum + item.monthlyAmount, 0);
    const essentialCount = computedSubscriptions.filter((item) => item.essential).length;
    const dueSoonCount = computedSubscriptions.filter((item) => item.isDueSoon).length;
    const overdueCount = computedSubscriptions.filter((item) => item.isOverdue).length;
    const upcoming = computedSubscriptions
      .filter((item) => item.daysUntilRenewal !== null)
      .sort((a, b) => {
        const daysA = a.daysUntilRenewal ?? Number.POSITIVE_INFINITY;
        const daysB = b.daysUntilRenewal ?? Number.POSITIVE_INFINITY;
        return daysA - daysB;
      });
    const nextRenewal = upcoming[0];

    return {
      totalDisplay: format(totalAmount),
      essentialCount,
      totalCount: computedSubscriptions.length,
      nextRenewalLabel: nextRenewal?.nextRenewalAt ? formatDate(nextRenewal.nextRenewalAt) : formatDate(undefined),
      nextRenewalName: nextRenewal?.name ?? null,
      nextRenewalCountdown: nextRenewal?.renewalCountdownLabel ?? null,
      dueSoonCount,
      overdueCount,
    };
  }, [computedSubscriptions, format, formatDate]);

  const dueSoonSubscriptions = useMemo(() => {
    return computedSubscriptions
      .filter((subscription) => subscription.isDueSoon || subscription.isOverdue)
      .sort((a, b) => {
        const daysA = a.daysUntilRenewal ?? Number.POSITIVE_INFINITY;
        const daysB = b.daysUntilRenewal ?? Number.POSITIVE_INFINITY;
        return daysA - daysB;
      });
  }, [computedSubscriptions]);

  const listErrorMessage = subscriptionsError?.message ?? null;

  const handleCardEdit = useCallback((subscription: DecoratedSubscription) => {
    setEditing(subscription);
  }, []);

  const closeEdit = useCallback(() => {
    setEditing(null);
  }, []);

  const handleToggleEssential = useCallback(async (subscription: DecoratedSubscription) => {
    try {
      await updateSub({ id: subscription.id, input: { essential: !subscription.essential } });
      toast({
        title: translateCommon('statusUpdated', 'Updated'),
        description: translateHome('toastEssentialToggled', 'Essential toggled'),
      });
    } catch {
      toast({
        title: translateCommon('statusFailed', 'Failed'),
        description: translateHome('toastUpdateFailed', 'Update failed'),
      });
    }
  }, [updateSub, toast, translateCommon, translateHome]);

  const handleTogglePaid = useCallback(async (subscription: DecoratedSubscription) => {
    try {
      const newIsPaidStatus = !subscription.isPaid;
      const updateData: { isPaid: boolean; nextRenewalAt?: string | null } = {
        isPaid: newIsPaidStatus,
      };

      // If marking as paid and has renewal date, advance to next cycle
      if (newIsPaidStatus && subscription.nextRenewalAt) {
        updateData.nextRenewalAt = calculateNextRenewalDate(
          subscription.nextRenewalAt,
          subscription.renewalType,
        );
      }

      await updateSub({ id: subscription.id, input: updateData });

      toast({
        title: translateCommon('statusUpdated', 'Updated'),
        description: subscription.isPaid
          ? translateHome('toastMarkedUnpaid', 'Marked as unpaid')
          : translateHome('toastMarkedPaid', 'Marked as paid, reminder disabled'),
      });
    } catch {
      toast({
        title: translateCommon('statusFailed', 'Failed'),
        description: translateHome('toastUpdateFailed', 'Update failed'),
      });
    }
  }, [updateSub, toast, translateCommon, translateHome]);

  const handleDelete = useCallback(async (subscription: DecoratedSubscription) => {
    const subscriptionName = subscription.name || translateCommon('subscriptionFallback', 'Subscription');
    try {
      await removeSub({ id: subscription.id });
      toast({
        title: translateCommon('statusDeleted', 'Deleted'),
        description: translateHome('toastDeleteDescription', '{{name}} removed', {
          name: subscriptionName,
        }),
      });
    } catch {
      toast({
        title: translateCommon('statusFailed', 'Failed'),
        description: translateHome('toastDeleteFailed', 'Delete failed'),
      });
    }
  }, [removeSub, toast, translateCommon, translateHome]);

  return (
    <div data-testid="home-dashboard" className="animate-in space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">
          {translateHome('title', 'Subscriptions')}
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {translateHome('description', 'Track and manage all your recurring subscriptions in one place.')}
        </p>
      </header>

      <SummaryCards summary={summary} translateHome={translateHome} translateCommon={translateCommon} />

      <DueSoonAlert dueSoonSubscriptions={dueSoonSubscriptions} translateHome={translateHome} />

      <FilterBar
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        onlyEssential={onlyEssential}
        setOnlyEssential={setOnlyEssential}
        isFormOpen={isFormOpen}
        onToggleForm={() => setIsFormOpen((open) => !open)}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        translateHome={translateHome}
        translateCommon={translateCommon}
      />

      {isFormOpen && (
        <CreateSubscriptionPanel
          onClose={() => setIsFormOpen(false)}
          reminderOptions={reminderOptions}
          language={language}
          formatIn={formatIn}
          formatDate={formatDate}
          translateHome={translateHome}
          translateCommon={translateCommon}
          toast={toast}
        />
      )}

      <section
        className={viewMode === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-3"}
        aria-live="polite"
      >
        {isLoading ? (
          <ListSkeleton />
        ) : listErrorMessage ? (
          <div className="col-span-full flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm">
            <div className="flex flex-col gap-1">
              <span className="font-medium text-destructive">
                {translateHome('listErrorMessage', 'Unable to load subscriptions')}
              </span>
              <span className="text-xs text-destructive/70">{listErrorMessage}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void refetch();
              }}
            >
              {translateCommon('retry', 'Retry')}
            </Button>
          </div>
        ) : visibleSubscriptions.length === 0 ? (
          <div className="col-span-full">
            <EmptyState
              icon={Inbox}
              title={
                onlyEssential
                  ? translateHome('emptyStateEssentialTitle', 'No essential subscriptions')
                  : translateHome('emptyStateAllTitle', 'No subscriptions yet')
              }
              description={
                onlyEssential
                  ? translateHome(
                      'emptyStateEssential',
                      'Mark one as essential or disable the filter to see all subscriptions.',
                    )
                  : translateHome(
                      'emptyStateAll',
                      'Add your first subscription to start tracking renewals and spend.',
                    )
              }
              action={
                onlyEssential
                  ? undefined
                  : {
                      label: translateCommon('addSubscription', 'Add subscription'),
                      onClick: () => setIsFormOpen(true),
                    }
              }
            />
          </div>
        ) : viewMode === "grid" ? (
          visibleSubscriptions.map((subscription) => (
            <SubscriptionGridCard
              key={subscription.id}
              subscription={subscription}
              openMenuId={openMenuId}
              setOpenMenuId={setOpenMenuId}
              onEdit={handleCardEdit}
              onToggleEssential={handleToggleEssential}
              onTogglePaid={handleTogglePaid}
              onDelete={handleDelete}
              translateHome={translateHome}
              translateCommon={translateCommon}
              formatDate={formatDate}
              getReminderLabel={getReminderLabel}
            />
          ))
        ) : (
          visibleSubscriptions.map((subscription) => (
            <SubscriptionCard
              key={subscription.id}
              subscription={subscription}
              openMenuId={openMenuId}
              setOpenMenuId={setOpenMenuId}
              onEdit={handleCardEdit}
              onToggleEssential={handleToggleEssential}
              onTogglePaid={handleTogglePaid}
              onDelete={handleDelete}
              translateHome={translateHome}
              translateCommon={translateCommon}
              formatDate={formatDate}
              getReminderLabel={getReminderLabel}
            />
          ))
        )}
      </section>

      <EditSubscriptionPanel
        editing={editing}
        onClose={closeEdit}
        reminderOptions={reminderOptions}
        language={language}
        translateHome={translateHome}
        translateCommon={translateCommon}
        toast={toast}
      />
      {Toast}
      {ToastViewport}
    </div>
  );
}
