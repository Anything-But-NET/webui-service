import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AnalyticsDashboardView } from "@/components/analytics-dashboard-view";
import { AnalyticsFilterBar } from "@/components/analytics-filter-bar";
import { AnalyticsTabs } from "@/components/analytics-tabs";
import { ErrorPanel } from "@/components/error-panel";
import { EscalationAnalyticsView } from "@/components/escalation-analytics-view";
import { PageHeader, TableSkeleton } from "@/components/page-shell";
import {
  fetchEscalationAnalytics,
  fetchQuestionOutcomeAnalytics,
} from "@/lib/core-api";
import { singleParam } from "@/lib/format";
import type { ChatChannel } from "@/lib/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const VALID_CHANNELS = new Set<ChatChannel>(["SLACK", "TEAMS"]);

async function AnalyticsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const rawChannel = singleParam(sp.channel);
  const channel =
    rawChannel && VALID_CHANNELS.has(rawChannel as ChatChannel)
      ? (rawChannel as ChatChannel)
      : undefined;
  const from = singleParam(sp.from);
  const to = singleParam(sp.to);

  const [outcomesResult, escalationsResult] = await Promise.all([
    fetchQuestionOutcomeAnalytics({ from, to, channel }),
    fetchEscalationAnalytics({ from, to, channel }),
  ]);

  if (!outcomesResult.ok && outcomesResult.status === 401) {
    redirect("/login");
  }
  if (!escalationsResult.ok && escalationsResult.status === 401) {
    redirect("/login");
  }

  const filterKey = `${channel ?? ""}|${from ?? ""}|${to ?? ""}`;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Analytics." />

      <AnalyticsFilterBar
        key={filterKey}
        initialChannel={channel}
        initialFrom={from}
        initialTo={to}
      />

      <AnalyticsTabs
        outcomesContent={
          outcomesResult.ok ? (
            <AnalyticsDashboardView data={outcomesResult.data} />
          ) : (
            <ErrorPanel
              status={outcomesResult.status}
              message={outcomesResult.message}
            />
          )
        }
        escalationsContent={
          escalationsResult.ok ? (
            <EscalationAnalyticsView data={escalationsResult.data} />
          ) : (
            <ErrorPanel
              status={escalationsResult.status}
              message={escalationsResult.message}
            />
          )
        }
      />
    </div>
  );
}

export default function AnalyticsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
