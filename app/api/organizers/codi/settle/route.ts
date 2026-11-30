import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession, hasRole } from "@/lib/auth/session";
import { getOrganizerForUser } from "@/lib/auth/event-access";
import { createCodiQr, isPeyMock, toPeyNumRef } from "@/lib/payments/pey";
import {
  isEventClosed,
  unpaidCommissionPesos,
} from "@/lib/payments/event-close";

export const dynamic = "force-dynamic";

const QR_EXPIRATION_SECONDS = 86400; // 24 h; el organizador paga cuando pueda

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user || !hasRole(user, ["ADMIN", "ORGANIZER"])) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const organizer = await getOrganizerForUser(user.id);
    if (!organizer) {
      return NextResponse.json({ error: "No hay perfil de organizador" }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const eventId = typeof body.eventId === "string" ? body.eventId : "";
    if (!eventId) {
      return NextResponse.json({ error: "Falta eventId" }, { status: 400 });
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });
    if (!event || event.organizerId !== organizer.id) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }
    if (!isEventClosed(event) && user.role !== "ADMIN") {
      return NextResponse.json(
        {
          error:
            "El evento todavía no cierra. Puedes cerrarlo a mano cuando termine, o esperar a la fecha de fin.",
        },
        { status: 409 }
      );
    }

    const unpaid = unpaidCommissionPesos(event);
    if (unpaid <= 0.009) {
      return NextResponse.json(
        { error: "Este evento no tiene comisión pendiente." },
        { status: 409 }
      );
    }

    const existing = await prisma.commissionSettlement.findFirst({
      where: { eventId, organizerId: organizer.id, status: "AWAITING_PAYMENT" },
      include: {
        charges: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    const liveCharge = existing?.charges.find(
      (c) => c.status === "PENDING" && (!c.expiresAt || c.expiresAt > new Date())
    );
    if (existing && liveCharge) {
      return NextResponse.json({
        success: true,
        data: serialize(existing.id, unpaid, liveCharge, isPeyMock() || liveCharge.mock),
      });
    }

    const settlement =
      existing ||
      (await prisma.commissionSettlement.create({
        data: {
          organizerId: organizer.id,
          eventId,
          amountPesos: unpaid,
          status: "AWAITING_PAYMENT",
        },
      }));

    if (!event.closedAt) {
      await prisma.event.update({
        where: { id: eventId },
        data: {
          closedAt: new Date(),
          settlementStatus: "AWAITING_PAYMENT",
        },
      });
    } else if (event.settlementStatus !== "AWAITING_PAYMENT") {
      await prisma.event.update({
        where: { id: eventId },
        data: { settlementStatus: "AWAITING_PAYMENT" },
      });
    }

    const concept = `Comision Nocturna`;
    const qr = await createCodiQr({
      amount: unpaid,
      concept,
      expiration: QR_EXPIRATION_SECONDS,
      numRef: toPeyNumRef(settlement.id),
      generateImage: true,
      // Sin bankAccountId: el dinero llega a la cuenta CoDi de la plataforma (API key).
      metadata: {
        kind: "SETTLEMENT",
        settlementId: settlement.id,
        eventId,
        organizerId: organizer.id,
      },
    });

    const charge = await prisma.codiCharge.create({
      data: {
        kind: "SETTLEMENT",
        status: "PENDING",
        peyQrId: qr.id,
        qrString: qr.qrString,
        qrImageBase64: qr.qrImage || null,
        amountPesos: unpaid,
        concept,
        numRef: toPeyNumRef(settlement.id),
        expiresAt: new Date(Date.now() + QR_EXPIRATION_SECONDS * 1000),
        mock: !!qr.mock || isPeyMock(),
        metadata: { settlementId: settlement.id, eventId },
        settlementId: settlement.id,
        eventId,
        organizerId: organizer.id,
      },
    });

    return NextResponse.json({
      success: true,
      data: serialize(settlement.id, unpaid, charge, !!qr.mock || isPeyMock()),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al crear el cobro de comisión";
    console.error("[organizers/codi/settle]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function serialize(
  settlementId: string,
  amountPesos: number,
  charge: {
    id: string;
    qrString: string | null;
    qrImageBase64: string | null;
    expiresAt: Date | null;
    mock: boolean;
  },
  mock: boolean
) {
  return {
    settlementId,
    chargeId: charge.id,
    amountPesos,
    qrString: charge.qrString,
    qrImage: charge.qrImageBase64
      ? `data:image/png;base64,${charge.qrImageBase64}`
      : null,
    expiresAt: charge.expiresAt,
    mock,
  };
}
