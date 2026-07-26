"use client";

import clsx from "clsx";
import { AlertTriangle, BarChart3, BadgeCheck, Layers, Shapes, Wallet } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { AnalyticsCard } from "./_components/analytics-card";
import { CategorySpendVisualizer } from "./_components/category-spend-visualizer";
import { SpendTrendChart } from "./_components/spend-trend-chart";
import { UpcomingRenewals } from "./_components/upcoming-renewals";
import {
  CATEGORY_ICON_MAP,
  CATEGORY_LABEL_MAP,
  CATEGORY_TRANSLATION_KEYS,
  CHART_COLORS,
  getMonthsActive,
  getTimeframeMultiplier,
  MONTHLY_FACTORS,
  SUBSCRIPTION_CATEGORIES,
  TIMEFRAME_VALUES,
  type CategoryStat,
  type PreparedSubscription,
  type ReplacementValues,
  type TimeframeValue,
  type TrendPoint,
} from "./_constants";

import type { Subscription } from "@/lib/subscriptions/types";

import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/hooks/use-currency";
import { useSubscriptions } from "@/hooks/use-subscriptions";
import { createTranslator, type TranslationKeys } from "@/i18n";

export default function AnalyticsPage() {
  const {
    data: subscriptions = [],
    isPending: isLoading,
    error,
    refetch,
  } = useSubscriptions();
  const { format, convert, formatDate, language } = useCurrency();
  const [timeframe, setTimeframe] = useState<TimeframeValue>("month");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const translate = useMemo(() => createTranslator(language), [language]);

  const translateCommon = useCallback(
    <K extends TranslationKeys<"common">>(key: K, fallback: string, replacements?: ReplacementValues) =>
      translate("common", key, fallback, replacements),
    [translate],
  );

  const translateAnalytics = useCallback(
    <K extends TranslationKeys<"analytics">>(key: K, fallback: string, replacements?: ReplacementValues) =>
      translate("analytics", key, fallback, replacements),
    [translate],
  );

  const timeframeLabels = useMemo<Record<TimeframeValue, string>>(
    () => ({
      month: translateAnalytics("timeframeOptionMonth", "This month"),
      year: translateAnalytics("timeframeOptionYear", "This year"),
      all: translateAnalytics("timeframeOptionAll", "All time"),
    }),
    [translateAnalytics],
  );

  const timeframeOptions = useMemo(
    () =>
      TIMEFRAME_VALUES.map((value) => ({
        value,
        label: timeframeLabels[value],
      })),
    [timeframeLabels],
  );

  const analytics = useMemo(() => {
    const now = new Date();
    const filteredSubscriptions =
      categoryFilter === "all"
        ? subscriptions
        : subscriptions.filter((subscription) => subscription.category === categoryFilter);

    if (filteredSubscriptions.length === 0) {
      return {
        totalSpend: 0,
        essentialSpend: 0,
        optionalSpend: 0,
        essentialCount: 0,
        optionalCount: 0,
        categoryStats: [] as CategoryStat[],
        upcomingRenewals: [] as Array<Subscription>,
        filteredCount: 0,
        trendPoints: [] as TrendPoint[],
      };
    }

    let totalSpend = 0;
    let essentialSpend = 0;
    let optionalSpend = 0;
    let essentialCount = 0;
    let optionalCount = 0;

    const categoryTotals = new Map<string, number>();

    const preparedSubscriptions = filteredSubscriptions.map((subscription) => {
      const factor = MONTHLY_FACTORS[subscription.renewalType] ?? 1;
      const normalizedAmount = convert(subscription.amount, subscription.currency);
      const monthlyValue = normalizedAmount * factor;
      const multiplier = getTimeframeMultiplier(timeframe, subscription.createdAt ?? null, now);
      const periodValue = monthlyValue * multiplier;

      totalSpend += periodValue;

      if (subscription.essential) {
        essentialSpend += periodValue;
        essentialCount += 1;
      } else {
        optionalSpend += periodValue;
        optionalCount += 1;
      }

      categoryTotals.set(
        subscription.category,
        (categoryTotals.get(subscription.category) ?? 0) + periodValue,
      );

      const createdDate = subscription.createdAt ? new Date(subscription.createdAt) : null;
      const validCreatedDate = createdDate && !Number.isNaN(createdDate.getTime()) ? createdDate : null;

      return {
        monthlyValue,
        createdAt: validCreatedDate,
      } satisfies PreparedSubscription;
    });

    const categoryStats = Array.from(categoryTotals.entries())
      .sort(([, valueA], [, valueB]) => valueB - valueA)
      .map(([category, value], index) => {
        const translationKey = CATEGORY_TRANSLATION_KEYS[category];
        const fallbackLabel = CATEGORY_LABEL_MAP[category] ?? category;
        const label = translationKey ? translateCommon(translationKey, fallbackLabel) : fallbackLabel;
        const Icon = CATEGORY_ICON_MAP[category] ?? Shapes;
        const color = CHART_COLORS[index % CHART_COLORS.length];
        const percentage = totalSpend > 0 ? (value / totalSpend) * 100 : 0;

        return {
          category,
          label,
          value,
          percentage,
          Icon,
          color,
        } satisfies CategoryStat;
      });

    const upcomingRenewals = filteredSubscriptions
      .filter((subscription) => Boolean(subscription.nextRenewalAt))
      .sort((a, b) => {
        if (!a.nextRenewalAt || !b.nextRenewalAt) return 0;
        return new Date(a.nextRenewalAt).getTime() - new Date(b.nextRenewalAt).getTime();
      })
      .slice(0, 4);

    const longestActiveMonths = preparedSubscriptions.reduce((maxMonths, subscription, index) => {
      const monthsActive = getMonthsActive(filteredSubscriptions[index].createdAt ?? null, now);
      return Math.max(maxMonths, monthsActive);
    }, 1);

    const clampMonths = (value: number) => Math.min(Math.max(Math.floor(value), 1), 36);

    let monthsToInclude: number;
    switch (timeframe) {
      case "month":
        monthsToInclude = clampMonths(Math.min(6, longestActiveMonths));
        break;
      case "year":
        monthsToInclude = clampMonths(Math.min(12, longestActiveMonths));
        break;
      case "all":
      default:
        monthsToInclude = clampMonths(longestActiveMonths);
        break;
    }

    const trendPoints: TrendPoint[] = Array.from({ length: monthsToInclude }).map((_, index) => {
      const monthOffset = monthsToInclude - 1 - index;
      const bucketDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1);
      const bucketEnd = new Date(bucketDate.getFullYear(), bucketDate.getMonth() + 1, 0, 23, 59, 59, 999);

      const value = preparedSubscriptions.reduce((sum, subscription) => {
        if (subscription.createdAt && subscription.createdAt > bucketEnd) {
          return sum;
        }
        return sum + subscription.monthlyValue;
      }, 0);

      return {
        date: bucketDate,
        value,
      } satisfies TrendPoint;
    });

    return {
      totalSpend,
      essentialSpend,
      optionalSpend,
      essentialCount,
      optionalCount,
      categoryStats,
      upcomingRenewals,
      filteredCount: filteredSubscriptions.length,
      trendPoints,
    };
  }, [subscriptions, timeframe, categoryFilter, convert, translateCommon]);

  const timeframeLabel = timeframeLabels[timeframe];
  const hasAnySubscriptions = subscriptions.length > 0;
  const hasFilteredData = analytics.filteredCount > 0;
  const analyticsTitle = translateAnalytics("title", "Analytics");
  const analyticsDescription = translateAnalytics(
    "description",
    "Monitor total spend, highlight essentials, and stay ahead of upcoming renewals. All values respect your selected currency for apples-to-apples comparisons.",
  );
  const categoryFilterLabel = translateAnalytics("categoryFilterLabel", "Category");
  const loadingLabel = translateAnalytics("loadingState", "Crunching the latest numbers…");
  const errorTitle = translateAnalytics("errorTitle", "Couldn't load analytics");
  const noSubscriptionsTitle = translateAnalytics("noSubscriptionsStateTitle", "No subscriptions yet");
  const noSubscriptionsLabel = translateAnalytics(
    "noSubscriptionsState",
    "Go to Home to add subscriptions and unlock analytics.",
  );
  const noFilteredDataTitle = translateAnalytics("noFilteredDataStateTitle", "No data for these filters");
  const noFilteredDataLabel = translateAnalytics(
    "noFilteredDataState",
    "Adjust the timeframe or category to explore spending insights.",
  );
  const allCategoriesLabel = translateCommon("allCategories", "All categories");
  const retryLabel = translateCommon("retry", "Retry");
  const duePrefix = translateCommon("duePrefix", "Due ");
  const categoriesLabelFormatter = useCallback(
    (count: number) => translateAnalytics("chartInnerCategoriesLabel", `${count} categories`, { count }),
    [translateAnalytics],
  );
  const subscriptionCountFormatter = useCallback(
    (count: number) => translateAnalytics("cardSubscriptionCount", `${count} subscriptions`, { count }),
    [translateAnalytics],
  );
  const categoryAllocationTitle = translateAnalytics("categoryAllocationTitle", "Category allocation");
  const categoryAllocationDescription = translateAnalytics(
    "categoryAllocationDescription",
    "Visualize how each subscription category contributes to your total spend for the selected timeframe.",
  );
  const categoryAllocationEmpty = translateAnalytics(
    "categoryAllocationEmpty",
    "Spend data by category will appear once you add subscriptions that match the selected filters.",
  );
  const chartAriaLabel = translateAnalytics("chartAriaLabel", "Spend distribution donut chart");
  const chartInnerTotalLabel = translateAnalytics("chartInnerTotalLabel", "Total");
  const upcomingRenewalsTitle = translateAnalytics("upcomingRenewalsTitle", "Upcoming renewals");
  const upcomingRenewalsEmpty = translateAnalytics(
    "upcomingRenewalsEmpty",
    "No renewal dates yet. Add them in the Home tab to stay informed.",
  );
  const spendTrendTitle = translateAnalytics("spendTrendTitle", "Spend trend");
  const spendTrendDescription = translateAnalytics(
    "spendTrendDescription",
    "Monthly spend over time for subscriptions that match your current filters.",
  );
  const spendTrendEmpty = translateAnalytics(
    "spendTrendEmpty",
    "Add more historical data to see how your spend evolves month over month.",
  );
  const spendTrendChangeLabel = translateAnalytics("spendTrendChangeLabel", "vs previous period");
  const locale = language === "zh" ? "zh-CN" : "en-US";

  return (
    <div className="animate-in space-y-6" data-testid="analytics-dashboard">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">{analyticsTitle}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{analyticsDescription}</p>
      </header>

      <section className="section-card flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {timeframeOptions.map((option) => {
            const isActive = option.value === timeframe;
            return (
              <Button
                key={option.value}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTimeframe(option.value)}
                aria-pressed={isActive}
                className={clsx(
                  "rounded-full border-border/60 px-4 py-1 text-xs font-medium transition-all duration-200",
                  isActive
                    ? "border-primary/50 bg-primary text-primary-foreground shadow"
                    : "bg-background/60 text-muted-foreground hover:border-primary/60 hover:text-foreground",
                )}
              >
                {option.label}
              </Button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">{categoryFilterLabel}</span>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter((event.target as HTMLSelectElement).value)}
            aria-label={categoryFilterLabel}
            className="rounded-full border border-border/40 bg-card/80 backdrop-blur-sm px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:border-primary/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="all">{allCategoriesLabel}</option>
            {SUBSCRIPTION_CATEGORIES.map((category) => {
              const translationKey = CATEGORY_TRANSLATION_KEYS[category.value];
              const label = translationKey ? translateCommon(translationKey, category.label) : category.label;
              return (
                <option key={category.value} value={category.value}>
                  {label}
                </option>
              );
            })}
          </select>
        </div>
      </section>

      {isLoading ? (
        <div className="flex items-center gap-3 py-12 text-sm text-muted-foreground">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          {loadingLabel}
        </div>
      ) : error ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 px-5 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-destructive">{errorTitle}</span>
              <span className="text-xs text-destructive/70">{error.message}</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refetch();
            }}
          >
            {retryLabel}
          </Button>
        </div>
      ) : !hasAnySubscriptions ? (
        <EmptyState
          icon={BarChart3}
          title={noSubscriptionsTitle}
          description={noSubscriptionsLabel}
          variant="plain"
        />
      ) : !hasFilteredData ? (
        <EmptyState
          icon={BarChart3}
          title={noFilteredDataTitle}
          description={noFilteredDataLabel}
          variant="plain"
        />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <AnalyticsCard
              title={translateAnalytics("cardTotalSpendTitle", "Total spend")}
              value={format(analytics.totalSpend)}
              description={timeframeLabel}
              icon={Wallet}
              iconTile="bg-primary/10"
              iconText="text-primary"
              spark={analytics.trendPoints.map((p) => p.value)}
            />
            <AnalyticsCard
              title={translateAnalytics("cardEssentialSpendTitle", "Essential spend")}
              value={format(analytics.essentialSpend)}
              description={subscriptionCountFormatter(analytics.essentialCount)}
              icon={BadgeCheck}
              iconTile="bg-emerald-800/10 dark:bg-emerald-300/10"
              iconText="text-emerald-800 dark:text-emerald-300"
            />
            <AnalyticsCard
              title={translateAnalytics("cardOptionalSpendTitle", "Optional spend")}
              value={format(analytics.optionalSpend)}
              description={subscriptionCountFormatter(analytics.optionalCount)}
              icon={Layers}
              iconTile="bg-blue-800/10 dark:bg-blue-300/10"
              iconText="text-blue-800 dark:text-blue-300"
            />
            <AnalyticsCard
              title={translateAnalytics("cardActiveMixTitle", "Active mix")}
              value={translateAnalytics(
                "activeMixValue",
                `${analytics.essentialCount} essential • ${analytics.optionalCount} optional`,
                {
                  essentialCount: analytics.essentialCount,
                  optionalCount: analytics.optionalCount,
                },
              )}
              description={timeframeLabel}
              icon={Shapes}
              iconTile="bg-stone-600/10 dark:bg-stone-300/10"
              iconText="text-stone-600 dark:text-stone-300"
            />
          </section>

          <SpendTrendChart
            points={analytics.trendPoints}
            formatValue={format}
            title={spendTrendTitle}
            description={spendTrendDescription}
            emptyMessage={spendTrendEmpty}
            locale={locale}
            timeframeLabel={timeframeLabel}
            changeLabel={spendTrendChangeLabel}
          />

          <section className="grid gap-6 xl:grid-cols-[1.7fr,1fr]">
            <CategorySpendVisualizer
              stats={analytics.categoryStats}
              totalSpend={analytics.totalSpend}
              timeframeLabel={timeframeLabel}
              formatValue={format}
              title={categoryAllocationTitle}
              description={categoryAllocationDescription}
              emptyMessage={categoryAllocationEmpty}
              ariaLabel={chartAriaLabel}
              totalLabel={chartInnerTotalLabel}
              categoriesLabel={categoriesLabelFormatter}
            />
            <UpcomingRenewals
              renewals={analytics.upcomingRenewals}
              convertAmount={convert}
              formatValue={format}
              formatDate={formatDate}
              duePrefix={duePrefix}
              title={upcomingRenewalsTitle}
              emptyMessage={upcomingRenewalsEmpty}
            />
          </section>
        </>
      )}
    </div>
  );
}
