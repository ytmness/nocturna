"use client";

import { useEffect, useState } from "react";

/**
 * Full-bleed landing hero background: sequence video with poster fallback
 * when the user prefers reduced motion.
 */
export function HeroVideo() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return (
    <div className="absolute inset-0 z-[1] w-full h-full overflow-hidden bg-black">
      {reducedMotion ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/landing/hero-poster.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/landing/hero-poster.jpg"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          disablePictureInPicture
          controlsList="nodownload"
        >
          <source src="/landing/hero-sequence.webm" type="video/webm" />
          <source src="/landing/hero-sequence.mp4" type="video/mp4" />
        </video>
      )}
      <div
        className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/65 pointer-events-none"
        aria-hidden
      />
    </div>
  );
}
