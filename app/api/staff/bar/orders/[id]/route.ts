import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { canManageBar } from "@/lib/bar/permissions";
import { canTransition, timestampFor } from "@/lib/bar/status";
import type { BarOrderStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const order = await prisma.barOrder.findUnique({
      where: { id: params.id },
    });
    if (!order) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }
    if (!(await canManageBar(user, order.eventId))) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const data: Record<string, unknown> = {};

    if (typeof body.tableNumber === "string" || body.tableNumber === null) {
      const raw =
        body.tableNumber == null ? null : String(body.tableNumber).trim();
      data.tableNumber = raw ? raw.replace(/^Mesa\s+/i, "") : null;
    }

    if (typeof body.status === "string") {
      const next = body.status as BarOrderStatus;
      if (!canTransition(order.status, next)) {
        return NextResponse.json(
          {
            error: `No se puede pasar de ${order.status} a ${next}`,
          },
          { status: 400 }
        );
      }
      data.status = next;
      const ts = timestampFor(next);
      if (ts) data[ts] = new Date();
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "Nada que actualizar" },
        { status: 400 }
      );
    }

    const updated = await prisma.barOrder.update({
      where: { id: order.id },
      data,
      include: { items: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: updated.id,
        status: updated.status,
        tableNumber: updated.tableNumber,
        buyerName: updated.buyerName,
        pickupCode: updated.pickupCode,
        paidAt: updated.paidAt,
        preparingAt: updated.preparingAt,
        readyAt: updated.readyAt,
        deliveredAt: updated.deliveredAt,
      },
    });
  } catch (err) {
    console.error("[staff/bar/orders PATCH]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al actualizar" },
      { status: 500 }
    );
  }
}
