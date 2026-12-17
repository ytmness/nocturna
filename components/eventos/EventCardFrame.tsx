"use client";

import type { KeyboardEvent, ReactNode } from "react";

/**
 * Marco compartido de las tarjetas del carrusel de eventos.
 *
 * - Un solo radio (20px) en el contenedor con `overflow-hidden`: el póster
 *   nunca se sale ni deja esquinas desiguales.
 * - El borde 1px es una capa superpuesta (no `border` del contenedor), así
 *   queda por encima de la imagen y sin dobles bordes ni pixelado.
 * - Sin `backdrop-blur` (rompe el recorte redondeado dentro del coverflow 3D).
 */
export const EVENT_CARD_RADIUS = "rounded-[20px]";

type EventCardFrameProps = {
  children: ReactNode;
  onActivate: () => void;
  interactive?: boolean;
  disabled?: boolean;
  muted?: boolean;
  label?: string;
};

export function EventCardFrame({
  children,
  onActivate,
  interactive = true,
  disabled = false,
  muted = false,
  label,
}: EventCardFrameProps) {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onActivate();
    }
  };

  return (
    <article
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-disabled={disabled || undefined}
      aria-label={label}
      onClick={onActivate}
      onKeyDown={interactive ? onKeyDown : undefined}
      className={`group relative isolate flex h-full w-full flex-col overflow-hidden ${EVENT_CARD_RADIUS} bg-[#0B0912] md:[transform:translateZ(0)] [-webkit-mask-image:-webkit-radial-gradient(white,black)] shadow-[0_14px_40px_-14px_rgba(0,0,0,0.8)] outline-none transition-[transform,box-shadow] duration-300 ease-out motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-[#E0C58A]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05040A] ${
        interactive
          ? "cursor-pointer hover:-translate-y-1 hover:shadow-[0_22px_54px_-16px_rgba(0,0,0,0.9),0_0_38px_-10px_rgba(201,169,110,0.28),0_0_46px_-18px_rgba(217,70,239,0.3)]"
          : "cursor-default"
      } ${muted ? "opacity-90" : ""}`}
    >
      {children}
      {/* Borde 1px por encima de la imagen */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-0 z-30 ${EVENT_CARD_RADIUS} ring-1 ring-inset ring-white/10 transition-shadow duration-300 group-hover:ring-[#C9A96E]/45`}
      />
    </article>
  );
}

/** Contenedor del póster: proporción 4:5 constante. */
export function EventCardPoster({ children }: { children: ReactNode }) {
  return (
    <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-[#0E0C14]">
      {children}
      {/* Degradado oscuro abajo que funde con el panel de información */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-2/5 bg-gradient-to-t from-[#0B0912] via-[#0B0912]/55 to-transparent"
      />
    </div>
  );
}

type PillTone = "gold" | "neutral" | "magenta" | "cyan";

const PILL_TONES: Record<PillTone, string> = {
  gold: "border-[#C9A96E]/50 bg-black/55 text-[#E0C58A]",
  neutral: "border-white/20 bg-black/55 text-[#F3EDE0]/85",
  magenta: "border-fuchsia-400/40 bg-black/55 text-fuchsia-200",
  cyan: "border-cyan-300/35 bg-black/55 text-cyan-100",
};

export function EventCardPill({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: PillTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase leading-none tracking-[0.14em] ${PILL_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
