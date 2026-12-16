"use client";

const HERO_POSTER = "/landing/hero-poster.jpg";

/**
 * Fondo del hero: el mismo fondo del register/login viejo (AuthBackground en
 * dc07247 … 48595be, antes de los fondos v4 en 11b6c87): poster
 * /landing/hero-poster.jpg desenfocado y oscurecido, grade violeta + dorado,
 * oscurecido general, viñeta y grano de película. Imagen fija, sin lluvia.
 */
export function HeroVideo() {
  const mediaClass =
    "absolute inset-0 h-full w-full scale-[1.12] object-cover pointer-events-none " +
    "[filter:blur(18px)_saturate(1.2)_brightness(0.55)_contrast(1.05)]";

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-hidden bg-[#05040A]"
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={HERO_POSTER} alt="" className={mediaClass} decoding="async" />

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
