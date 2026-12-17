/**
 * Genera assets de marca Nocturna para previews sociales e iconos.
 *
 *   node scripts/generate-og-image.mjs
 *
 * - public/assets/og-nocturna.jpg (1200×630)
 * - public/assets/icon-nocturna-512.png (PWA / apple-touch)
 * - public/assets/favicon-32.png
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WORDMARK = path.join(ROOT, "public", "assets", "nocturna-logo.png");
const OUT_OG = path.join(ROOT, "public", "assets", "og-nocturna.jpg");
const OUT_ICON = path.join(ROOT, "public", "assets", "icon-nocturna-512.png");
const OUT_FAVICON = path.join(ROOT, "public", "assets", "favicon-32.png");

const WIDTH = 1200;
const HEIGHT = 630;
/** Near-black Nocturna */
const BG = { r: 10, g: 10, b: 10, alpha: 1 };
const IVORY = "#F4EFE6";
const GOLD = "#C9A96E";

function crescentSvg(size) {
  const c = size / 2;
  const r = size * 0.32;
  // Luna creciente: círculo lleno menos un círculo desplazado
  return Buffer.from(`<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#0A0A0A"/>
  <circle cx="${c}" cy="${c}" r="${r * 1.15}" fill="none" stroke="${GOLD}" stroke-width="${Math.max(2, size * 0.018)}"/>
  <circle cx="${c}" cy="${c}" r="${r}" fill="${GOLD}"/>
  <circle cx="${c + r * 0.38}" cy="${c}" r="${r * 0.92}" fill="#0A0A0A"/>
</svg>`);
}

async function writeOg() {
  const markWidth = 640;
  const mark = await sharp(WORDMARK)
    .resize({ width: markWidth, fit: "inside" })
    .toBuffer();
  const markMeta = await sharp(mark).metadata();

  const subtitleSvg = Buffer.from(
    `<svg width="${WIDTH}" height="56" xmlns="http://www.w3.org/2000/svg">
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
        font-family="Georgia, 'Times New Roman', serif" font-size="28" letter-spacing="8"
        fill="${IVORY}" opacity="0.82">
        DESPIERTA EN UN SUEÑO
      </text>
    </svg>`
  );

  const accentSvg = Buffer.from(
    `<svg width="${WIDTH}" height="2" xmlns="http://www.w3.org/2000/svg">
      <rect x="${(WIDTH - 72) / 2}" y="0" width="72" height="2" fill="${GOLD}" opacity="0.85"/>
    </svg>`
  );

  const blockHeight = markMeta.height + 18 + 2 + 28 + 56;
  const yLogo = Math.round((HEIGHT - blockHeight) / 2);
  const yAccent = yLogo + markMeta.height + 18;
  const ySub = yAccent + 2 + 28;
  const xLogo = Math.round((WIDTH - markMeta.width) / 2);

  await sharp({
    create: { width: WIDTH, height: HEIGHT, channels: 4, background: BG },
  })
    .composite([
      { input: mark, left: xLogo, top: yLogo },
      { input: accentSvg, left: 0, top: yAccent },
      { input: subtitleSvg, left: 0, top: ySub },
    ])
    .jpeg({ quality: 92 })
    .toFile(OUT_OG);

  console.log(`+ ${path.relative(ROOT, OUT_OG)}`);
}

async function writeIcons() {
  const big = await sharp(crescentSvg(512)).png().toFile(OUT_ICON);
  void big;
  console.log(`+ ${path.relative(ROOT, OUT_ICON)}`);

  await sharp(crescentSvg(32)).png().toFile(OUT_FAVICON);
  console.log(`+ ${path.relative(ROOT, OUT_FAVICON)}`);
}

async function main() {
  await writeOg();
  await writeIcons();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
