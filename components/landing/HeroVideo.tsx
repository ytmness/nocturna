"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Full-bleed landing hero background: club sequence as soft bokeh
 * behind wet glass — enough light to read disco/crowd silhouette,
 * not a near-black plate.
 */
export function HeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    const wrap = wrapRef.current;
    if (!video || !wrap || reducedMotion) return;

    video.playbackRate = 0.5;

    let tabVisible = document.visibilityState === "visible";
    let onScreen = true;

    const syncPlayback = () => {
      if (tabVisible && onScreen) {
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    const onVis = () => {
      tabVisible = document.visibilityState === "visible";
      syncPlayback();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = Boolean(entry?.isIntersecting);
        syncPlayback();
      },
      { threshold: 0.05 }
    );
    io.observe(wrap);
    document.addEventListener("visibilitychange", onVis);
    syncPlayback();

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reducedMotion]);

  // ~10–14px blur, lifted brightness/saturation so gold/violet orbs read
  const mediaClass =
    "absolute inset-0 h-full w-full scale-[1.08] object-cover pointer-events-none " +
    "[filter:blur(12px)_saturate(1.15)_brightness(0.92)_contrast(1.08)] " +
    "sm:[filter:blur(13px)_saturate(1.18)_brightness(0.95)_contrast(1.08)]";

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 z-[1] h-full w-full overflow-hidden bg-[#0a0614]"
    >
      {reducedMotion ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/landing/hero-poster.jpg"
          alt=""
          className={mediaClass}
        />
      ) : (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          poster="/landing/hero-poster.jpg"
          className={mediaClass}
          disablePictureInPicture
          controlsList="nodownload"
        >
          <source src="/landing/hero-sequence.webm" type="video/webm" />
          <source src="/landing/hero-sequence.mp4" type="video/mp4" />
        </video>
      )}

      {/* Violet / warm-gold grade — tint without crushing blacks */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-55"
        style={{
          background:
            "radial-gradient(ellipse 85% 65% at 35% 35%, rgba(140,80,200,0.5) 0%, transparent 58%)," +
            "radial-gradient(ellipse 70% 55% at 70% 55%, rgba(220,170,90,0.4) 0%, transparent 52%)," +
            "linear-gradient(165deg, rgba(70,30,110,0.28) 0%, transparent 42%, rgba(90,50,20,0.18) 100%)",
        }}
        aria-hidden
      />

      {/* Soft overall darken — max ~40% at edges */}
      <div
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/35 via-black/15 to-black/40"
        aria-hidden
      />

      {/* Light vignette — stays under ~45% */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 75% 65% at 50% 42%, transparent 0%, transparent 42%, rgba(0,0,0,0.28) 72%, rgba(0,0,0,0.42) 100%)",
        }}
        aria-hidden
      />
    </div>
  );
}
