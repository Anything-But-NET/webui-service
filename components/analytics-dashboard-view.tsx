"use client";

import { useMemo, useState } from "react";
import {
  CompositionBar,
  DailyStackedBarChart,
  ExportCsvButton,
  SegmentedToggle,
  downloadCsv,
  formatPct,
  pctNum,
  type ChartSeriesDef,
  type StackedColumnDatum,
} from "@/components/editorial-charts";
import type {
  GenerationOutcome,
  QuestionOutcomesAnalyticsResponse,
} from "@/lib/types";

const OUTCOME_ORDER: GenerationOutcome[] = [
  "ANSWERED",
  "SAFE_NO_ANSWER",
  "ESCALATED",
  "FAILURE",
];

const OUTCOME_SERIES: ChartSeriesDef[] = [
  {
    key: "ANSWERED",
    label: "Answered",
    colorVar: "--success",
    textClass: "text-success",
  },
  {
    key: "SAFE_NO_ANSWER",
    label: "Safe No-Answer",
    colorVar: "--warning",
    textClass: "text-warning",
  },
  {
    key: "ESCALATED",
    label: "Escalated",
    colorVar: "--brand",
    textClass: "text-brand",
  },
  {
    key: "FAILURE",
    label: "Failure",
    colorVar: "--destructive",
    textClass: "text-destructive",
  },
];

