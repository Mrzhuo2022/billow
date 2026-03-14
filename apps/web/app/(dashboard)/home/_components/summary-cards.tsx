import { BadgeCheck, CalendarDays, Coins } from "lucide-react";

import type { CommonTranslator, HomeTranslator } from "../_constants";

type SummaryData = {
  totalDisplay: string;
  essentialCount: number;
  totalCount: number;
  nextRenewalLabel: string;
  nextRenewalName: string | null;
  nextRenewalCountdown: string | null;
  dueSoonCount: number;
  overdueCount: number;
};

type SummaryCardsProps = {
  summary: SummaryData;
  translateHome: HomeTranslator;
  translateCommon: CommonTranslator;
};

export const SummaryCards = ({ summary, translateHome, translateCommon }: SummaryCardsProps) => (
  <section className="grid gap-3 sm:grid-cols-3">
    <article className="stat-card flex items-center gap-3.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-primary/5">
        <Coins className="h-5 w-5 text-primary" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-muted-foreground">
          {translateHome('summaryMonthlySpendTitle', 'Monthly spend (RMB)')}
        </p>
        <p className="truncate text-2xl font-bold tabular-nums tracking-tight" data-testid="summary-total">
          {summary.totalDisplay}
        </p>
      </div>
    </article>

    <article className="stat-card flex items-center gap-3.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/15 to-emerald-500/5">
        <BadgeCheck className="h-5 w-5 text-emerald-500" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">
          {translateHome('summaryEssentialTitle', 'Essential items')}
        </p>
        <p className="text-2xl font-bold tabular-nums tracking-tight" data-testid="summary-essential">
          {summary.essentialCount}<span className="text-muted-foreground/40">/{summary.totalCount}</span>
        </p>
      </div>
    </article>

    <article className="stat-card flex items-center gap-3.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-primary/5">
        <CalendarDays className="h-5 w-5 text-primary" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">
          {translateCommon('nextRenewal', 'Next renewal')}
        </p>
        <p className="truncate text-sm font-semibold" data-testid="summary-next-renewal">
          {summary.nextRenewalName
            ? `${summary.nextRenewalName} · ${summary.nextRenewalLabel}`
            : summary.nextRenewalLabel}
        </p>
      </div>
    </article>
  </section>
);
