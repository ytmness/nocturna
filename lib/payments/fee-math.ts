/**
 * Cálculo puro del cargo al comprador (sin Prisma / sin env de servidor).
 * Es la única fuente de verdad matemática compartida entre UI y API.
 *
 * CoDi: el cliente paga solo la comisión de plataforma (regla o % default).
 * Stripe: el cliente paga la fórmula que absorbe fees de tarjeta + plataforma.
 */

export type PaymentsProvider = "codi" | "stripe";

export type FeeRuleInput = {
  commissionType: "PERCENTAGE" | "FIXED" | "PERCENTAGE_PLUS_FIXED" | string;
  commissionPercentage?: number | null;
  commissionFixedAmount?: number | null;
} | null;

export interface BuyerFeeBreakdown {
  subtotalPesos: number;
  platformFeePesos: number;
  serviceFeePesos: number;
  totalPesos: number;
  organizerNetPesos: number;
}

const STRIPE_PCT = 0.036;
const STRIPE_FIXED_MXN = 3;
const IVA_RATE = 0.16;
const PLATFORM_BUFFER_MXN = 1;
export const DEFAULT_BUYER_PLATFORM_FEE_PCT = 0.04;

/**
 * Fórmula legacy Stripe: absorbe 3.6%+$3+IVA, buffer $1 y % de plataforma.
 * Se conserva solo para PAYMENTS_PROVIDER=stripe.
 */
export function calculateStripeServiceFeePesos(subtotal: number): {
  commissionBase: number;
  ivaOnCommission: number;
  totalCommission: number;
} {
  const s = Math.max(0, Number(subtotal) || 0);
  const stripeFactor = STRIPE_PCT * (1 + IVA_RATE);
  const denom = 1 - stripeFactor;
  const numerator =
    stripeFactor * s +
    STRIPE_FIXED_MXN * (1 + IVA_RATE) +
    PLATFORM_BUFFER_MXN +
    DEFAULT_BUYER_PLATFORM_FEE_PCT * s;
  const totalCommission = Math.round((numerator / denom) * 100) / 100;

  const totalForStripe = s + totalCommission;
  const stripePreTax = STRIPE_PCT * totalForStripe + STRIPE_FIXED_MXN;
  const ivaOnCommission = Math.round(stripePreTax * IVA_RATE * 100) / 100;
  const commissionBase = Math.round(stripePreTax * 100) / 100;

  return { commissionBase, ivaOnCommission, totalCommission };
}

export function calculatePlatformFeePesosFromRule(
  subtotalPesos: number,
  rule: FeeRuleInput
): number {
  const subtotalCents = Math.round(Math.max(0, Number(subtotalPesos) || 0) * 100);
  if (!rule || subtotalCents <= 0) return 0;

  const type = rule.commissionType;
  let feeCents = 0;

  if (type === "PERCENTAGE" || type === "PERCENTAGE_PLUS_FIXED") {
    const pct = Number(rule.commissionPercentage || 0);
    feeCents += Math.round(subtotalCents * (pct / 100));
  }

  if (type === "FIXED" || type === "PERCENTAGE_PLUS_FIXED") {
    const fixedPesos = Number(rule.commissionFixedAmount || 0);
    feeCents += Math.round(fixedPesos * 100);
  }

  if (feeCents >= subtotalCents) {
    feeCents = Math.max(0, subtotalCents - 1);
  }

  return feeCents / 100;
}

/**
 * Desglose que debe coincidir con lo que cobra el checkout (QR CoDi o Stripe).
 */
export function calculateBuyerFeeBreakdown(
  subtotalPesos: number,
  options: {
    provider: PaymentsProvider;
    rule?: FeeRuleInput;
    defaultPlatformFeePct?: number;
    includeServiceFee?: boolean;
  }
): BuyerFeeBreakdown {
  const includeServiceFee = options.includeServiceFee ?? true;
  const provider = options.provider;
  const defaultPct =
    options.defaultPlatformFeePct ?? DEFAULT_BUYER_PLATFORM_FEE_PCT;
  const subtotal = Math.max(0, Number(subtotalPesos) || 0);
  const subtotalCents = Math.round(subtotal * 100);

  let platformFeePesos = calculatePlatformFeePesosFromRule(
    subtotal,
    options.rule ?? null
  );

  if (provider === "codi" && !options.rule) {
    platformFeePesos =
      Math.round(subtotalCents * defaultPct) / 100;
  }

  const platformFeeCents = Math.round(platformFeePesos * 100);

  let serviceFeePesos = 0;
  if (includeServiceFee) {
    if (provider === "codi") {
      serviceFeePesos = platformFeePesos;
    } else {
      serviceFeePesos = calculateStripeServiceFeePesos(subtotal).totalCommission;
    }
  }

  const organizerNetPesos =
    provider === "codi"
      ? subtotal
      : (subtotalCents - platformFeeCents) / 100;

  const totalPesos =
    Math.round((subtotal + serviceFeePesos) * 100) / 100;

  return {
    subtotalPesos: subtotal,
    platformFeePesos,
    serviceFeePesos,
    totalPesos,
    organizerNetPesos,
  };
}

/** Atajo: solo el cargo de servicio que ve el cliente. */
export function calculateBuyerServiceFeePesos(
  subtotalPesos: number,
  options: {
    provider: PaymentsProvider;
    rule?: FeeRuleInput;
    defaultPlatformFeePct?: number;
  }
): number {
  return calculateBuyerFeeBreakdown(subtotalPesos, options).serviceFeePesos;
}
