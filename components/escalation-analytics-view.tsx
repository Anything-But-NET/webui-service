import type {
  EscalationAnalyticsResponse,
  EscalationResolutionStatus,
} from "@/lib/types";

const STATUS_ORDER: EscalationResolutionStatus[] = [
  "PENDING",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
  "CANCELLED",
];

const STATUS_TEXT_CLASS: Record<EscalationResolutionStatus, string> = {
  PENDING: "text-warning",
  IN_PROGRESS: "text-info",
  RESOLVED: "text-success",
  CLOSED: "text-muted-foreground",
  CANCELLED: "text-destructive",
};

const STATUS_BAR_CLASS: Record<EscalationResolutionStatus, string> = {
  PENDING: "bg-warning",
  IN_PROGRESS: "bg-info",
  RESOLVED: "bg-success",
  CLOSED: "bg-muted-foreground/60",
  CANCELLED: "bg-destructive",
};

const STATUS_LABEL: Record<EscalationResolutionStatus, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

function pct(part: number, total: number): string {
  if (total <= 0) return "0.0%";
  return `${((part / total) * 100).toFixed(1)}%`;
}

function pctNum(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (part / total) * 100));
}

function formatDurationMs(value: number | null): string {
  if (value == null) return "Not recorded";
  if (value < 1_000) return `${Math.round(value).toLocaleString("en-US")} ms`;
  const totalSeconds = value / 1_000;
  if (totalSeconds < 60) return `${totalSeconds.toFixed(1)} s`;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const remSeconds = Math.round(totalSeconds % 60);
  if (totalMinutes < 60) return `${totalMinutes}m ${remSeconds}s`;
  const hours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;
  return `${hours}h ${remMinutes}m`;
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[1]}/${parts[2]}`;
}

export function EscalationAnalyticsView({
  data,
}: {
  data: EscalationAnalyticsResponse;
}) {
  const statusMap = new Map<EscalationResolutionStatus, number>();
  for (const item of data.status_counts) {
    statusMap.set(item.status, item.count);
  }

  const total = data.total_escalations;
  const maxDailyTotal = data.daily_trend.reduce(
    (max, day) => Math.max(max, day.total_escalations),
    0
  );

  return (
    <div className="flex flex-col gap-6">
      {total > 0 && total < 20 && (
        <div className="border-l-2 border-warning bg-surface px-4 py-2.5 font-mono text-xs text-muted-foreground">
          Small sample: {total} {total === 1 ? "escalation" : "escalations"} in
          this scope ({data.resolved_count} resolved). Percentages and
          percentiles may fluctuate.
        </div>
      )}

      {/* KPI Band */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-border bg-surface">
        <div className="p-6 border-r border-b border-border space-y-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Total Escalations
          </dt>
          <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
            {total.toLocaleString("en-US")}
          </dd>
        </div>

        <div className="p-6 border-r border-b border-border space-y-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Resolved
          </dt>
          <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
            {data.resolved_count.toLocaleString("en-US")}
          </dd>
        </div>

        <div className="p-6 border-r border-b border-border space-y-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Resolution Rate
          </dt>
          <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
            {data.resolution_rate != null
              ? `${(data.resolution_rate * 100).toFixed(1)}%`
              : "—"}
          </dd>
        </div>

        <div className="p-6 border-r border-b border-border space-y-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Resolution Time (Avg / P95)
          </dt>
          <dd className="font-mono text-xl font-medium tabular-nums text-foreground pt-1">
            {formatDurationMs(data.avg_resolution_time_ms)}
            <span className="text-muted-foreground font-normal mx-1.5">/</span>
            {formatDurationMs(data.p95_resolution_time_ms)}
          </dd>
        </div>
      </dl>

      {/* Status Breakdown + Daily Cohort Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-border bg-surface lg:divide-x divide-border">
        <div className="lg:col-span-5 p-6 flex flex-col gap-5 border-b lg:border-b-0 border-border">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
            Status Breakdown
          </h2>

          <div className="h-2.5 w-full bg-background border border-border flex overflow-hidden">
            {total > 0 &&
              STATUS_ORDER.map((status) => {
                const count = statusMap.get(status) ?? 0;
                if (count === 0) return null;
                return (
                  <div
                    key={status}
                    className={`${STATUS_BAR_CLASS[status]} h-full`}
                    style={{ width: `${pctNum(count, total)}%` }}
                    title={`${STATUS_LABEL[status]}: ${count} (${pct(count, total)})`}
                  />
                );
              })}
          </div>

          <div className="divide-y divide-border border-t border-border">
            {STATUS_ORDER.map((status) => {
              const count = statusMap.get(status) ?? 0;
              return (
                <div
                  key={status}
                  className="py-3 last:pb-0 flex items-center justify-between gap-2 font-mono text-xs"
                >
                  <span className={STATUS_TEXT_CLASS[status]}>
                    {STATUS_LABEL[status]}
                  </span>
                  <div className="flex items-baseline gap-4 tabular-nums">
                    <span className="text-foreground font-medium">
                      {count.toLocaleString("en-US")}
                    </span>
                    <span className="text-muted-foreground w-12 text-right">
                      {pct(count, total)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
              Daily Creation Cohort (UTC)
            </h2>
            <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-1 bg-success" />
                Resolved
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block w-2.5 h-1 bg-warning/75" />
                Unresolved
              </span>
            </div>
          </div>

          {data.daily_trend.length === 0 ? (
            <div className="h-44 border border-dashed border-border flex items-center justify-center text-xs font-mono text-muted-foreground">
              No data
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="h-44 border-b border-border flex items-end gap-1.5 pt-4 overflow-x-auto">
                {data.daily_trend.map((point) => {
                  const barHeightPct =
                    maxDailyTotal > 0
                      ? Math.max(4, (point.total_escalations / maxDailyTotal) * 100)
                      : 0;
                  const resolvedPct = pctNum(
                    point.resolved_count,
                    point.total_escalations
                  );
                  const unresolvedPct = Math.max(0, 100 - resolvedPct);
                  const tooltip = `${point.date}\nTotal: ${point.total_escalations}\nResolved: ${point.resolved_count}`;

                  return (
                    <div
                      key={point.date}
                      title={tooltip}
                      className="group flex-1 min-w-7 h-full flex flex-col items-center justify-end gap-1"
                    >
                      <span className="font-mono text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 mechanical-lever tabular-nums">
                        {point.total_escalations}
                      </span>
                      <div
                        className="w-full max-w-10 flex flex-col-reverse overflow-hidden"
                        style={{ height: `${barHeightPct}%` }}
                      >
                        {point.resolved_count > 0 && (
                          <div
                            className="w-full bg-success"
                            style={{ height: `${resolvedPct}%` }}
                          />
                        )}
                        {unresolvedPct > 0 && (
                          <div
                            className="w-full bg-warning/75"
                            style={{ height: `${unresolvedPct}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {data.daily_trend.map((point) => (
                  <div
                    key={point.date}
                    className="flex-1 min-w-7 text-center font-mono text-[10px] text-muted-foreground truncate"
                  >
                    {formatShortDate(point.date)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
