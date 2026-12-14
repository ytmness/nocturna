/**
 * Cliente de la API de Pey (CoDi).
 * Documentación: https://docs.pey.mx/  OpenAPI: https://docs.pey.mx/openapi.json
 *
 * En modo mock (sin PEY_API_KEY o PEY_MODE=mock) no se llama a Pey.
 * El mock es solo para demo local; el hackatón exige un cobro real en producción.
 */

export const PEY_API_BASE_URL =
  process.env.PEY_API_BASE_URL || "https://api.pey.mx";

export type PeyMode = "mock" | "live";

export type PeyCodiStatus = "PENDING" | "PROCESSING" | "ACTIVE" | "ERROR";

export type PeyEntity = "BUSINESS" | "PERSON";

export interface PeyQrRequest {
  amount: number;
  concept?: string;
  expiration?: number;
  numRef?: string;
  generateImage?: boolean;
  bankAccountId?: string;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface PeyQrResponse {
  id: string;
  qrString: string;
  qrImage?: string | null;
  mock?: boolean;
}

export interface PeyPushRequest {
  amount: number;
  phoneNumber: string;
  concept?: string;
  expiration?: number;
  numRef?: string;
  bankAccountId?: string;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface PeyPushResponse {
  transactionId: string;
  codiId: string;
  mock?: boolean;
}

export interface PeyBankAccount {
  id: string;
  alias?: string;
  name?: string;
  clabe?: string;
  entity?: PeyEntity;
  taxId?: string;
  codiStatus: PeyCodiStatus;
  errorMessage?: string;
  dateCreated?: number;
  mock?: boolean;
}

export interface PeyTransaction {
  id: string;
  status: "PENDING" | "PAID";
  amount?: number;
  payableType?: string;
  payableId?: string;
  description?: string;
  datePaid?: number;
  metadata?: Record<string, unknown>;
  mock?: boolean;
}

export class PeyApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown
  ) {
    super(message);
    this.name = "PeyApiError";
  }
}

export function getPeyMode(): PeyMode {
  const explicit = (process.env.PEY_MODE || "").trim().toLowerCase();
  if (explicit === "mock") return "mock";
  if (explicit === "live") return "live";
  return process.env.PEY_API_KEY?.trim() ? "live" : "mock";
}

export function isPeyLive(): boolean {
  return getPeyMode() === "live" && !!process.env.PEY_API_KEY?.trim();
}

export function isPeyMock(): boolean {
  return !isPeyLive();
}

export function getPeyApiKey(): string | undefined {
  const key = process.env.PEY_API_KEY?.trim();
  return key || undefined;
}

function truncateConcept(concept: string | undefined): string | undefined {
  if (!concept) return undefined;
  const trimmed = concept.trim();
  if (trimmed.length <= 40) return trimmed;
  return trimmed.slice(0, 40);
}

export function toPeyNumRef(source: string): string {
  const digits = source.replace(/\D/g, "");
  if (digits.length >= 1) return digits.slice(-7);
  let hash = 0;
  for (let i = 0; i < source.length; i++) {
    hash = (hash * 31 + source.charCodeAt(i)) >>> 0;
  }
  const n = (hash % 10_000_000).toString();
  return n === "0" ? "1" : n;
}

