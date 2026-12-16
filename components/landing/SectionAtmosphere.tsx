"use client";

import type { ReactNode } from "react";

type SectionAtmosphereProps = {
  /** Path under public/, e.g. /landing/v4/section-faq-bg.webp */
  imageSrc: string;
  children: ReactNode;
  className?: string;
  id?: string;
  /** Extra darkening over the image (0–1). Default keeps ivory text readable. */
  overlayOpacity?: number;
};

/**
 * Lazy-loaded section plate with dark vignette for ivory copy.
 */
export function SectionAtmosphere({
  imageSrc,
  children,
  className = "",
  id,
  overlayOpacity = 0.72,
}: SectionAtmosphereProps) {
  return (
    <section id={id} className={`relative overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageSrc}
        alt=""
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background: `
            linear-gradient(180deg, rgba(5,4,10,${overlayOpacity * 0.95}) 0%, rgba(5,4,10,${overlayOpacity * 0.75}) 40%, rgba(5,4,10,${overlayOpacity * 0.9}) 100%),
            radial-gradient(ellipse 90% 70% at 50% 30%, transparent 0%, rgba(0,0,0,${overlayOpacity * 0.55}) 100%)
          `,
        }}
      />
      <div className="relative z-10">{children}</div>
    </section>
  );
}
