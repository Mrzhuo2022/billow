import {
  Briefcase,
  Cloud,
  CreditCard,
  GraduationCap,
  Heart,
  Shapes,
  Sparkles,
  TrendingUp,
  Tv,
  type LucideIcon,
} from "lucide-react";

import type { TranslationKeys } from "@/i18n";

import { SUBSCRIPTION_CATEGORIES } from "@/lib/subscriptions/constants";

export { SUBSCRIPTION_CATEGORIES };

// ---------------------------------------------------------------------------
// Monthly normalisation factors (shared with mobile via @billow/utils)
// ---------------------------------------------------------------------------
export { MONTHLY_FACTORS } from '@billow/utils';

// ---------------------------------------------------------------------------
// Category look-ups
// ---------------------------------------------------------------------------
export const CATEGORY_LABEL_MAP = SUBSCRIPTION_CATEGORIES.reduce<Record<string, string>>((accumulator, category) => {
  accumulator[category.value] = category.label;
  return accumulator;
}, {});

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  work: Briefcase,
  ops: Cloud,
  finance: CreditCard,
  growth: TrendingUp,
  media: Tv,
  ai: Sparkles,
  personal: Heart,
  custom: GraduationCap,
  other: Shapes,
};

export const CATEGORY_TRANSLATION_KEYS: Record<string, TranslationKeys<"common">> = {
  work: "categoryLabelWork",
  ops: "categoryLabelOps",
  finance: "categoryLabelFinance",
  growth: "categoryLabelGrowth",
  media: "categoryLabelMedia",
  personal: "categoryLabelPersonal",
  custom: "categoryLabelCustom",
  other: "categoryLabelOther",
};

// ---------------------------------------------------------------------------
// Donut-chart constants
// ---------------------------------------------------------------------------
// Desaturated editorial palette (steel blue / sage / terracotta / ochre /
// slate) — differentiated by hue but uniformly muted so the donut reads as
// one composed graphic instead of a neon pie.
export const CHART_COLORS = [
  "#4A6FA5", // steel blue
  "#6B8F71", // sage
  "#C07856", // terracotta
  "#C9A227", // ochre
  "#8B7D9B", // dusty violet
  "#5C8A8A", // muted teal
  "#A5636F", // rosewood
  "#8A8578", // warm grey
];

export const CHART_VIEWBOX_SIZE = 320;
export const CHART_CENTER = CHART_VIEWBOX_SIZE / 2;
export const CHART_RADIUS = CHART_VIEWBOX_SIZE * 0.43;
export const CHART_INNER_RADIUS = CHART_VIEWBOX_SIZE * 0.24;
export const CHART_INSET_PERCENT = ((CHART_CENTER - CHART_INNER_RADIUS) / CHART_VIEWBOX_SIZE) * 100;
export const CHART_TOOLTIP_OFFSET = 24;
export const CHART_SEGMENT_STROKE = 1.8;
export const CHART_SEGMENT_SHADOW_ID = "chart-segment-shadow";
export const CHART_SEGMENT_STROKE_COLOR = "rgba(15, 23, 42, 0.18)";

// ---------------------------------------------------------------------------
// Trend-chart constants
// ---------------------------------------------------------------------------
export const TREND_CHART_VIEWBOX = { width: 720, height: 320 } as const;
export const TREND_CHART_PADDING = { top: 32, right: 32, bottom: 56, left: 56 } as const;
export const TREND_CHART_GRADIENT_ID = "spend-trend-gradient";
export const TREND_CHART_LINE_COLOR = "#4A6FA5";

// ---------------------------------------------------------------------------
// Timeframe
// ---------------------------------------------------------------------------
export const TIMEFRAME_VALUES = ["month", "year", "all"] as const;

export type TimeframeValue = (typeof TIMEFRAME_VALUES)[number];

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------
export type CategoryStat = {
  category: string;
  label: string;
  value: number;
  percentage: number;
  Icon: LucideIcon;
  color: string;
};

export type HoveredSegment = {
  stat: CategoryStat;
  startAngle: number;
  endAngle: number;
  midAngle: number;
} | null;

export type PreparedSubscription = {
  monthlyValue: number;
  createdAt: Date | null;
};

export type TrendPoint = {
  date: Date;
  value: number;
};

export type TooltipCoordinates = {
  left: number;
  top: number;
  anchor: "left" | "right";
};

export type ReplacementValues = Record<string, string | number>;

// ---------------------------------------------------------------------------
// Pure utility functions
// ---------------------------------------------------------------------------
export const getMonthsActive = (createdAt: string | null | undefined, now: Date): number => {
  if (!createdAt) {
    return 12;
  }
  const start = new Date(createdAt);
  if (Number.isNaN(start.getTime())) {
    return 12;
  }

  const months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    (now.getMonth() - start.getMonth()) +
    1;

  return Math.max(1, months);
};

export const getTimeframeMultiplier = (
  timeframe: TimeframeValue,
  createdAt: string | null | undefined,
  now: Date,
) => {
  switch (timeframe) {
    case "month":
      return 1;
    case "year":
      return 12;
    case "all":
    default:
      return getMonthsActive(createdAt, now);
  }
};

export const polarToCartesian = (cx: number, cy: number, radius: number, angleInDegrees: number) => {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
};

export const describeArc = (
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number,
) => {
  const outerStart = polarToCartesian(cx, cy, outerRadius, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, startAngle);
  const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, endAngle);
  const sweep = endAngle - startAngle;
  const largeArcFlag = sweep <= 180 ? "0" : "1";

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 0 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 1 ${innerEnd.x} ${innerEnd.y}`,
    "Z",
  ].join(" ");
};

export const getTooltipCoordinates = (midAngle: number): TooltipCoordinates => {
  const point = polarToCartesian(
    CHART_CENTER,
    CHART_CENTER,
    CHART_RADIUS + CHART_TOOLTIP_OFFSET,
    midAngle,
  );
  const leftPercent = (point.x / CHART_VIEWBOX_SIZE) * 100;
  const topPercent = (point.y / CHART_VIEWBOX_SIZE) * 100;
  return {
    left: leftPercent,
    top: topPercent,
    anchor: point.x >= CHART_CENTER ? "left" : "right",
  };
};
