/** Rutas de marca Nocturna (archivos en public/assets/). */
export const NOCTURNA_LOGO_PATH = "/assets/nocturna-logo.png";
/** Icono cuadrado (PWA / apple-touch) — generar con `node scripts/generate-og-image.mjs`. */
export const NOCTURNA_ICON_PATH = "/assets/icon-nocturna-512.png";
/** Favicon 32×32. */
export const NOCTURNA_FAVICON_PATH = "/assets/favicon-32.png";
/**
 * Imagen OG 1200×630 — generar con `node scripts/generate-og-image.mjs`.
 * El query `v=` fuerza recache de previews al cambiar el arte.
 */
export const NOCTURNA_OG_IMAGE_PATH = "/assets/og-nocturna.jpg?v=20261216";
/** Placeholder cuando un evento no tiene imagen propia. */
export const NOCTURNA_PLACEHOLDER_IMAGE_PATH = "/assets/og-nocturna.jpg";

export function nocturnaAssetUrl(
  assetPath: string,
  baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://nocturna.live"
): string {
  const base = baseUrl.replace(/\/$/, "");
  return `${base}${encodeURI(assetPath)}`;
}
