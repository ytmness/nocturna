import { NocturnaMoonMark } from "@/components/brand/NocturnaMoonMark";

/**
 * Centered cinematic wordmark: N ☾ C T U R N A with gold crescent "O",
 * thin gold rule, ivory serif tagline, and a short gold divider.
 * Soft radial darkening sits only behind the type for contrast.
 */
export function HeroWordmark() {
  return (
    <div className="relative mx-auto flex w-full max-w-[min(92vw,42rem)] flex-col items-center px-2">
      {/* Soft radial behind wordmark only — keeps bokeh visible around edges */}
      <div
        className="pointer-events-none absolute left-1/2 top-[42%] z-0 h-[min(70vw,28rem)] w-[min(110%,36rem)] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(ellipse 55% 45% at 50% 48%, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.28) 42%, rgba(0,0,0,0) 72%)",
        }}
        aria-hidden
      />

      <div className="relative z-[1] flex w-full flex-col items-center">
        <h1
          className="nocturna-hero-wordmark flex items-center justify-center gap-[0.06em] sm:gap-[0.1em]"
          translate="no"
          aria-label="NOCTURNA"
        >
          <span>N</span>
          <span className="nocturna-hero-moon inline-flex items-center justify-center">
            <NocturnaMoonMark className="h-[0.88em] w-[0.88em] translate-y-[0.02em]" />
          </span>
          <span>C</span>
          <span>T</span>
          <span>U</span>
          <span>R</span>
          <span>N</span>
          <span>A</span>
        </h1>

        <div
          className="mt-3 sm:mt-4 h-px w-full bg-gradient-to-r from-transparent via-[#C9A96E] to-transparent opacity-90"
          aria-hidden
        />

        <p className="nocturna-hero-tagline mt-5 sm:mt-6 max-w-[20rem] sm:max-w-lg text-center">
          Boletos para bares y antros, cobrados con CoDi
        </p>

        <div
          className="mt-5 sm:mt-6 h-px w-10 sm:w-12 bg-[#C9A96E]/80"
          aria-hidden
        />
      </div>
    </div>
  );
}
