/**
 * Menú completo con fotos para "Barra en tu cel" del evento demo de Nocturna
 * (y fotos para los menús de los eventos de ejemplo).
 *
 * Idempotente: busca cada producto por evento + nombre; si existe lo actualiza
 * (precio, categoría, foto, orden), si no existe lo crea. Nunca borra productos,
 * órdenes de barra, ventas ni boletos.
 *
 * Uso (en el servidor, desde la raíz del repo):
 *   npx tsx scripts/seed-demo-menu.ts              # demo + fotos en eventos de ejemplo
 *   npx tsx scripts/seed-demo-menu.ts --demo-only  # solo el evento demo
 *   npx tsx scripts/seed-demo-menu.ts --dry-run    # solo muestra qué haría
 *   npx tsx scripts/seed-demo-menu.ts --event=<id> # otro evento como demo
 */
import { PrismaClient, MenuCategory } from "@prisma/client";
import { existsSync } from "fs";
import path from "path";

const prisma = new PrismaClient();

const DEMO_EVENT_ID = "23328c32-baff-416e-a865-d8a45e628559";
const IMG = "/menu/demo/";

type Item = {
  name: string;
  price: number;
  category: MenuCategory;
  image: string;
};

// Menú de antro mexicano para el evento demo. Los productos "demo" de $0.01
// que ya existían se conservan (con foto) para no romper el flujo de prueba.
const DEMO_MENU: Item[] = [
  // Cócteles
  { name: "Paloma", price: 180, category: "COCTELES", image: "paloma" },
  { name: "Mezcalita de maracuyá", price: 210, category: "COCTELES", image: "mezcalita-maracuya" },
  { name: "Margarita de tamarindo", price: 190, category: "COCTELES", image: "margarita-tamarindo" },
  { name: "Mojito", price: 170, category: "COCTELES", image: "mojito" },
  { name: "Cantarito vampiro", price: 190, category: "COCTELES", image: "cantaro-vampiro" },
  // Cervezas
  { name: "Cerveza nacional", price: 90, category: "CERVEZAS", image: "cerveza-nacional" },
  { name: "Cerveza artesanal", price: 130, category: "CERVEZAS", image: "cerveza-artesanal" },
  { name: "Michelada", price: 120, category: "CERVEZAS", image: "michelada" },
  { name: "Cubeta 6 cervezas", price: 490, category: "CERVEZAS", image: "cubeta-cervezas" },
  // Shots
  { name: "Shot de tequila", price: 100, category: "SHOTS", image: "shot-tequila" },
  { name: "Shot de mezcal", price: 130, category: "SHOTS", image: "shot-mezcal" },
  { name: "Perreo shots (6 pzas)", price: 490, category: "SHOTS", image: "perreo-shots" },
  // Botellas / servicio de botella
  { name: "Botella nacional + mezcladores", price: 1900, category: "BOTELLAS", image: "botella-nacional" },
  { name: "Botella premium + mezcladores", price: 3500, category: "BOTELLAS", image: "botella-premium" },
  { name: "Botella de vodka + mezcladores", price: 2400, category: "BOTELLAS", image: "botella-vodka" },
  // Sin alcohol
  { name: "Agua mineral", price: 55, category: "BEBIDAS", image: "agua-mineral" },
  { name: "Agua natural", price: 45, category: "BEBIDAS", image: "agua-natural" },
  { name: "Refresco", price: 65, category: "BEBIDAS", image: "refresco" },
  { name: "Limonada de frutos rojos", price: 95, category: "BEBIDAS", image: "limonada-frutos-rojos" },
  // Botanas
  { name: "Nachos con guacamole", price: 150, category: "COMIDA", image: "nachos-guacamole" },
  { name: "Papas a la francesa", price: 110, category: "COMIDA", image: "papas-francesa" },
  { name: "Alitas BBQ", price: 190, category: "COMIDA", image: "alitas-bbq" },
  { name: "Tabla de botanas", price: 240, category: "COMIDA", image: "tabla-botanas" },
];

// Productos demo de $0.01 existentes: solo se les pone foto (no se cambia precio).
const DEMO_CENT_PHOTOS: Record<string, string> = {
  "Cerveza demo": "cerveza-nacional",
  "Shot demo": "shot-tequila",
  "Coctel demo": "mojito",
  "Agua demo (sin alcohol)": "agua-natural",
};

// Eventos de ejemplo: solo se asigna foto a productos existentes (no se crean ni cambian precios).
const EXAMPLE_EVENT_IDS = [
  "38884c80-bced-4e4e-8db5-b0aabd75b022", // Perreo Nocturno
  "17e77320-9d2f-4b78-9e12-9043593a08fc", // Año Nuevo Neón 2027
  "4d5186ad-cac4-48d5-a8ab-68170f27c8ae", // Rooftop Sessions
];

