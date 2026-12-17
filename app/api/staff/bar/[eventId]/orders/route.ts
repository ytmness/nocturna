import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { canManageBar } from "@/lib/bar/permissions";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { eventId: string } }
) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }
    if (!(await canManageBar(user, params.eventId))) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const since = new Date(Date.now() - 30 * 60 * 1000);
    const orders = await prisma.barOrder.findMany({
      where: {
        eventId: params.eventId,
        OR: [
          { status: { in: ["PAID", "PREPARING", "READY"] } },
          {
            status: "DELIVERED",
            deliveredAt: { gte: since },
          },
        ],
      },
      include: { items: true },
      orderBy: [{ paidAt: "asc" }, { createdAt: "asc" }],
    });

    return NextResponse.json({
      success: true,
      data: orders.map((o) => ({
        id: o.id,
        buyerName: o.buyerName,
        pickupCode: o.pickupCode,
        tableNumber: o.tableNumber,
        status: o.status,
        note: o.note,
        paidAt: o.paidAt,
        preparingAt: o.preparingAt,
        readyAt: o.readyAt,
        deliveredAt: o.deliveredAt,
        total: Number(o.total),
        items: o.items.map((i) => ({
          name: i.nameSnapshot,
          quantity: i.quantity,
        })),
      })),
    });
  } catch (err) {
    console.error("[staff/bar/orders]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al cargar la cola" },
      { status: 500 }
    );
  }
}
