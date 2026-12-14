import { prisma } from "@/lib/db/prisma";
import {
  getCommissionSettlementThresholdPesos,
} from "@/lib/payments/codi-config";
import {
  isEventClosed,
  unpaidCommissionPesos,
} from "@/lib/payments/event-close";

export interface UnpaidCommissionBlock {
  eventId: string;
  eventName: string;
  unpaidPesos: number;
}

export async function getUnpaidClosedCommissions(
  organizerId: string
): Promise<UnpaidCommissionBlock[]> {
  const threshold = getCommissionSettlementThresholdPesos();
  const events = await prisma.event.findMany({
    where: {
      organizerId,
      status: { not: "CANCELLED" },
    },
    select: {
      id: true,
      name: true,
      eventDate: true,
      eventTime: true,
      endDate: true,
      endTime: true,
      closedAt: true,
      settlementStatus: true,
      commissionAccruedPesos: true,
      commissionSettledPesos: true,
    },
  });

  const blocked: UnpaidCommissionBlock[] = [];
  for (const event of events) {
    if (!isEventClosed(event)) continue;
    const unpaid = unpaidCommissionPesos(event);
    if (unpaid > threshold + 0.009) {
      blocked.push({
        eventId: event.id,
        eventName: event.name,
        unpaidPesos: unpaid,
      });
    }
  }
  return blocked;
}

export async function assertOrganizerHasNoUnpaidCommission(
  organizerId: string
): Promise<
  | { ok: true }
  | { ok: false; code: "COMMISSION_UNPAID"; message: string; events: UnpaidCommissionBlock[] }
> {
  const events = await getUnpaidClosedCommissions(organizerId);
  if (!events.length) return { ok: true };

  const first = events[0];
  const total = events.reduce((sum, ev) => sum + ev.unpaidPesos, 0);
  return {
    ok: false,
    code: "COMMISSION_UNPAID",
    message:
      `Tienes una comisión pendiente de $${total.toFixed(2)} MXN ` +
      `(evento "${first.eventName}"). Págalo con CoDi en tu panel antes de publicar otro evento.`,
    events,
  };
}

export async function assertOrganizerCodiReady(organizerId: string): Promise<
  | { ok: true }
  | { ok: false; code: "CODI_REQUIRED"; message: string }
> {
  const organizer = await prisma.organizer.findUnique({
    where: { id: organizerId },
    select: { peyBankAccountId: true, peyCodiStatus: true },
  });

  const status = organizer?.peyCodiStatus;
  const ready = !!(
    organizer?.peyBankAccountId &&
    (status === "ACTIVE" || status === "MOCK_ACTIVE")
  );

  if (!ready) {
    return {
      ok: false,
      code: "CODI_REQUIRED",
      message:
        "Registra tu CLABE de CoDi en el panel (y espera a que Banxico la active) antes de publicar eventos. Mientras tanto puedes guardar borradores.",
    };
  }
  return { ok: true };
}
