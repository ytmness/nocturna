"use client";

import { useEffect, useRef, useState } from "react";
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

/**
 * Full-bleed atmospheric plate for auth screens.
 * Desktop / mobile login loops with webp posters; grain tile overlay;
 * prefers-reduced-motion → poster only.
 */
export function AuthBackground() {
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

  useSlowVideo(videoRef, showVideo, [isDesktop, pack.webm, pack.mp4]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !showVideo) return;
    video.load();
    void video.play().catch(() => setVideoFailed(true));
  }, [showVideo, pack.webm, pack.mp4]);

  const mediaClass =
    "absolute inset-0 h-full w-full object-cover pointer-events-none " +
    "[filter:saturate(1.08)_brightness(0.62)_contrast(1.04)]";

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#05040A]"
      aria-hidden
    >
      {/* Poster always underneath for first paint / reduced-motion / failure */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={pack.poster}
        alt=""
        className={mediaClass}
        decoding="async"
      />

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

      {/* Soft violet / gold grade — keep glass card readable */}
      <div
        className="absolute inset-0 mix-blend-soft-light opacity-55"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 25% 30%, rgba(107,76,154,0.5) 0%, transparent 55%)," +
            "radial-gradient(ellipse 70% 55% at 75% 65%, rgba(201,169,110,0.32) 0%, transparent 50%)," +
            "linear-gradient(160deg, rgba(50,20,80,0.35) 0%, transparent 40%, rgba(80,45,15,0.2) 100%)",
        }}
      />

      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/65" />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 45%, transparent 0%, rgba(0,0,0,0.5) 100%)",
        }}
      />

      {/* Soft grain tile */}
      <div
        className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
        style={{
          backgroundImage: `url(${GRAIN_TILE})`,
          backgroundRepeat: "repeat",
          backgroundSize: "256px 256px",
        }}
      />
    </div>
  );
}
