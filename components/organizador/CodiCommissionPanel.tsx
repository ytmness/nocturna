"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

interface CodiStatus {
  provider: "codi" | "stripe";
  mock: boolean;
  hasOrganizer: boolean;
  account?: {
    peyBankAccountId: string | null;
    peyClabeLast4: string | null;
    peyHolderName: string | null;
    peyEntity: string | null;
    peyCodiStatus: string | null;
    peyBankAccountError: string | null;
  } | null;
  events?: Array<{
    id: string;
    name: string;
    status: string;
    closed: boolean;
    settlementStatus: string;
    accruedPesos: number;
    settledPesos: number;
    unpaidPesos: number;
  }>;
  publishBlocked?: boolean;
  blockedEvents?: Array<{ eventId: string; eventName: string; unpaidPesos: number }>;
  pendingSettlement?: {
    id: string;
    eventId: string;
    amountPesos: number;
    qrImage: string | null;
    qrString: string | null;
    chargeId: string | null;
    mock: boolean;
  } | null;
}

export function CodiCommissionPanel() {
  const [data, setData] = useState<CodiStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settlingId, setSettlingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    clabe: "",
    entity: "BUSINESS",
    taxId: "",
  });

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/organizers/codi/status", {
        credentials: "include",
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al cargar CoDi");
      setData(json);
      if (json.account?.peyHolderName && !form.name) {
        setForm((prev) => ({ ...prev, name: json.account.peyHolderName || "" }));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar CoDi");
    } finally {
      setLoading(false);
    }
  }, [form.name]);

  useEffect(() => {
    void load();
  }, [load]);

  const register = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/organizers/codi/bank-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo registrar la CLABE");
      toast.success(
        json.data?.mock
          ? "CLABE registrada en modo demo (activa de inmediato)."
          : "CLABE enviada a Pey. Banxico puede tardar hasta 5 días hábiles en activarla."
      );
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al registrar la CLABE");
    } finally {
      setSaving(false);
    }
  };

  const closeEvent = async (eventId: string) => {
    try {
      const res = await fetch("/api/organizers/codi/close-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ eventId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo cerrar el evento");
      toast.success("Evento cerrado. Ya puedes liquidar la comisión.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cerrar el evento");
    }
  };

  const settle = async (eventId: string) => {
    setSettlingId(eventId);
    try {
      const res = await fetch("/api/organizers/codi/settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ eventId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo crear el cobro");
      toast.success("Listo. Paga este QR con CoDi para liberar el siguiente evento.");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al liquidar");
    } finally {
      setSettlingId(null);
    }
  };

  const simulateSettlement = async () => {
    if (!data?.pendingSettlement) return;
    try {
      const res = await fetch("/api/payments/codi/mock-pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          settlementId: data.pendingSettlement.id,
          chargeId: data.pendingSettlement.chargeId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo simular el pago");
      toast.success("Comisión marcada como pagada (demo).");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al simular");
    }
  };

  if (loading) {
    return (
      <section className="nocturna-card p-6">
        <p className="text-white/60 text-sm">Cargando pagos CoDi…</p>
      </section>
    );
  }

  if (!data || data.provider !== "codi") return null;

  const status = data.account?.peyCodiStatus;
  const ready = status === "ACTIVE" || status === "MOCK_ACTIVE";

  return (
    <section className="nocturna-card overflow-hidden" data-tour="org-codi">
      <div className="p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Pagos con CoDi</h2>
          <p className="text-white/60 text-sm mt-1">
            El cliente te paga directo a tu cuenta. Nocturna no retiene el
            dinero. Al cerrar el evento, le pasas a Nocturna el cargo de
            servicio que el cliente ya te dio.
          </p>
          {data.mock && (
            <p className="mt-2 text-amber-200/90 text-sm">
              Modo demo: no hay credenciales de Pey todavía. Los pagos se pueden
              simular. Para el hackatón hace falta una key real y un cobro de
              prueba.
            </p>
          )}
        </div>

        {data.publishBlocked && (
          <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-amber-100 text-sm">
            No puedes publicar otro evento hasta pagar la comisión pendiente
            {data.blockedEvents?.[0]
              ? ` de $${data.blockedEvents[0].unpaidPesos.toFixed(2)} MXN (${data.blockedEvents[0].eventName}).`
              : "."}
          </div>
        )}

        <div className="border border-white/10 rounded-lg p-4">
          <h3 className="font-medium text-white mb-3">Tu cuenta para recibir pagos</h3>
          {data.account?.peyBankAccountId ? (
            <p className="text-white/70 text-sm mb-3">
              CLABE terminación {data.account.peyClabeLast4 || "••••"} · titular{" "}
              {data.account.peyHolderName || "—"} · estado{" "}
              <span className="text-white">{status || "—"}</span>
              {ready ? " (lista para recibir)" : ""}
            </p>
          ) : (
            <p className="text-white/60 text-sm mb-3">
              Todavía no hay una CLABE registrada. Sin ella no se pueden
              publicar eventos de pago.
            </p>
          )}
          {data.account?.peyBankAccountError && (
            <p className="text-red-300 text-sm mb-3">
              {data.account.peyBankAccountError}
            </p>
          )}
          <form onSubmit={register} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-white/70 sm:col-span-2">
              Nombre del titular
              <input
                className="mt-1 w-full rounded-md bg-black/40 border border-white/15 px-3 py-2 text-white"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </label>
            <label className="text-sm text-white/70 sm:col-span-2">
              CLABE (18 dígitos)
              <input
                className="mt-1 w-full rounded-md bg-black/40 border border-white/15 px-3 py-2 text-white tracking-wider"
                value={form.clabe}
                onChange={(e) => setForm({ ...form, clabe: e.target.value })}
                inputMode="numeric"
                required
              />
            </label>
            <label className="text-sm text-white/70">
              Tipo
              <select
                className="mt-1 w-full rounded-md bg-black/40 border border-white/15 px-3 py-2 text-white"
                value={form.entity}
                onChange={(e) => setForm({ ...form, entity: e.target.value })}
              >
                <option value="BUSINESS">Empresa</option>
                <option value="PERSON">Persona</option>
              </select>
            </label>
            <label className="text-sm text-white/70">
              RFC (opcional)
              <input
                className="mt-1 w-full rounded-md bg-black/40 border border-white/15 px-3 py-2 text-white"
                value={form.taxId}
                onChange={(e) => setForm({ ...form, taxId: e.target.value })}
              />
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-white text-black font-medium px-4 py-2 hover:bg-white/90 disabled:opacity-60"
              >
                {saving ? "Guardando…" : "Registrar CLABE"}
              </button>
            </div>
          </form>
        </div>

        <div>
          <h3 className="font-medium text-white mb-3">Comisión por evento</h3>
          {!data.events?.length ? (
            <p className="text-white/50 text-sm">Aún no hay eventos.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-white/50 border-b border-white/10">
                    <th className="text-left py-2">Evento</th>
                    <th className="text-right py-2">Acumulado</th>
                    <th className="text-right py-2">Pagado</th>
                    <th className="text-right py-2">Pendiente</th>
                    <th className="text-right py-2">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.events.map((event) => (
                    <tr key={event.id} className="border-b border-white/5">
                      <td className="py-3">
                        {event.name}
                        <div className="text-white/40 text-xs">
                          {event.closed ? "Cerrado" : "En curso"} ·{" "}
                          {event.settlementStatus}
                        </div>
                      </td>
                      <td className="text-right">
                        ${event.accruedPesos.toFixed(2)}
                      </td>
                      <td className="text-right">
                        ${event.settledPesos.toFixed(2)}
                      </td>
                      <td className="text-right">
                        ${event.unpaidPesos.toFixed(2)}
                      </td>
                      <td className="text-right space-x-2 whitespace-nowrap">
                        {!event.closed && (
                          <button
                            type="button"
                            onClick={() => void closeEvent(event.id)}
                            className="text-white/80 underline text-xs"
                          >
                            Cerrar
                          </button>
                        )}
                        {event.unpaidPesos > 0.009 && event.closed && (
                          <button
                            type="button"
                            onClick={() => void settle(event.id)}
                            disabled={settlingId === event.id}
                            className="rounded-md bg-white text-black px-3 py-1 text-xs font-medium disabled:opacity-60"
                          >
                            {settlingId === event.id
                              ? "Creando…"
                              : "Pagar con CoDi"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {data.pendingSettlement && (
          <div className="border border-white/10 rounded-lg p-4 flex flex-col items-center gap-3">
            <p className="text-white text-sm">
              Paga ${data.pendingSettlement.amountPesos.toFixed(2)} MXN a
              Nocturna con CoDi para desbloquear el siguiente evento.
            </p>
            {data.pendingSettlement.qrImage && (
              <img
                src={data.pendingSettlement.qrImage}
                alt="QR CoDi para pagar la comisión"
                className="w-48 h-48 bg-white p-2 rounded-lg"
              />
            )}
            {data.pendingSettlement.mock && (
              <button
                type="button"
                onClick={() => void simulateSettlement()}
                className="rounded-lg bg-white text-black font-medium px-4 py-2"
              >
                Simular pago de comisión
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
