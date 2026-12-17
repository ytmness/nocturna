import { eventPassRelevantDate } from "@/lib/utils";
import { userOwnsTicket } from "@/lib/services/ticket-ownership";
import { prisma } from "@/lib/db/prisma";
import type { SessionUser } from "@/lib/auth/session";
import { BARRA_COPY } from "@/lib/copy/barra";

export type BarUnlockInput = {
  ticket: {
    id: string;
    status: string;
    scannedAt: Date | null;
  };
  event: {
    id: string;
    barEnabled: boolean;
    eventDate: Date;
    eventTime: string;
    endDate: Date | null;
    endTime: string | null;
  };
  now?: Date;
  ownsTicket: boolean;
};

export type BarUnlockResult =
  | { ok: true }
  | { ok: false; reason: string };

function eventWindowEnd(event: BarUnlockInput["event"]): Date {
  if (event.endDate) {
    return eventPassRelevantDate(event.endDate, event.endTime || "23:59");
  }
  const start = eventPassRelevantDate(event.eventDate, event.eventTime);
  return new Date(start.getTime() + 10 * 60 * 60 * 1000);
}

/**
 * ¿Puede este boleto abrir la barra ahora?
 * Pura: no toca DB. La propiedad del boleto se pasa como flag.
 */
export function isBarUnlocked(input: BarUnlockInput): BarUnlockResult {
  const now = input.now ?? new Date();

  if (!input.event.barEnabled) {
    return { ok: false, reason: BARRA_COPY.reasonBarOff };
  }
  if (!input.ownsTicket) {
    return { ok: false, reason: BARRA_COPY.reasonNotOwner };
  }
  if (input.ticket.status !== "USED") {
    return { ok: false, reason: BARRA_COPY.reasonNotEntered };
  }
  if (!input.ticket.scannedAt) {
    return { ok: false, reason: BARRA_COPY.reasonNotEntered };
  }

  const windowEnd = new Date(eventWindowEnd(input.event).getTime() + 30 * 60 * 1000);
  if (now < input.ticket.scannedAt) {
    return { ok: false, reason: BARRA_COPY.reasonNotEntered };
  }
  if (now > windowEnd) {
    return { ok: false, reason: BARRA_COPY.reasonEventEnded };
  }

  return { ok: true };
}

/**
 * Carga boleto+evento, checa ownership y desbloqueo.
 */
export async function loadUnlockedTicket(
  ticketId: string,
  user: SessionUser
) {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: {
      sale: {
        select: {
          buyerName: true,
          buyerEmail: true,
          userId: true,
          eventId: true,
          event: {
            select: {
              id: true,
              name: true,
              barEnabled: true,
              eventDate: true,
              eventTime: true,
              endDate: true,
              endTime: true,
              organizerId: true,
              organizer: {
                select: {
                  peyBankAccountId: true,
                  peyCodiStatus: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!ticket) {
    return {
      ok: false as const,
      reason: BARRA_COPY.reasonNoTicket,
      ticket: null,
      event: null,
    };
  }

  const owns = await userOwnsTicket(user, ticketId);
  const event = ticket.sale.event;
  const unlock = isBarUnlocked({
    ticket: {
      id: ticket.id,
      status: ticket.status,
      scannedAt: ticket.scannedAt,
    },
    event,
    ownsTicket: owns,
  });

  if (!unlock.ok) {
    return {
      ok: false as const,
      reason: unlock.reason,
      ticket,
      event,
    };
  }

  return {
    ok: true as const,
    reason: null as string | null,
    ticket,
    event,
  };
}
