/**
 * Un evento se considera cerrado cuando el organizador lo cierra a mano
 * o cuando ya pasó su fecha/hora de fin (o de inicio, si no hay fin).
 */

export function combineDateAndTime(
  date: Date,
  time: string | null | undefined
): Date {
  const hoursMinutes = (time || "23:59").trim();
  const match = hoursMinutes.match(/^(\d{1,2}):(\d{2})/);
  const hours = match ? Number(match[1]) : 23;
  const minutes = match ? Number(match[2]) : 59;
  const result = new Date(date);
  // Usamos los componentes UTC de la fecha guardada y le ponemos la hora local del evento.
  // No es perfecto con todos los husos, pero coincide con cómo el proyecto ya guarda eventDate.
  result.setHours(hours, minutes, 0, 0);
  return result;
}

export function getEventEndAt(event: {
  eventDate: Date;
  eventTime?: string | null;
  endDate?: Date | null;
  endTime?: string | null;
}): Date {
  if (event.endDate) {
    return combineDateAndTime(event.endDate, event.endTime ?? event.eventTime);
  }
  return combineDateAndTime(event.eventDate, event.eventTime);
}

export function isEventClosed(
  event: {
    eventDate: Date;
    eventTime?: string | null;
    endDate?: Date | null;
    endTime?: string | null;
    closedAt?: Date | null;
    settlementStatus?: string | null;
  },
  now = new Date()
): boolean {
  if (event.closedAt) return true;
  if (
    event.settlementStatus === "AWAITING_PAYMENT" ||
    event.settlementStatus === "PAID"
  ) {
    return true;
  }
  return getEventEndAt(event) <= now;
}

export function unpaidCommissionPesos(event: {
  commissionAccruedPesos?: unknown;
  commissionSettledPesos?: unknown;
}): number {
  const accrued = Number(event.commissionAccruedPesos || 0);
  const settled = Number(event.commissionSettledPesos || 0);
  return Math.max(0, Math.round((accrued - settled) * 100) / 100);
}