async function peyFetch<T>(
  path: string,
  init: RequestInit & { method?: string } = {}
): Promise<T> {
  const apiKey = getPeyApiKey();
  if (!apiKey) {
    throw new PeyApiError(
      "Falta PEY_API_KEY. Configúrala para salir del modo mock.",
      503
    );
  }

  const res = await fetch(`${PEY_API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init.headers || {}),
    },
  });

  const text = await res.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (!res.ok) {
    const msg =
      (body as { error?: { message?: string } } | null)?.error?.message ||
      (body as { message?: string } | null)?.message ||
      `Pey ${res.status} en ${path}`;
    throw new PeyApiError(msg, res.status, body);
  }

  return body as T;
}

export async function createCodiQr(
  input: PeyQrRequest
): Promise<PeyQrResponse> {
  if (isPeyMock()) {
    const id = `mock-qr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const qrString = `MOCK-CODI:${id}:${input.amount}`;
    return {
      id,
      qrString,
      qrImage: renderMockQrPng(qrString),
      mock: true,
    };
  }

  const payload: Record<string, unknown> = {
    amount: Number(input.amount),
    generateImage: input.generateImage ?? true,
  };
  const concept = truncateConcept(input.concept);
  if (concept) payload.concept = concept;
  if (input.expiration != null) payload.expiration = input.expiration;
  if (input.numRef) payload.numRef = toPeyNumRef(input.numRef);
  if (input.bankAccountId) payload.bankAccountId = input.bankAccountId;
  if (input.metadata) payload.metadata = input.metadata;

  return peyFetch<PeyQrResponse>("/codi/qr", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createCodiPush(
  input: PeyPushRequest
): Promise<PeyPushResponse> {
  if (isPeyMock()) {
    return {
      transactionId: `mock-txn-${Date.now()}`,
      codiId: String(Date.now()).padStart(20, "0").slice(0, 20),
      mock: true,
    };
  }

  const payload: Record<string, unknown> = {
    amount: Number(input.amount),
    phoneNumber: input.phoneNumber.replace(/\D/g, "").slice(-10),
  };
  const concept = truncateConcept(input.concept);
  if (concept) payload.concept = concept;
  if (input.expiration != null) payload.expiration = input.expiration;
  if (input.numRef) payload.numRef = toPeyNumRef(input.numRef);
  if (input.bankAccountId) payload.bankAccountId = input.bankAccountId;
  if (input.metadata) payload.metadata = input.metadata;

  return peyFetch<PeyPushResponse>("/codi/pn", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerBankAccount(input: {
  alias: string;
  name: string;
  clabe: string;
  entity: PeyEntity;
  taxId?: string;
}): Promise<Pick<PeyBankAccount, "id" | "codiStatus"> & { mock?: boolean }> {
  const clabe = input.clabe.replace(/\D/g, "");
  if (isPeyMock()) {
    return {
      id: `mock-ba-${clabe.slice(-6) || "000000"}-${Date.now().toString(36)}`,
      codiStatus: "ACTIVE",
      mock: true,
    };
  }

  const payload: Record<string, unknown> = {
    alias: input.alias,
    name: input.name,
    clabe,
    entity: input.entity,
  };
  if (input.taxId) payload.taxId = input.taxId;

  return peyFetch("/bank-account", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getBankAccount(id: string): Promise<PeyBankAccount> {
  if (isPeyMock() || id.startsWith("mock-ba-")) {
    return {
      id,
      codiStatus: "ACTIVE",
      mock: true,
    };
  }
  return peyFetch<PeyBankAccount>(`/bank-account/${encodeURIComponent(id)}`);
}

export async function getTransaction(id: string): Promise<PeyTransaction> {
  if (isPeyMock() || id.startsWith("mock-txn-") || id.startsWith("mock-qr-")) {
    return {
      id,
      status: "PENDING",
      mock: true,
    };
  }
  return peyFetch<PeyTransaction>(`/transaction/${encodeURIComponent(id)}`);
}

export interface PeyQrTransactionsPage {
  items: PeyTransaction[];
  nextToken?: string | null;
  mock?: boolean;
}

/**
 * Lista transacciones de un QR CoDi (GET /transaction/codi/qr/{id}).
 * Un QR puede pagarse más de una vez antes de caducar; tomamos la más reciente PAID.
 */
export async function getCodiQrTransactions(
  qrId: string,
  nextToken?: string | null
): Promise<PeyQrTransactionsPage> {
  if (isPeyMock() || qrId.startsWith("mock-qr-")) {
    return { items: [], nextToken: null, mock: true };
  }
  const qs =
    nextToken != null && nextToken !== ""
      ? `?nextToken=${encodeURIComponent(nextToken)}`
      : "";
  return peyFetch<PeyQrTransactionsPage>(
    `/transaction/codi/qr/${encodeURIComponent(qrId)}${qs}`
  );
}

/**
 * PNG 1x1 casi vacío + el payload en un comentario no es un QR real.
 * En mock devolvemos un PNG mínimo válido para que <img> no se rompa;
 * la UI también muestra el texto y el botón "Simular pago".
 */
function renderMockQrPng(_payload: string): string {
  // 16x16 dark PNG with a light square, valid image/png base64.
  return "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAMUlEQVQ4T2NkYGD4z0ABYBw1gGE0DBhGQ4FhNBQYqGHgP8b///+TZsCoAYw0DwzUwAAAh9MEHQcR9vYAAAAASUVORK5CYII=";
}
