import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession, hasRole } from "@/lib/auth/session";
import { getOrganizerForUser } from "@/lib/auth/event-access";
import { unpaidCommissionPesos } from "@/lib/payments/event-close";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user || !hasRole(user, ["ADMIN", "ORGANIZER"])) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
    const organizer = await getOrganizerForUser(user.id);
    if (!organizer) {
      return NextResponse.json({ error: "No hay perfil de organizador" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const eventId = typeof body.eventId === "string" ? body.eventId : "";
    if (!eventId) {
      return NextResponse.json({ error: "Falta eventId" }, { status: 400 });
    }

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event || event.organizerId !== organizer.id) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }

    const unpaid = unpaidCommissionPesos(event);
    const updated = await prisma.event.update({
      where: { id: eventId },
      data: {
        closedAt: event.closedAt || new Date(),
        settlementStatus: unpaid > 0.009 ? "AWAITING_PAYMENT" : "PAID",
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        eventId: updated.id,
        closedAt: updated.closedAt,
        settlementStatus: updated.settlementStatus,
        unpaidPesos: unpaid,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al cerrar el evento";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
