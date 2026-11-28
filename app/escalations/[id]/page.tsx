import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { ErrorPanel } from "@/components/error-panel";
import { EscalationResponseForm } from "@/components/escalation-response-form";
import { EscalationStatusActions } from "@/components/escalation-status-actions";
import { TableSkeleton } from "@/components/page-shell";
import {
  ChatChannelBadge,
  EscalationStatusBadge,
  ReasonCodeBadge,
} from "@/components/status-badge";
import { fetchEscalationDetail } from "@/lib/core-api";
import { formatDateTime } from "@/lib/format";

async function EscalationDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await fetchEscalationDetail(id);
  if (!result.ok) {
    if (result.status === 401) redirect("/login");
    return <ErrorPanel status={result.status} message={result.message} />;
  }

  const esc = result.data;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
        <div className="flex flex-col gap-3">
          <Link
            href="/escalations"
            className="mechanical-lever inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground hover:text-foreground w-fit"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to escalations</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-4xl sm:text-5xl font-normal tracking-[-0.02em] leading-[1.02] text-foreground">
              Escalation Detail.
            </h1>
            <EscalationStatusBadge status={esc.status} />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>query_id: {esc.query_id}</span>
              <CopyButton value={esc.query_id} label="Copy query ID" />
            </div>
            <div className="flex items-center gap-2">
              <span>id: {esc.id.slice(0, 8)}</span>
              <CopyButton value={esc.id} label="Copy escalation ID" />
            </div>
          </div>
        </div>

        <EscalationStatusActions
          escalationId={esc.id}
          currentStatus={esc.status}
        />
      </div>

      {/* Question + Context Spec */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-3">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            Question
          </h2>
          <div className="border-l-2 border-brand pl-5 py-1">
            <p className="text-base leading-relaxed text-foreground whitespace-pre-wrap">
              {esc.question_text}
            </p>
          </div>
        </div>

        <dl className="lg:col-span-4 border border-border bg-surface divide-y divide-border font-mono text-xs">
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Requester</dt>
            <dd className="text-foreground truncate">{esc.requester_email}</dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Channel</dt>
            <dd><ChatChannelBadge channel={esc.channel} /></dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Reason</dt>
            <dd><ReasonCodeBadge reasonCode={esc.reason_code} /></dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Confidence</dt>
            <dd className="text-foreground tabular-nums">
              {esc.confidence_score != null
                ? esc.confidence_score.toFixed(3)
                : "Not scored"}
            </dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Created</dt>
            <dd className="text-foreground">{formatDateTime(esc.created_at)}</dd>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Updated</dt>
            <dd className="text-foreground">{formatDateTime(esc.updated_at)}</dd>
          </div>
          {esc.resolved_at && (
            <div className="px-4 py-2.5 flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Resolved</dt>
              <dd className="text-foreground">{formatDateTime(esc.resolved_at)}</dd>
            </div>
          )}
        </dl>
      </div>

      <EscalationResponseForm
        escalationId={esc.id}
        currentStatus={esc.status}
        initialResolutionText={esc.resolution_text}
        resolutionUpdatedAt={esc.resolution_updated_at}
        resolvedByOperatorId={esc.resolved_by_operator_id}
      />

      {/* Source References */}
      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
          Source References ({esc.source_references.length})
        </h2>
        {esc.source_references.length === 0 ? (
          <p className="font-mono text-xs text-muted-foreground">
            No source references attached.
          </p>
        ) : (
          <div className="divide-y divide-border border-t border-b border-border">
            {esc.source_references.map((ref) => (
              <div
                key={`${ref.document_id}-${ref.chunk_id}`}
                className="py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm text-foreground truncate">
                    {ref.title ?? ref.document_id}
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    doc: {ref.document_id} · chunk: {ref.chunk_id} · score:{" "}
                    {ref.score.toFixed(3)}
                  </div>
                </div>
                {ref.url && (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mechanical-lever inline-flex items-center gap-1 font-mono text-xs text-foreground hover:text-brand"
                  >
                    <span>Open</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Status History */}
      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
          Status History
        </h2>
        {esc.status_history.length === 0 ? (
          <p className="font-mono text-xs text-muted-foreground">
            No status transitions recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-border border-t border-b border-border">
            {esc.status_history.map((entry) => (
              <div
                key={entry.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs"
              >
                <div className="flex items-center gap-2">
                  {entry.from_status ? (
                    <>
                      <EscalationStatusBadge status={entry.from_status} />
                      <span className="text-muted-foreground">→</span>
                    </>
                  ) : null}
                  <EscalationStatusBadge status={entry.to_status} />
                  {entry.changed_by_operator_id && (
                    <span className="text-muted-foreground">
                      by {entry.changed_by_operator_id.slice(0, 8)}
                    </span>
                  )}
                </div>
                <span className="text-muted-foreground">
                  {formatDateTime(entry.changed_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function EscalationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={5} />}>
      <EscalationDetailContent params={params} />
    </Suspense>
  );
}
