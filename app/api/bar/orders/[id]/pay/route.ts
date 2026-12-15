import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { userOwnsTicket } from "@/lib/services/ticket-ownership";
import { createOrderCharge } from "@/lib/bar/charge";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const order = await prisma.barOrder.findUnique({
      where: { id: params.id },
      include: {
        event: {
          select: {
            id: true,
            name: true,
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
    });

    if (!order) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }

    const owns = await userOwnsTicket(user, order.ticketId);
    if (!owns && user.role !== "ADMIN") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    if (order.status === "PAID" || order.status === "PREPARING" || order.status === "READY" || order.status === "DELIVERED") {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        data: { orderId: order.id, status: order.status },
      });
    }

    if (order.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Este pedido fue cancelado. Arma uno nuevo." },
        { status: 409 }
      );
    }

    const charge = await createOrderCharge({
      id: order.id,
      eventId: order.eventId,
      total: order.total,
      event: order.event,
    });

    return NextResponse.json({ success: true, data: charge });
  } catch (err) {
    console.error("[bar/orders/pay]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Error al crear el cobro CoDi",
      },
      { status: 500 }
    );
  }
}
