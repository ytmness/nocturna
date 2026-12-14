import { prisma } from "@/lib/db/prisma";
import { unpaidCommissionPesos } from "@/lib/payments/event-close";

export async function accrueCommissionForSale(saleId: string): Promise<void> {
  const sale = await prisma.sale.findUnique({
    where: { id: saleId },
    select: {
      id: true,
      status: true,
      platformFeeAmount: true,
      eventId: true,
      event: { select: { organizerId: true } },
    },
  });

  if (!sale || sale.status !== "COMPLETED") return;
  const organizerId = sale.event?.organizerId;
  if (!organizerId) return;

  const amountPesos = Math.round(Number(sale.platformFeeAmount || 0) * 100) / 100;
  if (amountPesos <= 0) return;

  const existing = await prisma.commissionLedgerEntry.findFirst({
    where: { saleId: sale.id, type: "ACCRUAL" },
    select: { id: true },
  });
  if (existing) return;

  await prisma.$transaction(async (tx) => {
    const again = await tx.commissionLedgerEntry.findFirst({
      where: { saleId: sale.id, type: "ACCRUAL" },
      select: { id: true },
    });
    if (again) return;

    await tx.commissionLedgerEntry.create({
      data: {
        eventId: sale.eventId,
        organizerId,
        saleId: sale.id,
        type: "ACCRUAL",
        amountPesos,
        note: "Cargo de servicio del cliente (comisión de plataforma)",
      },
    });

    const event = await tx.event.findUnique({
      where: { id: sale.eventId },
      select: { commissionAccruedPesos: true, settlementStatus: true },
    });
    const nextAccrued =
      Math.round((Number(event?.commissionAccruedPesos || 0) + amountPesos) * 100) /
      100;

    await tx.event.update({
      where: { id: sale.eventId },
      data: {
        commissionAccruedPesos: nextAccrued,
        settlementStatus:
          event?.settlementStatus === "PAID" ||
          event?.settlementStatus === "AWAITING_PAYMENT"
            ? event.settlementStatus
            : "OPEN",
      },
    });
  });
}

export async function recordSettlementPaid(params: {
  settlementId: string;
  peyTransactionId?: string;
}): Promise<void> {
  const settlement = await prisma.commissionSettlement.findUnique({
    where: { id: params.settlementId },
    include: { event: true },
  });
  if (!settlement) {
    throw new Error(`Liquidación no encontrada: ${params.settlementId}`);
  }
  if (settlement.status === "PAID") return;

  const amountPesos = Math.round(Number(settlement.amountPesos) * 100) / 100;

  await prisma.$transaction(async (tx) => {
    const current = await tx.commissionSettlement.findUnique({
      where: { id: settlement.id },
    });
    if (!current || current.status === "PAID") return;

    await tx.commissionSettlement.update({
      where: { id: settlement.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        peyTransactionId: params.peyTransactionId || current.peyTransactionId,
      },
    });

    await tx.commissionLedgerEntry.create({
      data: {
        eventId: settlement.eventId,
        organizerId: settlement.organizerId,
        settlementId: settlement.id,
        type: "SETTLEMENT",
        amountPesos,
        note: "Pago de comisión a Nocturna con CoDi",
      },
    });

    const event = await tx.event.findUnique({
      where: { id: settlement.eventId },
      select: {
        commissionAccruedPesos: true,
        commissionSettledPesos: true,
      },
    });
    const nextSettled =
      Math.round(
        (Number(event?.commissionSettledPesos || 0) + amountPesos) * 100
      ) / 100;
    const unpaid = unpaidCommissionPesos({
      commissionAccruedPesos: event?.commissionAccruedPesos,
      commissionSettledPesos: nextSettled,
    });

    await tx.event.update({
      where: { id: settlement.eventId },
      data: {
        commissionSettledPesos: nextSettled,
        commissionSettledAt: new Date(),
        settlementStatus: unpaid <= 0.009 ? "PAID" : "AWAITING_PAYMENT",
      },
    });

    await tx.codiCharge.updateMany({
      where: { settlementId: settlement.id, status: "PENDING" },
      data: {
        status: "PAID",
        paidAt: new Date(),
        peyTransactionId: params.peyTransactionId,
      },
    });
  });
}
