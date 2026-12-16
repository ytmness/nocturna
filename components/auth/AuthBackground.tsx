"use client";

import { useEffect, useRef, useState } from "react";

const HERO_POSTER = "/landing/hero-poster.jpg";
const V4_POSTER = "/landing/v4/auth-bg-poster.jpg";
const V4_WEBM = "/landing/v4/auth-bg.webm";
const V4_MP4 = "/landing/v4/auth-bg.mp4";

type AuthBackgroundProps = {
  /** Optional override; otherwise probes `/landing/v4/` then falls back to hero poster. */
  videoSrc?: { webm?: string; mp4?: string } | null;
  posterSrc?: string;
};

/**
 * Full-bleed atmospheric plate for auth screens: blurred/darkened poster
 * with violet + gold grade and film grain. Swaps in psychedelic v4 loops
 * when those assets exist under `public/landing/v4/`.
 */
export function AuthBackground({
  videoSrc,
  posterSrc,
}: AuthBackgroundProps = {}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [poster, setPoster] = useState(posterSrc || HERO_POSTER);
  const [sources, setSources] = useState<{ webm?: string; mp4?: string } | null>(
    videoSrc ?? null
  );
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (posterSrc || videoSrc) return;
    let cancelled = false;
    async function probeV4() {
      try {
        const res = await fetch(V4_POSTER, { method: "HEAD", cache: "no-store" });
        if (cancelled || !res.ok) return;
        setPoster(V4_POSTER);
        setSources({ webm: V4_WEBM, mp4: V4_MP4 });
        setVideoFailed(false);
      } catch {
        // keep hero poster fallback
      }
    }
    void probeV4();
    return () => {
      cancelled = true;
    };
  }, [posterSrc, videoSrc]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion || !sources || videoFailed) return;
    void video.play().catch(() => setVideoFailed(true));
  }, [reducedMotion, sources, videoFailed]);

  const mediaClass =
    "absolute inset-0 h-full w-full scale-[1.12] object-cover pointer-events-none " +
    "[filter:blur(18px)_saturate(1.2)_brightness(0.55)_contrast(1.05)]";

  const showVideo = Boolean(sources) && !reducedMotion && !videoFailed;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#05040A]"
      aria-hidden
    >
      {showVideo ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={poster}
          className={mediaClass}
          disablePictureInPicture
          controlsList="nodownload"
          onError={() => setVideoFailed(true)}
        >
          {sources?.webm ? (
            <source src={sources.webm} type="video/webm" />
          ) : null}
          {sources?.mp4 ? <source src={sources.mp4} type="video/mp4" /> : null}
        </video>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" className={mediaClass} />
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
