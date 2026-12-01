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

const FAVICON_SCRIPT = `(function () {
  var mq = window.matchMedia("(prefers-color-scheme: light)");
  function updateFavicon(isLight) {
    var fg = isLight ? "#0b0b0a" : "#ece9e1";
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">' +
      '<path d="M2 2H30V20H24V8H8V24H20V30H2V2Z" fill="' + fg + '"/>' +
      '<circle cx="16" cy="16" r="4" fill="' + fg + '"/>' +
      '<rect x="24" y="24" width="6" height="6" fill="#c95b3c"/>' +
      "</svg>";
    var href = "data:image/svg+xml," + encodeURIComponent(svg);
    var links = document.querySelectorAll('link[rel*="icon"]');
    if (links.length === 0) {
      var link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/svg+xml";
      document.head.appendChild(link);
      links = [link];
    }
    for (var i = 0; i < links.length; i++) {
      links[i].type = "image/svg+xml";
      links[i].href = href;
    }
  }
  updateFavicon(mq.matches);
  mq.addEventListener("change", function (e) {
    updateFavicon(e.matches);
  });
})();`;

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
      <head>
        <script dangerouslySetInnerHTML={{ __html: FAVICON_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans selection:bg-brand selection:text-foreground">
        <Suspense fallback={<ShellFallback />}>
          <SessionShell>{children}</SessionShell>
        </Suspense>
      </body>
    </html>
  );
}
