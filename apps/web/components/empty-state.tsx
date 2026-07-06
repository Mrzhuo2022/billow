import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  /** Render a lighter "card-less" variant (e.g. inside an existing card). */
  variant?: "card" | "plain";
  children?: ReactNode;
};

/**
 * Designed empty / first-run moment. Replaces the bare `<p>` strings that
 * used to mark "no subscriptions yet" across Home, Analytics, and Profile —
 * those read as unfinished. This pairs an icon + title + optional CTA so the
 * user always sees a next step.
 */
export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  variant = "card",
  children,
}: EmptyStateProps) => {
  const containerClass =
    variant === "card"
      ? "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/60 bg-card/40 px-6 py-12 text-center backdrop-blur-sm"
      : "flex flex-col items-center justify-center gap-3 px-6 py-12 text-center";

  return (
    <div className={containerClass}>
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description ? (
          <p className="mx-auto max-w-sm text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
      {action ? (
        <Button size="sm" onClick={action.onClick} className="mt-1">
          {action.label}
        </Button>
      ) : null}
    </div>
  );
};
