/** Rutas de marca Nocturna (archivos en public/assets/). */
export const NOCTURNA_LOGO_PATH = "/assets/NOCTURNA LOGO BLANCO.png";
/** Imagen OG 1200×630 — generar con `node scripts/generate-og-image.mjs`. */
export const NOCTURNA_OG_IMAGE_PATH = "/assets/og-nocturna.jpg";
/** Placeholder cuando un evento no tiene imagen propia. */
export const NOCTURNA_PLACEHOLDER_IMAGE_PATH = NOCTURNA_OG_IMAGE_PATH;

export function nocturnaAssetUrl(
  assetPath: string,
  baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://nocturna.live"
): string {
  const base = baseUrl.replace(/\/$/, "");
  return `${base}${encodeURI(assetPath)}`;
}
