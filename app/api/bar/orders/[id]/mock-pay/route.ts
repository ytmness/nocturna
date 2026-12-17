import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { userOwnsTicket } from "@/lib/services/ticket-ownership";
import { isPeyMock } from "@/lib/payments/pey";
import { markOrderPaid } from "@/lib/bar/mark-paid";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!isPeyMock()) {
      return NextResponse.json(
        { error: "El pago simulado solo funciona en modo mock" },
        { status: 403 }
      );
    }

    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const chargeId =
      typeof body.chargeId === "string" ? body.chargeId : undefined;

    const order = await prisma.barOrder.findUnique({
      where: { id: params.id },
    });
    if (!order) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }

    const owns = await userOwnsTicket(user, order.ticketId);
    if (!owns && user.role !== "ADMIN") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const charge = await prisma.codiCharge.findFirst({
      where: {
        orderId: order.id,
        kind: "ORDER",
        ...(chargeId ? { id: chargeId } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
    if (!charge) {
      return NextResponse.json(
        { error: "No hay cobro CoDi para este pedido" },
        { status: 404 }
      );
    }

    const txnId = `mock-txn-${charge.id}`;
    await prisma.codiCharge.update({
      where: { id: charge.id },
      data: { peyTransactionId: txnId, mock: true },
    });

    await markOrderPaid({
      orderId: order.id,
      chargeId: charge.id,
      txnId,
    });

    return NextResponse.json({ success: true, paid: true });
  } catch (err) {
    console.error("[bar/orders/mock-pay]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al simular el pago" },
      { status: 500 }
    );
  }
}
