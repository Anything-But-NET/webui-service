"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { useSession } from "@/components/session-provider";
import { SovaLogo } from "@/components/sova-logo";
import type { OperatorAuthority } from "@/lib/types";

interface NavItem {
  label: string;
  href: string;
  match: (pathname: string) => boolean;
  requires?: OperatorAuthority | "ESCALATIONS_OR_OPERATORS";
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Analytics",
    href: "/analytics",
    match: (p) => p.startsWith("/analytics"),
    requires: "ANALYTICS",
  },
  {
    label: "Escalations",
    href: "/escalations",
    match: (p) => p.startsWith("/escalations"),
    requires: "ESCALATIONS_OR_OPERATORS",
  },
  {
    label: "Prompts",
    href: "/prompts",
    match: (p) => p.startsWith("/prompts"),
    requires: "PROMPTS",
  },
  {
    label: "Documents",
    href: "/documents",
    match: (p) => p.startsWith("/documents"),
    requires: "METADATA",
  },
  {
    label: "Ingestion",
    href: "/logs/ingestion",
    match: (p) => p.startsWith("/logs/ingestion"),
    requires: "LOGS",
  },
  {
    label: "Generation",
    href: "/logs/generation",
    match: (p) => p.startsWith("/logs/generation"),
    requires: "LOGS",
  },
  {
    label: "Users",
    href: "/users",
    match: (p) => p.startsWith("/users"),
    requires: "USERS",
  },
  {
    label: "Operators",
    href: "/operators",
    match: (p) => p.startsWith("/operators"),
    requires: "OPERATORS",
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useSession();

  const authorities = new Set(user?.authorities ?? []);
  const visibleItems = user
    ? NAV_ITEMS.filter((item) => {
        if (!item.requires) return true;
        if (item.requires === "ESCALATIONS_OR_OPERATORS") {
          return authorities.has("ESCALATIONS") || authorities.has("OPERATORS");
        }
        return authorities.has(item.requires);
      })
    : [];

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-border bg-background">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-full flex items-center justify-between gap-6">
        <div className="flex items-center gap-8 h-full min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-3 shrink-0 focus-visible:outline-1 focus-visible:outline-brand focus-visible:outline-offset-4"
          >
            <SovaLogo className="size-4 shrink-0" />
            <span className="text-sm font-medium tracking-[0.16em] text-foreground uppercase">
              SoVa
            </span>
          </Link>

          {user && visibleItems.length > 0 && (
            <nav
              aria-label="Primary"
              className="flex items-stretch h-full overflow-x-auto no-scrollbar"
            >
              {visibleItems.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`mechanical-lever relative px-3.5 inline-flex items-center font-mono text-[11px] tracking-[0.08em] uppercase whitespace-nowrap focus-visible:outline-1 focus-visible:outline-brand ${
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-brand"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {user ? (
            <>
              <span className="hidden xl:inline-block font-mono text-[11px] text-muted-foreground truncate max-w-52">
                {user.email}
              </span>
              <button
                type="button"
                onClick={() => void logout()}
                className="mechanical-lever inline-flex items-center gap-2 h-8 px-3 border border-input bg-background text-muted-foreground hover:text-foreground hover:border-foreground font-mono text-[11px] tracking-[0.06em] uppercase focus-visible:outline-1 focus-visible:outline-brand"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            pathname !== "/login" && (
              <Link
                href="/login"
                className="mechanical-lever inline-flex items-center h-8 px-4 bg-primary text-primary-foreground hover:bg-brand hover:text-foreground font-mono text-[11px] tracking-[0.06em] uppercase"
              >
                Sign in
              </Link>
            )
          )}
        </div>
      </div>
    </header>
  );
}
