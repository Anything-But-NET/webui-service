"use client";

import { useMemo, useState } from "react";
import {
  CompositionBar,
  DailyStackedBarChart,
  ExportCsvButton,
  SegmentedToggle,
  downloadCsv,
  formatPct,
  type ChartSeriesDef,
  type StackedColumnDatum,
} from "@/components/editorial-charts";
import type {
  EscalationAnalyticsResponse,
  EscalationResolutionStatus,
} from "@/lib/types";

const STATUS_SERIES: ChartSeriesDef[] = [
  {
    key: "PENDING",
    label: "Pending",
    colorVar: "--warning",
    textClass: "text-warning",
  },
  {
    key: "IN_PROGRESS",
    label: "In Progress",
    colorVar: "--info",
    textClass: "text-info",
  },
  {
    key: "RESOLVED",
    label: "Resolved",
    colorVar: "--success",
    textClass: "text-success",
  },
  {
    key: "CLOSED",
    label: "Closed",
    colorVar: "--muted-foreground",
    textClass: "text-muted-foreground",
  },
  {
    key: "CANCELLED",
    label: "Cancelled",
    colorVar: "--destructive",
    textClass: "text-destructive",
  },
];

const COHORT_SERIES: ChartSeriesDef[] = [
  {
    key: "RESOLVED",
    label: "Resolved",
    colorVar: "--success",
    textClass: "text-success",
  },
  {
    key: "UNRESOLVED",
    label: "Unresolved",
    colorVar: "--warning",
    textClass: "text-warning",
  },
];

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
  const [trendMode, setTrendMode] = useState<"count" | "percent">("count");
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);
  const [lockedStatus, setLockedStatus] = useState<string | null>(null);
  const [hoveredCohort, setHoveredCohort] = useState<string | null>(null);
  const [lockedCohort, setLockedCohort] = useState<string | null>(null);

  const focusedStatus = lockedStatus ?? hoveredStatus;

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of data.status_counts) {
      map[item.status] = item.count;
    }
    return map;
  }, [data.status_counts]);

  const total = data.total_escalations;

  const dailyChartData: StackedColumnDatum[] = useMemo(
    () =>
      data.daily_trend.map((point) => ({
        id: point.date,
        label: formatShortDate(point.date),
        fullLabel: point.date,
        total: point.total_escalations,
        values: {
          RESOLVED: point.resolved_count,
          UNRESOLVED: Math.max(0, point.total_escalations - point.resolved_count),
        },
      })),
    [data.daily_trend]
  );

  const toggleStatusLock = (key: string) => {
    setLockedStatus((prev) => (prev === key ? null : key));
  };

  const toggleCohortLock = (key: string) => {
    setLockedCohort((prev) => (prev === key ? null : key));
  };

  const handleExportCsv = () => {
    const headers = [
      "date_utc",
      "total_escalations",
      "resolved_count",
      "unresolved_count",
    ];
    const rows = data.daily_trend.map((point) => [
      point.date,
      point.total_escalations,
      point.resolved_count,
      Math.max(0, point.total_escalations - point.resolved_count),
    ]);
    downloadCsv("sova-escalations-daily-cohort.csv", headers, rows);
  };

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

          <CompositionBar
            series={STATUS_SERIES}
            counts={statusCounts}
            total={total}
            activeSeries={hoveredStatus}
            lockedSeries={lockedStatus}
            onHoverSeries={setHoveredStatus}
            onToggleSeries={toggleStatusLock}
          />

          <div className="divide-y divide-border border-t border-border">
            {STATUS_SERIES.map((s) => {
              const count =
                statusCounts[s.key as EscalationResolutionStatus] ?? 0;
              const isLocked = lockedStatus === s.key;
              const isDimmed = focusedStatus != null && focusedStatus !== s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onMouseEnter={() => setHoveredStatus(s.key)}
                  onMouseLeave={() => setHoveredStatus(null)}
                  onClick={() => toggleStatusLock(s.key)}
                  aria-pressed={isLocked}
                  className={`mechanical-lever w-full py-3 px-2 -mx-2 last:pb-2 flex items-center justify-between gap-2 font-mono text-xs text-left cursor-pointer focus-visible:outline-1 focus-visible:outline-brand ${
                    isLocked ? "bg-panel" : "hover:bg-panel/60"
                  }`}
                  style={{ opacity: isDimmed ? 0.35 : 1 }}
                >
                  <span className={s.textClass}>{s.label}</span>
                  <div className="flex items-baseline gap-4 tabular-nums">
                    <span className="text-foreground font-medium">
                      {count.toLocaleString("en-US")}
                    </span>
                    <span className="text-muted-foreground w-12 text-right">
                      {formatPct(count, total)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
              Daily Creation Cohort (UTC)
            </h2>

            <div className="flex items-center gap-2">
              <SegmentedToggle
                value={trendMode}
                onChange={setTrendMode}
                ariaLabel="Daily cohort scale"
                options={[
                  { value: "count", label: "Volume" },
                  { value: "percent", label: "% Share" },
                ]}
              />
              <ExportCsvButton
                onClick={handleExportCsv}
                disabled={data.daily_trend.length === 0}
              />
            </div>
          </div>

          <DailyStackedBarChart
            data={dailyChartData}
            series={COHORT_SERIES}
            mode={trendMode}
            activeSeries={hoveredCohort}
            lockedSeries={lockedCohort}
            onHoverSeries={setHoveredCohort}
            onToggleSeries={toggleCohortLock}
          />
        </div>
      </div>
    </div>
  );
}
