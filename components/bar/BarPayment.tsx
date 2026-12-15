"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BARRA_COPY } from "@/lib/copy/barra";

interface BarPaymentProps {
  orderId: string;
  eventName: string;
  onPaid: () => void;
}

interface ChargePayload {
  chargeId: string;
  status: string;
  qrString: string | null;
  qrImage: string | null;
  amountPesos: number;
  expiresAt: string | null;
  mock: boolean;
}

interface OrderPoll {
  subtotal: number;
  serviceFee: number;
  total: number;
  paid: boolean;
  expired: boolean;
  charge: ChargePayload | null;
}

type UiPhase = "loading" | "waiting" | "expired" | "paid" | "error";

function formatCountdown(msLeft: number): string {
  const totalSec = Math.max(0, Math.ceil(msLeft / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function BarPayment({ orderId, eventName, onPaid }: BarPaymentProps) {
  const [order, setOrder] = useState<OrderPoll | null>(null);
  const [charge, setCharge] = useState<ChargePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);
  const [expired, setExpired] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const createPay = useCallback(async () => {
    setLoading(true);
    setError(null);
    setExpired(false);
    try {
      const res = await fetch(`/api/bar/orders/${orderId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "No se pudo crear el cobro CoDi");
      }
      if (json.alreadyPaid) {
        setPaid(true);
        onPaid();
        return;
      }
      setCharge(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear el cobro");
    } finally {
      setLoading(false);
    }
  }, [orderId, onPaid]);

  const pollOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/bar/orders/${orderId}`, {
        cache: "no-store",
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok) return;
      const d = json.data as OrderPoll & {
        charge?: ChargePayload | null;
      };
      setOrder({
        subtotal: d.subtotal,
        serviceFee: d.serviceFee,
        total: d.total,
        paid: d.paid,
        expired: d.expired,
        charge: d.charge,
      });
      if (d.paid) {
        setPaid(true);
        onPaid();
      } else if (d.expired) {
        setExpired(true);
      } else if (d.charge && !charge) {
        setCharge(d.charge);
        setLoading(false);
      }
    } catch {
      // silencioso entre polls
    }
  }, [orderId, onPaid, charge]);

  useEffect(() => {
    void createPay();
  }, [createPay]);

  useEffect(() => {
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);

  useEffect(() => {
    if (paid) return;
    void pollOrder();
    const timer = window.setInterval(() => void pollOrder(), 3000);
    return () => window.clearInterval(timer);
  }, [paid, pollOrder]);

  const expiresAt = charge?.expiresAt ?? order?.charge?.expiresAt ?? null;

  const msLeft = useMemo(() => {
    if (!expiresAt) return null;
    return new Date(expiresAt).getTime() - nowMs;
  }, [expiresAt, nowMs]);

  useEffect(() => {
    if (paid || !expiresAt) return;
    if (msLeft != null && msLeft <= 0) {
      setExpired(true);
    }
  }, [msLeft, expiresAt, paid]);

  const simulatePay = async () => {
    setPaying(true);
    setError(null);
    try {
      const res = await fetch(`/api/bar/orders/${orderId}/mock-pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ chargeId: charge?.chargeId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo simular el pago");
      setPaid(true);
      onPaid();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al simular el pago");
    } finally {
      setPaying(false);
    }
  };

  const activeCharge = charge ?? order?.charge ?? null;
  const total = activeCharge?.amountPesos ?? order?.total ?? 0;

  const phase: UiPhase = paid
    ? "paid"
    : loading
      ? "loading"
      : error
        ? "error"
        : expired
          ? "expired"
          : activeCharge
            ? "waiting"
            : "error";

  return (
    <div className="space-y-6 px-4 py-6">
      <div>
        <p className="text-white/60 text-sm uppercase tracking-wider mb-1">
          {eventName}
        </p>
        {order && (
          <dl className="text-sm text-white/70 space-y-1 mb-3">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">${order.subtotal.toFixed(2)} MXN</dd>
            </div>
            <div className="flex justify-between">
              <dt>Cargo por servicio</dt>
              <dd className="tabular-nums">${order.serviceFee.toFixed(2)} MXN</dd>
            </div>
          </dl>
        )}
        <p className="text-3xl font-bold text-white tabular-nums">
          ${Number(total).toFixed(2)}{" "}
          <span className="text-base font-medium text-white/60">MXN</span>
        </p>
      </div>

      {phase === "loading" && (
        <p className="text-white/70 text-sm">Generando tu código CoDi…</p>
      )}

      {phase === "paid" && (
        <div className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-100">
          <p className="font-medium text-base mb-1">{BARRA_COPY.paymentReceived}</p>
          <p className="text-emerald-100/80">
            La barra ya recibió tu pedido. Te avisamos cuando esté listo.
          </p>
        </div>
      )}

      {phase === "error" && error && (
        <div className="rounded-lg border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
          {error}
          <button
            type="button"
            onClick={() => void createPay()}
            className="ml-2 underline"
          >
            Reintentar
          </button>
        </div>
      )}

      {phase === "expired" && (
        <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-100 space-y-3">
          <div>
            <p className="font-medium text-base mb-1">{BARRA_COPY.expiredQr}</p>
            <p className="text-amber-100/80">
              Por seguridad el QR solo es válido unos minutos. Genera uno nuevo
              para completar tu pago.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void createPay()}
            className="w-full min-h-11 rounded-lg bg-white text-black font-medium py-3 hover:bg-white/90"
          >
            {BARRA_COPY.generateNewQr}
          </button>
        </div>
      )}

      {phase === "waiting" && activeCharge && (
        <>
          <div className="rounded-lg border border-white/15 bg-white/5 px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-white font-medium text-sm">
                {BARRA_COPY.waitingPayment}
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

          {activeCharge.qrImage && (
            <div className="flex flex-col items-center gap-3">
              <img
                src={activeCharge.qrImage}
                alt="Código CoDi para pagar"
                className="w-56 h-56 bg-white p-2 rounded-lg"
              />
              <p className="text-white/70 text-sm text-center max-w-sm">
                Escanea este código en tu app bancaria. El pago va directo al
                organizador del evento.
              </p>
            </div>
          )}

          {!activeCharge.qrImage && activeCharge.qrString && (
            <p className="text-white/60 text-xs break-all">{activeCharge.qrString}</p>
          )}

          {activeCharge.mock && (
            <div className="rounded-lg border border-white/15 bg-white/5 p-4">
              <p className="text-white/80 text-sm mb-3">
                Modo demo: simula que aceptaste el cobro en tu banco.
              </p>
              <button
                type="button"
                onClick={() => void simulatePay()}
                disabled={paying}
                className="w-full min-h-11 rounded-lg bg-white text-black font-medium py-3 hover:bg-white/90 disabled:opacity-60"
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