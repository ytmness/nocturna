import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import {
  getCodiQrTransactions,
  getTransaction,
} from "@/lib/payments/pey";
import { fulfillSale } from "@/lib/payments/fulfill-sale";
import { accrueCommissionForSale } from "@/lib/payments/commission-ledger";

export const dynamic = "force-dynamic";

async function fulfillPaidCharge(opts: {
  saleId: string;
  chargeId: string;
  txnId: string;
  amount?: number;
  expectedAmount: number;
}) {
  if (
    opts.amount != null &&
    Math.abs(Number(opts.amount) - opts.expectedAmount) > 0.05
  ) {
    return false;
  }

  await fulfillSale({
    saleId: opts.saleId,
    provider: "pey",
    providerPaymentId: opts.txnId,
    providerStatus: "succeeded",
  });
  await accrueCommissionForSale(opts.saleId);
  await prisma.codiCharge.update({
    where: { id: opts.chargeId },
    data: {
      status: "PAID",
      paidAt: new Date(),
      peyTransactionId: opts.txnId,
    },
  });
  return true;
}

export async function GET(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const saleId = request.nextUrl.searchParams.get("saleId") || "";
    if (!saleId) {
      return NextResponse.json({ error: "Falta saleId" }, { status: 400 });
    }

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      select: {
        id: true,
        status: true,
        userId: true,
        buyerEmail: true,
        total: true,
      },
    });
    if (!sale) {
      return NextResponse.json({ error: "Venta no encontrada" }, { status: 404 });
    }

    const isOwner =
      user.role === "ADMIN" ||
      sale.userId === user.id ||
      (user.email &&
        sale.buyerEmail.toLowerCase() === user.email.toLowerCase());
    if (!isOwner) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    let charge = await prisma.codiCharge.findFirst({
      where: { saleId, kind: "SALE" },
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

    if (charge && charge.status === "PENDING" && !charge.mock) {
      const expectedAmount = Number(charge.amountPesos);
      try {
        if (charge.peyTransactionId) {
          const txn = await getTransaction(charge.peyTransactionId);
          if (txn.status === "PAID") {
            await fulfillPaidCharge({
              saleId,
              chargeId: charge.id,
              txnId: txn.id,
              amount: txn.amount,
              expectedAmount,
            });
          }
        } else if (charge.peyQrId) {
          // Los cobros QR solo tienen peyQrId hasta que llega el webhook.
          const page = await getCodiQrTransactions(charge.peyQrId);
          const paid = (page.items || []).find(
            (t) =>
              t.status === "PAID" &&
              (t.amount == null ||
                Math.abs(Number(t.amount) - expectedAmount) <= 0.05)
          );
          if (paid) {
            await fulfillPaidCharge({
              saleId,
              chargeId: charge.id,
              txnId: paid.id,
              amount: paid.amount,
              expectedAmount,
            });
          }
        }
      } catch (err) {
        console.error("[codi/status] poll pey", err);
      }
    }

    const freshSale = await prisma.sale.findUnique({
      where: { id: saleId },
      select: { status: true },
    });
    const freshCharge = await prisma.codiCharge.findFirst({
      where: { saleId, kind: "SALE" },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      saleStatus: freshSale?.status,
      chargeStatus: freshCharge?.status || null,
      paid: freshSale?.status === "COMPLETED",
      expired: freshCharge?.status === "EXPIRED",
      expiresAt: freshCharge?.expiresAt || null,
      chargeId: freshCharge?.id || null,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al consultar el pago";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
