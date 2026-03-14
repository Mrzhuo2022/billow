import type { Subscription } from "@/lib/subscriptions/types";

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
      <ul className="mt-4 space-y-4">
        {renewals.map((subscription) => {
          const normalizedAmount = convertAmount(subscription.amount, subscription.currency);
          const formattedAmount = formatValue(normalizedAmount);
          const formattedDate = formatDate(subscription.nextRenewalAt ?? undefined);
          const dateDisplay = subscription.nextRenewalAt ? `${duePrefix}${formattedDate}` : formattedDate;

          return (
            <li key={subscription.id} className="flex items-center justify-between gap-4 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{subscription.name}</p>
                <p className="text-muted-foreground">{dateDisplay}</p>
              </div>
              <span className="shrink-0 text-right text-sm font-semibold">{formattedAmount}</span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
