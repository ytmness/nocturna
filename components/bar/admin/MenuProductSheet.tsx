"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { MenuCategory } from "@prisma/client";
import { BARRA_COPY } from "@/lib/copy/barra";
import {
  MENU_CATEGORY_CHIPS,
  MENU_QUICK_SUGGESTIONS,
} from "@/lib/bar/menu-categories";

export interface MenuProductDraft {
  id?: string;
  name: string;
  price: string;
  category: MenuCategory;
  imageUrl: string | null;
}

interface MenuProductSheetProps {
  open: boolean;
  mode: "create" | "edit";
  initial: MenuProductDraft;
  saving?: boolean;
  onClose: () => void;
  onSave: (draft: MenuProductDraft, andAnother: boolean) => void;
}

export function MenuProductSheet({
  open,
  mode,
  initial,
  saving,
  onClose,
  onSave,
}: MenuProductSheetProps) {
  const [draft, setDraft] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setDraft(initial);
      const t = window.setTimeout(() => nameRef.current?.focus(), 120);
      return () => window.clearTimeout(t);
    }
  }, [open, initial]);

  if (!open) return null;

  const uploadImage = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/menu-image", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al subir");
      setDraft((d) => ({ ...d, imageUrl: json.data.url }));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  };

  const validName = draft.name.trim().length >= 1;
  const priceNum = Number(draft.price);
  const validPrice =
    draft.price.trim() !== "" &&
    !Number.isNaN(priceNum) &&
    priceNum > 0 &&
    priceNum <= 99999;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label="Cerrar"
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />
      <div className="relative max-h-[90vh] w-full rounded-t-3xl border border-white/10 bg-[#121212] shadow-2xl flex flex-col">
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mt-3 mb-2" />
        <div className="px-5 pb-6 overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-white">
              {mode === "edit" ? "Editar producto" : BARRA_COPY.addProduct}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-white/60 hover:text-white"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {mode === "create" && (
            <div className="mb-4">
              <p className="text-white/50 text-xs mb-2">Sugerencias rápidas</p>
              <div className="flex flex-wrap gap-2">
                {MENU_QUICK_SUGGESTIONS.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        name: s.name,
                        category: s.category,
                      }))
                    }
                    className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/80 hover:bg-white/15"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label className="block text-sm text-white/70 mb-1">Nombre</label>
          <input
            ref={nameRef}
            type="text"
            maxLength={60}
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            className="w-full min-h-11 rounded-xl border border-white/15 bg-[#141414] px-4 text-white mb-4"
          />

          <label className="block text-sm text-white/70 mb-1">
            Precio (MXN)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={draft.price}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                price: e.target.value.replace(/[^0-9.]/g, ""),
              }))
            }
            placeholder="0.00"
            className="w-full min-h-11 rounded-xl border border-white/15 bg-[#141414] px-4 text-white mb-4 tabular-nums"
          />

          <p className="text-sm text-white/70 mb-2">Categoría</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {MENU_CATEGORY_CHIPS.map((chip) => (
              <button
                key={chip.value}
                type="button"
                onClick={() =>
                  setDraft((d) => ({ ...d, category: chip.value }))
                }
                className={`rounded-full px-3 py-2 text-xs font-medium min-h-10 ${
                  draft.category === chip.value
                    ? "bg-white text-black"
                    : "bg-white/10 text-white/80"
                }`}
              >
                {chip.emoji} {chip.label}
              </button>
            ))}
          </div>

          <p className="text-sm text-white/70 mb-2">Foto (opcional)</p>
          <div className="flex items-center gap-3 mb-6">
            {draft.imageUrl ? (
              <img
                src={draft.imageUrl}
                alt=""
                className="w-16 h-16 rounded-xl object-cover border border-white/10"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-white/5 border border-white/10" />
            )}
            <label className="cursor-pointer rounded-xl border border-white/15 px-4 py-2 text-sm text-white/80 hover:bg-white/5">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin inline" />
              ) : (
                "Subir imagen"
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadImage(f);
                  e.target.value = "";
                }}
              />
            </label>
            {draft.imageUrl && (
              <button
                type="button"
                className="text-xs text-white/50 underline"
                onClick={() => setDraft((d) => ({ ...d, imageUrl: null }))}
              >
                Quitar
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={saving || !validName || !validPrice}
              onClick={() => onSave(draft, false)}
              className="flex-1 min-h-12 rounded-xl bg-white text-black font-medium disabled:opacity-40"
            >
              {saving ? "Guardando…" : BARRA_COPY.save}
            </button>
            {mode === "create" && (
              <button
                type="button"
                disabled={saving || !validName || !validPrice}
                onClick={() => onSave(draft, true)}
                className="flex-1 min-h-12 rounded-xl border border-white/20 text-white font-medium disabled:opacity-40"
              >
                {BARRA_COPY.saveAndAnother}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}