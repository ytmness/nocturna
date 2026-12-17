"use client";

import { useEffect, type RefObject } from "react";

/** Velocidad de los videos decorativos (movimientos más lentos y calmados). */
export const SLOW_VIDEO_RATE = 0.5;

/**
 * Mantiene un <video> decorativo a ~0.5x. Algunos navegadores resetean
 * `playbackRate` al cargar metadata, al hacer play o al reiniciar el loop,
 * así que se reaplica en cada uno de esos eventos.
 */
export function useSlowVideo(
  videoRef: RefObject<HTMLVideoElement | null>,
  enabled = true,
  /** Valores que remontan/recargan el video (src, key…). */
  deps: ReadonlyArray<unknown> = []
) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !enabled) return;

    const apply = () => {
      if (video.playbackRate !== SLOW_VIDEO_RATE) {
        video.playbackRate = SLOW_VIDEO_RATE;
      }
      video.defaultPlaybackRate = SLOW_VIDEO_RATE;
    };

    apply();
    const events = [
      "loadedmetadata",
      "loadeddata",
      "canplay",
      "play",
      "playing",
      "seeked",
      "ratechange",
    ] as const;
    events.forEach((e) => video.addEventListener(e, apply));
    return () => {
      events.forEach((e) => video.removeEventListener(e, apply));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, videoRef, ...deps]);
}
