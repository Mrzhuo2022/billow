"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";

import { createInitialFormValues } from "../_constants";

import { SubscriptionForm } from "./subscription-form";

import type {
  CommonTranslator,
  HomeTranslator,
  ReminderOption,
  SubscriptionFormValues,
} from "../_constants";

import { useCreateSubscription } from "@/hooks/use-subscriptions";
import { logger } from "@/lib/logger";

type ToastFn = (opts: { title: string; description?: string }) => void;

type CreateSubscriptionPanelProps = {
  onClose: () => void;
  reminderOptions: ReminderOption[];
  language: string;
  formatIn: (value: number, currency: string) => string;
  formatDate: (value?: string) => string;
  translateHome: HomeTranslator;
  translateCommon: CommonTranslator;
  toast: ToastFn;
};

/**
 * Owns the create-form state so keystrokes only re-render this subtree —
 * previously the values lived in the page component and every input change
 * re-rendered the whole dashboard (summary, list, charts).
 *
 * Toast notifications are forwarded via the `toast` callback from the parent
 * page (which owns the single ToastViewport) instead of creating a duplicate
 * viewport.
 */
export function CreateSubscriptionPanel({
  onClose,
  reminderOptions,
  language,
  formatIn,
  formatDate,
  translateHome,
  translateCommon,
  toast,
}: CreateSubscriptionPanelProps) {
  const [formValues, setFormValues] = useState<SubscriptionFormValues>(createInitialFormValues);

  const {
    mutateAsync: submitSubscription,
    isPending: isSubmitting,
    error: creationError,
    reset: resetCreation,
  } = useCreateSubscription();

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type === "checkbox") {
      const checkboxFieldName = target.name as "essential" | "autoRenewal";
      setFormValues((previous) => ({ ...previous, [checkboxFieldName]: target.checked }));
      return;
    }
    const fieldName = target.name as keyof Omit<SubscriptionFormValues, "essential" | "autoRenewal">;
    setFormValues((previous) => ({ ...previous, [fieldName]: target.value }));
  };

  const handleIconSelect = (iconValue: string) => {
    setFormValues((previous) => ({ ...previous, icon: iconValue }));
  };

  const handleReminderSelect = (leadTimeDays: number | null) => {
    setFormValues((previous) => ({ ...previous, reminderLeadTimeDays: leadTimeDays }));
  };

  const handleClose = () => {
    resetCreation();
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      await submitSubscription({
        name: formValues.name.trim(),
        category: formValues.category,
        icon: formValues.icon === "auto" ? null : formValues.icon,
        amount: Number.parseFloat(formValues.amount) || 0,
        currency: formValues.currency,
        renewalType: formValues.renewalType,
        nextRenewalAt: formValues.nextRenewalAt
          ? new Date(formValues.nextRenewalAt).toISOString()
          : null,
        essential: formValues.essential,
        autoRenewal: formValues.autoRenewal,
        isPaid: formValues.isPaid,
        createdAt: formValues.startedAt ? new Date(formValues.startedAt).toISOString() : null,
        reminderPreference:
          formValues.reminderLeadTimeDays !== null && formValues.reminderLeadTimeDays !== undefined
            ? { leadTimeDays: formValues.reminderLeadTimeDays }
            : undefined,
      });

      const subscriptionName =
        formValues.name.trim() || translateCommon("subscriptionFallback", "Subscription");
      toast({
        title: translateCommon("statusCreated", "Created"),
        description: translateHome("toastCreateDescription", "{{name}} added", {
          name: subscriptionName,
        }),
      });
      handleClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error("[Home] Failed to create subscription:", message, error);
      toast({
        title: translateCommon("statusFailed", "Failed"),
        description: message || translateHome("toastCreateError", "Could not create subscription"),
      });
    }
  };

  return (
    <SubscriptionForm
      formValues={formValues}
      onChange={handleChange}
      onIconSelect={handleIconSelect}
      onReminderSelect={handleReminderSelect}
      onSubmit={handleSubmit}
      onClose={handleClose}
      isSubmitting={isSubmitting}
      creationError={creationError}
      creationErrorMessage={creationError?.message ?? null}
      reminderOptions={reminderOptions}
      language={language}
      formatIn={formatIn}
      formatDate={formatDate}
      translateHome={translateHome}
      translateCommon={translateCommon}
    />
  );
}
