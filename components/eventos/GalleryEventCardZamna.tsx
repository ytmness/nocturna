"use client";

import Image from "next/image";
import { useRef } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import type { GalleryEvent } from "@/lib/gallery-events";
import { useCarouselPosterOptional } from "./carousel-poster-settings";
import { CarouselPosterImage } from "./CarouselPosterImage";
import {
  EventCardFrame,
  EventCardPill,
  EventCardPoster,
} from "./EventCardFrame";

interface GalleryEventCardZamnaProps {
  event: GalleryEvent;
  onSelect: () => void;
  /** Se mantiene por compatibilidad: todas las tarjetas usan el mismo diseño. */
  carouselGlass?: boolean;
}

export function GalleryEventCardZamna({
  event,
  onSelect,
}: GalleryEventCardZamnaProps) {
  const posterCtx = useCarouselPosterOptional();
  const skipOpenAfterDrag = useRef(false);

  const handleActivate = () => {
    if (skipOpenAfterDrag.current) {
      skipOpenAfterDrag.current = false;
      return;
    }
    onSelect();
  };

  return (
    <EventCardFrame onActivate={handleActivate} label={event.artist}>
      <EventCardPoster>
        {posterCtx ? (
          <CarouselPosterImage
            src={event.image}
            alt={event.artist}
            sizes="(max-width: 767px) 78vw, 400px"
            quality={75}
            disableHoverScale={posterCtx.settings.imageDragMode}
            settings={{ ...posterCtx.settings, imageObjectFit: "cover" }}
            setSettings={posterCtx.setSettings}
            onDragEndRef={skipOpenAfterDrag}
          />
        ) : (
          <Image
            src={event.image}
            alt={event.artist}
            fill
            className="select-none object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
            sizes="(max-width: 767px) 78vw, 400px"
            loading="lazy"
            quality={75}
            draggable={false}
          />
        )}
        <div className="absolute left-3 right-3 top-3 z-[2] flex items-start justify-between gap-2">
          <EventCardPill tone="gold">{event.date}</EventCardPill>
          <EventCardPill tone="cyan">Galería</EventCardPill>
        </div>
      </EventCardPoster>

      <div className="relative z-[2] flex flex-1 flex-col gap-3 px-4 pb-4 pt-1 sm:px-5 sm:pb-5">
        <div className="min-w-0">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-lg font-semibold leading-tight tracking-tight text-[#F3EDE0] sm:min-h-[3rem] sm:text-xl">
            {event.artist}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#F3EDE0]/65">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C9A96E]" aria-hidden />
            <span className="line-clamp-1">{event.venue}</span>
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
          <span className="text-sm text-[#F3EDE0]/50">Fotos del evento</span>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#C9A96E]/50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#E0C58A] transition-colors duration-300 group-hover:border-[#E0C58A] group-hover:bg-[#E0C58A] group-hover:text-[#05040A]">
            Ver galería
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden
            />
          </span>
        </div>
      </div>
    </EventCardFrame>
  );
}
