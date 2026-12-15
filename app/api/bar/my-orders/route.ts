import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const eventId = request.nextUrl.searchParams.get("eventId") || "";
    if (!eventId) {
      return NextResponse.json({ error: "Falta eventId" }, { status: 400 });
    }

    const orders = await prisma.barOrder.findMany({
      where: {
        eventId,
        OR: [
          { userId: user.id },
          {
            ticket: {
              sale: {
                OR: [
                  { userId: user.id },
                  {
                    buyerEmail: {
                      equals: user.email,
                      mode: "insensitive",
                    },
                  },
                ],
              },
            },
          },
        ],
        status: { not: "CANCELLED" },
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });

    const spent = orders
      .filter((o) =>
        ["PAID", "PREPARING", "READY", "DELIVERED"].includes(o.status)
      )
      .reduce((s, o) => s + Number(o.total), 0);

    return NextResponse.json({
      success: true,
      data: {
        orders: orders.map((o) => ({
          id: o.id,
          pickupCode: o.pickupCode,
          status: o.status,
          tableNumber: o.tableNumber,
          total: Number(o.total),
          subtotal: Number(o.subtotal),
          serviceFee: Number(o.serviceFee),
          paidAt: o.paidAt,
          createdAt: o.createdAt,
          items: o.items.map((i) => ({
            name: i.nameSnapshot,
            quantity: i.quantity,
            price: Number(i.priceSnapshot),
          })),
        })),
        totalSpent: Math.round(spent * 100) / 100,
      },
    });
  } catch (err) {
    console.error("[bar/my-orders]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al cargar pedidos" },
      { status: 500 }
    );
  }
}
