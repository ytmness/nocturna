"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const HERO_POSTER = "/landing/hero-poster.jpg";
const CROWD_POSTER = "/landing/hero-crowd-poster.jpg";
const CROWD_WEBM = "/landing/hero-crowd-loop.webm";
const CROWD_MP4 = "/landing/hero-crowd-loop.mp4";
const PLAYBACK_RATE = 0.75;

/**
 * Fondo del hero: el fondo del register/login viejo (AuthBackground en
 * dc07247 … 48595be), ahora con el loop de la gente bailando
 * (/landing/hero-crowd-loop.*, ya desenfocado) como capa base. Mantiene el
 * grade violeta + dorado, oscurecido general, viñeta y grano de película.
 * prefers-reduced-motion (o si el video falla) → foto fija
 * /landing/hero-poster.jpg desenfocada como antes. Sin lluvia.
 */
export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const showVideo = !reducedMotion && !videoFailed;

  const applyRate = useCallback(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = PLAYBACK_RATE;
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !showVideo) return;
    applyRate();
    // Solo una vez al cargar metadata: reaplicar la velocidad en cada play
    // puede provocar parpadeos en iOS al reiniciar el loop.
    video.addEventListener("loadedmetadata", applyRate, { once: true });
    void video
      .play()
      .then(() => {
        if (video.playbackRate !== PLAYBACK_RATE) applyRate();
      })
      .catch(() => setVideoFailed(true));
    return () => {
      video.removeEventListener("loadedmetadata", applyRate);
    };
  }, [showVideo, applyRate]);

  const baseClass =
    "absolute inset-0 h-full w-full scale-[1.12] object-cover pointer-events-none ";
  // El video ya viene desenfocado: solo un blur mínimo.
  const videoClass =
    baseClass +
    "[filter:blur(2px)_saturate(1.2)_brightness(0.55)_contrast(1.05)]";
  // La foto fija no está desenfocada: mismo blur que el register viejo.
  const posterClass =
    baseClass +
    "[filter:blur(18px)_saturate(1.2)_brightness(0.55)_contrast(1.05)]";

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-hidden bg-[#05040A]"
      aria-hidden
    >
      {/* Poster debajo del video: primer pintado y, si iOS parpadea al
          reiniciar el loop, se ve el mismo frame en vez de negro. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={CROWD_POSTER} alt="" className={videoClass} decoding="async" />

      {showVideo ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className={videoClass}
          disablePictureInPicture
          controlsList="nodownload"
          onError={() => setVideoFailed(true)}
        >
          <source src={CROWD_WEBM} type="video/webm" />
          <source src={CROWD_MP4} type="video/mp4" />
        </video>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={HERO_POSTER} alt="" className={posterClass} decoding="async" />
      )}

      {/* Violet + gold atmospheric grade */}
      <div
        className="absolute inset-0 mix-blend-soft-light opacity-70"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 25% 30%, rgba(107,76,154,0.65) 0%, transparent 55%)," +
            "radial-gradient(ellipse 70% 55% at 75% 65%, rgba(201,169,110,0.45) 0%, transparent 50%)," +
            "linear-gradient(160deg, rgba(50,20,80,0.45) 0%, transparent 40%, rgba(80,45,15,0.28) 100%)",
        }}
      />

      {/* Overall darken for form contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/70" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 45%, transparent 0%, rgba(0,0,0,0.55) 100%)",
        }}
      />

      {/* Film grain */}
      <div
        className="absolute inset-0 opacity-[0.22] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")",
          backgroundRepeat: "repeat",
          backgroundSize: "180px 180px",
        }}
      />
    </div>
  );
}
