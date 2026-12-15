"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { BARRA_COPY } from "@/lib/copy/barra";
import { formatEventCalendarDate } from "@/lib/utils";

interface EventOption {
  id: string;
  name: string;
  eventDate: string;
}

interface CopyMenuSheetProps {
  open: boolean;
  eventId: string;
  onClose: () => void;
  onCopied: () => void;
}

export function CopyMenuSheet({
  open,
  eventId,
  onClose,
  onCopied,
}: CopyMenuSheetProps) {
  const [events, setEvents] = useState<EventOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [fromId, setFromId] = useState("");
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    void (async () => {
      try {
        const res = await fetch("/api/events?mine=true", {
          credentials: "include",
        });
        const json = await res.json();
        if (res.ok && json.data) {
          const list = (json.data as EventOption[]).filter(
            (e) => e.id !== eventId
          );
          setEvents(list);
          setFromId(list[0]?.id ?? "");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [open, eventId]);

  if (!open) return null;

  const copy = async () => {
    if (!fromId) return;
    if (
      !confirm(
        "Se reemplazará el menú actual por el del evento elegido. ¿Continuar?"
      )
    ) {
      return;
    }
    setCopying(true);
    try {
      const res = await fetch(`/api/events/${eventId}/menu/duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ fromEventId: fromId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al copiar");
      onCopied();
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al copiar");
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Cerrar"
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />
      <div className="relative w-full rounded-t-3xl border border-white/10 bg-[#121212] p-5">
        <h2 className="text-lg font-semibold text-white mb-2">
          {BARRA_COPY.copyMenu}
        </h2>
        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-white/50" />
          </div>
        ) : events.length === 0 ? (
          <p className="text-white/50 text-sm py-4">
            No tienes otros eventos con menú para copiar.
          </p>
        ) : (
          <select
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="w-full min-h-11 rounded-xl border border-white/15 bg-[#141414] px-3 text-white text-sm mb-4"
          >
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} · {formatEventCalendarDate(e.eventDate)}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          disabled={!fromId || copying}
          onClick={() => void copy()}
          className="w-full min-h-12 rounded-xl bg-white text-black font-medium disabled:opacity-40"
        >
          {copying ? "Copiando…" : "Copiar menú"}
        </button>
      </div>
    </div>
  );
}