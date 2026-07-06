import clsx from "clsx";
import { ArrowDownRight, ArrowUpRight, BadgeCheck, CalendarDays, Coins } from "lucide-react";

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

export const SummaryCards = ({ summary, translateHome, translateCommon }: SummaryCardsProps) => {
  // Surface due-soon / overdue counts as a delta pill on the hero card so the
  // most attention-worthy signal rides on the most prominent surface.
  const attentionCount = summary.overdueCount + summary.dueSoonCount;
  const hasAttention = attentionCount > 0;

  return (
    <section className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
      {/* Hero: monthly spend — larger, gradient, carries the primary number */}
      <article className="stat-card relative overflow-hidden bg-gradient-to-br from-primary/8 via-card to-card">
        <div
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-primary/10 blur-3xl"
          aria-hidden
        />
        <div className="relative flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5">
            <Coins className="h-6 w-6 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {translateHome('summaryMonthlySpendTitle', 'Monthly spend')}
            </p>
            <p
              className="truncate text-3xl font-bold tabular-nums tracking-tight"
              data-testid="summary-total"
            >
              {summary.totalDisplay}
            </p>
          </div>
          {hasAttention && (
            <span
              className={clsx(
                'ml-auto hidden shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset sm:inline-flex',
                summary.overdueCount > 0
                  ? 'bg-destructive/10 text-destructive ring-destructive/25'
                  : 'bg-amber-500/10 text-amber-600 ring-amber-500/25',
              )}
            >
              {summary.overdueCount > 0 ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {attentionCount}
            </span>
          )}
        </div>
      </article>

      {/* Essential items */}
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

      {/* Next renewal */}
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
};
