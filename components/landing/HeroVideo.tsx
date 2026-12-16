"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Full-bleed landing hero background: sequence video rendered as out-of-focus
 * bokeh behind wet glass (heavy blur + vignette + violet/gold grade).
 * Poster fallback when the user prefers reduced motion.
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

  const mediaClass =
    "absolute inset-0 h-full w-full scale-[1.12] object-cover pointer-events-none " +
    "[filter:blur(16px)_saturate(0.55)_brightness(0.55)_contrast(1.05)] " +
    "sm:[filter:blur(18px)_saturate(0.55)_brightness(0.52)_contrast(1.05)]";

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 z-[1] h-full w-full overflow-hidden bg-[#05040a]"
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

      {/* Violet / warm-gold color grade */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-soft-light opacity-70"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 30% 40%, rgba(120,70,180,0.55) 0%, transparent 55%)," +
            "radial-gradient(ellipse 70% 50% at 75% 55%, rgba(201,169,110,0.35) 0%, transparent 50%)," +
            "linear-gradient(160deg, rgba(40,20,70,0.45) 0%, transparent 45%, rgba(60,30,20,0.25) 100%)",
        }}
        aria-hidden
      />

      {/* Darken + depth */}
      <div
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-black/70 via-black/45 to-black/80"
        aria-hidden
      />

      {/* Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 45%, transparent 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0.82) 100%)",
        }}
        aria-hidden
      />
    </div>
  );
}
