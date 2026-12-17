import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { loadUnlockedTicket } from "@/lib/bar/access";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { eventId: string } }
) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const ticketId = request.nextUrl.searchParams.get("ticketId") || "";
    if (!ticketId) {
      return NextResponse.json({ error: "Falta ticketId" }, { status: 400 });
    }

    const unlocked = await loadUnlockedTicket(ticketId, user);
    if (!unlocked.ok || !unlocked.event) {
      return NextResponse.json(
        { error: unlocked.reason || "Barra bloqueada" },
        { status: 403 }
      );
    }
    if (unlocked.event.id !== params.eventId) {
      return NextResponse.json(
        { error: "El boleto no corresponde a este evento" },
        { status: 403 }
      );
    }

    const items = await prisma.menuItem.findMany({
      where: { eventId: params.eventId, isActive: true },
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    });

    const categories = Array.from(new Set(items.map((i) => i.category)));

    return NextResponse.json({
      success: true,
      data: {
        event: {
          id: unlocked.event.id,
          name: unlocked.event.name,
          barEnabled: unlocked.event.barEnabled,
        },
        ticket: {
          id: unlocked.ticket!.id,
          tableNumber: unlocked.ticket!.tableNumber,
          buyerName: unlocked.ticket!.sale.buyerName,
        },
        categories,
        items: items.map((i) => ({
          id: i.id,
          name: i.name,
          price: Number(i.price),
          imageUrl: i.imageUrl,
          category: i.category,
          isSoldOut: i.isSoldOut,
          sortOrder: i.sortOrder,
        })),
      },
    });
  } catch (err) {
    console.error("[bar/menu]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al cargar el menú" },
      { status: 500 }
    );
  }
}
