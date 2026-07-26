"use client";

import clsx from "clsx";
import { useMemo } from "react";

import {
  TREND_CHART_GRADIENT_ID,
  TREND_CHART_LINE_COLOR,
  TREND_CHART_PADDING,
  TREND_CHART_VIEWBOX,
  type TrendPoint,
} from "../_constants";

type SpendTrendChartProps = {
  points: TrendPoint[];
  formatValue: (value: number) => string;
  title: string;
  description: string;
  emptyMessage: string;
  locale: string;
  timeframeLabel: string;
  changeLabel: string;
};

export function SpendTrendChart({
  points,
  formatValue,
  title,
  description,
  emptyMessage,
  locale,
  timeframeLabel,
  changeLabel,
}: SpendTrendChartProps) {
  const chartPoints = useMemo(() => {
    if (points.length === 0) {
      return [] as Array<TrendPoint & { label: string }>;
    }
    const formatter = new Intl.DateTimeFormat(locale, {
      month: "short",
      year: points.length > 6 ? "2-digit" : "numeric",
    });
    return points.map((point) => ({
      ...point,
      label: formatter.format(point.date),
    }));
  }, [points, locale]);

  const latestValue = chartPoints.at(-1)?.value ?? 0;
  const previousValue = chartPoints.length > 1 ? chartPoints.at(-2)?.value ?? null : null;
  const deltaValue = typeof previousValue === "number" ? latestValue - previousValue : null;
  const deltaPercent =
    typeof previousValue === "number" && previousValue !== 0
      ? (deltaValue ?? 0) / previousValue
      : null;

  const deltaValueLabel =
    deltaValue === null
      ? null
      : `${deltaValue >= 0 ? "+" : "-"}${formatValue(Math.abs(deltaValue))}`;
  const deltaPercentLabel =
    deltaPercent === null
      ? null
      : `${deltaPercent >= 0 ? "+" : "-"}${(Math.abs(deltaPercent) * 100).toFixed(1)}%`;
  const deltaDirection = deltaValue ?? 0;

  const hasSeries = chartPoints.length >= 2;
  const chartAreaWidth = TREND_CHART_VIEWBOX.width - TREND_CHART_PADDING.left - TREND_CHART_PADDING.right;
  const chartAreaHeight = TREND_CHART_VIEWBOX.height - TREND_CHART_PADDING.top - TREND_CHART_PADDING.bottom;
  const baselineY = TREND_CHART_VIEWBOX.height - TREND_CHART_PADDING.bottom;

  const coordinates = useMemo(() => {
    if (!hasSeries) {
      return [] as Array<{ x: number; y: number; label: string; value: number }>;
    }

    const maxValue = chartPoints.reduce((max, point) => Math.max(max, point.value), 0);
    const scaledMax = maxValue === 0 ? 1 : maxValue;

    return chartPoints.map((point, index) => {
      const progress = chartPoints.length > 1 ? index / (chartPoints.length - 1) : 0;
      const x = TREND_CHART_PADDING.left + progress * chartAreaWidth;
      const ratio = Math.min(Math.max(point.value / scaledMax, 0), 1);
      const y = TREND_CHART_PADDING.top + (1 - ratio) * chartAreaHeight;
      return {
        x,
        y,
        label: point.label,
        value: point.value,
      };
    });
  }, [chartAreaHeight, chartAreaWidth, chartPoints, hasSeries]);

  const linePath = useMemo(() => {
    if (coordinates.length === 0) {
      return "";
    }
    const segments = coordinates.map((point) => `${point.x} ${point.y}`).join(" L ");
    return `M ${segments}`;
  }, [coordinates]);

  const areaPath = useMemo(() => {
    if (coordinates.length === 0) {
      return "";
    }
    const head = `${coordinates[0].x} ${baselineY}`;
    const body = coordinates.map((point) => `${point.x} ${point.y}`).join(" L ");
    const tail = `${coordinates.at(-1)?.x ?? coordinates[0].x} ${baselineY}`;
    return `M ${head} L ${body} L ${tail} Z`;
  }, [baselineY, coordinates]);

  const labelEvery = coordinates.length > 0 ? Math.max(1, Math.ceil(coordinates.length / 8)) : 1;

  return (
    <article className="rounded-2xl border border-border/40 bg-card/70 backdrop-blur-sm p-6 shadow-sm transition-all duration-300 hover:shadow-md">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="rounded-full bg-muted/40 px-2 py-1 text-[11px] uppercase tracking-wide">
            {timeframeLabel}
          </span>
          <span className="text-sm font-semibold text-foreground">{formatValue(latestValue)}</span>
          {deltaValueLabel ? (
            <span
              className={clsx(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                deltaDirection > 0
                  ? "bg-emerald-800/10 dark:bg-emerald-300/10 text-emerald-800 dark:text-emerald-300"
                  : deltaDirection < 0
                    ? "bg-destructive/10 text-destructive"
                    : "bg-muted/50 text-muted-foreground",
              )}
            >
              {changeLabel} {deltaValueLabel}
              {deltaPercentLabel ? ` (${deltaPercentLabel})` : ""}
            </span>
          ) : null}
        </div>
      </header>

      {hasSeries && coordinates.length > 0 ? (
        <div className="mt-6">
          <svg
            viewBox={`0 0 ${TREND_CHART_VIEWBOX.width} ${TREND_CHART_VIEWBOX.height}`}
            className="h-64 w-full"
            role="img"
            aria-label={title}
          >
            <defs>
              <linearGradient id={TREND_CHART_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={TREND_CHART_LINE_COLOR} stopOpacity="0.38" />
                <stop offset="100%" stopColor={TREND_CHART_LINE_COLOR} stopOpacity="0" />
              </linearGradient>
            </defs>
            <line
              x1={TREND_CHART_PADDING.left}
              y1={baselineY}
              x2={TREND_CHART_VIEWBOX.width - TREND_CHART_PADDING.right}
              y2={baselineY}
              stroke="rgba(148, 163, 184, 0.35)"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            <path d={areaPath} fill={`url(#${TREND_CHART_GRADIENT_ID})`} opacity={0.85} />
            <path
              d={linePath}
              fill="none"
              stroke={TREND_CHART_LINE_COLOR}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {coordinates.map((point, index) => (
              <circle
                key={`trend-point-${index}`}
                cx={point.x}
                cy={point.y}
                r={4}
                fill={TREND_CHART_LINE_COLOR}
                stroke="rgba(15, 23, 42, 0.55)"
                strokeWidth={1.2}
              />
            ))}
            {coordinates.map((point, index) => {
              if (index % labelEvery !== 0 && index !== coordinates.length - 1) {
                return null;
              }
              return (
                <text
                  key={`trend-label-${index}`}
                  x={point.x}
                  y={baselineY + 20}
                  textAnchor="middle"
                  fontSize={10}
                  fill="rgba(100, 116, 139, 0.95)"
                >
                  {point.label}
                </text>
              );
            })}
          </svg>
        </div>
      ) : (
        <p className="mt-6 rounded-xl border border-border/60 bg-background/60 px-4 py-6 text-sm text-muted-foreground">
          {emptyMessage}
        </p>
      )}
    </article>
  );
}
