"use client";

import { useMemo } from "react";
import { BARRA_COPY } from "@/lib/copy/barra";

export interface CartLine {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

interface OrderSheetProps {
  open: boolean;
  lines: CartLine[];
  note: string;
  onNoteChange: (note: string) => void;
  buyerName: string;
  tableNumber: string | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: () => void;
}

export function OrderSheet({
  open,
  lines,
  note,
  onNoteChange,
  buyerName,
  tableNumber,
  submitting,
  onClose,
  onSubmit,
}: OrderSheetProps) {
  const subtotal = useMemo(
    () => lines.reduce((s, l) => s + l.price * l.quantity, 0),
    [lines]
  );

  const destination = tableNumber
    ? BARRA_COPY.deliverToTable(tableNumber)
    : BARRA_COPY.pickupAtBar(buyerName);

  const itemCount = lines.reduce((s, l) => s + l.quantity, 0);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Cerrar"
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />
      <div className="relative max-h-[85vh] w-full rounded-t-3xl border border-white/10 bg-[#121212] shadow-2xl flex flex-col">
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-3 mb-2" />
        <div className="px-5 pb-4 overflow-y-auto flex-1">
          <h2 className="text-xl font-semibold text-white mb-1">Tu pedido</h2>
          <p className="text-white/60 text-sm mb-4">{destination}</p>

          {lines.length === 0 ? (
            <p className="text-white/50 text-sm py-6 text-center">
              Agrega algo del menú para continuar
            </p>
          ) : (
            <ul className="space-y-3 mb-4">
              {lines.map((line) => (
                <li
                  key={line.menuItemId}
                  className="flex justify-between gap-3 text-sm"
                >
                  <span className="text-white">
                    <span className="text-white/50 tabular-nums">{line.quantity}×</span>{" "}
                    {line.name}
                  </span>
                  <span className="text-white/80 tabular-nums shrink-0">
                    ${(line.price * line.quantity).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <textarea
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder={BARRA_COPY.notePlaceholder}
            rows={2}
            maxLength={140}
            className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white text-sm placeholder:text-white/40 resize-none mb-4"
          />

          <div className="flex justify-between text-white font-semibold text-lg border-t border-white/10 pt-3">
            <span>Subtotal</span>
            <span className="tabular-nums">${subtotal.toFixed(2)} MXN</span>
          </div>
          <p className="text-white/45 text-xs mt-1">
            El cargo por servicio se calcula al pagar con CoDi
          </p>
        </div>

        <div className="p-5 pt-2 border-t border-white/10 safe-area-pb">
          <button
            type="button"
            disabled={itemCount === 0 || submitting}
            onClick={onSubmit}
            className="w-full min-h-11 rounded-xl bg-white text-black font-semibold py-3 disabled:opacity-40"
          >
            {submitting ? "Preparando…" : BARRA_COPY.payWithCodi}
          </button>
        </div>
      </div>
    </div>
  );
}