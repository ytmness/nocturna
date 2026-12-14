/**
 * Proveedor de pagos de Nocturna.
 * Por defecto es CoDi (Pey). Stripe se conserva detrás de PAYMENTS_PROVIDER=stripe.
 */

export type PaymentsProvider = "codi" | "stripe";

export function getPaymentsProvider(): PaymentsProvider {
  const raw = (process.env.PAYMENTS_PROVIDER || "codi").trim().toLowerCase();
  if (raw === "stripe") return "stripe";
  return "codi";
}

export function isCodiPaymentsEnabled(): boolean {
  return getPaymentsProvider() === "codi";
}

export function isStripePaymentsActive(): boolean {
  if (getPaymentsProvider() !== "stripe") return false;
  const secret = process.env.STRIPE_SECRET_KEY;
  const pub =
    process.env.STRIPE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  return !!(secret && pub);
}

/** Checkout en línea disponible: CoDi (incluye mock) o Stripe si está activado. */
export function isOnlinePaymentsEnabled(): boolean {
  if (getPaymentsProvider() === "codi") return true;
  return isStripePaymentsActive();
}

export function getDefaultPlatformFeePct(): number {
  const raw = Number(process.env.NOCTURNA_PLATFORM_FEE_PCT);
  if (Number.isFinite(raw) && raw >= 0 && raw < 1) return raw;
  if (Number.isFinite(raw) && raw >= 1 && raw <= 100) return raw / 100;
  return 0.04;
}

/** Tope opcional: se cobra/bloquea solo si la comisión pendiente supera este monto. Default 0 = cualquier pendiente. */
export function getCommissionSettlementThresholdPesos(): number {
  const raw = Number(process.env.NOCTURNA_COMMISSION_SETTLEMENT_THRESHOLD_PESOS);
  if (Number.isFinite(raw) && raw >= 0) return raw;
  return 0;
}

export function providerLabel(provider: PaymentsProvider): string {
  return provider === "codi" ? "pey" : "stripe";
}
