import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession, hasRole } from "@/lib/auth/session";
import { userOwnsEvent } from "@/lib/auth/event-access";

export const dynamic = "force-dynamic";

/**
 * GET /api/events/[id]/tickets — boletos del evento (organizador / admin)
 */
export async function GET(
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

    const q = (request.nextUrl.searchParams.get("q") || "").trim();

    const tickets = await prisma.ticket.findMany({
      where: {
        sale: {
          eventId: params.id,
          status: "COMPLETED",
        },
        ...(q
          ? {
              OR: [
                { ticketNumber: { contains: q, mode: "insensitive" } },
                { sale: { buyerName: { contains: q, mode: "insensitive" } } },
                { sale: { buyerEmail: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        ticketNumber: true,
        tableNumber: true,
        status: true,
        sale: { select: { buyerName: true, buyerEmail: true } },
        ticketType: { select: { id: true, name: true } },
      },
      orderBy: [{ sale: { buyerName: "asc" } }, { ticketNumber: "asc" }],
      take: 2000,
    });

    return NextResponse.json({
      success: true,
      data: {
        tickets: tickets.map((t) => ({
          id: t.id,
          ticketNumber: t.ticketNumber,
          tableNumber: t.tableNumber,
          status: t.status,
          buyerName: t.sale.buyerName,
          buyerEmail: t.sale.buyerEmail,
          ticketType: t.ticketType,
        })),
      },
    });
  } catch (err) {
    console.error("[events/tickets GET]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al listar boletos" },
      { status: 500 }
    );
  }
}