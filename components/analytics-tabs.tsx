"use client";

import { useState, type ReactNode } from "react";

type AnalyticsTab = "outcomes" | "escalations";

export function AnalyticsTabs({
  outcomesContent,
  escalationsContent,
}: {
  outcomesContent: ReactNode;
  escalationsContent: ReactNode;
}) {
  const [tab, setTab] = useState<AnalyticsTab>("outcomes");

  return (
    <div className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label="Analytics view"
        className="inline-flex border border-border bg-surface w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "outcomes"}
          onClick={() => setTab("outcomes")}
          className={`mechanical-lever relative h-9 px-4 font-mono text-[11px] uppercase tracking-[0.08em] focus-visible:outline-1 focus-visible:outline-brand ${
            tab === "outcomes"
              ? "bg-panel text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Question Outcomes</span>
          {tab === "outcomes" && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] bg-brand"
            />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "escalations"}
          onClick={() => setTab("escalations")}
          className={`mechanical-lever relative h-9 px-4 border-l border-border font-mono text-[11px] uppercase tracking-[0.08em] focus-visible:outline-1 focus-visible:outline-brand ${
            tab === "escalations"
              ? "bg-panel text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span>Escalations</span>
          {tab === "escalations" && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] bg-brand"
            />
          )}
        </button>
      </div>

      {tab === "outcomes" ? outcomesContent : escalationsContent}
    </div>
  );
}
