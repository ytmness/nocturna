import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { userOwnsTicket } from "@/lib/services/ticket-ownership";
import {
  getCodiQrTransactions,
  getTransaction,
} from "@/lib/payments/pey";
import { markOrderPaid } from "@/lib/bar/mark-paid";
import { canManageBar } from "@/lib/bar/permissions";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    let order = await prisma.barOrder.findUnique({
      where: { id: params.id },
      include: { items: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }

    const owns = await userOwnsTicket(user, order.ticketId);
    const staff = await canManageBar(user, order.eventId);
    if (!owns && !staff) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    // Cancelación perezosa: sin pagar > 30 min
    if (
      order.status === "PENDING_PAYMENT" &&
      Date.now() - order.createdAt.getTime() > 30 * 60 * 1000
    ) {
      order = await prisma.barOrder.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
        include: { items: true },
      });
    }

    let charge = await prisma.codiCharge.findFirst({
      where: { orderId: order.id, kind: "ORDER" },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();
    if (
      charge &&
      charge.status === "PENDING" &&
      charge.expiresAt &&
      charge.expiresAt <= now
    ) {
      charge = await prisma.codiCharge.update({
        where: { id: charge.id },
        data: { status: "EXPIRED" },
      });
    }

    if (
      order.status === "PENDING_PAYMENT" &&
      charge &&
      charge.status === "PENDING" &&
      !charge.mock
    ) {
      try {
        const expected = Number(charge.amountPesos);
        if (charge.peyTransactionId) {
          const txn = await getTransaction(charge.peyTransactionId);
          if (txn.status === "PAID") {
            await markOrderPaid({
              orderId: order.id,
              chargeId: charge.id,
              txnId: txn.id,
            });
          }
        } else if (charge.peyQrId) {
          const page = await getCodiQrTransactions(charge.peyQrId);
          const paid = (page.items || []).find(
            (t) =>
              t.status === "PAID" &&
              (t.amount == null ||
                Math.abs(Number(t.amount) - expected) <= 0.05)
          );
          if (paid) {
            await markOrderPaid({
              orderId: order.id,
              chargeId: charge.id,
              txnId: paid.id,
            });
          }
        }
      } catch (err) {
        console.error("[bar/orders GET] poll pey", err);
      }

      order = (await prisma.barOrder.findUnique({
        where: { id: order.id },
        include: { items: true },
      }))!;
      charge = await prisma.codiCharge.findFirst({
        where: { orderId: order.id, kind: "ORDER" },
        orderBy: { createdAt: "desc" },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: order.id,
        eventId: order.eventId,
        ticketId: order.ticketId,
        buyerName: order.buyerName,
        tableNumber: order.tableNumber,
        pickupCode: order.pickupCode,
        status: order.status,
        subtotal: Number(order.subtotal),
        serviceFee: Number(order.serviceFee),
        total: Number(order.total),
        note: order.note,
        paidAt: order.paidAt,
        preparingAt: order.preparingAt,
        readyAt: order.readyAt,
        deliveredAt: order.deliveredAt,
        createdAt: order.createdAt,
        items: order.items.map((i) => ({
          id: i.id,
          name: i.nameSnapshot,
          price: Number(i.priceSnapshot),
          quantity: i.quantity,
        })),
        charge: charge
          ? {
              chargeId: charge.id,
              status: charge.status,
              expiresAt: charge.expiresAt,
              mock: charge.mock,
              qrImage: charge.qrImageBase64
                ? `data:image/png;base64,${charge.qrImageBase64}`
                : null,
              amountPesos: Number(charge.amountPesos),
            }
          : null,
        paid: ["PAID", "PREPARING", "READY", "DELIVERED"].includes(order.status),
        expired: charge?.status === "EXPIRED",
      },
    });
  } catch (err) {
    console.error("[bar/orders GET]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al consultar el pedido" },
      { status: 500 }
    );
  }
}
