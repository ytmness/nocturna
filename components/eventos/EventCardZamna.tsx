"use client";

import Image from "next/image";
import { ArrowRight, MapPin } from "lucide-react";
import { Concert } from "./types";
import {
  formatEventDayShort,
  formatEventTimeLabel,
  isEventPastByCalendar,
} from "@/lib/utils";
import {
  imageFramingStyle,
  normalizeImageFraming,
} from "@/lib/utils/image-framing";
import {
  EventCardFrame,
  EventCardPill,
  EventCardPoster,
} from "./EventCardFrame";

interface EventCardZamnaProps {
  concert: Concert & { eventDate?: string };
  isPast: boolean;
  isFeatured?: boolean;
  onSelect: () => void;
  /** Se mantiene por compatibilidad: todas las tarjetas usan el mismo diseño. */
  carouselGlass?: boolean;
}

type EventStatus = "past" | "soldout" | "last" | null;

function getEventStatus(
  concert: Concert & { eventDate?: string },
  isPast: boolean
): EventStatus {
  if (isPast || (concert.eventDate && isEventPastByCalendar(concert.eventDate))) {
    return "past";
  }
  const totalAvailable =
    concert.sections?.reduce((sum, s) => sum + (s.available || 0), 0) ?? 0;
  if (!totalAvailable) return "soldout";
  if (totalAvailable <= 20) return "last";
  return null;
}

/** `mié 16 dic · 21:00` */
function formatCardDate(concert: Concert & { eventDate?: string }): string {
  const time = formatEventTimeLabel(concert.time);
  let day = concert.date;
  if (concert.eventDate) {
    try {
      day = formatEventDayShort(concert.eventDate);
    } catch {
      /* usa concert.date */
    }
  }
  return time ? `${day} · ${time}` : day;
}

export function EventCardZamna({
  concert,
  isPast,
  isFeatured = false,
  onSelect,
}: EventCardZamnaProps) {
  const status = getEventStatus(concert, isPast);
  const isMystery =
    concert.artist === "Artista por Confirmar" ||
    concert.artist.toLowerCase().includes("por confirmar");

  const isSoldOut = status === "soldout";
  const isInteractive = !isMystery;
  const framing = normalizeImageFraming({
    posX: concert.imagePosX,
    posY: concert.imagePosY,
    zoom: concert.imageZoom,
  });
  const framingStyle = imageFramingStyle(framing);

  const handleActivate = () => {
    if (!isMystery) onSelect();
  };

  const showPrice = !isMystery && !isPast && !isSoldOut && concert.minPrice > 0;

  return (
    <EventCardFrame
      onActivate={handleActivate}
      interactive={isInteractive}
      disabled={isMystery}
      muted={isPast}
      label={isMystery ? "Próximamente" : concert.artist}
    >
      <EventCardPoster>
        {isMystery ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-[#16131F] to-[#0B0912]">
            <p className="text-6xl font-light text-[#E0C58A]/50">?</p>
          </div>
        ) : (
          <Image
            src={concert.image}
            alt={concert.artist}
            fill
            className={`select-none object-cover ${
              isPast || isSoldOut ? "saturate-[0.7]" : ""
            } ${
              framing.zoom > 1
                ? ""
                : "transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
            }`}
            style={framingStyle}
            sizes="(max-width: 767px) 78vw, 400px"
            loading="lazy"
            quality={75}
            draggable={false}
          />
        )}

        <div className="absolute left-3 right-3 top-3 z-[2] flex items-start justify-between gap-2">
          {!isMystery ? (
            <EventCardPill tone="gold">{formatCardDate(concert)}</EventCardPill>
          ) : (
            <span />
          )}
          {isSoldOut ? (
            <EventCardPill tone="gold" className="border-[#E0C58A]/60">
              Agotado
            </EventCardPill>
          ) : status === "past" ? (
            <EventCardPill>Evento pasado</EventCardPill>
          ) : status === "last" ? (
            <EventCardPill tone="magenta">Últimos boletos</EventCardPill>
          ) : isFeatured ? (
            <EventCardPill tone="cyan">Destacado</EventCardPill>
          ) : null}
        </div>
      </EventCardPoster>

      <div className="relative z-[2] flex flex-1 flex-col gap-3 px-4 pb-4 pt-1 sm:px-5 sm:pb-5">
        <div className="min-w-0">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-lg font-semibold leading-tight tracking-tight text-[#F3EDE0] sm:min-h-[3rem] sm:text-xl">
            {isMystery ? "Próximamente" : concert.artist}
          </h3>
          {!isMystery && concert.venue ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#F3EDE0]/65">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C9A96E]" aria-hidden />
              <span className="line-clamp-1">{concert.venue}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-white/[0.07] pt-3">
          <div className="min-w-0">
            {showPrice ? (
              <>
                <span className="block text-[10px] uppercase tracking-[0.16em] text-[#F3EDE0]/50">
                  Desde
                </span>
                <span className="block text-lg font-semibold tabular-nums text-[#E0C58A]">
                  ${concert.minPrice.toLocaleString("es-MX")}
                </span>
              </>
            ) : (
              <span className="block text-sm text-[#F3EDE0]/50">
                {isMystery
                  ? "Muy pronto"
                  : isSoldOut
                    ? "Boletos agotados"
                    : isPast
                      ? "Finalizado"
                      : ""}
              </span>
            )}
          </div>

          {isMystery || isPast || isSoldOut ? null : (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#C9A96E]/50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#E0C58A] transition-colors duration-300 group-hover:border-[#E0C58A] group-hover:bg-[#E0C58A] group-hover:text-[#05040A]">
              Boletos
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none"
                aria-hidden
              />
            </span>
          )}
        </div>
      </div>
    </EventCardFrame>
  );
}
