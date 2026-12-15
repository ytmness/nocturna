import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession, hasRole } from "@/lib/auth/session";
import { userOwnsEvent } from "@/lib/auth/event-access";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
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
    const ticketTypeId =
      typeof body.ticketTypeId === "string" ? body.ticketTypeId : "";
    if (!ticketTypeId) {
      return NextResponse.json(
        { error: "Falta ticketTypeId" },
        { status: 400 }
      );
    }

    const raw =
      body.tableNumber == null ? null : String(body.tableNumber).trim();
    const tableNumber = raw ? raw.replace(/^Mesa\s+/i, "") : null;

    const result = await prisma.ticket.updateMany({
      where: {
        ticketTypeId,
        sale: { eventId: params.id },
      },
      data: { tableNumber },
    });

    return NextResponse.json({
      success: true,
      data: { updated: result.count, tableNumber },
    });
  } catch (err) {
    console.error("[events/tickets/bulk-table]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al asignar mesas" },
      { status: 500 }
    );
  }
}
