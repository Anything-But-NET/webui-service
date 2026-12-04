"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const escape = (val: string | number) => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ExportCsvButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mechanical-lever inline-flex items-center gap-1.5 h-6 px-2.5 border border-border bg-background font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground hover:text-foreground hover:border-input disabled:opacity-40 disabled:pointer-events-none cursor-pointer focus-visible:outline-1 focus-visible:outline-brand"
    >
      <Download className="size-3" aria-hidden="true" />
      <span>CSV</span>
    </button>
  );
}

export interface ChartSeriesDef {
  key: string;
  label: string;
  colorVar: string;
  textClass: string;
}

export interface StackedColumnDatum {
  id: string;
  label: string;
  fullLabel: string;
  total: number;
  values: Record<string, number>;
}

export function formatPct(part: number, total: number): string {
  if (total <= 0) return "0.0%";
  return `${((part / total) * 100).toFixed(1)}%`;
}

export function pctNum(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (part / total) * 100));
}

function formatCompactTick(value: number): string {
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    const n = value / 1_000_000_000;
    return `${n % 1 === 0 ? n.toFixed(0) : n.toFixed(1)}B`;
  }
  if (abs >= 1_000_000) {
    const n = value / 1_000_000;
    return `${n % 1 === 0 ? n.toFixed(0) : n.toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    const n = value / 1_000;
    return `${n % 1 === 0 ? n.toFixed(0) : n.toFixed(1)}k`;
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function computeNiceMax(maxVal: number): number {
  if (maxVal <= 0) return 4;
  const rawStep = maxVal / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  let niceStep = magnitude;
  if (normalized <= 1) niceStep = 1 * magnitude;
  else if (normalized <= 2) niceStep = 2 * magnitude;
  else if (normalized <= 2.5) niceStep = 2.5 * magnitude;
  else if (normalized <= 5) niceStep = 5 * magnitude;
  else niceStep = 10 * magnitude;
  return Math.ceil(maxVal / niceStep) * niceStep;
}

export function SegmentedToggle<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { value: T; label: string }[];
  ariaLabel: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex border border-border bg-background"
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`mechanical-lever h-6 px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] cursor-pointer focus-visible:outline-1 focus-visible:outline-brand ${
              idx > 0 ? "border-l border-border" : ""
            } ${
              active
                ? "bg-foreground text-background font-medium"
                : "text-muted-foreground hover:text-foreground hover:bg-surface"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function CompositionBar({
  series,
  counts,
  total,
  activeSeries,
  lockedSeries,
  onHoverSeries,
  onToggleSeries,
}: {
  series: ChartSeriesDef[];
  counts: Record<string, number>;
  total: number;
  activeSeries: string | null;
  lockedSeries: string | null;
  onHoverSeries: (key: string | null) => void;
  onToggleSeries: (key: string) => void;
}) {
  const focused = lockedSeries ?? activeSeries;

  return (
    <div
      className="h-2.5 w-full bg-background border border-border flex overflow-hidden"
      role="img"
      aria-label="Proportional breakdown bar"
    >
      {total > 0 &&
        series.map((s) => {
          const count = counts[s.key] ?? 0;
          if (count <= 0) return null;
          const share = pctNum(count, total);
          const isDimmed = focused != null && focused !== s.key;
          return (
            <button
              key={s.key}
              type="button"
              onMouseEnter={() => onHoverSeries(s.key)}
              onMouseLeave={() => onHoverSeries(null)}
              onFocus={() => onHoverSeries(s.key)}
              onBlur={() => onHoverSeries(null)}
              onClick={() => onToggleSeries(s.key)}
              aria-label={`${s.label}: ${count.toLocaleString("en-US")} (${formatPct(count, total)})`}
              aria-pressed={lockedSeries === s.key}
              className="mechanical-lever h-full cursor-pointer focus-visible:outline-1 focus-visible:outline-brand"
              style={{
                width: `${share}%`,
                backgroundColor: `var(${s.colorVar})`,
                opacity: isDimmed ? 0.2 : 1,
              }}
            />
          );
        })}
    </div>
  );
}

/**
 * Minimalist SVG stacked column chart calibrated to SoVa's palette.
 * Handles 1 to 365+ days cleanly without bar overlap and compact Y ticks up to billions.
 */
export function DailyStackedBarChart({
  data,
  series,
  mode,
  activeSeries,
  lockedSeries,
  onHoverSeries,
  onToggleSeries,
  emptyLabel = "No data",
}: {
  data: StackedColumnDatum[];
  series: ChartSeriesDef[];
  mode: "count" | "percent";
  activeSeries: string | null;
  lockedSeries: string | null;
  onHoverSeries: (key: string | null) => void;
  onToggleSeries: (key: string) => void;
  emptyLabel?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const focusedSeries = lockedSeries ?? activeSeries;

  const { niceMax, ticks } = useMemo(() => {
    if (mode === "percent") {
      return { niceMax: 100, ticks: [0, 50, 100] };
    }
    const maxTotal = data.reduce((acc, d) => {
      if (focusedSeries) {
        return Math.max(acc, d.values[focusedSeries] ?? 0);
      }
      return Math.max(acc, d.total);
    }, 0);
    const max = computeNiceMax(maxTotal);
    const step = max / 4;
    return { niceMax: max, ticks: [0, step * 2, max] };
  }, [data, mode, focusedSeries]);

  if (data.length === 0) {
    return (
      <div className="h-44 border border-dashed border-border flex items-center justify-center text-xs font-mono text-muted-foreground">
        {emptyLabel}
      </div>
    );
  }

  const vbWidth = 680;
  const vbHeight = 200;
  const padLeft = 44;
  const padRight = 8;
  const padTop = 10;
  const padBottom = 26;
  const plotW = vbWidth - padLeft - padRight;
  const plotH = vbHeight - padTop - padBottom;

  const count = data.length;
  const slotW = plotW / count;
  // Never overlap even at 100-365 days; cap width on sparse ranges
  const gap = count > 90 ? 0.5 : count > 40 ? 1 : 2;
  const barW = Math.min(32, Math.max(1, slotW - gap));
  const useSegmentStroke = barW >= 6;
  const labelStride = Math.max(1, Math.ceil(count / 7));

  const yForValue = (v: number) =>
    padTop + plotH - (niceMax > 0 ? (v / niceMax) * plotH : 0);

  const hoveredDatum = hoveredIdx != null ? data[hoveredIdx] : null;
  const hoveredXRatio = hoveredIdx != null ? (hoveredIdx + 0.5) / count : 0.5;
  const flipTooltipLeft = hoveredXRatio > 0.6;

  return (
    <div className="relative select-none">
      <svg
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        className="w-full h-48 overflow-visible block"
        role="img"
        aria-label="Daily trend chart"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {/* Sparse hairline gridlines & compact Y ticks */}
        {ticks.map((tick) => {
          const y = yForValue(tick);
          const isZero = tick === 0;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={vbWidth - padRight}
                y1={y}
                y2={y}
                stroke={isZero ? "var(--input)" : "var(--border)"}
                strokeWidth={isZero ? 1 : 0.75}
                strokeDasharray={isZero ? undefined : "2 3"}
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                fill="var(--muted-foreground)"
                className="font-mono text-[9.5px]"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {mode === "percent" ? `${tick}%` : formatCompactTick(tick)}
              </text>
            </g>
          );
        })}

        {/* Columns */}
        {data.map((point, idx) => {
          const cx = padLeft + idx * slotW + slotW / 2;
          const bx = cx - barW / 2;
          const isHovered = hoveredIdx === idx;

          let currentY = padTop + plotH;
          const segments: {
            key: string;
            colorVar: string;
            y: number;
            h: number;
            dimmed: boolean;
          }[] = [];

          if (mode === "count" && focusedSeries) {
            const val = point.values[focusedSeries] ?? 0;
            const s = series.find((item) => item.key === focusedSeries);
            if (s && val > 0) {
              const h = Math.max(1.5, (val / niceMax) * plotH);
              segments.push({
                key: s.key,
                colorVar: s.colorVar,
                y: currentY - h,
                h,
                dimmed: false,
              });
            }
          } else {
            for (const s of series) {
              const rawVal = point.values[s.key] ?? 0;
              if (rawVal <= 0) continue;
              const value =
                mode === "percent"
                  ? point.total > 0
                    ? (rawVal / point.total) * 100
                    : 0
                  : rawVal;
              const h = Math.max(1, (value / niceMax) * plotH);
              currentY -= h;
              segments.push({
                key: s.key,
                colorVar: s.colorVar,
                y: currentY,
                h,
                dimmed: focusedSeries != null && focusedSeries !== s.key,
              });
            }
          }

          const isFirst = idx === 0;
          const isLast = idx === count - 1;
          const farEnoughFromEnd = count - 1 - idx >= Math.ceil(labelStride * 0.6);
          const showXLabel =
            isFirst || isLast || (idx % labelStride === 0 && farEnoughFromEnd);

          return (
            <g
              key={point.id}
              className="cursor-crosshair"
              onMouseEnter={() => setHoveredIdx(idx)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              tabIndex={0}
              aria-label={`${point.fullLabel}: ${point.total.toLocaleString("en-US")}`}
            >
              {/* Full-slot hover hit target */}
              <rect
                x={padLeft + idx * slotW}
                y={padTop}
                width={slotW}
                height={plotH}
                fill={isHovered ? "var(--foreground)" : "transparent"}
                fillOpacity={isHovered ? 0.05 : 0}
              />

              {segments.map((seg) => (
                <rect
                  key={seg.key}
                  x={bx}
                  y={seg.y}
                  width={barW}
                  height={seg.h}
                  fill={`var(${seg.colorVar})`}
                  fillOpacity={seg.dimmed ? 0.2 : isHovered ? 1 : 0.9}
                  stroke={
                    useSegmentStroke && segments.length > 1
                      ? "var(--surface)"
                      : undefined
                  }
                  strokeWidth={useSegmentStroke && segments.length > 1 ? 0.75 : 0}
                  className="transition-opacity duration-150"
                />
              ))}

              {showXLabel && (
                <text
                  x={cx}
                  y={padTop + plotH + 16}
                  textAnchor={isFirst ? "start" : isLast ? "end" : "middle"}
                  fill={isHovered ? "var(--foreground)" : "var(--muted-foreground)"}
                  className="font-mono text-[9.5px]"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {point.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Quiet interactive legend */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {series.map((s) => {
          const isLocked = lockedSeries === s.key;
          const isDimmed = focusedSeries != null && focusedSeries !== s.key;
          return (
            <button
              key={s.key}
              type="button"
              onMouseEnter={() => onHoverSeries(s.key)}
              onMouseLeave={() => onHoverSeries(null)}
              onClick={() => onToggleSeries(s.key)}
              aria-pressed={isLocked}
              className={`mechanical-lever inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] cursor-pointer focus-visible:outline-1 focus-visible:outline-brand ${
                isLocked
                  ? "text-foreground underline underline-offset-4 decoration-brand"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              style={{ opacity: isDimmed ? 0.35 : 1 }}
            >
              <span
                className="inline-block w-2.5 h-1 shrink-0"
                style={{ backgroundColor: `var(${s.colorVar})` }}
              />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Floating precision tooltip */}
      {hoveredDatum && (
        <div
          className="pointer-events-none absolute top-1 z-20 min-w-44 border border-input bg-panel/95 px-3 py-2 font-mono text-[11px]"
          style={
            flipTooltipLeft
              ? { right: `${Math.max(4, (1 - hoveredXRatio) * 100 + 3)}%` }
              : { left: `${Math.min(65, hoveredXRatio * 100 + 3)}%` }
          }
        >
          <div className="flex items-center justify-between gap-4 border-b border-border pb-1 mb-1">
            <span className="text-foreground font-medium">
              {hoveredDatum.fullLabel}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {hoveredDatum.total.toLocaleString("en-US")}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            {series.map((s) => {
              const val = hoveredDatum.values[s.key] ?? 0;
              if (val === 0 && focusedSeries !== s.key) return null;
              return (
                <div
                  key={s.key}
                  className="flex items-center justify-between gap-3 tabular-nums"
                  style={{
                    opacity:
                      focusedSeries != null && focusedSeries !== s.key ? 0.3 : 1,
                  }}
                >
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <span
                      className="inline-block w-2 h-1 shrink-0"
                      style={{ backgroundColor: `var(${s.colorVar})` }}
                    />
                    {s.label}
                  </span>
                  <span className="text-foreground">
                    {val.toLocaleString("en-US")}{" "}
                    <span className="text-muted-foreground">
                      ({formatPct(val, hoveredDatum.total)})
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
