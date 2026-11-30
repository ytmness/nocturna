"use client";

import { useCallback, useEffect, useState } from "react";

interface CodiCheckoutProps {
  saleId: string;
  amountInPesos: number;
  eventName: string;
  subtotalPesos?: number;
  serviceFeePesos?: number;
}

interface ChargePayload {
  chargeId: string;
  status: string;
  qrString: string | null;
  qrImage: string | null;
  amountPesos: number;
  concept: string;
  expiresAt: string | null;
  mock: boolean;
}

export function CodiCheckout({
  saleId,
  amountInPesos,
  eventName,
  subtotalPesos,
  serviceFeePesos,
}: CodiCheckoutProps) {
  const [charge, setCharge] = useState<ChargePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  const createCharge = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/codi/create-charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ saleId }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "No se pudo crear el cobro CoDi");
      }
      if (json.alreadyPaid) return;
      setCharge(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear el cobro");
    } finally {
      setLoading(false);
    }
  }, [saleId]);

  useEffect(() => {
    void createCharge();
  }, [createCharge]);

  useEffect(() => {
    if (!saleId) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/codi/status?saleId=${saleId}`, {
          cache: "no-store",
          credentials: "include",
        });
        const json = await res.json();
        if (res.ok && json.paid) {
          window.clearInterval(timer);
        }
      } catch {
        // el page.tsx también hace polling de la venta
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [saleId]);

  const simulatePay = async () => {
    setPaying(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/codi/mock-pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ saleId, chargeId: charge?.chargeId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo simular el pago");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al simular el pago");
    } finally {
      setPaying(false);
    }
  };

  const total = charge?.amountPesos ?? amountInPesos;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-white/60 text-sm uppercase tracking-wider mb-1">
          {eventName}
        </p>
        {subtotalPesos != null && serviceFeePesos != null ? (
          <dl className="text-sm text-white/70 space-y-1 mb-3">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>${Number(subtotalPesos).toFixed(2)} MXN</dd>
            </div>
            <div className="flex justify-between">
              <dt>Cargo por servicio</dt>
              <dd>${Number(serviceFeePesos).toFixed(2)} MXN</dd>
            </div>
          </dl>
        ) : null}
        <p className="text-3xl font-bold text-white">
          ${Number(total).toFixed(2)}{" "}
          <span className="text-base font-medium text-white/60">MXN</span>
        </p>
      </div>

      {loading && (
        <p className="text-white/70 text-sm">Generando tu código CoDi…</p>
      )}

      {error && (
        <div className="rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
          {error}
          <button
            type="button"
            onClick={() => void createCharge()}
            className="ml-2 underline"
          >
            Reintentar
          </button>
        </div>
      )}

      {charge?.qrImage && (
        <div className="flex flex-col items-center gap-3">
          <img
            src={charge.qrImage}
            alt="Código CoDi para pagar"
            className="w-56 h-56 bg-white p-2 rounded-lg"
          />
          <p className="text-white/70 text-sm text-center max-w-sm">
            Abre la app de tu banco, elige pagar con CoDi y escanea este código.
            El dinero llega directo a la cuenta del organizador. Nocturna no
            retiene tu pago.
          </p>
        </div>
      )}

      {!charge?.qrImage && charge?.qrString && (
        <p className="text-white/60 text-xs break-all">{charge.qrString}</p>
      )}

      {charge?.mock && (
        <div className="rounded-lg border border-white/15 bg-white/5 p-4">
          <p className="text-white/80 text-sm mb-3">
            Estás en modo demo (todavía no hay credenciales de Pey). Este botón
            simula que aceptaste el cobro en tu app del banco.
          </p>
          <button
            type="button"
            onClick={() => void simulatePay()}
            disabled={paying}
            className="w-full rounded-lg bg-white text-black font-medium py-3 hover:bg-white/90 disabled:opacity-60"
          >
            {paying ? "Simulando…" : "Simular pago"}
          </button>
        </div>
      )}
    </div>
  );
}