const PHOTO_BY_NAME: Record<string, string> = {
  "cubeta 6 cervezas": "cubeta-cervezas",
  "cerveza nacional": "cerveza-nacional",
  "cerveza artesanal": "cerveza-artesanal",
  "michelada": "michelada",
  "shot de tequila": "shot-tequila",
  "shot de mezcal": "shot-mezcal",
  "perreo shot (6 pzas)": "perreo-shots",
  "shot 2027": "perreo-shots",
  "mojito": "mojito",
  "mezcalita de maracuyá": "mezcalita-maracuya",
  "paloma": "paloma",
  "aperol spritz": "aperol-spritz",
  "coctel de medianoche": "coctel-medianoche",
  "copa de espumoso": "copa-espumoso",
  "botella nacional + mezcladores": "botella-nacional",
  "botella premium + mezcladores": "botella-premium",
  "botella de vino rosado": "vino-rosado",
  "agua mineral": "agua-mineral",
  "refresco": "refresco",
  "limonada de frutos rojos (sin alcohol)": "limonada-frutos-rojos",
};

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const demoOnly = args.includes("--demo-only");
const eventArg = args.find((a) => a.startsWith("--event="));
const demoEventId = eventArg ? eventArg.split("=")[1] : DEMO_EVENT_ID;

function imagePath(slug: string) {
  return `${IMG}${slug}.webp`;
}

function checkImages() {
  const slugs = new Set<string>([
    ...DEMO_MENU.map((i) => i.image),
    ...Object.values(DEMO_CENT_PHOTOS),
    ...Object.values(PHOTO_BY_NAME),
  ]);
  const missing = Array.from(slugs).filter(
    (s) => !existsSync(path.join(process.cwd(), "public", "menu", "demo", `${s}.webp`))
  );
  if (missing.length) {
    console.warn(`AVISO: faltan fotos en public/menu/demo: ${missing.join(", ")}`);
  }
}

async function seedDemo() {
  const event = await prisma.event.findUnique({
    where: { id: demoEventId },
    select: { id: true, name: true, barEnabled: true },
  });
  if (!event) {
    console.error(`No existe el evento demo ${demoEventId}; no se hizo nada.`);
    return false;
  }
  console.log(`Evento demo: ${event.name} (${event.id}), barEnabled=${event.barEnabled}`);

  let created = 0;
  let updated = 0;
  const counters: Partial<Record<MenuCategory, number>> = {};

  for (const item of DEMO_MENU) {
    const sortOrder = counters[item.category] ?? 0;
    counters[item.category] = sortOrder + 1;
    const existing = await prisma.menuItem.findFirst({
      where: { eventId: event.id, name: item.name },
      orderBy: { createdAt: "asc" },
    });
    const data = {
      price: item.price,
      category: item.category,
      imageUrl: imagePath(item.image),
      sortOrder,
      isActive: true,
    };
    if (existing) {
      updated++;
      if (!dryRun) await prisma.menuItem.update({ where: { id: existing.id }, data });
    } else {
      created++;
      if (!dryRun)
        await prisma.menuItem.create({
          data: { eventId: event.id, name: item.name, ...data },
        });
    }
  }

  // Productos demo de $0.01: foto y al final de su categoría.
  let cents = 0;
  for (const [name, slug] of Object.entries(DEMO_CENT_PHOTOS)) {
    const existing = await prisma.menuItem.findFirst({
      where: { eventId: event.id, name },
    });
    if (!existing) continue;
    cents++;
    const sortOrder = counters[existing.category] ?? 0;
    counters[existing.category] = sortOrder + 1;
    if (!dryRun)
      await prisma.menuItem.update({
        where: { id: existing.id },
        data: { imageUrl: imagePath(slug), sortOrder },
      });
  }

  if (!event.barEnabled && !dryRun) {
    await prisma.event.update({ where: { id: event.id }, data: { barEnabled: true } });
    console.log("barEnabled activado en el evento demo");
  }

  console.log(
    `${dryRun ? "[dry-run] " : ""}Demo: ${created} creados, ${updated} actualizados, ${cents} productos demo de $0.01 con foto.`
  );
  return true;
}

async function photosForExamples() {
  for (const eventId of EXAMPLE_EVENT_IDS) {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { name: true },
    });
    if (!event) {
      console.log(`Evento de ejemplo ${eventId} no existe; se omite.`);
      continue;
    }
    const items = await prisma.menuItem.findMany({ where: { eventId } });
    let n = 0;
    for (const it of items) {
      const slug = PHOTO_BY_NAME[it.name.trim().toLowerCase()];
      if (!slug) continue;
      const url = imagePath(slug);
      if (it.imageUrl === url) continue;
      n++;
      if (!dryRun)
        await prisma.menuItem.update({ where: { id: it.id }, data: { imageUrl: url } });
    }
    console.log(`${dryRun ? "[dry-run] " : ""}${event.name}: ${n} fotos asignadas (${items.length} productos).`);
  }
}

async function main() {
  checkImages();
  await seedDemo();
  if (!demoOnly) await photosForExamples();

  const summary = await prisma.menuItem.groupBy({
    by: ["category"],
    where: { eventId: demoEventId, isActive: true },
    _count: { _all: true },
  });
  console.log(
    "Menú demo activo por categoría:",
    summary.map((s) => `${s.category}=${s._count._all}`).join(", ")
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
