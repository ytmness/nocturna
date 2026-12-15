import { prisma } from "@/lib/db/prisma";

/**
 * Marca el pedido como PAID exactamente una vez (idempotente).
 * Un QR de Pey puede pagarse más de una vez; solo cuenta el primero.
 */
export async function markOrderPaid(opts: {
  orderId: string;
  chargeId: string;
  txnId?: string | null;
}): Promise<{ alreadyPaid: boolean }> {
  const now = new Date();

  await prisma.codiCharge.updateMany({
    where: {
      id: opts.chargeId,
      status: { not: "PAID" },
    },
    data: {
      status: "PAID",
      paidAt: now,
      peyTransactionId: opts.txnId || undefined,
    },
  });

  const updated = await prisma.barOrder.updateMany({
    where: {
      id: opts.orderId,
      status: "PENDING_PAYMENT",
    },
    data: {
      status: "PAID",
      paidAt: now,
    },
  });

  return { alreadyPaid: updated.count === 0 };
}
