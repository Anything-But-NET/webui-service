"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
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
import type { EscalationResolutionStatus } from "@/lib/types";

const STATUS_OPTIONS: Array<{
  value: EscalationResolutionStatus;
  label: string;
}> = [
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function EscalationsFilterBar({
  initialStatus,
  initialQueryId,
  initialFrom,
  initialTo,
  size,
}: {
  initialStatus?: EscalationResolutionStatus;
  initialQueryId?: string;
  initialFrom?: string;
  initialTo?: string;
  size: number;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<string>(initialStatus ?? "ALL");
  const [queryId, setQueryId] = useState<string>(initialQueryId ?? "");
  const [fromLocal, setFromLocal] = useState<string>(() =>
    toLocalDateTimeInput(initialFrom)
  );
  const [toLocal, setToLocal] = useState<string>(() =>
    toLocalDateTimeInput(initialTo)
  );

  function applyFilters(
    nextStatus: string,
    nextQueryId: string,
    nextFromLocal: string,
    nextToLocal: string
  ) {
    const sp = new URLSearchParams();
    sp.set("page", "0");
    sp.set("size", String(size));
    if (nextStatus !== "ALL") sp.set("status", nextStatus);
    if (nextQueryId.trim()) sp.set("query_id", nextQueryId.trim());
    const fromIso = toIsoOrUndefined(nextFromLocal);
    const toIso = toIsoOrUndefined(nextToLocal);
    if (fromIso) sp.set("from", fromIso);
    if (toIso) sp.set("to", toIso);
    router.push(`/escalations?${sp.toString()}`);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    applyFilters(status, queryId, fromLocal, toLocal);
  }

  function handleReset() {
    setStatus("ALL");
    setQueryId("");
    setFromLocal("");
    setToLocal("");
    router.push(`/escalations?page=0&size=${size}`);
  }

  const hasFilters =
    status !== "ALL" ||
    queryId.trim() !== "" ||
    fromLocal !== "" ||
    toLocal !== "";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          type="button"
          size="xs"
          variant={status === "ALL" ? "default" : "outline"}
          onClick={() => {
            setStatus("ALL");
            applyFilters("ALL", queryId, fromLocal, toLocal);
          }}
        >
          All
        </Button>
        {STATUS_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            type="button"
            size="xs"
            variant={status === opt.value ? "default" : "outline"}
            onClick={() => {
              setStatus(opt.value);
              applyFilters(opt.value, queryId, fromLocal, toLocal);
            }}
          >
            {opt.label}
          </Button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 border border-border bg-card p-3 items-end"
      >
        <div className="flex flex-col gap-1">
          <label className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Status
          </label>
          <Select
            value={status}
            onValueChange={(val) => {
              const next = val ?? "ALL";
              setStatus(next);
              applyFilters(next, queryId, fromLocal, toLocal);