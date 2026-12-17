"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Loader2,
  MoreVertical,
  Plus,
} from "lucide-react";
import { MenuCategory } from "@prisma/client";
import { BARRA_COPY } from "@/lib/copy/barra";
import {
  MENU_CATEGORY_CHIPS,
  MENU_CATEGORY_ORDER,
  sortCategories,
} from "@/lib/bar/menu-categories";
import { MenuProductSheet, type MenuProductDraft } from "./MenuProductSheet";
import { CopyMenuSheet } from "./CopyMenuSheet";
import { toast } from "sonner";

export interface AdminMenuItem {
  id: string;
  name: string;
  price: number;
  imageUrl: string | null;
  category: string;
  isActive: boolean;
  isSoldOut: boolean;
  sortOrder: number;
}

interface MenuAdminViewProps {
  eventId: string;
}

const emptyDraft = (): MenuProductDraft => ({
  name: "",
  price: "",
  category: MenuCategory.BEBIDAS,
  imageUrl: null,
});

export function MenuAdminView({ eventId }: MenuAdminViewProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [eventName, setEventName] = useState("");
  const [barEnabled, setBarEnabled] = useState(false);
  const [barSaving, setBarSaving] = useState(false);
  const [items, setItems] = useState<AdminMenuItem[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<"create" | "edit">("create");
  const [sheetDraft, setSheetDraft] = useState<MenuProductDraft>(emptyDraft());
  const [sheetSaving, setSheetSaving] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sessionRes = await fetch("/api/auth/session", {
        credentials: "include",
      });
      const sessionJson = await sessionRes.json();
      if (!sessionJson.user) {
        router.push(`/login?redirect=/organizador/evento/${eventId}/menu`);
        return;
      }

      const res = await fetch(`/api/events/${eventId}/menu`, {
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al cargar");
      setEventName(json.data.event.name);
      setBarEnabled(!!json.data.event.barEnabled);
      setItems(json.data.items);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar");
    } finally {
      setLoading(false);
    }
  }, [eventId, router]);

  useEffect(() => {
    void load();
  }, [load]);

  const grouped = useMemo(() => {
    const categories = sortCategories(
      Array.from(new Set(items.map((i) => i.category)))
    );
    const map = new Map<string, AdminMenuItem[]>();
    for (const cat of MENU_CATEGORY_ORDER) {
      map.set(cat, []);
    }
    for (const item of items) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    Array.from(map.values()).forEach((list) => {
      list.sort(
        (a: AdminMenuItem, b: AdminMenuItem) =>
          a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
      );
    });
    return { categories, map };
  }, [items]);

  const toggleBar = async () => {
    const next = !barEnabled;
    setBarSaving(true);
    try {
      const res = await fetch(`/api/events/${eventId}/menu`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ barEnabled: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error");
      setBarEnabled(next);
      toast.success(next ? BARRA_COPY.barEnabledOn : BARRA_COPY.barEnabledOff);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setBarSaving(false);
    }
  };

  const openCreate = () => {
    setSheetMode("create");
    setSheetDraft(emptyDraft());
    setSheetOpen(true);
  };

  const openEdit = (item: AdminMenuItem) => {
    setSheetMode("edit");
    setSheetDraft({
      id: item.id,
      name: item.name,
      price: String(item.price),
      category: item.category as MenuCategory,
      imageUrl: item.imageUrl,
    });
    setSheetOpen(true);
    setMenuOpenId(null);
  };

  const saveProduct = async (draft: MenuProductDraft, andAnother: boolean) => {
    setSheetSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        price: Number(draft.price),
        category: draft.category,
        imageUrl: draft.imageUrl,
      };
      if (sheetMode === "edit" && draft.id) {
        const res = await fetch(`/api/events/${eventId}/menu/${draft.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Error al guardar");
        setItems((prev) =>
          prev.map((i) => (i.id === draft.id ? json.data.item : i))
        );
        setSheetOpen(false);
      } else {
        const res = await fetch(`/api/events/${eventId}/menu`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Error al crear");
        setItems((prev) => [...prev, json.data.item]);
        if (andAnother) {
          setSheetDraft(emptyDraft());
        } else {
          setSheetOpen(false);
        }
      }
      toast.success("Guardado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setSheetSaving(false);
    }
  };

  const patchItem = async (
    itemId: string,
    body: Record<string, unknown>
  ) => {
    const res = await fetch(`/api/events/${eventId}/menu/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Error");
    setItems((prev) =>
      prev.map((i) => (i.id === itemId ? json.data.item : i))
    );
  };

  const deleteItem = async (item: AdminMenuItem) => {
    if (!confirm(`¿Eliminar «${item.name}»?`)) return;
    const res = await fetch(`/api/events/${eventId}/menu/${item.id}`, {
      method: "DELETE",
      credentials: "include",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(json.error || "Error al eliminar");
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    setMenuOpenId(null);
  };

  const duplicateItem = async (item: AdminMenuItem) => {
    try {
      const res = await fetch(`/api/events/${eventId}/menu`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: `${item.name} (copia)`,
          price: item.price,
          category: item.category,
          imageUrl: item.imageUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error");
      setItems((prev) => [...prev, json.data.item]);
      setMenuOpenId(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    }
  };

  const reorderInCategory = async (
    category: string,
    itemId: string,
    direction: -1 | 1
  ) => {
    const list = grouped.map.get(category) ?? [];
    const idx = list.findIndex((i) => i.id === itemId);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= list.length) return;
    const ordered = [...list];
    const tmp = ordered[idx];
    ordered[idx] = ordered[swapIdx];
    ordered[swapIdx] = tmp;
    const orderedIds = ordered.map((i) => i.id);
    try {
      const res = await fetch(`/api/events/${eventId}/menu/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ orderedIds }),
      });
      if (!res.ok) {
        const json = await res.json();
        throw new Error(json.error || "Error");
      }
      setItems((prev) => {
        const next = [...prev];
        ordered.forEach((item, order) => {
          const p = next.findIndex((x) => x.id === item.id);
          if (p >= 0) next[p] = { ...next[p], sortOrder: order };
        });
        return next;
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    }
  };

  const chipFor = (cat: string) =>
    MENU_CATEGORY_CHIPS.find((c) => c.value === cat);

  return (
    <div className="min-h-screen nocturna-bg-main pb-28">
      <div className="max-w-4xl mx-auto px-4 py-6">
        <button
          type="button"
          onClick={() => router.push("/organizador")}
          className="inline-flex items-center gap-2 text-white/70 text-sm mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Organizador
        </button>

        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-white">Menú de barra</h1>
            <p className="text-white/50 text-sm">{eventName}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => router.push(`/organizador/evento/${eventId}/mesas-barra`)}
              className="text-xs rounded-full border border-white/15 px-3 py-2 text-white/70 hover:text-white"
            >
              Mesas y barra
            </button>
            <button
              type="button"
              onClick={() => setCopyOpen(true)}
              className="text-xs rounded-full border border-white/15 px-3 py-2 text-white/70 hover:text-white"
            >
              {BARRA_COPY.copyMenu}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-white font-medium">Barra en tu cel</p>
            <p className="text-white/50 text-sm">
              {barEnabled
                ? "Los asistentes pueden pedir desde su boleto"
                : "La barra no aparece en la app de boletos"}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={barEnabled}
            disabled={barSaving}
            onClick={() => void toggleBar()}
            className={`relative w-14 h-8 rounded-full transition-colors shrink-0 ${
              barEnabled ? "bg-emerald-500" : "bg-white/20"
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${
                barEnabled ? "translate-x-6" : ""
              }`}
            />
          </button>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center text-white/50">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-14 text-center text-white/50 text-sm leading-relaxed">
            Aún no hay productos. Toca{" "}
            <span className="text-white/80">{BARRA_COPY.addProduct}</span> para
            armar tu menú — cervezas, cocteles o lo que vendas en la barra.
          </p>
        ) : (
          <div className="space-y-8">
            {grouped.categories.map((cat) => {
              const list = grouped.map.get(cat) ?? [];
              if (list.length === 0) return null;
              const chip = chipFor(cat);
              return (
                <section key={cat}>
                  <h2 className="text-sm font-semibold text-white/80 mb-3 tracking-wide">
                    {chip ? `${chip.emoji} ${chip.label}` : cat}
                  </h2>
                  <ul className="space-y-2">
                    {list.map((item) => (
                      <li
                        key={item.id}
                        className={`rounded-xl border border-white/10 bg-white/[0.02] p-4 ${
                          !item.isActive ? "opacity-50" : ""
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-medium truncate">
                              {item.name}
                              {!item.isActive && (
                                <span className="ml-2 text-xs text-white/40">
                                  (oculto)
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            <label className="sr-only" htmlFor={`price-${item.id}`}>
                              Precio
                            </label>
                            <input
                              id={`price-${item.id}`}
                              type="text"
                              inputMode="decimal"
                              defaultValue={item.price.toFixed(2)}
                              key={`${item.id}-${item.price}`}
                              onBlur={(e) => {
                                const n = Number(e.target.value);
                                if (
                                  Number.isNaN(n) ||
                                  n <= 0 ||
                                  n > 99999 ||
                                  n === item.price
                                ) {
                                  e.target.value = item.price.toFixed(2);
                                  return;
                                }
                                void patchItem(item.id, { price: n }).catch(
                                  (err) =>
                                    toast.error(
                                      err instanceof Error
                                        ? err.message
                                        : "Error"
                                    )
                                );
                              }}
                              className="w-24 min-h-10 rounded-lg border border-white/15 bg-[#141414] px-2 text-white text-sm tabular-nums"
                            />
                            <label className="flex items-center gap-2 text-xs text-white/60">
                              <input
                                type="checkbox"
                                checked={item.isSoldOut}
                                onChange={(e) =>
                                  void patchItem(item.id, {
                                    isSoldOut: e.target.checked,
                                  }).catch((err) =>
                                    toast.error(
                                      err instanceof Error
                                        ? err.message
                                        : "Error"
                                    )
                                  )
                                }
                                className="rounded border-white/30"
                              />
                              {BARRA_COPY.soldOut}
                            </label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Subir"
                                onClick={() =>
                                  void reorderInCategory(cat, item.id, -1)
                                }
                                className="p-2 rounded-lg bg-white/5 text-white/70 hover:text-white"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label="Bajar"
                                onClick={() =>
                                  void reorderInCategory(cat, item.id, 1)
                                }
                                className="p-2 rounded-lg bg-white/5 text-white/70 hover:text-white"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMenuOpenId(
                                      menuOpenId === item.id ? null : item.id
                                    )
                                  }
                                  className="p-2 rounded-lg bg-white/5 text-white/70"
                                  aria-label="Más opciones"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                                {menuOpenId === item.id && (
                                  <>
                                    <button
                                      type="button"
                                      className="fixed inset-0 z-10"
                                      aria-label="Cerrar menú"
                                      onClick={() => setMenuOpenId(null)}
                                    />
                                    <ItemActionsMenu
                                      item={item}
                                      openEdit={openEdit}
                                      duplicateItem={duplicateItem}
                                      patchItem={patchItem}
                                      deleteItem={deleteItem}
                                    />
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={openCreate}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-white text-black pl-5 pr-6 py-4 font-medium shadow-lg shadow-black/40"
      >
        <Plus className="w-5 h-5" aria-hidden />
        {BARRA_COPY.addProduct}
      </button>

      <MenuProductSheet
        open={sheetOpen}
        mode={sheetMode}
        initial={sheetDraft}
        saving={sheetSaving}
        onClose={() => setSheetOpen(false)}
        onSave={(d, a) => void saveProduct(d, a)}
      />

      <CopyMenuSheet
        open={copyOpen}
        eventId={eventId}
        onClose={() => setCopyOpen(false)}
        onCopied={() => void load()}
      />
    </div>
  );
}

function ItemActionsMenu({
  item,
  openEdit,
  duplicateItem,
  patchItem,
  deleteItem,
}: {
  item: AdminMenuItem;
  openEdit: (item: AdminMenuItem) => void;
  duplicateItem: (item: AdminMenuItem) => void;
  patchItem: (id: string, body: Record<string, unknown>) => Promise<void>;
  deleteItem: (item: AdminMenuItem) => void;
}) {
  return (
    <div className="absolute right-0 top-full mt-1 z-20 min-w-[10rem] rounded-xl border border-white/10 bg-[#1a1a1a] py-1 shadow-xl">
      <button
        type="button"
        className="block w-full text-left px-4 py-2 text-sm text-white/90 hover:bg-white/5"
        onClick={() => openEdit(item)}
      >
        Editar
      </button>
      <button
        type="button"
        className="block w-full text-left px-4 py-2 text-sm text-white/90 hover:bg-white/5"
        onClick={() => void duplicateItem(item)}
      >
        Duplicar
      </button>
      <button
        type="button"
        className="block w-full text-left px-4 py-2 text-sm text-white/90 hover:bg-white/5"
        onClick={() =>
          void patchItem(item.id, { isActive: !item.isActive })
        }
      >
        {item.isActive ? "Ocultar" : "Mostrar"}
      </button>
      <button
        type="button"
        className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-white/5"
        onClick={() => void deleteItem(item)}
      >
        Eliminar
      </button>
    </div>
  );
}