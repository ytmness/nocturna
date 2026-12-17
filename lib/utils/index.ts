import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  calculateBuyerFeeBreakdown,
  calculateStripeServiceFeePesos,
  DEFAULT_BUYER_PLATFORM_FEE_PCT,
  type FeeRuleInput,
  type PaymentsProvider,
} from "@/lib/payments/fee-math";

/**
 * Combina clases de Tailwind CSS de manera eficiente
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formatea un número como moneda MXN
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(amount);
}

/**
 * Formatea una fecha a formato legible en español
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("es-MX", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

/** Zona de la app para timestamps absolutos (UI / notificaciones). */
export const EVENT_DISPLAY_TZ = "America/Monterrey";

/**
 * Fecha del **evento** tal como se guardó (día calendario en UTC).
 * Evita mostrar un día menos en MX/LATAM: `eventDate` viene como medianoche UTC
 * del día elegido en el admin (`type="date"`), y `formatDate` local lo corría a "ayer".
 */
export function formatEventCalendarDate(
  date: Date | string,
  locale = "es-MX"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

/** Día corto del evento en es-MX, p. ej. `mié 16 dic` (día calendario UTC). */
export function formatEventDayShort(
  date: Date | string,
  locale = "es-MX"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const raw = new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(d);
  return raw.replace(/\./g, "").replace(/,/g, "");
}

/** Normaliza `HH:mm` del admin (hora local del evento). */
export function formatEventTimeLabel(time: string | null | undefined): string {
  if (!time) return "";
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!match) return time.trim();
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

/**
 * Etiqueta de cuándo es el evento: `mié 16 dic, 21:00`.
 * El día usa el calendario UTC del admin; la hora es la capturada en el evento
 * (hora local del venue / Monterrey).
 */
export function formatEventWhenLabel(options: {
  eventDate?: Date | string | null;
  eventTime?: string | null;
  endDate?: Date | string | null;
  endTime?: string | null;
}): string {
  if (!options.eventDate) return "";
  const startDay = formatEventDayShort(options.eventDate);
  const startTime = formatEventTimeLabel(options.eventTime);
  let label = startTime ? `${startDay}, ${startTime}` : startDay;

  if (options.endDate || options.endTime) {
    const endDay = options.endDate
      ? formatEventDayShort(options.endDate)
      : startDay;
    const endTime = formatEventTimeLabel(options.endTime);
    const endPart = endTime ? `${endDay}, ${endTime}` : endDay;
    if (endPart && endPart !== label) label = `${label} → ${endPart}`;
  }

  return label;
}

/** YYYY-MM-DD del día de evento según UTC (coincide con el date picker del admin). */
export function eventCalendarKey(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toISOString().slice(0, 10);
}

/** Fecha corta para Apple Wallet (día calendario UTC, no zona local). */
export function formatWalletPassEventDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(d);
}

/**
 * Combina día de evento (UTC) + hora HH:mm del admin en hora de Ciudad de México
 * para `relevantDate` / notificaciones del pase.
 */
export function eventPassRelevantDate(
  eventDate: Date | string,
  eventTime: string | null
): Date {
  const day = eventCalendarKey(eventDate);
  const match = /^(\d{1,2}):(\d{2})/.exec(eventTime ?? "");
  const hours = match ? Number(match[1]) : 12;
  const minutes = match ? Number(match[2]) : 0;
  return new Date(
    `${day}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00-06:00`
  );
}

/** YYYY-MM-DD de "hoy" en la zona local del usuario. */
export function localTodayCalendarKey(): string {
  const n = new Date();
  const y = n.getFullYear();
  const m = String(n.getMonth() + 1).padStart(2, "0");
  const day = String(n.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** El evento ya pasó comparando solo días (calendario evento UTC vs hoy local). */
export function isEventPastByCalendar(iso: string | Date): boolean {
  return eventCalendarKey(iso) < localTodayCalendarKey();
}

/**
 * Formatea fecha y hora absolutas en zona America/Monterrey.
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: EVENT_DISPLAY_TZ,
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

/**
 * Genera un número de folio único incremental
 */
export function generateTicketNumber(eventId: string, sequenceNumber: number): string {
  const eventPrefix = eventId.slice(0, 4).toUpperCase();
  const paddedNumber = String(sequenceNumber).padStart(6, "0");
  return `${eventPrefix}-${paddedNumber}`;
}

/**
 * Calcula el IVA (16% en México)
 */
export function calculateTax(subtotal: number): number {
  const TAX_RATE = 0.16;
  return subtotal * TAX_RATE;
}

/**
 * Calcula el total con IVA
 */
export function calculateTotal(subtotal: number): number {
  return subtotal + calculateTax(subtotal);
}

/** @deprecated Prefer DEFAULT_BUYER_PLATFORM_FEE_PCT from fee-math */
export const BUYER_PLATFORM_FEE_PCT = DEFAULT_BUYER_PLATFORM_FEE_PCT;

/**
 * @deprecated Solo fórmula Stripe. Preferir calculateBuyerFeeBreakdown.
 */
export function calculateServiceFee(subtotal: number): {
  commissionBase: number;
  ivaOnCommission: number;
  totalCommission: number;
} {
  return calculateStripeServiceFeePesos(subtotal);
}

/** @deprecated Usar calculateServiceFee */
export const calculateClipCommission = calculateServiceFee;

/** Total cliente según proveedor (y regla opcional de comisión). */
export function calculateTotalWithBuyerFee(
  subtotal: number,
  options: {
    provider: PaymentsProvider;
    rule?: FeeRuleInput;
    defaultPlatformFeePct?: number;
  }
): number {
  return calculateBuyerFeeBreakdown(subtotal, options).totalPesos;
}

/** @deprecated Usa calculateTotalWithBuyerFee con provider */
export function calculateTotalWithServiceFee(subtotal: number): number {
  return calculateTotalWithBuyerFee(subtotal, { provider: "stripe" });
}

/** @deprecated Usar calculateTotalWithServiceFee */
export const calculateTotalWithClipCommission = calculateTotalWithServiceFee;

export {
  calculateBuyerFeeBreakdown,
  calculateBuyerServiceFeePesos,
  type FeeRuleInput,
  type PaymentsProvider,
} from "@/lib/payments/fee-math";

