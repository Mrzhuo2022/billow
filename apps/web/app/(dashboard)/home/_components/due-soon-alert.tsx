import clsx from "clsx";
import { AlertTriangle, CalendarClock } from "lucide-react";

import type { DecoratedSubscription, HomeTranslator } from "../_constants";

type DueSoonAlertProps = {
  dueSoonSubscriptions: DecoratedSubscription[];
  translateHome: HomeTranslator;
};

export const DueSoonAlert = ({ dueSoonSubscriptions, translateHome }: DueSoonAlertProps) => {
  if (dueSoonSubscriptions.length === 0) {
    return null;
  }

  const hasOverdue = dueSoonSubscriptions.some((s) => s.isOverdue);

  return (
    <section
      className={clsx(
        "rounded-2xl border p-4",
        hasOverdue
          ? "border-destructive/30 bg-destructive/5"
          : "border-amber-500/25 bg-amber-500/5",
      )}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={clsx(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
            hasOverdue ? "bg-destructive/10 text-destructive" : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
          )}
        >
          {hasOverdue ? (
            <AlertTriangle className="h-4 w-4" />
          ) : (
            <CalendarClock className="h-4 w-4" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className={clsx("text-sm font-semibold", hasOverdue ? "text-destructive" : "text-amber-700 dark:text-amber-300")}>
            {translateHome('dueSoonSectionTitle', 'Renewals due soon')}
          </p>
        </div>
        <span
          className={clsx(
            "rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ring-1 ring-inset",
            hasOverdue
              ? "bg-destructive/10 text-destructive ring-destructive/25"
              : "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/25",
          )}
        >
          {dueSoonSubscriptions.length}
        </span>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {dueSoonSubscriptions.slice(0, 4).map((subscription) => (
          <div
            key={`due-soon-${subscription.id}`}
            className={clsx(
              "flex items-center gap-3 rounded-xl px-3 py-2 transition-colors",
              subscription.isOverdue
                ? "bg-destructive/5"
                : "bg-amber-500/5",
            )}
          >
            <div
              className={clsx(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                subscription.isOverdue
                  ? "bg-destructive/10 text-destructive"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
              )}
            >
              <subscription.CategoryIcon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">{subscription.name}</p>
              <p
                className={clsx(
                  "text-[11px] font-semibold",
                  subscription.isOverdue ? "text-destructive" : "text-amber-600 dark:text-amber-400",
                )}
              >
                {subscription.renewalCountdownLabel}
              </p>
            </div>
            <p className="shrink-0 text-xs font-semibold tabular-nums text-foreground/70">
              {subscription.displayAmount}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};
