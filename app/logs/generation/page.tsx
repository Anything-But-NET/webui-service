import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ErrorPanel } from "@/components/error-panel";
import { GenerationFilterBar } from "@/components/logs-filter-bar";
import { PageHeader, TableSkeleton } from "@/components/page-shell";
import { PaginationBar } from "@/components/pagination-bar";
import {
  ErrorCategoryBadge,
  EscalationStatusBadge,
  GenerationOutcomeBadge,
  ReasonCodeBadge,
} from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchGenerationLogs } from "@/lib/core-api";
import {
  formatDateTime,
  parsePageParam,
  parseSizeParam,
  singleParam,
} from "@/lib/format";
import type { ErrorCategory, GenerationOutcome } from "@/lib/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const VALID_OUTCOMES = new Set<GenerationOutcome>([
  "ANSWERED",
  "SAFE_NO_ANSWER",
  "ESCALATED",
  "FAILURE",
]);
const VALID_ERROR_CATEGORIES = new Set<ErrorCategory>([
  "VALIDATION_ERROR",
  "RETRIEVAL_TIMEOUT",
  "VECTOR_DB_UNAVAILABLE",
  "LLM_PROVIDER_ERROR",
  "INTERNAL_ERROR",
  "INTERNAL_CONNECTION_ERROR",
]);

async function GenerationLogsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const page = parsePageParam(sp.page, 0);
  const size = parseSizeParam(sp.size, 20);
  const rawOutcome = singleParam(sp.outcome);
  const outcome =
    rawOutcome && VALID_OUTCOMES.has(rawOutcome as GenerationOutcome)
      ? (rawOutcome as GenerationOutcome)
      : undefined;
  const rawCategory = singleParam(sp.error_category);
  const error_category =
    rawCategory && VALID_ERROR_CATEGORIES.has(rawCategory as ErrorCategory)
      ? (rawCategory as ErrorCategory)
      : undefined;
  const from = singleParam(sp.from);
  const to = singleParam(sp.to);

  const result = await fetchGenerationLogs({
    page,
    size,
    outcome,
    error_category,
    from,
    to,
  });

  if (!result.ok) {
    if (result.status === 401) redirect("/login");
    return <ErrorPanel status={result.status} message={result.message} />;
  }

  const data = result.data;
  const filterKey = `${outcome ?? ""}|${error_category ?? ""}|${from ?? ""}|${to ?? ""}`;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Generation Logs." />

      <GenerationFilterBar
        key={filterKey}
        initialOutcome={outcome}
        initialErrorCategory={error_category}
        initialFrom={from}
        initialTo={to}
        size={size}
      />

      <div className="border border-border bg-surface">
        <Table className="table-fixed w-full min-w-[1020px]">
          <TableHeader>
            <TableRow className="bg-panel/60 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:bg-panel/60">
              <TableHead className="pl-4 pr-3">Query</TableHead>
              <TableHead className="px-3 w-[210px]">Outcome</TableHead>
              <TableHead className="px-3 w-[210px]">Reason / Error</TableHead>
              <TableHead className="px-3 w-[72px]">Score</TableHead>
              <TableHead className="px-3 w-[96px]">Latency</TableHead>
              <TableHead className="px-3 w-[88px]">Prompt</TableHead>
              <TableHead className="pl-3 pr-4 w-[164px]">Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={7}
                  className="px-4 py-12 text-center font-mono text-xs text-muted-foreground"
                >
                  No generation logs match the current filters.
                </TableCell>
              </TableRow>
            ) : (
              data.items.map((log) => (
                <TableRow key={log.id} className="hover:bg-panel/80">
                  <TableCell className="pl-4 pr-3 min-w-0">
                    <div
                      className="font-mono text-xs text-foreground truncate"
                      title={log.query_id}
                    >
                      {log.query_id}
                    </div>
                    {log.channel && (
                      <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
                        {log.channel}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="px-3">
                    {log.escalation_id ? (
                      <Link
                        href={`/escalations/${log.escalation_id}`}
                        className="inline-flex flex-wrap items-center gap-1.5 hover:opacity-80 mechanical-lever"
                        title="View escalation"
                      >
                        <GenerationOutcomeBadge outcome={log.outcome} />
                        {log.resolution_status && (
                          <EscalationStatusBadge status={log.resolution_status} />
                        )}
                      </Link>
                    ) : (
                      <GenerationOutcomeBadge outcome={log.outcome} />
                    )}
                  </TableCell>
                  <TableCell className="px-3">
                    <div className="flex flex-wrap items-center gap-1">
                      {log.reason_code && (
                        <ReasonCodeBadge reasonCode={log.reason_code} />
                      )}
                      {log.error_category && (
                        <ErrorCategoryBadge category={log.error_category} />
                      )}
                      {!log.reason_code && !log.error_category && (
                        <span className="font-mono text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="px-3 font-mono text-xs tabular-nums">
                    {log.confidence_score != null ? (
                      <span className="text-foreground">
                        {log.confidence_score.toFixed(3)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="px-3 font-mono text-xs tabular-nums whitespace-nowrap">
                    {log.latency_ms != null ? (
                      <span className="text-foreground">
                        {log.latency_ms.toLocaleString("en-US")} ms
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="px-3 font-mono text-xs">
                    {log.prompt_version_id ? (
                      <Link
                        href={`/prompts/${log.prompt_version_id}`}
                        className="text-foreground underline underline-offset-4 hover:text-brand mechanical-lever"
                        title={log.prompt_version_id}
                      >
                        {log.prompt_version_id.slice(0, 8)}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="pl-3 pr-4 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                    {formatDateTime(log.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationBar
        page={data.page}
        size={data.size}
        totalElements={data.total_elements}
        totalPages={data.total_pages}
      />
    </div>
  );
}

export default function GenerationLogsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <GenerationLogsContent searchParams={searchParams} />
    </Suspense>
  );
}
