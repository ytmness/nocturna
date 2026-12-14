import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession } from "@/lib/auth/session";
import { isPeyMock } from "@/lib/payments/pey";
import { fulfillSale } from "@/lib/payments/fulfill-sale";
import {
  accrueCommissionForSale,
  recordSettlementPaid,
} from "@/lib/payments/commission-ledger";

export const dynamic = "force-dynamic";

/**
 * Solo funciona en modo mock. Simula que el pagador aceptó el cobro CoDi en su app.
 */
export async function POST(request: NextRequest) {
  try {
    if (!isPeyMock()) {
      return NextResponse.json(
        { error: "El pago simulado solo está disponible en modo mock." },
        { status: 403 }
      );
    }

    const user = await getSession();
    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const saleId = typeof body.saleId === "string" ? body.saleId : "";
    const settlementId =
      typeof body.settlementId === "string" ? body.settlementId : "";
    const chargeId = typeof body.chargeId === "string" ? body.chargeId : "";

    const charge = await prisma.codiCharge.findFirst({
      where: chargeId
        ? { id: chargeId }
        : saleId
          ? { saleId, kind: "SALE" }
          : settlementId
            ? { settlementId, kind: "SETTLEMENT" }
            : { id: "__none__" },
      orderBy: { createdAt: "desc" },
    });

    if (!charge) {
      return NextResponse.json({ error: "Cobro no encontrado" }, { status: 404 });
    }

    if (charge.status === "PAID") {
      return NextResponse.json({ success: true, alreadyPaid: true });
    }

    const txnId = `mock-txn-${charge.id}`;
    await prisma.codiCharge.update({
      where: { id: charge.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        peyTransactionId: txnId,
        mock: true,
      },
    });

    if (charge.kind === "SALE" && charge.saleId) {
      await fulfillSale({
        saleId: charge.saleId,
        provider: "pey",
        providerPaymentId: txnId,
        providerStatus: "succeeded",
      });
      await accrueCommissionForSale(charge.saleId);
    }

    if (charge.kind === "SETTLEMENT" && charge.settlementId) {
      await recordSettlementPaid({
        settlementId: charge.settlementId,
        peyTransactionId: txnId,
      });
    }

    return NextResponse.json({ success: true, paid: true, transactionId: txnId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al simular el pago";
    console.error("[codi/mock-pay]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
