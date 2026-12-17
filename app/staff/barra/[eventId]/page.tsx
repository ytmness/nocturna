"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { BARRA_COPY } from "@/lib/copy/barra";

interface StaffOrder {
  id: string;
  buyerName: string;
  pickupCode: string;
  tableNumber: string | null;
  status: string;
  note: string | null;
  total: number;
  items: { name: string; quantity: number }[];
}

const COLUMNS = [
  { status: "PAID", title: BARRA_COPY.paid },
  { status: "PREPARING", title: BARRA_COPY.preparing },
  { status: "READY", title: BARRA_COPY.ready },
] as const;

const NEXT_STATUS: Record<string, string> = {
  PAID: "PREPARING",
  PREPARING: "READY",
  READY: "DELIVERED",
};

function beep() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.start();
    setTimeout(() => {
      osc.stop();
      void ctx.close();
    }, 120);
  } catch {
    // sin audio
  }
}

export default function StaffBarraPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = String(params.eventId);
  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const knownIds = useRef<Set<string>>(new Set());
  const firstLoad = useRef(true);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch(`/api/staff/bar/${eventId}/orders`, {
        credentials: "include",
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.push(`/login?redirect=/staff/barra/${eventId}`);
          return;
        }
        setError(json.error || "No autorizado");
        return;
      }
      const rows: StaffOrder[] = json.data || [];
      if (!firstLoad.current) {
        for (const o of rows) {
          if (
            o.status === "PAID" &&
            !knownIds.current.has(o.id)
          ) {
            beep();
            break;
          }
        }
      }
      rows.forEach((o) => knownIds.current.add(o.id));
      firstLoad.current = false;
      setOrders(rows);
      setError(null);
    } catch {
      setError("Error al cargar pedidos");
    } finally {
      setLoading(false);
    }
  }, [eventId, router]);

  useEffect(() => {
    void fetchOrders();
    const t = window.setInterval(() => void fetchOrders(), 4000);
    return () => window.clearInterval(t);
  }, [fetchOrders]);

  const advance = async (order: StaffOrder) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      const res = await fetch(`/api/staff/bar/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const json = await res.json();
        alert(json.error || "No se pudo actualizar");
        return;
      }
      void fetchOrders();
    } catch {
      alert("Error de red");
    }
  };

  const byStatus = (status: string) =>
    orders.filter((o) => o.status === status);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white/60">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-6 text-center">
        <p className="text-red-300">{error}</p>
      </div>
    );
  }

  const empty = orders.filter((o) =>
    ["PAID", "PREPARING", "READY"].includes(o.status)
  ).length === 0;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-3 md:p-6">
      <h1 className="text-xl font-semibold mb-4 uppercase tracking-wider text-white/90">
        Cola de barra
      </h1>

      {empty ? (
        <div className="flex flex-col items-center justify-center min-h-[50vh] text-white/50 text-lg">
          {BARRA_COPY.emptyStaff}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {COLUMNS.map((col) => (
            <section
              key={col.status}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 min-h-[40vh]"
            >
              <h2 className="text-sm font-semibold uppercase tracking-wider text-white/60 mb-3 px-1">
                {col.title} ({byStatus(col.status).length})
              </h2>
              <ul className="space-y-3">
                {byStatus(col.status).map((o) => (
                  <li
                    key={o.id}
                    className="rounded-xl border border-white/15 bg-[#141414] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <p className="text-3xl font-bold font-mono tracking-wider">
                        {o.pickupCode}
                      </p>
                      {o.tableNumber ? (
                        <span className="rounded-full bg-amber-400/20 text-amber-200 text-xs font-semibold px-3 py-1">
                          {BARRA_COPY.forTable(o.tableNumber)}
                        </span>
                      ) : (
                        <span className="rounded-full bg-white/10 text-white/70 text-xs px-3 py-1">
                          {BARRA_COPY.forBar}
                        </span>
                      )}
                    </div>
                    <p className="text-lg font-medium text-white mb-2">
                      {o.buyerName}
                    </p>
                    <ul className="text-sm text-white/70 space-y-0.5 mb-3">
                      {o.items.map((it, idx) => (
                        <li key={idx}>
                          {it.quantity}× {it.name}
                        </li>
                      ))}
                    </ul>
                    {o.note ? (
                      <p className="text-xs text-white/50 italic mb-3">“{o.note}”</p>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void advance(o)}
                      className="w-full min-h-11 rounded-lg bg-white text-black font-semibold text-sm"
                    >
                      {col.status === "READY"
                        ? "Marcar entregado"
                        : `Pasar a ${NEXT_STATUS[col.status] === "PREPARING" ? BARRA_COPY.preparing : BARRA_COPY.ready}`}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}