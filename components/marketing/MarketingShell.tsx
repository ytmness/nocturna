"use client";

import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/marketing/SiteFooter";
import { SectionAtmosphere } from "@/components/landing/SectionAtmosphere";

export function MarketingShell({
  children,
  eventsHref = "/#eventos",
  atmosphereSrc,
}: {
  children: ReactNode;
  eventsHref?: string;
  /** Optional full-page section plate under the header (v4 webp). */
  atmosphereSrc?: string;
}) {
  return (
    <div className="min-h-screen nocturna-bg-main">
      <SiteHeader eventsHref={eventsHref} />
      <main className="pt-24 sm:pt-28">
        {atmosphereSrc ? (
          <SectionAtmosphere
            imageSrc={atmosphereSrc}
            className="min-h-[calc(100vh-6rem)]"
            overlayOpacity={0.78}
          >
            {children}
          </SectionAtmosphere>
        ) : (
          children
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
