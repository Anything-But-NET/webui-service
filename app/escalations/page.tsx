import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ErrorPanel } from "@/components/error-panel";
import { EscalationsFilterBar } from "@/components/escalations-filter-bar";
import { PageHeader, TableSkeleton } from "@/components/page-shell";
import { PaginationBar } from "@/components/pagination-bar";
import {
  EscalationStatusBadge,
  ReasonCodeBadge,
} from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchEscalations } from "@/lib/core-api";
import {
  formatDateTime,
  parsePageParam,
  parseSizeParam,
  singleParam,
} from "@/lib/format";
import type { EscalationResolutionStatus } from "@/lib/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const VALID_STATUSES = new Set<EscalationResolutionStatus>([
  "PENDING",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
  "CANCELLED",
]);

async function EscalationsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const page = parsePageParam(sp.page, 0);
  const size = parseSizeParam(sp.size, 20);
  const rawStatus = singleParam(sp.status);
  const status =
    rawStatus && VALID_STATUSES.has(rawStatus as EscalationResolutionStatus)
      ? (rawStatus as EscalationResolutionStatus)
      : undefined;
  const query_id = singleParam(sp.query_id);
  const from = singleParam(sp.from);
  const to = singleParam(sp.to);

  const result = await fetchEscalations({ page, size, status, query_id, from, to });
  if (!result.ok) {
    if (result.status === 401) redirect("/login");
    return <ErrorPanel status={result.status} message={result.message} />;
  }

  const data = result.data;
  const filterKey = `${status ?? ""}|${query_id ?? ""}|${from ?? ""}|${to ?? ""}`;
  const hasActiveFilters = Boolean(status || query_id || from || to);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Escalations."
        description="User-confirmed inquiries routed to human authority."
      />

      <EscalationsFilterBar
        key={filterKey}
        initialStatus={status}
        initialQueryId={query_id}
        initialFrom={from}
        initialTo={to}
        size={size}
      />

      <div className="border border-border bg-surface">
        <Table className="table-fixed w-full min-w-[1020px]">
          <TableHeader>
            <TableRow className="bg-panel/60 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:bg-panel/60">
              <TableHead className="pl-4 pr-3">Question</TableHead>
              <TableHead className="px-3 w-[190px]">Requester</TableHead>
              <TableHead className="px-3 w-[156px]">Status</TableHead>
              <TableHead className="px-3 w-[160px]">Response</TableHead>
              <TableHead className="px-3 w-[72px]">Score</TableHead>
              <TableHead className="px-3 w-[164px]">Created</TableHead>
              <TableHead className="pl-3 pr-4 w-[108px] text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={7}
                  className="px-4 py-12 text-center font-mono text-xs text-muted-foreground"
                >
                  <div className="flex flex-col items-center gap-2">
                    <span>
                      {hasActiveFilters
                        ? "No escalations match the current filters."
                        : "The escalation queue is empty."}
                    </span>
                    {hasActiveFilters && (
                      <Link
                        href="/escalations"
                        className="text-foreground underline underline-offset-4 hover:text-brand"
                      >
                        Clear filters
                      </Link>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              data.items.map((item) => (
                <TableRow key={item.id} className="hover:bg-panel/80">
                  <TableCell className="pl-4 pr-3 min-w-0">
                    <Link
                      href={`/escalations/${item.id}`}
                      className="block font-medium text-foreground hover:text-brand truncate mechanical-lever"
                      title={item.question_text}
                    >
                      {item.question_text}
                    </Link>
                    <div
                      className="font-mono text-[11px] text-muted-foreground truncate"
                      title={item.query_id}
                    >
                      {item.query_id}
                    </div>
                  </TableCell>
                  <TableCell className="px-3 min-w-0">
                    <div
                      className="font-mono text-xs text-foreground truncate"
                      title={item.requester_email}
                    >
                      {item.requester_email}
                    </div>
                    {item.channel && (
                      <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
                        {item.channel}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="px-3">
                    <div className="flex flex-col items-start gap-1">
                      <EscalationStatusBadge status={item.status} />
                      {item.reason_code && (
                        <ReasonCodeBadge reasonCode={item.reason_code} />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="px-3 min-w-0">
                    {item.resolution_text ? (
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <Badge
                          variant="outline"
                          className="w-fit font-mono text-[10px] border-success/40 bg-success/10 text-success px-1.5 py-0.5"
                        >
                          RECORDED
                        </Badge>
                        <span
                          className="text-xs text-muted-foreground truncate"
                          title={item.resolution_text}
                        >
                          {item.resolution_text}
                        </span>
                      </div>
                    ) : (
                      <span className="font-mono text-xs text-muted-foreground">
                        Awaiting
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="px-3 font-mono text-xs tabular-nums">
                    {item.confidence_score != null ? (
                      <span className="text-foreground">
                        {item.confidence_score.toFixed(3)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                    {formatDateTime(item.created_at)}
                  </TableCell>
                  <TableCell className="pl-3 pr-4 text-right whitespace-nowrap">
                    <Link
                      href={`/escalations/${item.id}`}
                      className="mechanical-lever inline-flex items-center gap-1 h-7 px-2 border border-input bg-surface text-foreground hover:border-foreground font-mono text-[10px] uppercase tracking-[0.06em]"
                    >
                      <span>{item.resolution_text ? "View" : "Answer"}</span>
                      <ArrowRight className="size-3" />
                    </Link>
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

export default function EscalationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <EscalationsContent searchParams={searchParams} />
    </Suspense>
  );
}
