/**
 * Centered cinematic wordmark: N ☾ C T U R N A with gold crescent "O",
 * thin gold rule, ivory serif tagline, and a short gold divider.
 */
export function HeroWordmark() {
  return (
    <div className="mx-auto flex w-full max-w-[min(92vw,42rem)] flex-col items-center px-2">
      <h1
        className="nocturna-hero-wordmark flex items-center justify-center gap-[0.06em] sm:gap-[0.1em]"
        translate="no"
        aria-label="NOCTURNA"
      >
        <span>N</span>
        <span className="nocturna-hero-moon inline-flex items-center justify-center" aria-hidden>
          <svg
            viewBox="0 0 64 64"
            className="h-[0.88em] w-[0.88em] translate-y-[0.02em]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="32"
              cy="32"
              r="29.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            {/* Crescent: outer moon minus inner cut */}
            <path
              fill="currentColor"
              fillRule="evenodd"
              d="M28 15.5c-9.1 0-16.5 7.4-16.5 16.5S18.9 48.5 28 48.5c2.1 0 4.1-.4 5.9-1.1C27.2 45.6 22.5 39.5 22.5 32c0-7.5 4.7-13.6 11.4-15.4-1.8-.7-3.8-1.1-5.9-1.1z"
            />
          </svg>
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
  );
}
