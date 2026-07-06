import clsx from "clsx";
import { Shapes } from "lucide-react";

import { getCategoryColor } from "../../home/_constants";
import { CATEGORY_ICON_MAP } from "../_constants";

import type { Subscription } from "@/lib/subscriptions/types";
import type { LucideIcon } from "lucide-react";


type UpcomingRenewalsProps = {
  renewals: Subscription[];
  convertAmount: (amount: number, fromCurrency: string) => number;
  formatValue: (value: number) => string;
  formatDate: (value?: string) => string;
  duePrefix: string;
  title: string;
  emptyMessage: string;
};

export function UpcomingRenewals({
  renewals,
  convertAmount,
  formatValue,
  formatDate,
  duePrefix,
  title,
  emptyMessage,
}: UpcomingRenewalsProps) {
  if (renewals.length === 0) {
    return (
      <article className="section-card text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-2">{emptyMessage}</p>
      </article>
    );
  }

  return (
    <article className="section-card">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      <ul className="mt-4 space-y-3">
        {renewals.map((subscription) => {
          const normalizedAmount = convertAmount(subscription.amount, subscription.currency);
          const formattedAmount = formatValue(normalizedAmount);
          const formattedDate = formatDate(subscription.nextRenewalAt ?? undefined);
          const dateDisplay = subscription.nextRenewalAt ? `${duePrefix}${formattedDate}` : formattedDate;
          const Icon = (CATEGORY_ICON_MAP[subscription.category] ?? Shapes) as LucideIcon;
          const color = getCategoryColor(subscription.category);

          return (
            <li key={subscription.id} className="flex items-center gap-3 text-sm">
              <div
                className={clsx(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  color.tile,
                  color.text,
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{subscription.name}</p>
                <p className="text-xs text-muted-foreground">{dateDisplay}</p>
              </div>
              <span className="shrink-0 text-right text-sm font-semibold tabular-nums">{formattedAmount}</span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
