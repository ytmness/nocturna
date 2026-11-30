import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { getTransaction } from "@/lib/payments/pey";
import { fulfillSale } from "@/lib/payments/fulfill-sale";
import { accrueCommissionForSale } from "@/lib/payments/commission-ledger";

export const dynamic = "force-dynamic";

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

    const charge = await prisma.codiCharge.findFirst({
      where: { saleId, kind: "SALE" },
      orderBy: { createdAt: "desc" },
    });

    if (
      charge &&
      charge.status === "PENDING" &&
      charge.peyTransactionId &&
      !charge.mock
    ) {
      try {
        const txn = await getTransaction(charge.peyTransactionId);
        if (txn.status === "PAID") {
          await fulfillSale({
            saleId,
            provider: "pey",
            providerPaymentId: txn.id,
            providerStatus: "succeeded",
          });
          await accrueCommissionForSale(saleId);
          await prisma.codiCharge.update({
            where: { id: charge.id },
            data: { status: "PAID", paidAt: new Date() },
          });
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
      expiresAt: freshCharge?.expiresAt || null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al consultar el pago";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
