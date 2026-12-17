"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BARRA_COPY } from "@/lib/copy/barra";

interface OrderTrackerProps {
  orderId: string;
  initialName?: string;
  initialPickupCode?: string;
  initialTableNumber?: string | null;
}

type TrackStatus = "PAID" | "PREPARING" | "READY" | "DELIVERED" | string;

const STEPS: { key: TrackStatus; label: string }[] = [
  { key: "PAID", label: BARRA_COPY.paid },
  { key: "PREPARING", label: BARRA_COPY.preparing },
  { key: "READY", label: BARRA_COPY.ready },
];

function stepIndex(status: string): number {
  if (status === "PENDING_PAYMENT") return -1;
  if (status === "PAID") return 0;
  if (status === "PREPARING") return 1;
  if (status === "READY" || status === "DELIVERED") return 2;
  return 0;
}

export function OrderTracker({
  orderId,
  initialName,
  initialPickupCode,
  initialTableNumber,
}: OrderTrackerProps) {
  const [buyerName, setBuyerName] = useState(initialName ?? "");
  const [pickupCode, setPickupCode] = useState(initialPickupCode ?? "");
  const [tableNumber, setTableNumber] = useState<string | null>(
    initialTableNumber ?? null
  );
  const [status, setStatus] = useState<TrackStatus>("PAID");
  const vibratedReady = useRef(false);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/bar/orders/${orderId}`, {
        cache: "no-store",
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok) return;
      const d = json.data;
      setBuyerName(d.buyerName ?? "");
      setPickupCode(d.pickupCode ?? "");
      setTableNumber(d.tableNumber ?? null);
      setStatus(d.status);

      if (d.status === "READY" && !vibratedReady.current) {
        vibratedReady.current = true;
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate([200, 100, 200]);
        }
      }
    } catch {
      // entre polls
    }
  }, [orderId]);

  useEffect(() => {
    void poll();
    const t = window.setInterval(() => void poll(), 5000);
    return () => window.clearInterval(t);
  }, [poll]);

  const current = stepIndex(status);
  const hint =
    status === "READY" || status === "DELIVERED"
      ? tableNumber
        ? BARRA_COPY.goingToTable
        : BARRA_COPY.goToBarSayName
      : status === "PREPARING"
        ? "Tu pedido está en preparación"
        : "Pago confirmado, en cola";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 mx-4 my-6">
      <div className="text-center mb-6">
        <p className="text-white/50 text-xs uppercase tracking-widest mb-2">
          Código de recogida
        </p>
        <p className="text-5xl sm:text-6xl font-bold text-white tracking-[0.2em] font-mono">
          {pickupCode || "—"}
        </p>
        <p className="text-xl text-white/90 mt-3 font-medium">{buyerName}</p>
        {tableNumber ? (
          <p className="text-white/50 text-sm mt-1">
            {BARRA_COPY.forTable(tableNumber)}
          </p>
        ) : (
          <p className="text-white/50 text-sm mt-1">{BARRA_COPY.forBar}</p>
        )}
      </div>

      <ol className="flex justify-between gap-2 mb-6">
        {STEPS.map((step, i) => {
          const done = current >= i;
          const active = current === i;
          return (
            <li key={step.key} className="flex-1 text-center">
              <div
                className={`h-2 rounded-full mb-2 transition-colors ${
                  done ? "bg-emerald-400" : "bg-white/15"
                } ${active ? "ring-2 ring-emerald-400/50" : ""}`}
              />
              <span
                className={`text-xs font-medium ${
                  done ? "text-white" : "text-white/40"
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>

      <p className="text-center text-white/70 text-sm">{hint}</p>
    </div>
  );
}