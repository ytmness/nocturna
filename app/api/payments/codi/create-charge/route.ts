import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { isCodiPaymentsEnabled } from "@/lib/payments/codi-config";
import { createCodiQr, isPeyMock, toPeyNumRef } from "@/lib/payments/pey";

export const dynamic = "force-dynamic";

const QR_EXPIRATION_SECONDS = 1800;

async function canAccessSale(
  sale: { userId: string | null; buyerEmail: string },
  user: { id: string; email?: string | null; role?: string }
) {
  if (user.role === "ADMIN") return true;
  if (sale.userId && sale.userId === user.id) return true;
  if (user.email && sale.buyerEmail.toLowerCase() === user.email.toLowerCase()) {
    return true;
  }
  return false;
}

export async function POST(request: NextRequest) {
  try {
    if (!isCodiPaymentsEnabled()) {
      return NextResponse.json(
        { error: "El checkout con CoDi no está activo." },
        { status: 409 }
      );
    }

    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const saleId = typeof body.saleId === "string" ? body.saleId : "";
    if (!saleId) {
      return NextResponse.json({ error: "Falta saleId" }, { status: 400 });
    }

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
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

    if (!sale) {
      return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 });
    }
    if (!(await canAccessSale(sale, user))) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
    if (sale.status === "COMPLETED") {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        data: { saleId: sale.id, status: "PAID" },
      });
    }
    if (sale.status !== "PENDING") {
      return NextResponse.json(
        { error: `La venta no está pendiente (status: ${sale.status})` },
        { status: 409 }
      );
    }

    const mock = isPeyMock();
    const organizerStatus = sale.event.organizer?.peyCodiStatus;
    const organizerAccountId = sale.event.organizer?.peyBankAccountId;
    const organizerReady =
      organizerAccountId &&
      (organizerStatus === "ACTIVE" || organizerStatus === "MOCK_ACTIVE");

    if (!mock && sale.event.organizerId && !organizerReady) {
      return NextResponse.json(
        {
          error:
            "El organizador aún no tiene una cuenta CoDi activa para recibir el pago.",
        },
        { status: 409 }
      );
    }

    const existing = await prisma.codiCharge.findFirst({
      where: {
        saleId: sale.id,
        kind: "SALE",
        status: "PENDING",
      },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();
    if (existing && (!existing.expiresAt || existing.expiresAt > now)) {
      return NextResponse.json({
        success: true,
        data: serializeCharge(existing, mock || existing.mock),
      });
    }

    if (existing && existing.expiresAt && existing.expiresAt <= now) {
      await prisma.codiCharge.update({
        where: { id: existing.id },
        data: { status: "EXPIRED" },
      });
    }

    const amountPesos = Math.round(Number(sale.total) * 100) / 100;
    const concept = `Nocturna ${sale.event.name}`.trim();
    const expiration = QR_EXPIRATION_SECONDS;
    const qr = await createCodiQr({
      amount: amountPesos,
      concept,
      expiration,
      numRef: toPeyNumRef(sale.id),
      generateImage: true,
      bankAccountId:
        !mock && organizerReady ? organizerAccountId! : undefined,
      metadata: {
        saleId: sale.id,
        eventId: sale.event.id,
        kind: "SALE",
      },
    });

    const charge = await prisma.codiCharge.create({
      data: {
        kind: "SALE",
        status: "PENDING",
        peyQrId: qr.id,
        qrString: qr.qrString,
        qrImageBase64: qr.qrImage || null,
        amountPesos,
        concept: concept.slice(0, 40),
        numRef: toPeyNumRef(sale.id),
        bankAccountId: organizerReady ? organizerAccountId : null,
        expiresAt: new Date(Date.now() + expiration * 1000),
        mock: !!qr.mock || mock,
        metadata: { saleId: sale.id, eventId: sale.event.id },
        saleId: sale.id,
        eventId: sale.event.id,
        organizerId: sale.event.organizerId,
      },
    });

    await prisma.sale.update({
      where: { id: sale.id },
      data: {
        paymentProvider: "pey",
        paymentMethod: "codi",
        paymentId: qr.id,
        providerStatus: "pending_codi",
      },
    });

    return NextResponse.json({
      success: true,
      data: serializeCharge(charge, !!qr.mock || mock),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al crear el cobro CoDi";
    console.error("[codi/create-charge]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function serializeCharge(
  charge: {
    id: string;
    status: string;
    peyQrId: string | null;
    qrString: string | null;
    qrImageBase64: string | null;
    amountPesos: unknown;
    concept: string;
    expiresAt: Date | null;
    mock: boolean;
  },
  mock: boolean
) {
  return {
    chargeId: charge.id,
    status: charge.status,
    peyQrId: charge.peyQrId,
    qrString: charge.qrString,
    qrImage: charge.qrImageBase64
      ? `data:image/png;base64,${charge.qrImageBase64}`
      : null,
    amountPesos: Number(charge.amountPesos),
    concept: charge.concept,
    expiresAt: charge.expiresAt,
    mock,
  };
}
