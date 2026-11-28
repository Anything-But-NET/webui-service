import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AnalyticsDashboardView } from "@/components/analytics-dashboard-view";
import { AnalyticsFilterBar } from "@/components/analytics-filter-bar";
import { CopyButton } from "@/components/copy-button";
import { ErrorPanel } from "@/components/error-panel";
import { PageHeader, TableSkeleton } from "@/components/page-shell";
import {
  fetchPromptOutcomeAnalytics,
  fetchPromptVersionDetail,
} from "@/lib/core-api";
import { formatDateTime, singleParam } from "@/lib/format";
import type { ChatChannel } from "@/lib/types";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const VALID_CHANNELS = new Set<ChatChannel>(["SLACK", "TEAMS"]);

function formatMetadataValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

async function PromptDetailContent({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const rawChannel = singleParam(sp.channel);
  const channel =
    rawChannel && VALID_CHANNELS.has(rawChannel as ChatChannel)
      ? (rawChannel as ChatChannel)
      : undefined;
  const from = singleParam(sp.from);
  const to = singleParam(sp.to);

  const [detailResult, analyticsResult] = await Promise.all([
    fetchPromptVersionDetail(id),
    fetchPromptOutcomeAnalytics(id, { from, to, channel }),
  ]);

  if (!detailResult.ok) {
    if (detailResult.status === 401) redirect("/login");
    return (
      <ErrorPanel status={detailResult.status} message={detailResult.message} />
    );
  }

  const prompt = detailResult.data;
  const metadataEntries = Object.entries(prompt.metadata ?? {});
  const filterKey = `${id}|${channel ?? ""}|${from ?? ""}|${to ?? ""}`;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={prompt.id}
        monoTitle
        description={`Created ${formatDateTime(prompt.created_at)}`}
        actions={
          <div className="flex items-center gap-2">
            <CopyButton value={prompt.id} label="Copy ID" />
            <Link
              href="/prompts"
              className="mechanical-lever inline-flex items-center gap-1.5 h-8 px-3 border border-input bg-background text-muted-foreground hover:text-foreground hover:border-foreground font-mono text-[11px] uppercase tracking-[0.06em]"
            >
              <ArrowLeft className="size-3.5" />
              <span>All Prompts</span>
            </Link>
          </div>
        }
      />

      {/* System Prompt & Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 border border-border bg-surface">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between gap-2">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              System Prompt
            </h2>
            <CopyButton value={prompt.prompt_text} label="Copy Prompt" />
          </div>
          <pre className="bg-surface p-5 font-mono text-xs leading-relaxed text-foreground whitespace-pre-wrap break-words max-h-96 overflow-y-auto">
            {prompt.prompt_text}
          </pre>
        </div>

        <div className="lg:col-span-4 border border-border bg-surface">
          <div className="px-5 py-3 border-b border-border">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Metadata
            </h2>
          </div>
          {metadataEntries.length === 0 ? (
            <p className="p-5 font-mono text-xs text-muted-foreground">
              No metadata attached.
            </p>
          ) : (
            <dl className="divide-y divide-border bg-surface">
              {metadataEntries.map(([key, val]) => (
                <div
                  key={key}
                  className="px-4 py-2.5 flex items-start justify-between gap-3"
                >
                  <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                    {key}
                  </dt>
                  <dd className="font-mono text-xs text-foreground text-right break-all">
                    {formatMetadataValue(val)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {/* Prompt-Scoped Outcome Analytics */}
      <section className="flex flex-col gap-6 pt-6 border-t border-border">
        <h2 className="font-heading text-3xl font-normal tracking-[-0.02em] text-foreground">
          Scoped Outcome Analytics.
        </h2>

        <AnalyticsFilterBar
          key={filterKey}
          initialChannel={channel}
          initialFrom={from}
          initialTo={to}
        />

        {analyticsResult.ok ? (
          <AnalyticsDashboardView data={analyticsResult.data} />
        ) : (
          <ErrorPanel
            status={analyticsResult.status}
            message={analyticsResult.message}
          />
        )}
      </section>
    </div>
  );
}

export default function PromptDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <PromptDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
