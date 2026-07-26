"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { createInitialFormValues, getTodayDateInputValue } from "../_constants";

import { EditDialog } from "./edit-dialog";

import type {
  CommonTranslator,
  HomeTranslator,
  ReminderOption,
  Subscription,
  SubscriptionFormValues,
} from "../_constants";

import { useUpdateSubscription } from "@/hooks/use-subscriptions";
import { logger } from "@/lib/logger";
import { listReminderRules } from "@/lib/subscriptions/api";

type ToastFn = (opts: { title: string; description?: string }) => void;

type EditSubscriptionPanelProps = {
  editing: Subscription | null;
  onClose: () => void;
  reminderOptions: ReminderOption[];
  language: string;
  translateHome: HomeTranslator;
  translateCommon: CommonTranslator;
  toast: ToastFn;
};

const toFormValues = (sub: Subscription): SubscriptionFormValues => ({
  name: sub.name,
  category: sub.category,
  icon: sub.icon ?? "auto",
  amount: String(sub.amount),
  currency: sub.currency,
  renewalType: sub.renewalType,
  nextRenewalAt: sub.nextRenewalAt ? sub.nextRenewalAt.slice(0, 10) : "",
  startedAt: sub.createdAt ? sub.createdAt.slice(0, 10) : getTodayDateInputValue(),
  essential: sub.essential,
  autoRenewal: sub.autoRenewal,
  isPaid: sub.isPaid,
  reminderLeadTimeDays: sub.reminderLeadTimeDays ?? null,
});

/**
 * Owns the edit-dialog state (form values + reminder-rule fetch) so dialog
 * keystrokes don't re-render the dashboard page tree.
 *
 * Toast notifications are forwarded via the `toast` callback from the parent
 * page (which owns the single ToastViewport) instead of creating a duplicate
 * viewport.
 */
export function EditSubscriptionPanel({
  editing,
  onClose,
  reminderOptions,
  language,
  translateHome,
  translateCommon,
  toast,
}: EditSubscriptionPanelProps) {
  const [editValues, setEditValues] = useState<SubscriptionFormValues>(createInitialFormValues);
  const editingIdRef = useRef<string | null>(null);
  const { mutateAsync: updateSub } = useUpdateSubscription();

  // Sync form values + fetch the active reminder rule whenever the target
  // subscription changes.
  useEffect(() => {
    if (!editing) {
      editingIdRef.current = null;
      return;
    }
    editingIdRef.current = editing.id;
    setEditValues(toFormValues(editing));

    let cancelled = false;
    (async () => {
      try {
        const rules = await listReminderRules(editing.id);
        if (cancelled || editingIdRef.current !== editing.id) return;
        const activeRule = rules.find((rule) => rule.active);
        setEditValues((previous) => ({
          ...previous,
          reminderLeadTimeDays: activeRule ? activeRule.leadTimeDays : null,
        }));
      } catch (error) {
        logger.error("[Home] Failed to load reminder rules:", error);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [editing]);

  const handleEditChange = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type === "checkbox") {
      const checkboxFieldName = target.name as "essential" | "autoRenewal";
      setEditValues((previous) => ({ ...previous, [checkboxFieldName]: target.checked }));
      return;
    }
    const fieldName = target.name as keyof Omit<SubscriptionFormValues, "essential" | "autoRenewal">;
    setEditValues((previous) => ({ ...previous, [fieldName]: target.value }));
  };

  const handleEditIconSelect = (iconValue: string) => {
    setEditValues((previous) => ({ ...previous, icon: iconValue }));
  };

  const handleEditReminderSelect = (leadTimeDays: number | null) => {
    setEditValues((previous) => ({ ...previous, reminderLeadTimeDays: leadTimeDays }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    try {
      await updateSub({
        id: editing.id,
        input: {
          name: editValues.name.trim(),
          category: editValues.category,
          icon: editValues.icon === "auto" ? null : editValues.icon,
          amount: Number.parseFloat(editValues.amount) || 0,
          currency: editValues.currency,
          renewalType: editValues.renewalType,
          nextRenewalAt: editValues.nextRenewalAt
            ? new Date(editValues.nextRenewalAt).toISOString()
            : null,
          createdAt: editValues.startedAt ? new Date(editValues.startedAt).toISOString() : null,
          essential: editValues.essential,
          autoRenewal: editValues.autoRenewal,
          reminderLeadTimeDays: editValues.reminderLeadTimeDays,
        },
      });
      toast({
        title: translateCommon("statusSaved", "Saved"),
        description: translateHome("toastUpdateDescription", "Subscription updated"),
      });
      onClose();
    } catch {
      toast({
        title: translateCommon("statusFailed", "Failed"),
        description: translateHome("toastUpdateFailed", "Update failed"),
      });
    }
  };

  return (
    <EditDialog
      editing={editing}
      editValues={editValues}
      onEditChange={handleEditChange}
      onEditIconSelect={handleEditIconSelect}
      onEditReminderSelect={handleEditReminderSelect}
      onClose={onClose}
      onSubmit={handleSubmit}
      reminderOptions={reminderOptions}
      translateHome={translateHome}
      translateCommon={translateCommon}
      language={language}
    />
  );
}
