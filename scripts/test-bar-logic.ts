/**
 * Pruebas puras de lógica de barra (sin DB).
 * npm run test:bar
 */
import { isBarUnlocked } from "../lib/bar/access";
import { canTransition } from "../lib/bar/status";
import { buildOrderLines } from "../lib/bar/totals";

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${msg}`);
  } else {
    failed++;
    console.error(`  ✗ ${msg}`);
  }
}

const baseEvent = {
  id: "e1",
  barEnabled: true,
  eventDate: new Date("2026-12-15T00:00:00.000Z"),
  eventTime: "20:00",
  endDate: null as Date | null,
  endTime: null as string | null,
};

const usedTicket = {
  id: "t1",
  status: "USED",
  scannedAt: new Date("2026-12-15T20:30:00-06:00"),
};

console.log("isBarUnlocked");
assert(
  !isBarUnlocked({
    ticket: usedTicket,
    event: { ...baseEvent, barEnabled: false },
    ownsTicket: true,
    now: new Date("2026-12-15T21:00:00-06:00"),
  }).ok,
  "barra apagada → bloqueado"
);
assert(
  !isBarUnlocked({
    ticket: { ...usedTicket, status: "VALID", scannedAt: null },
    event: baseEvent,
    ownsTicket: true,
    now: new Date("2026-12-15T21:00:00-06:00"),
  }).ok,
  "boleto VALID → bloqueado"
);
assert(
  !isBarUnlocked({
    ticket: usedTicket,
    event: baseEvent,
    ownsTicket: false,
    now: new Date("2026-12-15T21:00:00-06:00"),
  }).ok,
  "dueño ajeno → bloqueado"
);
assert(
  isBarUnlocked({
    ticket: usedTicket,
    event: baseEvent,
    ownsTicket: true,
    now: new Date("2026-12-15T21:00:00-06:00"),
  }).ok,
  "USED dentro de ventana → ok"
);
assert(
  !isBarUnlocked({
    ticket: usedTicket,
    event: baseEvent,
    ownsTicket: true,
    now: new Date("2026-12-16T12:00:00-06:00"),
  }).ok,
  "después del fin+30min → bloqueado"
);

console.log("canTransition");
assert(canTransition("PAID", "PREPARING"), "PAID→PREPARING");
assert(canTransition("PREPARING", "READY"), "PREPARING→READY");
assert(canTransition("READY", "DELIVERED"), "READY→DELIVERED");
assert(canTransition("PAID", "CANCELLED"), "PAID→CANCELLED");
assert(!canTransition("PAID", "READY"), "PAID→READY inválido");
assert(!canTransition("DELIVERED", "PAID"), "DELIVERED→PAID inválido");

console.log("buildOrderLines");
const menu = [
  {
    id: "m1",
    name: "Cerveza",
    price: 50,
    isActive: true,
    isSoldOut: false,
  },
  {
    id: "m2",
    name: "Tequila",
    price: 80,
    isActive: true,
    isSoldOut: true,
  },
];
const ok = buildOrderLines(menu, [{ menuItemId: "m1", quantity: 2 }]);
assert(ok.ok && ok.subtotal === 100, "2×50 = 100");
const sold = buildOrderLines(menu, [{ menuItemId: "m2", quantity: 1 }]);
assert(!sold.ok, "rechaza agotado");
const tooMany = buildOrderLines(menu, [{ menuItemId: "m1", quantity: 11 }]);
assert(!tooMany.ok, "rechaza qty>10");
const pieces = buildOrderLines(
  [
    ...menu,
    { id: "m3", name: "Agua", price: 20, isActive: true, isSoldOut: false },
  ],
  [
    { menuItemId: "m1", quantity: 10 },
    { menuItemId: "m3", quantity: 11 },
  ]
);
assert(!pieces.ok, "rechaza >20 piezas");

console.log(`\n${passed} ok, ${failed} fallos`);
if (failed > 0) process.exit(1);
