"use client";

import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";

export function MarketingShell({
  children,
  eventsHref = "/#eventos",
}: {
  children: ReactNode;
  eventsHref?: string;
}) {
  return (
    <div className="min-h-screen nocturna-bg-main">
      <SiteHeader eventsHref={eventsHref} />
      <main className="pt-24 sm:pt-28">{children}</main>
      <SiteFooter />
    </div>
  );
}
