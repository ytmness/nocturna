"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSlowVideo } from "@/hooks/useSlowVideo";

const DESKTOP = {
  webm: "/landing/v4/login-bg-desktop.webm",
  mp4: "/landing/v4/login-bg-desktop.mp4",
  poster: "/landing/v4/login-poster-desktop.webp",
} as const;

const MOBILE = {
  webm: "/landing/v4/login-bg-mobile.webm",
  mp4: "/landing/v4/login-bg-mobile.mp4",
  poster: "/landing/v4/login-poster-mobile.webp",
} as const;

const GRAIN_TILE = "/landing/v4/grain-noise-tile.png";
const PLAYBACK_RATE = 0.5;

/**
 * Fondo del hero: mismo loop de luz líquida que /login y /register
 * (desktop / móvil + poster webp). prefers-reduced-motion → solo poster.
 */
export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const widthMq = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      setReducedMotion(motionMq.matches);
      setIsDesktop(widthMq.matches);
    };
    sync();
    motionMq.addEventListener("change", sync);
    widthMq.addEventListener("change", sync);
    return () => {
      motionMq.removeEventListener("change", sync);
      widthMq.removeEventListener("change", sync);
    };
  }, []);

  const pack = isDesktop ? DESKTOP : MOBILE;
  const showVideo = !reducedMotion && !videoFailed;

  useEffect(() => {
    setVideoFailed(false);
  }, [isDesktop]);

  // Reaplica 0.5x también tras cada loop/seek (algunos navegadores lo resetean)
  useSlowVideo(videoRef, showVideo, [isDesktop]);

  const applyRate = useCallback(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = PLAYBACK_RATE;
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !showVideo) return;
    applyRate();
    video.addEventListener("loadedmetadata", applyRate);
    video.addEventListener("play", applyRate);
    video.load();
    applyRate();
    void video
      .play()
      .then(applyRate)
      .catch(() => setVideoFailed(true));
    return () => {
      video.removeEventListener("loadedmetadata", applyRate);
      video.removeEventListener("play", applyRate);
    };
  }, [showVideo, pack.webm, pack.mp4, applyRate]);

  const mediaClass =
    "absolute inset-0 h-full w-full object-cover pointer-events-none " +
    "[filter:saturate(1.08)_brightness(0.78)_contrast(1.04)]";

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-hidden bg-[#05040A]"
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={pack.poster} alt="" className={mediaClass} decoding="async" />

      {showVideo ? (
        <video
          key={isDesktop ? "desktop" : "mobile"}
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={pack.poster}
          className={mediaClass}
          disablePictureInPicture
          controlsList="nodownload"
          onError={() => setVideoFailed(true)}
        >
          <source src={pack.webm} type="video/webm" />
          <source src={pack.mp4} type="video/mp4" />
        </video>
      ) : null}

      {/* Overlay oscuro suave + vignette para legibilidad del wordmark / CTAs */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/30 to-black/55" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 50% 45%, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.6) 100%)",
        }}
      />

      {/* Grano sutil */}
      <div
        className="absolute inset-0 opacity-[0.14] mix-blend-overlay"
        style={{
          backgroundImage: `url(${GRAIN_TILE})`,
          backgroundRepeat: "repeat",
          backgroundSize: "256px 256px",
        }}
      />
    </div>
  );
}
