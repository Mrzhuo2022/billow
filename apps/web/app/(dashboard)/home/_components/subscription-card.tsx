"use client";

import clsx from "clsx";
import { BellRing, CalendarDays } from "lucide-react";

import { getAccentVisual } from "../_constants";

import { SubscriptionCardMenu } from "./subscription-card-menu";

import type { CommonTranslator, DecoratedSubscription, HomeTranslator } from "../_constants";
import type { Dispatch, SetStateAction } from "react";

import { toTestId } from "@/lib/subscriptions/utils";

type SubscriptionCardProps = {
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

export const SubscriptionCard = ({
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
}: SubscriptionCardProps) => {
  const CategoryIcon = subscription.CategoryIcon;
  const countdownLabel = subscription.renewalCountdownLabel;
  const visual = getAccentVisual(subscription);

  return (
    <div
      data-testid={`subscription-card-${toTestId(subscription.name)}`}
      className={clsx(
        "group relative flex items-center gap-3 overflow-hidden rounded-xl border border-border/40 border-l-[3px] bg-card/90 backdrop-blur-sm px-3 py-3.5 transition-all duration-200 sm:gap-4 sm:px-4",
        visual.accent,
        openMenuId === subscription.id
          ? "shadow-lg"
          : "hover:shadow-md hover:border-border/60 hover:-translate-y-px hover:bg-card",
      )}
    >
      {/* Icon — tinted by status then category for visual rhythm */}
      <div
        className={clsx(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
          visual.tile,
          visual.text,
        )}
      >
        <CategoryIcon className="h-5 w-5" />
      </div>

      {/* Name + meta */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="truncate text-sm font-semibold leading-snug" title={subscription.name}>
            {subscription.name}
          </h2>
          {subscription.essential && (
            <span className="inline-flex shrink-0 items-center rounded bg-emerald-800/10 dark:bg-emerald-300/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              ★ {translateCommon("essentialChip", "Essential")}
            </span>
          )}
          {subscription.reminderLeadTimeDays != null && (
            <BellRing className="h-3 w-3 shrink-0 text-primary/50" />
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span>{subscription.renewalTypeLabel}</span>
          {countdownLabel && (
            <>
              <span className="text-border">·</span>
              <span
                className={clsx(
                  subscription.isOverdue && "text-destructive",
                  subscription.isDueSoon && "text-amber-800 dark:text-amber-300",
                )}
              >
                {countdownLabel}
              </span>
            </>
          )}
          {subscription.nextRenewalAt && (
            <>
              <span className="text-border">·</span>
              <CalendarDays className="h-3 w-3 shrink-0" />
              <span>{formatDate(subscription.nextRenewalAt)}</span>
            </>
          )}
        </div>
      </div>

      {/* Amount */}
      <p
        data-testid="subscription-amount"
        className="shrink-0 text-right text-base font-semibold tabular-nums tracking-tight"
      >
        {subscription.displayAmount}
      </p>

      {/* Actions */}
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
  );
};
