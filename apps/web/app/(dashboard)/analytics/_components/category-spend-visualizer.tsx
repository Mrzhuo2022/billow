"use client";

import clsx from "clsx";
import { useEffect, useMemo, useState } from "react";

import {
  CHART_CENTER,
  CHART_INNER_RADIUS,
  CHART_INSET_PERCENT,
  CHART_RADIUS,
  CHART_SEGMENT_SHADOW_ID,
  CHART_SEGMENT_STROKE,
  CHART_SEGMENT_STROKE_COLOR,
  CHART_VIEWBOX_SIZE,
  describeArc,
  getTooltipCoordinates,
  type CategoryStat,
  type HoveredSegment,
} from "../_constants";

type CategorySpendVisualizerProps = {
  stats: CategoryStat[];
  totalSpend: number;
  timeframeLabel: string;
  formatValue: (value: number) => string;
  title: string;
  description: string;
  emptyMessage: string;
  ariaLabel: string;
  totalLabel: string;
  categoriesLabel: (count: number) => string;
};

export function CategorySpendVisualizer({
  stats,
  totalSpend,
  timeframeLabel,
  formatValue,
  title,
  description,
  emptyMessage,
  ariaLabel,
  totalLabel,
  categoriesLabel,
}: CategorySpendVisualizerProps) {
  const [isReady, setIsReady] = useState(false);
  const [hoveredSegment, setHoveredSegment] = useState<HoveredSegment>(null);

  useEffect(() => {
    if (stats.length === 0 || totalSpend <= 0) {
      setIsReady(false);
      setHoveredSegment(null);
      return;
    }
    setIsReady(false);
    setHoveredSegment(null);
    const timer = setTimeout(() => setIsReady(true), 120);
    return () => clearTimeout(timer);
  }, [stats, totalSpend, timeframeLabel]);

  const segments = useMemo(() => {
    if (stats.length === 0 || totalSpend <= 0) {
      return [] as Array<NonNullable<HoveredSegment>>;
    }

    const rawSegments = stats.map((stat) => ({
      stat,
      sweep: Math.max(1.5, (Math.max(stat.percentage, 0) / 100) * 360),
    }));
    const totalSweep = rawSegments.reduce((sum, segment) => sum + segment.sweep, 0);
    const scale = totalSweep > 0 ? 360 / totalSweep : 0;

    let currentAngle = 0;
    return rawSegments.map((segment, index) => {
      const adjustedSweep = segment.sweep * scale;
      const startAngle = currentAngle;
      let endAngle = startAngle + adjustedSweep;
      if (index === rawSegments.length - 1 || endAngle > 360) {
        endAngle = 360;
      }
      const midAngle = startAngle + (endAngle - startAngle) / 2;
      currentAngle = endAngle;
      return {
        stat: segment.stat,
        startAngle,
        endAngle,
        midAngle,
      } satisfies NonNullable<HoveredSegment>;
    });
  }, [stats, totalSpend]);

  const segmentsByCategory = useMemo(() => {
    const map = new Map<string, NonNullable<HoveredSegment>>();
    segments.forEach((segment) => {
      map.set(segment.stat.category, segment);
    });
    return map;
  }, [segments]);

  if (stats.length === 0 || totalSpend <= 0) {
    return (
      <article className="rounded-2xl border border-dashed border-border/60 bg-background/40 p-6 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-2">{emptyMessage}</p>
      </article>
    );
  }

  const tooltip = hoveredSegment ? getTooltipCoordinates(hoveredSegment.midAngle) : null;

  return (
    <article className="flex flex-col gap-6 rounded-2xl border border-border/40 bg-card/70 backdrop-blur-sm p-6 shadow-sm">
      <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-center lg:gap-10">
        <div className="relative h-64 w-64 shrink-0">
          <svg
            viewBox={`0 0 ${CHART_VIEWBOX_SIZE} ${CHART_VIEWBOX_SIZE}`}
            className={clsx(
              "h-full w-full transition-all duration-700 ease-out",
              isReady ? "opacity-100" : "opacity-0 scale-95",
            )}
            role="img"
            aria-label={ariaLabel}
          >
            <defs>
              <filter id={CHART_SEGMENT_SHADOW_ID} x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="rgba(15,23,42,0.15)" />
              </filter>
              {segments.map((segment) => (
                <linearGradient
                  key={segment.stat.category}
                  id={`segment-gradient-${segment.stat.category}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={segment.stat.color} stopOpacity="0.78" />
                  <stop offset="100%" stopColor={segment.stat.color} stopOpacity="1" />
                </linearGradient>
              ))}
            </defs>
            <circle
              cx={CHART_CENTER}
              cy={CHART_CENTER}
              r={CHART_INNER_RADIUS}
              fill="rgba(148, 163, 184, 0.08)"
              stroke="rgba(148, 163, 184, 0.18)"
              strokeWidth={1}
            />
            {segments.map((segment) => {
              const path = describeArc(
                CHART_CENTER,
                CHART_CENTER,
                CHART_RADIUS,
                CHART_INNER_RADIUS,
                segment.startAngle,
                segment.endAngle,
              );
              const isActive = hoveredSegment
                ? hoveredSegment.stat.category === segment.stat.category
                : true;
              const gradientId = `segment-gradient-${segment.stat.category}`;
              return (
                <path
                  key={segment.stat.category}
                  d={path}
                  fill={`url(#${gradientId})`}
                  opacity={isActive ? 0.98 : 0.72}
                  stroke={CHART_SEGMENT_STROKE_COLOR}
                  strokeWidth={CHART_SEGMENT_STROKE}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  filter={isActive ? `url(#${CHART_SEGMENT_SHADOW_ID})` : undefined}
                  className="cursor-pointer transition-all duration-300"
                  onMouseEnter={() => setHoveredSegment(segment)}
                  onMouseMove={() => setHoveredSegment(segment)}
                  onMouseLeave={() => setHoveredSegment(null)}
                />
              );
            })}
          </svg>
          <div
            className="pointer-events-none absolute flex flex-col items-center justify-center rounded-full bg-background/95 text-center shadow-[inset_0_16px_26px_rgba(15,23,42,0.06)] ring-1 ring-border/50"
            style={{ inset: `calc(${CHART_INSET_PERCENT}% + 6px)` }}
          >
            <span className="text-[8px] uppercase tracking-[0.34em] text-muted-foreground">{totalLabel}</span>
            <span className="mt-0.5 text-[10px] font-medium text-muted-foreground">{timeframeLabel}</span>
            <span className="mt-2 text-xl font-semibold leading-snug">{formatValue(totalSpend)}</span>
            <span className="mt-1 text-[9px] text-muted-foreground">{categoriesLabel(stats.length)}</span>
          </div>
          {tooltip && hoveredSegment ? (
            <div
              className="pointer-events-none absolute z-10 rounded-lg border border-border/60 bg-background/95 px-3 py-2 text-xs shadow-lg"
              style={{
                left: `${tooltip.left}%`,
                top: `${tooltip.top}%`,
                transform:
                  tooltip.anchor === "left"
                    ? "translateY(-50%) translateX(16px)"
                    : "translate(-100%, -50%) translateX(-16px)",
              }}
            >
              <p className="font-semibold text-foreground">{hoveredSegment.stat.label}</p>
              <p className="text-muted-foreground">{formatValue(hoveredSegment.stat.value)}</p>
              <p className="mt-1 font-medium text-foreground">
                {hoveredSegment.stat.percentage.toFixed(1)}%
              </p>
            </div>
          ) : null}
        </div>
        <div className="text-center lg:text-left">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <ul className="grid gap-3 md:grid-cols-2" onMouseLeave={() => setHoveredSegment(null)}>
        {stats.map((stat, index) => {
          const segment = segmentsByCategory.get(stat.category);
          const isActive = hoveredSegment?.stat.category === stat.category;
          return (
            <li
              key={stat.category}
              className={clsx(
                "group relative overflow-hidden rounded-xl border bg-background/70 p-4 transition-all duration-300",
                isActive ? "border-primary/60 shadow-lg" : "hover:-translate-y-1 hover:shadow-lg",
              )}
              style={{
                borderColor: `${stat.color}${isActive ? "88" : "22"}`,
                boxShadow: isActive ? `0 18px 35px -18px ${stat.color}80` : `0 18px 35px -25px ${stat.color}55`,
              }}
            >
              <span
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background: `radial-gradient(circle at top right, ${stat.color}1f, transparent 55%)`,
                }}
              />
              <button
                type="button"
                className="relative z-10 block w-full rounded-xl bg-transparent text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                onMouseEnter={() => segment && setHoveredSegment(segment)}
                onFocus={() => segment && setHoveredSegment(segment)}
                onMouseLeave={() => setHoveredSegment(null)}
                onBlur={() => setHoveredSegment(null)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-xl text-background shadow-inner"
                      style={{
                        background: `linear-gradient(135deg, ${stat.color} 0%, ${stat.color}cc 100%)`,
                      }}
                    >
                      <stat.Icon
                        className={clsx(
                          "h-5 w-5 transition-all duration-300",
                          isReady ? "scale-100" : "scale-75",
                          isActive ? "scale-110" : "group-hover:scale-110 group-hover:rotate-3",
                        )}
                      />
                      <span className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{stat.label}</p>
                      <p
                        className={clsx(
                          "text-xs text-muted-foreground transition-all duration-400",
                          isReady ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2",
                        )}
                      >
                        {formatValue(stat.value)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={clsx(
                      "text-sm font-semibold text-muted-foreground transition-all duration-400",
                      isReady ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2",
                      isActive ? "text-foreground" : undefined,
                    )}
                  >
                    {stat.percentage.toFixed(1)}%
                  </span>
                </div>
                <div className="mt-3 h-2 rounded-full bg-border/40">
                  <div
                    className="h-full rounded-full transition-all duration-[900ms] ease-out"
                    style={{
                      width: `${Math.min(100, Math.max(0, stat.percentage))}%`,
                      background: `linear-gradient(135deg, ${stat.color} 0%, ${stat.color}cc 100%)`,
                      transitionDelay: `${index * 80}ms`,
                      opacity: isReady ? 1 : 0,
                    }}
                  />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
