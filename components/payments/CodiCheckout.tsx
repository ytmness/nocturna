"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DigitalTicketsNote } from "@/components/tickets/DigitalTicketsNote";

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

type UiPhase = "loading" | "waiting" | "expired" | "paid" | "error";

function formatCountdown(msLeft: number): string {
  const totalSec = Math.max(0, Math.ceil(msLeft / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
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
  const [paid, setPaid] = useState(false);
  const [expired, setExpired] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const createCharge = useCallback(async () => {
    setLoading(true);
    setError(null);
    setExpired(false);
    setPaid(false);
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
      if (json.alreadyPaid) {
        setPaid(true);
        return;
      }
      setCharge(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear el cobro");
    } finally {
      setLoading(false);
    }
  }, [saleId]);

  // Avisa a la mascota del chat de ayuda para que festeje la compra.
  useEffect(() => {
    if (paid) window.dispatchEvent(new CustomEvent("nocturna:purchase-success"));
  }, [paid]);

  useEffect(() => {
    void createCharge();
  }, [createCharge]);

  useEffect(() => {
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  const msLeft = useMemo(() => {
    if (!charge?.expiresAt) return null;
    return new Date(charge.expiresAt).getTime() - nowMs;
  }, [charge?.expiresAt, nowMs]);

  useEffect(() => {
    if (paid || !charge?.expiresAt) return;
    if (msLeft != null && msLeft <= 0) {
      setExpired(true);
    }
  }, [msLeft, charge?.expiresAt, paid]);

  useEffect(() => {
    if (!saleId || paid) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/codi/status?saleId=${saleId}`, {
          cache: "no-store",
          credentials: "include",
        });
        const json = await res.json();
        if (!res.ok) return;
        if (json.paid) {
          setPaid(true);
          setExpired(false);
          window.clearInterval(timer);
          return;
        }
        if (json.expired || json.chargeStatus === "EXPIRED") {
          setExpired(true);
        }
      } catch {
        // el page.tsx también hace polling de la venta
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [saleId, paid]);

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
      setPaid(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al simular el pago");
    } finally {
      setPaying(false);
    }
  };

  const total = charge?.amountPesos ?? amountInPesos;

  const phase: UiPhase = paid
    ? "paid"
    : loading
      ? "loading"
      : error
        ? "error"
        : expired
          ? "expired"
          : charge
            ? "waiting"
            : "error";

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

      {phase === "loading" && (
        <p className="text-white/70 text-sm">Generando tu código CoDi…</p>
      )}

      {phase === "paid" && (
        <div className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-100">
          <p className="font-medium text-base mb-1">¡Pago recibido!</p>
          <p className="text-emerald-100/80">
            Estamos preparando tus boletos. En un momento te llevamos a la
            confirmación.
          </p>
          <DigitalTicketsNote className="mt-3" />
        </div>
      )}

      {phase === "error" && error && (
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

      {phase === "expired" && (
        <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100 space-y-3">
          <div>
            <p className="font-medium text-base mb-1">El código CoDi caducó</p>
            <p className="text-amber-100/80">
              Por seguridad el QR solo es válido unos minutos. Genera uno nuevo
              para completar tu pago.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void createCharge()}
            className="w-full rounded-lg bg-white text-black font-medium py-3 hover:bg-white/90"
          >
            Generar nuevo código CoDi
          </button>
        </div>
      )}

      {phase === "waiting" && charge && (
        <>
          <div className="rounded-lg border border-white/15 bg-white/5 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-white font-medium text-sm">
                Esperando tu pago
              </p>
              <p className="text-white/60 text-xs mt-0.5">
                Abre la app de tu banco y paga con CoDi. Esta pantalla se
                actualiza sola.
              </p>
            </div>
            {msLeft != null && (
              <div className="text-right shrink-0">
                <p className="text-white/50 text-[10px] uppercase tracking-wider">
                  Caduca en
                </p>
                <p
                  className={`font-mono text-lg font-semibold tabular-nums ${
                    msLeft < 60_000 ? "text-amber-300" : "text-white"
                  }`}
                >
                  {formatCountdown(msLeft)}
                </p>
              </div>
            )}
          </div>

          {charge.qrImage && (
            <div className="flex flex-col items-center gap-3">
              <img
                src={charge.qrImage}
                alt="Código CoDi para pagar"
                className="w-56 h-56 bg-white p-2 rounded-lg"
              />
              <p className="text-white/70 text-sm text-center max-w-sm">
                Elige pagar con CoDi en tu app bancaria y escanea este código. El
                dinero llega directo a la cuenta del organizador; Nocturna no
                retiene tu pago.
              </p>
            </div>
          )}

          {!charge.qrImage && charge.qrString && (
            <p className="text-white/60 text-xs break-all">{charge.qrString}</p>
          )}

          {charge.mock && (
            <div className="rounded-lg border border-white/15 bg-white/5 p-4">
              <p className="text-white/80 text-sm mb-3">
                Estás en modo demo (todavía no hay credenciales de Pey). Este
                botón simula que aceptaste el cobro en tu app del banco.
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
        </>
      )}
    </div>
  );
}
