"use client";

import { useEffect, useRef } from "react";

const CATEGORY_LABELS: Record<string, string> = {
  BEBIDAS: "Bebidas",
  COCTELES: "Cócteles",
  CERVEZAS: "Cervezas",
  SHOTS: "Shots",
  BOTELLAS: "Botellas",
  COMIDA: "Comida",
  OTRO: "Otro",
};

function labelFor(category: string) {
  return CATEGORY_LABELS[category] ?? category;
}

interface MenuChipsProps {
  categories: string[];
  active: string | null;
  onSelect: (category: string | null) => void;
}

export function MenuChips({ categories, active, onSelect }: MenuChipsProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    if (!active) return;
    const el = btnRefs.current.get(active);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [active]);

  if (categories.length === 0) return null;

  return (
    <div
      ref={stripRef}
      className="sticky top-[var(--header-total)] z-20 -mx-4 px-4 py-3 bg-[#0a0a0a]/95 backdrop-blur-md border-b border-white/10"
    >
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => onSelect(null)}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors min-h-11 ${
            active === null
              ? "bg-white text-black"
              : "bg-white/10 text-white/80 hover:bg-white/15"
          }`}
        >
          Todo
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            ref={(node) => {
              if (node) btnRefs.current.set(cat, node);
              else btnRefs.current.delete(cat);
            }}
            onClick={() => onSelect(cat)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors min-h-11 ${
              active === cat
                ? "bg-white text-black"
                : "bg-white/10 text-white/80 hover:bg-white/15"
            }`}
          >
            {labelFor(cat)}
          </button>
        ))}
      </div>
    </div>
  );
}