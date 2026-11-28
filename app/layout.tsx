import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import SessionShell from "@/components/session-shell";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-heading",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SoVa — Control Plane",
  description: "Deterministic governance, telemetry, and escalation control plane.",
  icons: {
    icon: "/sova-logo.svg",
  },
};

function ShellFallback() {
  return (
    <>
      <header className="sticky top-0 z-40 h-16 border-b border-border bg-background" />
      <main className="flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 py-10" />
    </>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "dark h-full antialiased",
        geistSans.variable,
        geistMono.variable,
        instrumentSerif.variable
      )}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans selection:bg-brand selection:text-foreground">
        <Suspense fallback={<ShellFallback />}>
          <SessionShell>{children}</SessionShell>
        </Suspense>
      </body>
    </html>
  );
}
