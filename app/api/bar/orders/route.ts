import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { loadUnlockedTicket } from "@/lib/bar/access";
import { buildOrderLines } from "@/lib/bar/totals";
import { generatePickupCode } from "@/lib/bar/pickup-code";
import { calculateSaleAmounts } from "@/lib/payments/commissions";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const ticketId = typeof body.ticketId === "string" ? body.ticketId : "";
    const note =
      typeof body.note === "string" ? body.note.trim().slice(0, 140) : null;
    const items = Array.isArray(body.items) ? body.items : [];

    if (!ticketId) {
      return NextResponse.json({ error: "Falta ticketId" }, { status: 400 });
    }

    const unlocked = await loadUnlockedTicket(ticketId, user);
    if (!unlocked.ok || !unlocked.ticket || !unlocked.event) {
      return NextResponse.json(
        { error: unlocked.reason || "Barra bloqueada" },
        { status: 403 }
      );
    }

    const existingPending = await prisma.barOrder.findFirst({
      where: { ticketId, status: "PENDING_PAYMENT" },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    if (existingPending) {
      return NextResponse.json({
        success: true,
        data: serializeOrder(existingPending),
        reused: true,
      });
    }

    const menuItems = await prisma.menuItem.findMany({
      where: { eventId: unlocked.event.id, isActive: true },
    });
    const built = buildOrderLines(
      menuItems.map((m) => ({
        id: m.id,
        name: m.name,
        price: Number(m.price),
        isActive: m.isActive,
        isSoldOut: m.isSoldOut,
      })),
      items.map((i: { menuItemId?: string; quantity?: number }) => ({
        menuItemId: String(i.menuItemId || ""),
        quantity: Number(i.quantity || 0),
      }))
    );
    if (!built.ok) {
      return NextResponse.json({ error: built.error }, { status: 400 });
    }

    const amounts = await calculateSaleAmounts(
      unlocked.event.id,
      built.subtotal
    );

    const order = await prisma.barOrder.create({
      data: {
        eventId: unlocked.event.id,
        ticketId: unlocked.ticket.id,
        userId: user.id,
        buyerName: unlocked.ticket.sale.buyerName,
        tableNumber: unlocked.ticket.tableNumber,
        pickupCode: generatePickupCode(),
        status: "PENDING_PAYMENT",
        subtotal: amounts.subtotalPesos,
        serviceFee: amounts.serviceFeePesos,
        total: amounts.totalPesos,
        note,
        items: {
          create: built.lines.map((l) => ({
            menuItemId: l.menuItemId,
            nameSnapshot: l.nameSnapshot,
            priceSnapshot: l.priceSnapshot,
            quantity: l.quantity,
          })),
        },
      },
      include: { items: true },
    });

    return NextResponse.json({ success: true, data: serializeOrder(order) });
  } catch (err) {
    console.error("[bar/orders POST]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al crear el pedido" },
      { status: 500 }
    );
  }
}

function serializeOrder(order: {
  id: string;
  eventId: string;
  ticketId: string;
  buyerName: string;
  tableNumber: string | null;
  pickupCode: string;
  status: string;
  subtotal: unknown;
  serviceFee: unknown;
  total: unknown;
  note: string | null;
  paidAt: Date | null;
  preparingAt: Date | null;
  readyAt: Date | null;
  deliveredAt: Date | null;
  createdAt: Date;
  items: Array<{
    id: string;
    menuItemId: string | null;
    nameSnapshot: string;
    priceSnapshot: unknown;
    quantity: number;
  }>;
}) {
  return {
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
      menuItemId: i.menuItemId,
      name: i.nameSnapshot,
      price: Number(i.priceSnapshot),
      quantity: i.quantity,
    })),
  };
}
