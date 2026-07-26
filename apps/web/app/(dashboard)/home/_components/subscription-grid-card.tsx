"use client";

import clsx from "clsx";
import { BellRing, CalendarDays } from "lucide-react";

import { getAccentVisual, getCategoryColor } from "../_constants";

import { SubscriptionCardMenu } from "./subscription-card-menu";

import type { CommonTranslator, DecoratedSubscription, HomeTranslator } from "../_constants";
import type { Dispatch, SetStateAction } from "react";

import { toTestId } from "@/lib/subscriptions/utils";

type SubscriptionGridCardProps = {
  subscription: DecoratedSubscription;
  openMenuId: string | null;
  setOpenMenuId: Dispatch<SetStateAction<string | null>>;
  onEdit: (subscription: DecoratedSubscription) => void;
  onToggleEssential: (subscription: DecoratedSubscription) => void;
  onTogglePaid: (subscription: DecoratedSubscription) => void;
  onDelete: (subscription: DecoratedSubscription) => void;
  translateHome: HomeTranslator;
  translateCommon: CommonTranslator;
  formatDate: (date?: string) => string;
  getReminderLabel: (leadTimeDays: number | null | undefined) => string;
};

export const SubscriptionGridCard = ({
  subscription,
  openMenuId,
  setOpenMenuId,
  onEdit,
  onToggleEssential,
  onTogglePaid,
  onDelete,
  translateHome,
  translateCommon,
  formatDate,
  getReminderLabel,
}: SubscriptionGridCardProps) => {
  const CategoryIcon = subscription.CategoryIcon;
  const reminderLabel = getReminderLabel(subscription.reminderLeadTimeDays);
  const visual = getAccentVisual(subscription);
  // The decorative blob falls back to the category color when there's no
  // status override, so even healthy cards get a per-category tint.
  const blobColor = subscription.isOverdue
    ? "bg-destructive/15"
    : subscription.isDueSoon
      ? "bg-amber-700/10 dark:bg-amber-300/10"
      : getCategoryColor(subscription.category).blob;

  return (
    <div
      data-testid={`subscription-grid-card-${toTestId(subscription.name)}`}
      className={clsx(
        "group relative overflow-hidden rounded-2xl border border-border/40 bg-gradient-to-br from-card via-card to-background/80 p-5 transition-all duration-200",
        openMenuId === subscription.id
          ? "shadow-lg"
          : "hover:shadow-md hover:border-border/60 hover:-translate-y-0.5",
      )}
    >
      {/* Decorative blur — category-tinted for rhythm */}
      <div
        className={clsx(
          "pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full blur-3xl",
          blobColor,
        )}
        aria-hidden
      />

      {/* Header: icon + name + menu */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={clsx(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              visual.tile,
              visual.text,
            )}
          >
            <CategoryIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{subscription.name}</p>
            <p className="text-xs text-muted-foreground">{subscription.categoryLabel}</p>
          </div>
        </div>

        <SubscriptionCardMenu
          subscription={subscription}
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
          onEdit={onEdit}
          onToggleEssential={onToggleEssential}
          onTogglePaid={onTogglePaid}
          onDelete={onDelete}
          translateHome={translateHome}
          translateCommon={translateCommon}
        />
      </div>

      {/* Amount + details */}
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-muted-foreground">{translateCommon("plannedSpend", "Planned spend")}</dt>
          <dd className="font-semibold tabular-nums">{subscription.displayAmount}</dd>
        </div>
        {subscription.nextRenewalAt && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <dt className="flex items-center gap-1">
              <CalendarDays className="h-3 w-3" />
              {translateCommon("nextRenewal", "Next renewal")}
            </dt>
            <dd>{formatDate(subscription.nextRenewalAt)}</dd>
          </div>
        )}
      </dl>

      {/* Tags */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {subscription.essential && (
          <span className="rounded-full bg-emerald-800/10 dark:bg-emerald-300/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 ring-1 ring-inset ring-emerald-800/20 dark:ring-emerald-300/20">
            ★ {translateCommon("essentialChip", "Essential")}
          </span>
        )}
        <span className="rounded-full bg-muted/50 px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground ring-1 ring-inset ring-muted-foreground/20">
          {subscription.renewalTypeLabel}
        </span>
        {subscription.renewalCountdownLabel && (
          <span
            className={clsx(
              "rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset",
              subscription.isOverdue
                ? "bg-destructive/10 text-destructive ring-destructive/25"
                : subscription.isDueSoon
                  ? "bg-amber-700/10 dark:bg-amber-300/10 text-amber-800 dark:text-amber-300 ring-amber-700/20 dark:ring-amber-300/20"
                  : "bg-muted/40 text-muted-foreground ring-muted-foreground/20",
            )}
          >
            {subscription.renewalCountdownLabel}
          </span>
        )}
        {subscription.reminderLeadTimeDays != null && (
          <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary ring-1 ring-inset ring-primary/25">
            <BellRing className="h-3 w-3" />
            {reminderLabel}
          </span>
        )}
      </div>
    </div>
  );
};
