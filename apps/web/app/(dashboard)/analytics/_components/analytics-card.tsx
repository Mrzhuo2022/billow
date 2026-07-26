import clsx from "clsx";

import type { LucideIcon } from "lucide-react";

type AnalyticsCardProps = {
  title: string;
  value: string;
  description?: string;
  icon: LucideIcon;
  /** Tailwind classes for the icon tile (e.g. "bg-indigo-500/15"). */
  iconTile?: string;
  /** Tailwind class for the icon glyph color (e.g. "text-indigo-600"). */
  iconText?: string;
  /** Optional trend pill: positive shows green up, negative shows red down. */
  delta?: { value: string; positive: boolean };
  /** Optional sparkline points (raw numbers). Rendered as a tiny inline area chart. */
  spark?: number[];
};

const SPARK_W = 88;
const SPARK_H = 28;

/**
 * Mini inline sparkline. Hand-rolled SVG (no chart lib) to match the
 * spend-trend-chart's lightweight aesthetic. Normalizes the points to fit
 * the SPARK_W x SPARK_H box. Renders nothing when there's < 2 points.
 */
const Sparkline = ({ points, stroke }: { points: number[]; stroke: string }) => {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const stepX = SPARK_W / (points.length - 1);
  const coords = points.map((p, i) => {
    const x = i * stepX;
    const y = SPARK_H - ((p - min) / range) * (SPARK_H - 4) - 2;
    return [x, y] as const;
  });
  const line = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${SPARK_W},${SPARK_H} L0,${SPARK_H} Z`;
  const gradId = `spark-${stroke.replace(/[^a-z0-9]/gi, '')}`;

  return (
    <svg
      width={SPARK_W}
      height={SPARK_H}
      viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
      className="overflow-visible"
      aria-hidden
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity={0.25} />
          <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradId})`} className={stroke} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={stroke} />
    </svg>
  );
};

export function AnalyticsCard({
  title,
  value,
  description,
  icon: Icon,
  iconTile = 'bg-primary/15',
  iconText = 'text-primary',
  delta,
  spark,
}: AnalyticsCardProps) {
  return (
    <article className="stat-card">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', iconTile)}>
            <Icon className={clsx('h-5 w-5', iconText)} />
          </div>
          <h2 className="truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </h2>
        </div>
        {delta ? (
          <span
            className={clsx(
              'inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
              delta.positive
                ? 'bg-emerald-800/10 dark:bg-emerald-300/10 text-emerald-800 dark:text-emerald-300'
                : 'bg-destructive/10 text-destructive',
            )}
          >
            {delta.positive ? '▲' : '▼'} {delta.value}
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <p className="min-w-0 break-words text-xl font-bold tabular-nums tracking-tight sm:text-2xl">{value}</p>
        {spark && spark.length >= 2 ? <Sparkline points={spark} stroke={iconText} /> : null}
      </div>
      {description ? <p className="mt-1.5 text-xs text-muted-foreground">{description}</p> : null}
    </article>
  );
}
