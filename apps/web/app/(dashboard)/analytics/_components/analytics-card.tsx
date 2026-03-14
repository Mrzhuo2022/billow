type AnalyticsCardProps = {
  title: string;
  value: string;
  description?: string;
};

export function AnalyticsCard({ title, value, description }: AnalyticsCardProps) {
  return (
    <article className="stat-card">
      <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</h2>
      <p className="mt-3 text-2xl font-bold tabular-nums tracking-tight">{value}</p>
      {description ? <p className="mt-1.5 text-xs text-muted-foreground">{description}</p> : null}
    </article>
  );
}
