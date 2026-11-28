import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PageHeader, TableSkeleton } from "@/components/page-shell";
import {
  AuthorityBadge,
  OperatorStatusBadge,
} from "@/components/status-badge";
import { getServerSession } from "@/lib/auth";
import { fetchQuestionOutcomeAnalytics } from "@/lib/core-api";
import type { OperatorAuthority } from "@/lib/types";

interface DashboardModule {
  title: string;
  href: string;
  authority: OperatorAuthority;
  description: string;
}

const MODULES: DashboardModule[] = [
  {
    title: "Outcome Analytics",
    href: "/analytics",
    authority: "ANALYTICS",
    description:
      "Answer rates, safe abstentions, escalations, latency percentiles, and daily UTC trends.",
  },
  {
    title: "Escalations",
    href: "/escalations",
    authority: "ESCALATIONS",
    description:
      "User-confirmed escalation queue, retrieved source context, and expert resolution state machine.",
  },
  {
    title: "Prompt Versions",
    href: "/prompts",
    authority: "PROMPTS",
    description:
      "Read-only inspection of content-addressed system prompts, metadata, and scoped outcomes.",
  },
  {
    title: "Documents",
    href: "/documents",
    authority: "METADATA",
    description:
      "Indexed corpus records, source origins, and synchronization timestamps.",
  },
  {
    title: "Ingestion Logs",
    href: "/logs/ingestion",
    authority: "LOGS",
    description:
      "Document acquisition, parsing, and vector storage pipeline runs and failures.",
  },
  {
    title: "Generation Logs",
    href: "/logs/generation",
    authority: "LOGS",
    description:
      "Query outcomes, calibrated confidence scores, latencies, and error categories.",
  },
  {
    title: "Users & ACLs",
    href: "/users",
    authority: "USERS",
    description:
      "Synchronized directory emails, group memberships, and clearance freshness.",
  },
  {
    title: "Operators",
    href: "/operators",
    authority: "OPERATORS",
    description:
      "Control plane operator accounts, granted authorities, and active status.",
  },
];

async function DashboardOverview() {
  const session = await getServerSession();
  if (!session.user) {
    redirect("/login");
  }

  const user = session.user;
  const granted = new Set(user.authorities);
  const availableModules = MODULES.filter(
    (m) =>
      granted.has(m.authority) ||
      (m.authority === "ESCALATIONS" && granted.has("OPERATORS"))
  );

  const analyticsResult = granted.has("ANALYTICS")
    ? await fetchQuestionOutcomeAnalytics({})
    : null;
  const analytics =
    analyticsResult && analyticsResult.ok ? analyticsResult.data : null;
  const answeredCount =
    analytics?.outcome_counts.find((item) => item.outcome === "ANSWERED")
      ?.count ?? 0;
  const answerRate =
    analytics && analytics.total_questions > 0
      ? `${((answeredCount / analytics.total_questions) * 100).toFixed(1)}%`
      : "—";

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Control Plane."
        actions={
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-muted-foreground">
              {user.email}
            </span>
            <OperatorStatusBadge status={user.status} />
          </div>
        }
      />

      {/* Operator Authorities Datum Strip */}
      <div className="flex flex-wrap items-center gap-2 -mt-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground mr-2">
          Authorities
        </span>
        {user.authorities.length > 0 ? (
          user.authorities.map((auth) => (
            <AuthorityBadge key={auth} authority={auth} />
          ))
        ) : (
          <span className="font-mono text-xs text-muted-foreground">NONE</span>
        )}
      </div>

      {/* Live KPI Band */}
      {analytics && (
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-border bg-surface">
          <div className="p-6 border-r border-b border-border space-y-2">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Total Questions
            </dt>
            <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
              {analytics.total_questions.toLocaleString("en-US")}
            </dd>
          </div>
          <div className="p-6 border-r border-b border-border space-y-2">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Answer Rate
            </dt>
            <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
              {answerRate}
            </dd>
          </div>
          <div className="p-6 border-r border-b border-border space-y-2">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Avg Confidence
            </dt>
            <dd className="font-mono text-3xl font-medium tabular-nums text-foreground">
              {analytics.avg_confidence_score != null
                ? analytics.avg_confidence_score.toFixed(3)
                : "Not scored"}
            </dd>
          </div>
          <div className="p-6 border-r border-b border-border space-y-2">
            <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              Latency (Avg / P95)
            </dt>
            <dd className="font-mono text-xl font-medium tabular-nums text-foreground pt-1">
              {analytics.avg_latency_ms != null
                ? `${Math.round(analytics.avg_latency_ms).toLocaleString("en-US")} ms`
                : "Not recorded"}
              <span className="text-muted-foreground font-normal mx-1.5">/</span>
              {analytics.p95_latency_ms != null
                ? `${Math.round(analytics.p95_latency_ms).toLocaleString("en-US")} ms`
                : "Not recorded"}
            </dd>
          </div>
        </dl>
      )}

      {/* Module Directory */}
      {availableModules.length === 0 ? (
        <div className="border border-border bg-surface p-8 space-y-2">
          <h2 className="text-base font-medium text-foreground">
            No modules assigned.
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl">
            This operator account has no dashboard authorities assigned. Request
            access from an administrator with OPERATORS authority.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-border">
          {availableModules.map((mod) => (
            <Link
              key={mod.href}
              href={mod.href}
              className="mechanical-lever group border-r border-b border-border bg-background hover:bg-surface p-6 flex flex-col justify-between gap-6 focus-visible:outline-1 focus-visible:outline-brand"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    {mod.authority}
                  </span>
                  <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-brand mechanical-lever" />
                </div>
                <h2 className="text-lg font-medium tracking-tight text-foreground">
                  {mod.title}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {mod.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<TableSkeleton rows={4} />}>
      <DashboardOverview />
    </Suspense>
  );
}
