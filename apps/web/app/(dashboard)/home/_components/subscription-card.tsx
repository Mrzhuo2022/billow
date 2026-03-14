"use client";

import clsx from "clsx";
import {
  BadgeCheck,
  BellRing,
  CalendarDays,
  MoreHorizontal,
  PencilLine,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";

import type { CommonTranslator, DecoratedSubscription, HomeTranslator } from "../_constants";
import type { Dispatch, SetStateAction } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
}: SubscriptionCardProps) => {
  const CategoryIcon = subscription.CategoryIcon;
  const ToggleIcon = subscription.essential ? Star : ShieldCheck;
  const toggleLabel = subscription.essential
    ? translateHome("toggleMarkOptional", "Mark as optional")
    : translateHome("toggleMarkEssential", "Mark as essential");
  const countdownLabel = subscription.renewalCountdownLabel;

  const accentColor = subscription.isOverdue
    ? "border-l-destructive"
    : subscription.isDueSoon
      ? "border-l-amber-500"
      : subscription.essential
        ? "border-l-emerald-500"
        : "border-l-transparent";

  return (
    <div
      data-testid={`subscription-card-${toTestId(subscription.name)}`}
      className={clsx(
        "group relative flex items-center gap-3 overflow-hidden rounded-xl border border-border/40 border-l-[3px] bg-card/90 backdrop-blur-sm px-3 py-3.5 transition-all duration-200 sm:gap-4 sm:px-4",
        accentColor,
        openMenuId === subscription.id
          ? "shadow-lg"
          : "hover:shadow-md hover:border-border/60 hover:-translate-y-px",
      )}
    >
      {/* Icon */}
      <div
        className={clsx(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
          subscription.isOverdue
            ? "bg-destructive/10 text-destructive"
            : subscription.isDueSoon
              ? "bg-amber-500/10 text-amber-600"
              : "bg-primary/8 text-primary",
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
            <span className="inline-flex h-4 shrink-0 items-center rounded bg-emerald-500/15 px-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
              ★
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
                  subscription.isDueSoon && "text-amber-600",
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
              <span>{subscription.nextRenewalAt.slice(0, 10)}</span>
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
      <DropdownMenu
        onOpenChange={(open: boolean) => {
          setOpenMenuId((previous) => {
            if (open) return subscription.id;
            return previous === subscription.id ? null : previous;
          });
        }}
      >
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={translateCommon("more", "More")}
            className="h-7 w-7 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="gap-2" onSelect={() => onEdit(subscription)}>
            <PencilLine className="h-4 w-4 text-muted-foreground" />
            {translateCommon("edit", "Edit")}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onSelect={() => onToggleEssential(subscription)}>
            <ToggleIcon className="h-4 w-4 text-muted-foreground" />
            {toggleLabel}
          </DropdownMenuItem>
          <DropdownMenuItem className="gap-2" onSelect={() => onTogglePaid(subscription)}>
            <BadgeCheck
              className={clsx("h-4 w-4", subscription.isPaid ? "text-primary" : "text-muted-foreground")}
            />
            {subscription.isPaid
              ? translateHome("markAsUnpaid", "Mark as unpaid")
              : translateHome("markAsPaid", "Mark as paid")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="gap-2 text-destructive focus:text-destructive"
            onSelect={() => onDelete(subscription)}
          >
            <Trash2 className="h-4 w-4" />
            {translateCommon("delete", "Delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
