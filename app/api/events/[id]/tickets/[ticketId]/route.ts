import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession, hasRole } from "@/lib/auth/session";
import { userOwnsEvent } from "@/lib/auth/event-access";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; ticketId: string } }
) {
  try {
    const user = await getSession();
    if (!user || !hasRole(user, ["ADMIN", "ORGANIZER"])) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
    if (!(await userOwnsEvent(user, params.id)) && user.role !== "ADMIN") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    if (!("tableNumber" in body)) {
      return NextResponse.json(
        { error: "Falta tableNumber" },
        { status: 400 }
      );
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: params.ticketId },
      include: { sale: { select: { eventId: true } } },
    });
    if (!ticket || ticket.sale.eventId !== params.id) {
      return NextResponse.json({ error: "Boleto no encontrado" }, { status: 404 });
    }

    const raw =
      body.tableNumber == null ? null : String(body.tableNumber).trim();
    const tableNumber = raw ? raw.replace(/^Mesa\s+/i, "") : null;

    const updated = await prisma.ticket.update({
      where: { id: ticket.id },
      data: { tableNumber },
    });

    return NextResponse.json({
      success: true,
      data: { id: updated.id, tableNumber: updated.tableNumber },
    });
  } catch (err) {
    console.error("[events/tickets PATCH]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al asignar mesa" },
      { status: 500 }
    );
  }
}
