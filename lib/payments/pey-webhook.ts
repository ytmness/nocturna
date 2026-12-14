import { createHmac, timingSafeEqual } from "crypto";

/**
 * Verifica firmas Standard Webhooks (la que usa Pey).
 * Headers: webhook-id, webhook-timestamp, webhook-signature
 * Secreto: normalmente `whsec_` + base64, tal como lo da el portal de Pey.
 *
 * https://github.com/standard-webhooks/standard-webhooks
 */
export function verifyPeyWebhookSignature(params: {
  rawBody: string;
  webhookId: string | null;
  webhookTimestamp: string | null;
  webhookSignature: string | null;
  secret: string;
  toleranceSeconds?: number;
}): { ok: true } | { ok: false; error: string } {
  const { rawBody, webhookId, webhookTimestamp, webhookSignature, secret } =
    params;
  const tolerance = params.toleranceSeconds ?? 60 * 5;

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return { ok: false, error: "Faltan headers de firma del webhook" };
  }

  const ts = Number(webhookTimestamp);
  if (!Number.isFinite(ts)) {
    return { ok: false, error: "Timestamp de webhook inválido" };
  }
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > tolerance) {
    return { ok: false, error: "Timestamp de webhook fuera de tolerancia" };
  }

  const key = decodeWebhookSecret(secret);
  const signed = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expected = createHmac("sha256", key).update(signed).digest("base64");

  const candidates = webhookSignature
    .split(" ")
    .map((part) => {
      const trimmed = part.trim();
      const comma = trimmed.indexOf(",");
      if (trimmed.startsWith("v1,") || comma >= 0) {
        return trimmed.slice(comma + 1);
      }
      return trimmed;
    })
    .filter(Boolean);

  const expectedBuf = Buffer.from(expected);
  const match = candidates.some((sig) => {
    const got = Buffer.from(sig);
    return got.length === expectedBuf.length && timingSafeEqual(got, expectedBuf);
  });

  if (!match) {
    return { ok: false, error: "Firma de webhook inválida" };
  }
  return { ok: true };
}

function decodeWebhookSecret(secret: string): Buffer {
  const trimmed = secret.trim();
  if (trimmed.startsWith("whsec_")) {
    return Buffer.from(trimmed.slice("whsec_".length), "base64");
  }
  try {
    const asB64 = Buffer.from(trimmed, "base64");
    if (asB64.length > 0) return asB64;
  } catch {
    // fall through
  }
  return Buffer.from(trimmed, "utf8");
}

export type PeyWebhookType =
  | "codi.qr.payment_received"
  | "codi.pn.payment_received"
  | "codi.push.payment_received"
  | "bank_account.updated"
  | "payment_link.updated"
  | string;

export interface ParsedPeyWebhook {
  type: PeyWebhookType;
  transactionId?: string;
  qrId?: string;
  amount?: number;
  status?: string;
  bankAccountId?: string;
  bankAccountStatus?: string;
  metadata?: Record<string, unknown>;
  raw: unknown;
}

/**
 * Pey no publica en el OpenAPI el shape exacto del webhook.
 * Aquí aceptamos varias formas razonables y las normalizamos.
 */
export function parsePeyWebhookPayload(body: unknown): ParsedPeyWebhook {
  const root = (body ?? {}) as Record<string, unknown>;
  const data = (
    typeof root.data === "object" && root.data
      ? root.data
      : typeof root.payload === "object" && root.payload
        ? root.payload
        : root
  ) as Record<string, unknown>;

  const type = String(
    root.type || root.eventType || root.event || data.type || "unknown"
  );

  const metadata = (
    typeof data.metadata === "object" && data.metadata
      ? data.metadata
      : typeof root.metadata === "object" && root.metadata
        ? root.metadata
        : undefined
  ) as Record<string, unknown> | undefined;

  return {
    type,
    transactionId: firstString(
      data.transactionId,
      data.transaction_id,
      data.id,
      root.transactionId
    ),
    qrId: firstString(
      data.qrId,
      data.qr_id,
      data.codiQrId,
      data.payableId,
      data.id,
      metadata?.peyQrId,
      metadata?.qrId
    ),
    amount: firstNumber(data.amount, root.amount),
    status: firstString(data.status, root.status),
    bankAccountId: firstString(
      data.bankAccountId,
      data.bank_account_id,
      data.id
    ),
    bankAccountStatus: firstString(
      data.codiStatus,
      data.codi_status,
      data.status
    ),
    metadata,
    raw: body,
  };
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() && !Number.isNaN(Number(value))) {
      return Number(value);
    }
  }
  return undefined;
}
