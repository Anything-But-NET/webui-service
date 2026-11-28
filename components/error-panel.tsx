import Link from "next/link";
import { AlertTriangle, ShieldOff } from "lucide-react";

export function ErrorPanel({
  status,
  message,
}: {
  status: number;
  message: string;
}) {
  const isForbidden = status === 403;

  return (
    <div className="border border-destructive/50 bg-surface p-6 flex flex-col gap-4">
      <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.08em] text-destructive">
        {isForbidden ? (
          <ShieldOff className="size-4" aria-hidden="true" />
        ) : (
          <AlertTriangle className="size-4" aria-hidden="true" />
        )}
        <span>
          {isForbidden ? "Access Denied (403)" : `Request Failed (${status})`}
        </span>
      </div>
      <p className="text-sm text-muted-foreground max-w-xl">{message}</p>
      <div>
        <Link
          href="/"
          className="mechanical-lever inline-flex items-center h-8 px-3.5 border border-input bg-background text-foreground hover:border-foreground font-mono text-[11px] uppercase tracking-[0.06em]"
        >
          Back to overview
        </Link>
      </div>
    </div>
  );
}
