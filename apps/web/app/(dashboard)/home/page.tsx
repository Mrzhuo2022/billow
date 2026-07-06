"use client";

import { Inbox } from "lucide-react";
import { useCallback, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { DueSoonAlert } from "./_components/due-soon-alert";
import { EditDialog } from "./_components/edit-dialog";
import { FilterBar, type ViewMode } from "./_components/filter-bar";
import { SubscriptionCard } from "./_components/subscription-card";
import { SubscriptionForm } from "./_components/subscription-form";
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
  createInitialFormValues,
  formatRenewalCountdown,
  getDaysUntilRenewal,
  getTodayDateInputValue,
  normalizeToMonthly,
} from "./_constants";

import type {
  CommonTranslator,
  DecoratedSubscription,
  HomeTranslator,
  ReminderOption,
  RenewalLanguageKey,
  Subscription,
  SubscriptionFormValues,
} from "./_constants";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useCurrency } from "@/hooks/use-currency";
import { useCreateSubscription, useDeleteSubscription, useSubscriptions, useUpdateSubscription } from "@/hooks/use-subscriptions";
import { createTranslator } from "@/i18n";
import { logger } from "@/lib/logger";
import { listReminderRules } from "@/lib/subscriptions/api";




export default function HomeDashboardPage() {
  const { toast, Toast, ToastViewport } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formValues, setFormValues] = useState<SubscriptionFormValues>(createInitialFormValues);
  const [editing, setEditing] = useState<Subscription | null>(null);
  const [editValues, setEditValues] = useState<SubscriptionFormValues>(createInitialFormValues);
  const editingIdRef = useRef<string | null>(null);
  const [onlyEssential, setOnlyEssential] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const { convert, format, formatIn, formatDate, language } = useCurrency();
  const translate = useMemo(() => createTranslator(language), [language]);

  const loadReminderRule = useCallback(
    async (subscriptionId: string) => {
      try {
        const rules = await listReminderRules(subscriptionId);
        if (editingIdRef.current !== subscriptionId) {
          return;
        }
        const activeRule = rules.find((rule) => rule.active);
        setEditValues((previous) => ({
          ...previous,
          reminderLeadTimeDays: activeRule ? activeRule.leadTimeDays : null,
        }));
      } catch (error) {
        logger.error("[Home] Failed to load reminder rules:", error);
      }
    },
    [setEditValues],
  );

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
      {
        key: 'none',
        leadTimeDays: null,
        label: getReminderLabel(null),
      },
      {
        key: '0',
        leadTimeDays: 0,
        label: getReminderLabel(0),
      },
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

  const {
    mutateAsync: submitSubscription,
    isPending: isSubmitting,
    error: creationError,
    reset: resetCreation,
  } = useCreateSubscription();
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
      if (subscription.isOverdue) {
        return 0;
      }
      if (subscription.isDueSoon) {
        return 1;
      }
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

  const creationErrorMessage = creationError?.message ?? null;
  const listErrorMessage = subscriptionsError?.message ?? null;

  const createFormChangeHandler = (setter: typeof setFormValues) => {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const target = event.target;
      if (target instanceof HTMLInputElement && target.type === 'checkbox') {
        const checkboxFieldName = target.name as 'essential' | 'autoRenewal';
        setter((previous) => ({ ...previous, [checkboxFieldName]: target.checked }));
        return;
      }
      const fieldName = target.name as keyof Omit<SubscriptionFormValues, 'essential' | 'autoRenewal'>;
      setter((previous) => ({ ...previous, [fieldName]: target.value }));
    };
  };

  const handleChange = createFormChangeHandler(setFormValues);
  const handleEditChange = createFormChangeHandler(setEditValues);

  const openForm = () => {
    resetCreation();
    setFormValues(createInitialFormValues());
    setIsFormOpen(true);
  };

  const openEdit = (sub: Subscription) => {
    const nextValues: SubscriptionFormValues = {
      name: sub.name,
      category: sub.category,
      icon: sub.icon ?? 'auto',
      amount: String(sub.amount),
      currency: sub.currency,
      renewalType: sub.renewalType,
      nextRenewalAt: sub.nextRenewalAt ? sub.nextRenewalAt.slice(0, 10) : '',
      startedAt: sub.createdAt ? sub.createdAt.slice(0, 10) : getTodayDateInputValue(),
      essential: sub.essential,
      autoRenewal: sub.autoRenewal,
      isPaid: sub.isPaid,
      reminderLeadTimeDays: sub.reminderLeadTimeDays ?? null,
    };

    setEditing(sub);
    editingIdRef.current = sub.id;
    setEditValues(nextValues);
    void loadReminderRule(sub.id);
  };
  const closeEdit = () => {
    setEditing(null);
    editingIdRef.current = null;
  };

  const closeForm = () => {
    resetCreation();
    setFormValues(createInitialFormValues());
    setIsFormOpen(false);
  };

  const handleToggleForm = () => {
    if (isFormOpen) {
      closeForm();
    } else {
      openForm();
    }
  };

  const handleIconSelect = (iconValue: string) => {
    setFormValues((previous) => ({
      ...previous,
      icon: iconValue,
    }));
  };

  const handleEditIconSelect = (iconValue: string) => {
    setEditValues((previous) => ({
      ...previous,
      icon: iconValue,
    }));
  };

  const handleReminderSelect = (leadTimeDays: number | null) => {
    setFormValues((previous) => ({
      ...previous,
      reminderLeadTimeDays: leadTimeDays,
    }));
  };

  const handleEditReminderSelect = (leadTimeDays: number | null) => {
    setEditValues((previous) => ({
      ...previous,
      reminderLeadTimeDays: leadTimeDays,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      await submitSubscription({
        name: formValues.name.trim(),
        category: formValues.category,
        icon: formValues.icon === 'auto' ? null : formValues.icon,
        amount: Number.parseFloat(formValues.amount) || 0,
        currency: formValues.currency,
        renewalType: formValues.renewalType,
        nextRenewalAt: formValues.nextRenewalAt
          ? new Date(formValues.nextRenewalAt).toISOString()
          : null,
        essential: formValues.essential,
        autoRenewal: formValues.autoRenewal,
        isPaid: formValues.isPaid,
        createdAt: formValues.startedAt
          ? new Date(formValues.startedAt).toISOString()
          : null,
        reminderPreference: formValues.reminderLeadTimeDays !== null && formValues.reminderLeadTimeDays !== undefined
          ? { leadTimeDays: formValues.reminderLeadTimeDays }
          : undefined,
      });

      const subscriptionName = formValues.name.trim() || translateCommon('subscriptionFallback', 'Subscription');
      toast({
        title: translateCommon('statusCreated', 'Created'),
        description: translateHome('toastCreateDescription', '{{name}} added', { name: subscriptionName }),
      });
      closeForm();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("[Home] Failed to create subscription:", message, error);
      toast({
        title: translateCommon('statusFailed', 'Failed'),
        description: message || translateHome('toastCreateError', 'Could not create subscription'),
      });
    }
  };

  const handleCardEdit = useCallback((subscription: DecoratedSubscription) => {
    openEdit(subscription);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadReminderRule]);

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
        const newRenewalDate = calculateNextRenewalDate(
          subscription.nextRenewalAt,
          subscription.renewalType
        );
        updateData.nextRenewalAt = newRenewalDate;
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

  const handleEditSubmit = useCallback(async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await updateSub({
        id: editing.id,
        input: {
          name: editValues.name.trim(),
          category: editValues.category,
          icon: editValues.icon === 'auto' ? null : editValues.icon,
          amount: Number.parseFloat(editValues.amount) || 0,
          currency: editValues.currency,
          renewalType: editValues.renewalType,
          nextRenewalAt: editValues.nextRenewalAt ? new Date(editValues.nextRenewalAt).toISOString() : null,
          createdAt: editValues.startedAt
            ? new Date(editValues.startedAt).toISOString()
            : null,
          essential: editValues.essential,
          autoRenewal: editValues.autoRenewal,
          reminderLeadTimeDays: editValues.reminderLeadTimeDays,
        },
      });
      toast({
        title: translateCommon('statusSaved', 'Saved'),
        description: translateHome('toastUpdateDescription', 'Subscription updated'),
      });
      closeEdit();
    } catch {
      toast({
        title: translateCommon('statusFailed', 'Failed'),
        description: translateHome('toastUpdateFailed', 'Update failed'),
      });
    }
  }, [editing, editValues, updateSub, toast, translateCommon, translateHome]);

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
        onToggleForm={handleToggleForm}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        translateHome={translateHome}
        translateCommon={translateCommon}
      />

      {isFormOpen && (
        <SubscriptionForm
          formValues={formValues}
          onChange={handleChange}
          onIconSelect={handleIconSelect}
          onReminderSelect={handleReminderSelect}
          onSubmit={handleSubmit}
          onClose={closeForm}
          isSubmitting={isSubmitting}
          creationError={creationError}
          creationErrorMessage={creationErrorMessage}
          reminderOptions={reminderOptions}
          language={language}
          formatIn={formatIn}
          formatDate={formatDate}
          translateHome={translateHome}
          translateCommon={translateCommon}
        />
      )}

      <section
        className={viewMode === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-3"}
        aria-live="polite"
      >
        {isLoading ? (
          <div className="col-span-full flex items-center gap-3 py-12 text-sm text-muted-foreground">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            {translateHome('loading', 'Loading subscriptions…')}
          </div>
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
                  ? translateHome(
                      'emptyStateEssentialTitle',
                      'No essential subscriptions',
                    )
                  : translateHome(
                      'emptyStateAllTitle',
                      'No subscriptions yet',
                    )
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

      <EditDialog
        editing={editing}
        editValues={editValues}
        onEditChange={handleEditChange}
        onEditIconSelect={handleEditIconSelect}
        onEditReminderSelect={handleEditReminderSelect}
        onClose={closeEdit}
        onSubmit={handleEditSubmit}
        reminderOptions={reminderOptions}
        translateHome={translateHome}
        translateCommon={translateCommon}
        language={language}
      />
      {Toast}
      {ToastViewport}
    </div>
  );
}
