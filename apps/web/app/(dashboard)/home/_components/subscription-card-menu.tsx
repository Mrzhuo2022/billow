"use client";

import clsx from "clsx";
import {
  BadgeCheck,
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

type SubscriptionCardMenuProps = {
  subscription: DecoratedSubscription;
  openMenuId: string | null;
  setOpenMenuId: Dispatch<SetStateAction<string | null>>;
  onEdit: (subscription: DecoratedSubscription) => void;
  onToggleEssential: (subscription: DecoratedSubscription) => void;
  onTogglePaid: (subscription: DecoratedSubscription) => void;
  onDelete: (subscription: DecoratedSubscription) => void;
  translateHome: HomeTranslator;
  translateCommon: CommonTranslator;
};

/**
 * The overflow (⋯) menu shared by the list and grid subscription cards.
 * Previously this ~45-line block was duplicated verbatim between
 * subscription-card.tsx and subscription-grid-card.tsx.
 */
export const SubscriptionCardMenu = ({
  subscription,
  // openMenuId is read implicitly via the parent's setOpenMenuId tracking; kept
  // in the prop signature for API symmetry with the list/grid cards.
  openMenuId: _openMenuId,
  setOpenMenuId,
  onEdit,
  onToggleEssential,
  onTogglePaid,
  onDelete,
  translateHome,
  translateCommon,
}: SubscriptionCardMenuProps) => {
  const ToggleIcon = subscription.essential ? Star : ShieldCheck;
  const toggleLabel = subscription.essential
    ? translateHome("toggleMarkOptional", "Mark as optional")
    : translateHome("toggleMarkEssential", "Mark as essential");

  return (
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
          // Visible on touch (no hover) and when open; revealed on hover for pointer users.
          className="h-7 w-7 shrink-0 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:data-[state=open]:opacity-100"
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
  );
};
