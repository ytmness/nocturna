"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { BARRA_COPY } from "@/lib/copy/barra";

interface TicketRow {
  id: string;
  ticketNumber: string;
  tableNumber: string | null;
  buyerName: string;
  buyerEmail: string;
  ticketType: { id: string; name: string };
}

interface TicketTypeRow {
  id: string;
  name: string;
}

export default function MesasBarraPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = String(params.eventId);

  const [loading, setLoading] = useState(true);
  const [eventName, setEventName] = useState("");
  const [ticketTypes, setTicketTypes] = useState<TicketTypeRow[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [bulkTypeId, setBulkTypeId] = useState("");
  const [bulkTable, setBulkTable] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sessionRes = await fetch("/api/auth/session", { credentials: "include" });
      const sessionJson = await sessionRes.json();
      if (!sessionJson.user) {
        router.push(`/login?redirect=/organizador/evento/${eventId}/mesas-barra`);
        return;
      }

      const [eventRes, ticketsRes] = await Promise.all([
        fetch(`/api/events/${eventId}`, { credentials: "include" }),
        fetch(
          `/api/events/${eventId}/tickets${query ? `?q=${encodeURIComponent(query)}` : ""}`,
          { credentials: "include" }
        ),
      ]);

      const eventJson = await eventRes.json();
      if (eventRes.ok && eventJson.data) {
        setEventName(eventJson.data.name);
        setTicketTypes(
          (eventJson.data.ticketTypes || []).map((tt: TicketTypeRow) => ({
            id: tt.id,
            name: tt.name,
          }))
        );
      }

      const ticketsJson = await ticketsRes.json();
      if (ticketsRes.ok && ticketsJson.data?.tickets) {
        const rows: TicketRow[] = ticketsJson.data.tickets;
        setTickets(rows);
        setDraft((prev) => {
          const next = { ...prev };
          for (const t of rows) {
            if (next[t.id] === undefined) {
              next[t.id] = t.tableNumber ?? "";
            }
          }
          return next;
        });
      }
    } finally {
      setLoading(false);
    }
  }, [eventId, query, router]);

  useEffect(() => {
    const debounce = window.setTimeout(() => void load(), query ? 300 : 0);
    return () => window.clearTimeout(debounce);
  }, [load, query]);

  const filtered = useMemo(() => tickets, [tickets]);

  const saveOne = async (ticketId: string) => {
    setSavingId(ticketId);
    try {
      const raw = draft[ticketId]?.trim() ?? "";
      const res = await fetch(`/api/events/${eventId}/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          tableNumber: raw || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al guardar");
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? { ...t, tableNumber: json.data.tableNumber }
            : t
        )
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSavingId(null);
    }
  };

  const saveBulk = async () => {
    if (!bulkTypeId) return;
    setBulkSaving(true);
    try {
      const res = await fetch(`/api/events/${eventId}/tickets/bulk-table`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ticketTypeId: bulkTypeId,
          tableNumber: bulkTable.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al asignar");
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al asignar");
    } finally {
      setBulkSaving(false);
    }
  };

  return (
    <div className="min-h-screen nocturna-bg-main pb-12">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <button
          type="button"
          onClick={() => router.push("/organizador")}
          className="inline-flex items-center gap-2 text-white/70 text-sm mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Organizador
        </button>

        <h1 className="text-2xl font-semibold text-white mb-1">Mesas y barra</h1>
        <p className="text-white/50 text-sm mb-6">{eventName}</p>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 mb-6 space-y-3">
          <p className="text-white/80 text-sm font-medium">Asignación por tipo de boleto</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={bulkTypeId}
              onChange={(e) => setBulkTypeId(e.target.value)}
              className="flex-1 min-h-11 rounded-xl border border-white/15 bg-[#141414] px-3 text-white text-sm"
            >
              <option value="">Tipo de boleto…</option>
              {ticketTypes.map((tt) => (
                <option key={tt.id} value={tt.id}>
                  {tt.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Mesa (ej. 12)"
              value={bulkTable}
              onChange={(e) => setBulkTable(e.target.value)}
              className="flex-1 min-h-11 rounded-xl border border-white/15 bg-[#141414] px-3 text-white text-sm"
            />
            <button
              type="button"
              disabled={!bulkTypeId || bulkSaving}
              onClick={() => void saveBulk()}
              className="min-h-11 rounded-xl bg-white text-black font-medium px-4 disabled:opacity-40"
            >
              {bulkSaving ? "…" : BARRA_COPY.save}
            </button>
          </div>
        </div>

        <input
          type="search"
          placeholder="Buscar por nombre, email o # de boleto"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full min-h-11 rounded-xl border border-white/15 bg-[#141414] px-4 text-white mb-4"
        />

        {loading ? (
          <div className="py-16 flex justify-center text-white/50">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-white/50 text-center py-12">No hay boletos para mostrar</p>
        ) : (
          <ul className="space-y-2">
            {filtered.map((t) => (
              <li
                key={t.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{t.buyerName}</p>
                  <p className="text-white/45 text-xs truncate">
                    {t.ticketNumber} · {t.ticketType.name}
                  </p>
                </div>
                <div className="flex gap-2 sm:w-64">
                  <input
                    type="text"
                    value={draft[t.id] ?? ""}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, [t.id]: e.target.value }))
                    }
                    placeholder="Mesa"
                    className="flex-1 min-h-11 rounded-lg border border-white/15 bg-[#141414] px-3 text-white text-sm"
                  />
                  <button
                    type="button"
                    disabled={savingId === t.id}
                    onClick={() => void saveOne(t.id)}
                    className="min-h-11 min-w-11 rounded-lg bg-white/10 flex items-center justify-center text-white"
                    aria-label={BARRA_COPY.save}
                  >
                    {savingId === t.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}