"use client";

import { useEffect, useMemo, useState } from "react";
import {
  calculateBuyerFeeBreakdown,
  DEFAULT_BUYER_PLATFORM_FEE_PCT,
  type FeeRuleInput,
  type PaymentsProvider,
} from "@/lib/payments/fee-math";

export interface BuyerFeeConfig {
  provider: PaymentsProvider;
  defaultPlatformFeePct: number;
  rule?: FeeRuleInput;
}

const DEFAULT_CONFIG: BuyerFeeConfig = {
  provider: "codi",
  defaultPlatformFeePct: DEFAULT_BUYER_PLATFORM_FEE_PCT,
  rule: null,
};

/**
 * Carga el proveedor y % default desde /api/payments/public-config.
 * Opcionalmente acepta una regla de comisión ya resuelta (p. ej. del evento).
 */
export function useBuyerFee(rule?: FeeRuleInput) {
  const [config, setConfig] = useState<BuyerFeeConfig>(DEFAULT_CONFIG);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/payments/public-config", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        const provider: PaymentsProvider =
          json?.provider === "stripe" ? "stripe" : "codi";
        const pct = Number(json?.defaultFeePct);
        setConfig({
          provider,
          defaultPlatformFeePct:
            Number.isFinite(pct) && pct >= 0
              ? pct
              : DEFAULT_BUYER_PLATFORM_FEE_PCT,
          rule: rule ?? null,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setConfig({ ...DEFAULT_CONFIG, rule: rule ?? null });
        }
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [rule]);

  const effective: BuyerFeeConfig = useMemo(
    () => ({
      ...config,
      rule: rule !== undefined ? rule : config.rule,
    }),
    [config, rule]
  );

  const breakdownFor = (subtotalPesos: number) =>
    calculateBuyerFeeBreakdown(subtotalPesos, {
      provider: effective.provider,
      rule: effective.rule ?? null,
      defaultPlatformFeePct: effective.defaultPlatformFeePct,
    });

  return { config: effective, ready, breakdownFor };
}
