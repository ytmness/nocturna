import { prisma } from "@/lib/db/prisma";
import { createCodiQr, isPeyMock, toPeyNumRef } from "@/lib/payments/pey";

const QR_EXPIRATION_SECONDS = 1800;

type OrderForCharge = {
  id: string;
  eventId: string;
  total: number | { toString(): string };
  event: {
    id: string;
    name: string;
    organizerId: string | null;
    organizer: {
      peyBankAccountId: string | null;
      peyCodiStatus: string | null;
    } | null;
  };
};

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

/**
 * Crea (o reusa) un cobro CoDi kind=ORDER para un pedido de barra.
 * Copia mínima de create-charge; no modifica el flujo de boletos.
 */
export async function createOrderCharge(order: OrderForCharge) {
  const mock = isPeyMock();
  const organizerStatus = order.event.organizer?.peyCodiStatus;
  const organizerAccountId = order.event.organizer?.peyBankAccountId;
  const organizerReady = !!(
    organizerAccountId &&
    (organizerStatus === "ACTIVE" || organizerStatus === "MOCK_ACTIVE")
  );

  if (!mock && order.event.organizerId && !organizerReady) {
    throw new Error(
      "El organizador aún no tiene una cuenta CoDi activa para recibir el pago."
    );
  }

  const existing = await prisma.codiCharge.findFirst({
    where: {
      orderId: order.id,
      kind: "ORDER",
      status: "PENDING",
    },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  if (existing && (!existing.expiresAt || existing.expiresAt > now)) {
    return serializeCharge(existing, mock || existing.mock);
  }

  if (existing && existing.expiresAt && existing.expiresAt <= now) {
    await prisma.codiCharge.update({
      where: { id: existing.id },
      data: { status: "EXPIRED" },
    });
  }

  const amountPesos = Math.round(Number(order.total) * 100) / 100;
  const concept = `Nocturna barra ${order.event.name}`.trim().slice(0, 40);
  const qr = await createCodiQr({
    amount: amountPesos,
    concept,
    expiration: QR_EXPIRATION_SECONDS,
    numRef: toPeyNumRef(order.id),
    generateImage: true,
    bankAccountId: !mock && organizerReady ? organizerAccountId! : undefined,
    metadata: {
      orderId: order.id,
      eventId: order.event.id,
      kind: "ORDER",
    },
  });

  const charge = await prisma.codiCharge.create({
    data: {
      kind: "ORDER",
      status: "PENDING",
      peyQrId: qr.id,
      qrString: qr.qrString,
      qrImageBase64: qr.qrImage || null,
      amountPesos,
      concept,
      numRef: toPeyNumRef(order.id),
      bankAccountId: organizerReady ? organizerAccountId : null,
      expiresAt: new Date(Date.now() + QR_EXPIRATION_SECONDS * 1000),
      mock: !!qr.mock || mock,
      metadata: { orderId: order.id, eventId: order.event.id, kind: "ORDER" },
      orderId: order.id,
      eventId: order.event.id,
      organizerId: order.event.organizerId,
    },
  });

  return serializeCharge(charge, !!qr.mock || mock);
}
