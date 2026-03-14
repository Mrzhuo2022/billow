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
  const ToggleIcon = subscription.essential ? Star : ShieldCheck;
  const toggleLabel = subscription.essential
    ? translateHome("toggleMarkOptional", "Mark as optional")
    : translateHome("toggleMarkEssential", "Mark as essential");
  const reminderLabel = getReminderLabel(subscription.reminderLeadTimeDays);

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
      {/* Decorative blur */}
      <div
        className={clsx(
          "pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full blur-3xl",
          subscription.isOverdue
            ? "bg-destructive/15"
            : subscription.isDueSoon
              ? "bg-amber-500/15"
              : "bg-primary/10",
        )}
        aria-hidden
      />

      {/* Header: icon + name + menu */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={clsx(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              subscription.isOverdue
                ? "bg-destructive/10 text-destructive"
                : subscription.isDueSoon
                  ? "bg-amber-500/10 text-amber-600"
                  : "bg-primary/12 text-primary",
            )}
          >
            <CategoryIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{subscription.name}</p>
            <p className="text-xs text-muted-foreground">{subscription.categoryLabel}</p>
          </div>
        </div>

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
          <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 ring-1 ring-inset ring-emerald-500/25">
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
                  ? "bg-amber-500/10 text-amber-600 ring-amber-500/25"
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
