import { prisma } from "@/lib/db/prisma";
import type { CommissionRule, CommissionType } from "@prisma/client";
import {
  getDefaultPlatformFeePct,
  getPaymentsProvider,
  type PaymentsProvider,
} from "@/lib/payments/codi-config";
import {
  calculateBuyerFeeBreakdown,
  calculatePlatformFeePesosFromRule,
  calculateStripeServiceFeePesos,
  type FeeRuleInput,
} from "@/lib/payments/fee-math";

export interface CommissionSplit {
  subtotalCents: number;
  platformFeeCents: number;
  organizerNetCents: number;
  serviceFeeCents: number;
  totalCents: number;
  subtotalPesos: number;
  platformFeePesos: number;
  organizerNetPesos: number;
  serviceFeePesos: number;
  totalPesos: number;
}

export interface ResolvedCommission {
  rule: CommissionRule | null;
  scope: "event" | "organizer" | "global" | "none";
}

/**
 * Resuelve la regla de comisión aplicable: evento → organizador → global.
 */
export async function resolveCommission(
  eventId: string
): Promise<ResolvedCommission> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      commissionRule: true,
      organizer: {
        include: {
          commissionRules: {
            where: { scope: "ORGANIZER", isActive: true },
            take: 1,
          },
        },
      },
    },
  });

  if (!event) {
    return { rule: null, scope: "none" };
  }

  if (event.commissionRule?.isActive) {
    return { rule: event.commissionRule, scope: "event" };
  }

  const organizerRule = event.organizer?.commissionRules?.[0];
  if (organizerRule) {
    return { rule: organizerRule, scope: "organizer" };
  }

  const globalRule = await prisma.commissionRule.findFirst({
    where: { scope: "GLOBAL", isActive: true },
    orderBy: { createdAt: "desc" },
  });

  if (globalRule) {
    return { rule: globalRule, scope: "global" };
  }

  return { rule: null, scope: "none" };
}

/** Serializa la regla para la UI (sin IDs internos sensibles de más). */
export function toFeeRuleInput(rule: CommissionRule | null): FeeRuleInput {
  if (!rule || !rule.isActive) return null;
  return {
    commissionType: rule.commissionType as CommissionType,
    commissionPercentage:
      rule.commissionPercentage != null
        ? Number(rule.commissionPercentage)
        : null,
    commissionFixedAmount:
      rule.commissionFixedAmount != null
        ? Number(rule.commissionFixedAmount)
        : null,
  };
}

/**
 * Payload público para que la UI calcule el mismo total que el servidor.
 */
export async function getEventBuyerFeeConfig(eventId: string): Promise<{
  provider: PaymentsProvider;
  defaultPlatformFeePct: number;
  rule: FeeRuleInput;
  scope: ResolvedCommission["scope"];
}> {
  const { rule, scope } = await resolveCommission(eventId);
  return {
    provider: getPaymentsProvider(),
    defaultPlatformFeePct: getDefaultPlatformFeePct(),
    rule: toFeeRuleInput(rule),
    scope,
  };
}

/**
 * Calcula la comisión de plataforma en centavos a partir de una regla.
 */
export function calculatePlatformFeeCents(
  subtotalCents: number,
  rule: CommissionRule | null
): number {
  const pesos = calculatePlatformFeePesosFromRule(
    subtotalCents / 100,
    toFeeRuleInput(rule)
  );
  return Math.round(pesos * 100);
}

/**
 * Calcula el cargo de servicio de pasarela Stripe (centavos).
 */
export function calculateServiceFeeCents(subtotalCents: number): number {
  const subtotalPesos = subtotalCents / 100;
  const { totalCommission } = calculateStripeServiceFeePesos(subtotalPesos);
  return Math.round(totalCommission * 100);
}

/**
 * Calcula el desglose completo de una venta.
 */
export function calculateSplit(
  subtotalPesos: number,
  rule: CommissionRule | null,
  options?: { includeServiceFee?: boolean; provider?: PaymentsProvider }
): CommissionSplit {
  const includeServiceFee = options?.includeServiceFee ?? true;
  const provider = options?.provider ?? getPaymentsProvider();
  const breakdown = calculateBuyerFeeBreakdown(subtotalPesos, {
    provider,
    rule: toFeeRuleInput(rule),
    defaultPlatformFeePct: getDefaultPlatformFeePct(),
    includeServiceFee,
  });

  const subtotalCents = Math.round(breakdown.subtotalPesos * 100);
  const platformFeeCents = Math.round(breakdown.platformFeePesos * 100);
  const organizerNetCents = Math.round(breakdown.organizerNetPesos * 100);
  const serviceFeeCents = Math.round(breakdown.serviceFeePesos * 100);
  const totalCents = Math.round(breakdown.totalPesos * 100);

  return {
    subtotalCents,
    platformFeeCents,
    organizerNetCents,
    serviceFeeCents,
    totalCents,
    subtotalPesos: breakdown.subtotalPesos,
    platformFeePesos: breakdown.platformFeePesos,
    organizerNetPesos: breakdown.organizerNetPesos,
    serviceFeePesos: breakdown.serviceFeePesos,
    totalPesos: breakdown.totalPesos,
  };
}

/**
 * Calcula montos de venta para checkout (servidor).
 */
export async function calculateSaleAmounts(
  eventId: string,
  subtotalPesos: number
): Promise<CommissionSplit & { hasOrganizer: boolean }> {
  const { rule } = await resolveCommission(eventId);
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { organizerId: true },
  });

  const includeServiceFee = true;
  const split = calculateSplit(subtotalPesos, rule, {
    includeServiceFee,
    provider: getPaymentsProvider(),
  });

  return {
    ...split,
    hasOrganizer: !!event?.organizerId,
  };
}
