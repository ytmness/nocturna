"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { useSlowVideo } from "@/hooks/useSlowVideo";

const HEADER_WEBM = "/landing/v4/events-header-loop.webm";
const HEADER_MP4 = "/landing/v4/events-header-loop.mp4";
const HEADER_POSTER = "/landing/v4/events-header-bg.webp";
const RAIN_DESKTOP = "/landing/v4/rain-glass-overlay-desktop.png";
const RAIN_MOBILE = "/landing/v4/rain-glass-overlay-mobile.png";

type EventsHeaderMediaProps = {
  /** When true, skip video on narrow viewports to save data (image only). */
  imageOnlyOnMobile?: boolean;
  className?: string;
  children?: ReactNode;
};

/**
 * Atmospheric header band for /explorar and event pages:
 * desktop loop + poster; mobile can stay on still image.
 */
export function EventsHeaderMedia({
  imageOnlyOnMobile = true,
  className = "",
  children,
}: EventsHeaderMediaProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const widthMq = window.matchMedia("(max-width: 767px)");
    const sync = () => {
      setReducedMotion(motionMq.matches);
      setIsMobile(widthMq.matches);
    };
    sync();
    motionMq.addEventListener("change", sync);
    widthMq.addEventListener("change", sync);
    return () => {
      motionMq.removeEventListener("change", sync);
      widthMq.removeEventListener("change", sync);
    };
  }, []);

  const useVideo =
    !reducedMotion &&
    !videoFailed &&
    !(imageOnlyOnMobile && isMobile);

  useSlowVideo(videoRef, useVideo);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !useVideo) return;
    void video.play().catch(() => setVideoFailed(true));
  }, [useVideo]);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      {useVideo ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={HEADER_POSTER}
          className="absolute inset-0 h-full w-full object-cover"
          disablePictureInPicture
          controlsList="nodownload"
          onError={() => setVideoFailed(true)}
        >
          <source src={HEADER_WEBM} type="video/webm" />
          <source src={HEADER_MP4} type="video/mp4" />
        </video>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={HEADER_POSTER}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          loading="eager"
          decoding="async"
        />
      )}

      {/* Soft rain-glass overlay */}
      <picture>
        <source media="(min-width: 768px)" srcSet={RAIN_DESKTOP} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={RAIN_MOBILE}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-soft-light"
          loading="lazy"
          decoding="async"
        />
      </picture>

      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-[#05040A]" />
      {children}
    </div>
  );
}
