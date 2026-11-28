"use client";

import { useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toIsoOrUndefined, toLocalDateTimeInput } from "@/lib/format";
import type { ChatChannel } from "@/lib/types";

const CHANNELS: ChatChannel[] = ["SLACK", "TEAMS"];
const ALL_VALUE = "__ALL__";

const PRESETS = [
  { label: "24h", hours: 24 },
  { label: "7d", hours: 24 * 7 },
  { label: "30d", hours: 24 * 30 },
] as const;

export function AnalyticsFilterBar({
  initialChannel,
  initialFrom,
  initialTo,
}: {
  initialChannel?: ChatChannel;
  initialFrom?: string;
  initialTo?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [channel, setChannel] = useState<string>(initialChannel ?? ALL_VALUE);
  const [fromLocal, setFromLocal] = useState<string>(() =>
    toLocalDateTimeInput(initialFrom)
  );
  const [toLocal, setToLocal] = useState<string>(() =>
    toLocalDateTimeInput(initialTo)
  );
  const [dateError, setDateError] = useState<string | null>(null);

  function pushParams(nextChannel: string, nextFrom?: string, nextTo?: string) {
    if (
      nextFrom &&
      nextTo &&
      new Date(nextTo).getTime() < new Date(nextFrom).getTime()
    ) {
      setDateError("End date (To) cannot be earlier than start date (From).");
      return;
    }
    setDateError(null);
    const sp = new URLSearchParams();
    if (nextChannel !== ALL_VALUE) sp.set("channel", nextChannel);
    if (nextFrom) sp.set("from", nextFrom);
    if (nextTo) sp.set("to", nextTo);
    const qs = sp.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleApply(e: FormEvent) {
    e.preventDefault();
    pushParams(channel, toIsoOrUndefined(fromLocal), toIsoOrUndefined(toLocal));
  }

  function handlePreset(hours: number) {
    const now = new Date();
    const start = new Date(now.getTime() - hours * 60 * 60 * 1000);
    const fromIso = start.toISOString();
    const toIso = now.toISOString();
    setDateError(null);
    setFromLocal(toLocalDateTimeInput(fromIso));
    setToLocal(toLocalDateTimeInput(toIso));
    pushParams(channel, fromIso, toIso);
  }

  function handleReset() {
    setDateError(null);
    setChannel(ALL_VALUE);
    setFromLocal("");
    setToLocal("");
    router.push(pathname);
  }

  return (
    <div className="flex flex-col gap-4 border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
          Window
        </span>
        <div className="inline-flex border border-border bg-surface">
          {PRESETS.map((preset, idx) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handlePreset(preset.hours)}
              className={`mechanical-lever h-7 px-3 font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground hover:text-foreground hover:bg-panel ${
                idx > 0 ? "border-l border-border" : ""
              }`}
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="mechanical-lever h-7 px-3 border-l border-border font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground hover:text-foreground hover:bg-panel"
          >
            All
          </button>
        </div>
      </div>

      <form
        onSubmit={handleApply}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
      >
        <div className="flex flex-col gap-1.5">
          <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
            Channel
          </label>
          <Select
            value={channel}
            onValueChange={(value) => setChannel(value ?? ALL_VALUE)}
          >
            <SelectTrigger className="w-full h-8 font-mono text-xs">
              <SelectValue placeholder="All channels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All channels</SelectItem>
              {CHANNELS.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="analytics-filter-from"
            className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground"
          >
            From
          </label>
          <Input
            id="analytics-filter-from"
            type="datetime-local"
            value={fromLocal}
            aria-invalid={Boolean(dateError)}
            onChange={(e) => {
              setFromLocal(e.target.value);
              if (dateError) setDateError(null);
            }}
            className="h-8 font-mono text-xs"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="analytics-filter-to"
            className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground"
          >
            To
          </label>
          <Input
            id="analytics-filter-to"
            type="datetime-local"
            value={toLocal}
            aria-invalid={Boolean(dateError)}
            onChange={(e) => {
              setToLocal(e.target.value);
              if (dateError) setDateError(null);
            }}
            className="h-8 font-mono text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="submit"
            size="sm"
            className="flex-1 h-8 gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em]"
          >
            <Search className="size-3.5" />
            <span>Apply</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            onClick={handleReset}
            aria-label="Reset analytics filters"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        </div>
      </form>

      {dateError && (
        <p role="alert" className="font-mono text-xs text-destructive">
          {dateError}
        </p>
      )}
    </div>
  );
}
