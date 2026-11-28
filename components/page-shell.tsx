import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export function PageHeader({
  title,
  description,
  actions,
  monoTitle = false,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  monoTitle?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="flex flex-col gap-2 min-w-0">
        <h1
          className={
            monoTitle
              ? "font-mono text-lg sm:text-xl font-medium tracking-tight text-foreground break-all"
              : "font-heading text-4xl sm:text-5xl font-normal tracking-[-0.02em] leading-[1.02] text-foreground"
          }
        >
          {title}
        </h1>
        {description && (
          <p className="text-sm text-muted-foreground max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-14 w-full border border-border bg-surface" />
      <div className="border border-border bg-surface divide-y divide-border">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-12 px-4 flex items-center gap-4">
            <Skeleton className="h-3 w-32 bg-panel" />
            <Skeleton className="h-3 flex-1 bg-panel" />
            <Skeleton className="h-3 w-24 bg-panel" />
          </div>
        ))}
      </div>
    </div>
  );
}
