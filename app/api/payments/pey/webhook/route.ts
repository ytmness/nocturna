import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { isPeyMock } from "@/lib/payments/pey";
import {
  parsePeyWebhookPayload,
  verifyPeyWebhookSignature,
} from "@/lib/payments/pey-webhook";
import { fulfillSale } from "@/lib/payments/fulfill-sale";
import {
  accrueCommissionForSale,
  recordSettlementPaid,
} from "@/lib/payments/commission-ledger";
import { getTransaction } from "@/lib/payments/pey";
import { markOrderPaid } from "@/lib/bar/mark-paid";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const secret = process.env.PEY_WEBHOOK_SECRET?.trim();

  if (!isPeyMock()) {
    if (!secret) {
      console.error("[pey/webhook] Falta PEY_WEBHOOK_SECRET");
      return NextResponse.json({ error: "Webhook no configurado" }, { status: 503 });
    }
    const verified = verifyPeyWebhookSignature({
      rawBody,
      webhookId: request.headers.get("webhook-id"),
      webhookTimestamp: request.headers.get("webhook-timestamp"),
      webhookSignature: request.headers.get("webhook-signature"),
      secret,
    });
    if (!verified.ok) {
      console.warn("[pey/webhook] firma inválida:", verified.error);
      return NextResponse.json({ error: verified.error }, { status: 400 });
    }
  }

  let payload: unknown = {};
  try {
    payload = rawBody ? JSON.parse(rawBody) : {};
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = parsePeyWebhookPayload(payload);
  const providerEventId =
    request.headers.get("webhook-id") ||
    parsed.transactionId ||
    `${parsed.type}-${Date.now()}`;

  // Idempotencia: si ya se procesó con éxito, no rehacer.
  // Si el insert previo quedó sin processedAt (falló a mitad), reintentamos.
  const existing = await prisma.paymentWebhookEvent.findUnique({
    where: { providerEventId },
  });
  if (existing?.processedAt) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  let eventRow = existing;
  if (!eventRow) {
    try {
      eventRow = await prisma.paymentWebhookEvent.create({
        data: {
          provider: "pey",
          providerEventId,
          type: parsed.type || "pey.unknown",
          payload: payload as object,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("Unique") || msg.includes("unique")) {
        const raced = await prisma.paymentWebhookEvent.findUnique({
          where: { providerEventId },
        });
        if (raced?.processedAt) {
          return NextResponse.json({ received: true, duplicate: true });
        }
        eventRow = raced;
      } else {
        throw err;
      }
    }
  }

  try {
    if (isBankAccountEvent(parsed.type)) {
      await syncBankAccountFromWebhook(parsed);
    } else if (isPaymentEvent(parsed.type, parsed.status)) {
      await settlePaymentFromWebhook(parsed);
    }

    if (eventRow) {
      await prisma.paymentWebhookEvent.update({
        where: { id: eventRow.id },
        data: { processedAt: new Date() },
      });
    }
  } catch (err) {
    console.error("[pey/webhook] handler error:", err);
    // No marcamos processedAt: Pey puede reintentar y aún cumplir la venta.
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al procesar webhook" },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}

function isBankAccountEvent(type: string): boolean {
  const t = type.toLowerCase();
  return t.includes("bank_account") || t.includes("bank-account") || t.includes("bankaccount");
}

function isPaymentEvent(type: string, status?: string): boolean {
  const t = type.toLowerCase();
  if (t.includes("payment_received") || t.includes("paid") || t.includes("payment.updated")) {
    return true;
  }
  return (status || "").toUpperCase() === "PAID";
}

async function syncBankAccountFromWebhook(parsed: ReturnType<typeof parsePeyWebhookPayload>) {
  const bankAccountId = parsed.bankAccountId;
  const status = parsed.bankAccountStatus;
  if (!bankAccountId || !status) return;

  await prisma.organizer.updateMany({
    where: { peyBankAccountId: bankAccountId },
    data: {
      peyCodiStatus: status,
      peyBankAccountError: status === "ERROR" ? "Error en registro CoDi (Pey)" : null,
    },
  });
}

async function settlePaymentFromWebhook(
  parsed: ReturnType<typeof parsePeyWebhookPayload>
) {
  const metadata = parsed.metadata || {};
  const saleIdFromMeta =
    (typeof metadata.saleId === "string" && metadata.saleId) || undefined;
  const settlementIdFromMeta =
    (typeof metadata.settlementId === "string" && metadata.settlementId) ||
    undefined;
  const orderIdFromMeta =
    (typeof metadata.orderId === "string" && metadata.orderId) || undefined;

  let charge = null;
  if (parsed.qrId) {
    charge = await prisma.codiCharge.findFirst({
      where: { peyQrId: parsed.qrId },
      orderBy: { createdAt: "desc" },
    });
  }
  if (!charge && parsed.transactionId) {
    charge = await prisma.codiCharge.findFirst({
      where: { peyTransactionId: parsed.transactionId },
    });
  }
  if (!charge && saleIdFromMeta) {
    charge = await prisma.codiCharge.findFirst({
      where: { saleId: saleIdFromMeta, kind: "SALE" },
      orderBy: { createdAt: "desc" },
    });
  }
  if (!charge && settlementIdFromMeta) {
    charge = await prisma.codiCharge.findFirst({
      where: { settlementId: settlementIdFromMeta, kind: "SETTLEMENT" },
      orderBy: { createdAt: "desc" },
    });
  }
  if (!charge && orderIdFromMeta) {
    charge = await prisma.codiCharge.findFirst({
      where: { orderId: orderIdFromMeta, kind: "ORDER" },
      orderBy: { createdAt: "desc" },
    });
  }

  if (!charge) {
    console.warn("[pey/webhook] cobro no encontrado", {
      qrId: parsed.qrId,
      transactionId: parsed.transactionId,
    });
    return;
  }

  // Un QR de Pey puede pagarse más de una vez antes de caducar.
  // Para ventas: solo la primera cumple; pagos extra se ignoran.
  if (charge.kind === "SALE" && charge.saleId) {
    const sale = await prisma.sale.findUnique({
      where: { id: charge.saleId },
      select: { status: true },
    });
    if (sale?.status === "COMPLETED" || charge.status === "PAID") {
      // Aun así enlazamos el transactionId si llega uno nuevo (auditoría).
      if (parsed.transactionId && !charge.peyTransactionId) {
        await prisma.codiCharge.update({
          where: { id: charge.id },
          data: { peyTransactionId: parsed.transactionId },
        });
      }
      return;
    }
  }

  // Pedidos de barra: idempotente — solo el primer pago cuenta.
  if (charge.kind === "ORDER" && charge.orderId) {
    const barOrder = await prisma.barOrder.findUnique({
      where: { id: charge.orderId },
      select: { status: true },
    });
    if (
      (barOrder && barOrder.status !== "PENDING_PAYMENT") ||
      charge.status === "PAID"
    ) {
      if (parsed.transactionId && !charge.peyTransactionId) {
        await prisma.codiCharge.update({
          where: { id: charge.id },
          data: { peyTransactionId: parsed.transactionId },
        });
      }
      return;
    }
  }

  if (parsed.amount != null) {
    const expected = Number(charge.amountPesos);
    if (Math.abs(expected - Number(parsed.amount)) > 0.05) {
      console.warn("[pey/webhook] monto no coincide, se ignora", {
        expected,
        got: parsed.amount,
        chargeId: charge.id,
      });
      return;
    }
  }

  const txnId = parsed.transactionId || charge.peyTransactionId;
  if (txnId && !charge.mock) {
    try {
      const txn = await getTransaction(txnId);
      if (txn.status !== "PAID") return;
    } catch (err) {
      console.error("[pey/webhook] no se pudo confirmar transacción", err);
      // Seguimos si el tipo del webhook ya indica pago recibido.
      if (!String(parsed.type).toLowerCase().includes("payment_received")) {
        throw err;
      }
    }
  }

  if (charge.status !== "PAID") {
    await prisma.codiCharge.update({
      where: { id: charge.id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        peyTransactionId: txnId,
      },
    });
  }

  if (charge.kind === "SALE" && charge.saleId) {
    await fulfillSale({
      saleId: charge.saleId,
      provider: "pey",
      providerPaymentId: txnId || charge.peyQrId || charge.id,
      providerStatus: "succeeded",
      webhookEventId: txnId || undefined,
    });
    await accrueCommissionForSale(charge.saleId);
  }

  if (charge.kind === "SETTLEMENT" && charge.settlementId) {
    if (charge.status === "PAID") {
      // settlement ya pagado: idempotente
    }
    await recordSettlementPaid({
      settlementId: charge.settlementId,
      peyTransactionId: txnId || undefined,
    });
  }

  if (charge.kind === "ORDER" && charge.orderId) {
    await markOrderPaid({
      orderId: charge.orderId,
      chargeId: charge.id,
      txnId: txnId || undefined,
    });
    // TODO(P2): registrar comisión del cargo por servicio de barra en CommissionLedgerEntry
  }
}