function formatMs(value: number | null): string {
  if (value == null) return "Not recorded";
  return `${Math.round(value).toLocaleString("en-US")} ms`;
}

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[1]}/${parts[2]}`;
}

export function AnalyticsDashboardView({
  data,
}: {
  data: QuestionOutcomesAnalyticsResponse;
}) {
  const [trendMode, setTrendMode] = useState<"count" | "percent">("count");
  const [hoveredSeries, setHoveredSeries] = useState<string | null>(null);
  const [lockedSeries, setLockedSeries] = useState<string | null>(null);

  const focusedSeries = lockedSeries ?? hoveredSeries;

  const outcomeCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of data.outcome_counts) {
      map[item.outcome] = item.count;
    }
    return map;
  }, [data.outcome_counts]);

  const total = data.total_questions;
  const answeredCount = outcomeCounts.ANSWERED ?? 0;

  const buckets = data.confidence_buckets;
  const totalConfidenceScored = buckets.high + buckets.medium + buckets.low;

  const dailyChartData: StackedColumnDatum[] = useMemo(
    () =>
      data.daily_trend.map((point) => {
        const values: Record<string, number> = {};
        for (const oc of point.outcome_counts) {
          values[oc.outcome] = oc.count;
        }
        return {
          id: point.date,
          label: formatShortDate(point.date),
          fullLabel: point.date,
          total: point.total_questions,
          values,
        };
      }),
    [data.daily_trend]
  );

  const toggleSeriesLock = (key: string) => {
    setLockedSeries((prev) => (prev === key ? null : key));
  };

  const handleExportCsv = () => {
    const headers = [
      "date_utc",
      "total_questions",
      ...OUTCOME_ORDER.map((o) => o.toLowerCase()),
    ];
    const rows = data.daily_trend.map((point) => {
      const m = new Map(point.outcome_counts.map((c) => [c.outcome, c.count]));
      return [
        point.date,
        point.total_questions,
        ...OUTCOME_ORDER.map((o) => m.get(o) ?? 0),
      ];
    });
    downloadCsv("sova-outcomes-daily-trend.csv", headers, rows);
  };

  return (
    <div className="flex flex-col gap-6">
      {total > 0 && total < 20 && (
        <div className="border-l-2 border-warning bg-surface px-4 py-2.5 font-mono text-xs text-muted-foreground">
          Small sample: {total} {total === 1 ? "question" : "questions"} in
          this scope ({totalConfidenceScored} scored). Percentages and
          percentiles may fluctuate.
        </div>
      )}

      {/* KPI Band */}
      <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-border bg-surface">
        <div className="p-6 border-r border-b border-border space-y-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Total Questions
          </dt>
          <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
            {total.toLocaleString("en-US")}
          </dd>
        </div>

        <div className="p-6 border-r border-b border-border space-y-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Answer Rate
          </dt>
          <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
            {formatPct(answeredCount, total)}
          </dd>
        </div>

        <div className="p-6 border-r border-b border-border space-y-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Avg Confidence
          </dt>
          <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
            {data.avg_confidence_score != null
              ? data.avg_confidence_score.toFixed(3)
              : "Not scored"}
          </dd>
          {total > 0 && (
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {totalConfidenceScored.toLocaleString("en-US")} of{" "}
              {total.toLocaleString("en-US")} scored
            </p>
          )}
        </div>

        <div className="p-6 border-r border-b border-border space-y-2">
          <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Latency (Avg / P95)
          </dt>
          <dd className="font-mono text-xl font-medium tabular-nums text-foreground pt-1">
            {formatMs(data.avg_latency_ms)}
            <span className="text-muted-foreground font-normal mx-1.5">/</span>
            {formatMs(data.p95_latency_ms)}
          </dd>
        </div>
      </dl>

      {/* Outcomes + Daily Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-border bg-surface lg:divide-x divide-border">
        <div className="lg:col-span-5 p-6 flex flex-col gap-5 border-b lg:border-b-0 border-border">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
            Outcomes
          </h2>

          <CompositionBar
            series={OUTCOME_SERIES}
            counts={outcomeCounts}
            total={total}
            activeSeries={hoveredSeries}
            lockedSeries={lockedSeries}
            onHoverSeries={setHoveredSeries}
            onToggleSeries={toggleSeriesLock}
          />

          <div className="divide-y divide-border border-t border-border">
            {OUTCOME_SERIES.map((s) => {
              const count = outcomeCounts[s.key] ?? 0;
              const isLocked = lockedSeries === s.key;
              const isDimmed = focusedSeries != null && focusedSeries !== s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  onMouseEnter={() => setHoveredSeries(s.key)}
                  onMouseLeave={() => setHoveredSeries(null)}
                  onClick={() => toggleSeriesLock(s.key)}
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
              Daily Trend (UTC)
            </h2>

            <div className="flex items-center gap-2">
              <SegmentedToggle
                value={trendMode}
                onChange={setTrendMode}
                ariaLabel="Daily trend scale"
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
            series={OUTCOME_SERIES}
            mode={trendMode}
            activeSeries={hoveredSeries}
            lockedSeries={lockedSeries}
            onHoverSeries={setHoveredSeries}
            onToggleSeries={toggleSeriesLock}
          />
        </div>
      </div>

      {/* Secondary Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-border bg-surface">
        <div className="p-6 border-r border-b border-border flex flex-col gap-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
            Confidence Distribution
          </h3>
          <div className="flex flex-col gap-3.5">
            {[
              { label: "High  >= 0.70", count: buckets.high, bar: "bg-success" },
              {
                label: "Medium  0.40 – 0.70",
                count: buckets.medium,
                bar: "bg-warning",
              },
              {
                label: "Low  < 0.40",
                count: buckets.low,
                bar: "bg-destructive",
              },
            ].map((row) => (
              <div key={row.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="tabular-nums text-foreground">
                    {row.count.toLocaleString("en-US")}{" "}
                    <span className="text-muted-foreground">
                      ({formatPct(row.count, totalConfidenceScored)})
                    </span>
                  </span>
                </div>
                <div className="h-1 w-full bg-background overflow-hidden">
                  <div
                    className={`${row.bar} h-full`}
                    style={{
                      width: `${pctNum(row.count, totalConfidenceScored)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 border-r border-b border-border flex flex-col gap-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
            Channels
          </h3>
          <div className="flex flex-col gap-3.5">
            {data.channel_counts.length === 0 ? (
              <span className="font-mono text-xs text-muted-foreground">—</span>
            ) : (
              data.channel_counts.map((item) => (
                <div key={item.channel} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-foreground">{item.channel}</span>
                    <span className="tabular-nums text-foreground">
                      {item.count.toLocaleString("en-US")}{" "}
                      <span className="text-muted-foreground">
                        ({formatPct(item.count, total)})
                      </span>
                    </span>
                  </div>
                  <div className="h-1 w-full bg-background overflow-hidden">
                    <div
                      className="bg-foreground/75 h-full"
                      style={{ width: `${pctNum(item.count, total)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-6 border-r border-b border-border flex flex-col gap-4">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
            Reasons &amp; Errors
          </h3>
          {data.reason_code_counts.length === 0 &&
          data.error_category_counts.length === 0 ? (
            <span className="font-mono text-xs text-muted-foreground">—</span>
          ) : (
            <div className="divide-y divide-border font-mono text-xs">
              {data.reason_code_counts.map((item) => (
                <div
                  key={item.reason_code}
                  className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                >
                  <span className="text-muted-foreground">
                    {item.reason_code}
                  </span>
                  <span className="text-foreground font-medium tabular-nums">
                    {item.count.toLocaleString("en-US")}
                  </span>
                </div>
              ))}
              {data.error_category_counts.map((item) => (
                <div
                  key={item.error_category}
                  className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                >
                  <span className="text-destructive">
                    {item.error_category}
                  </span>
                  <span className="text-foreground font-medium tabular-nums">
                    {item.count.toLocaleString("en-US")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
