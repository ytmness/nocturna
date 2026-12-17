"use client";

import { Minus, Plus } from "lucide-react";
import { BARRA_COPY } from "@/lib/copy/barra";

const CATEGORY_EMOJI: Record<string, string> = {
  BEBIDAS: "🥤",
  COCTELES: "🍹",
  CERVEZAS: "🍺",
  SHOTS: "🥃",
  BOTELLAS: "🍾",
  COMIDA: "🌮",
  OTRO: "✨",
};

export interface MenuItemView {
  id: string;
  name: string;
  price: number;
  imageUrl: string | null;
  category: string;
  isSoldOut: boolean;
}

interface MenuItemCardProps {
  item: MenuItemView;
  quantity: number;
  onChange: (qty: number) => void;
}

export function MenuItemCard({ item, quantity, onChange }: MenuItemCardProps) {
  const emoji = CATEGORY_EMOJI[item.category] ?? "🍸";
  const soldOut = item.isSoldOut;

  return (
    <div
      className={`rounded-2xl border border-white/10 bg-white/[0.04] overflow-hidden ${
        soldOut ? "opacity-60" : ""
      }`}
    >
      <div className="aspect-[4/3] relative bg-white/5">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt=""
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl">
            {emoji}
          </div>
        )}
        {soldOut && (
          <span className="absolute top-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white/90">
            {BARRA_COPY.soldOut}
          </span>
        )}
      </div>
      <div className="p-4 flex flex-col gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white leading-tight">
            {item.name}
          </h3>
          <p className="text-xl font-bold text-white mt-1 tabular-nums">
            ${item.price.toFixed(2)}{" "}
            <span className="text-sm font-medium text-white/50">MXN</span>
          </p>
        </div>
        {!soldOut && (
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Quitar uno"
              disabled={quantity <= 0}
              onClick={() => onChange(Math.max(0, quantity - 1))}
              className="min-h-11 min-w-11 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-white disabled:opacity-30"
            >
              <Minus className="w-5 h-5" />
            </button>
            <span className="text-lg font-semibold text-white tabular-nums min-w-[2ch] text-center">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Agregar uno"
              onClick={() => onChange(quantity + 1)}
              className="min-h-11 min-w-11 rounded-xl bg-white text-black flex items-center justify-center font-medium"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}