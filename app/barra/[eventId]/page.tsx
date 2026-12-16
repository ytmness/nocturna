"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { ChevronRight, ShoppingBag, Wine } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MenuChips } from "@/components/bar/MenuChips";
import { MenuItemCard, type MenuItemView } from "@/components/bar/MenuItemCard";
import { OrderSheet, type CartLine } from "@/components/bar/OrderSheet";
import { BarPayment } from "@/components/bar/BarPayment";
import { OrderTracker } from "@/components/bar/OrderTracker";
import { LockedState } from "@/components/bar/LockedState";
import { BARRA_COPY } from "@/lib/copy/barra";

type Phase = "menu" | "pay" | "track";

interface MyOrderRow {
  id: string;
  pickupCode: string;
  status: string;
  total: number;
  createdAt: string;
  items: { name: string; quantity: number }[];
}

export default function BarraEventPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const eventId = String(params.eventId);
  const ticketId = searchParams.get("ticket") || "";

  const [loading, setLoading] = useState(true);
  const [lockReason, setLockReason] = useState<string | null>(null);
  const [eventName, setEventName] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [tableNumber, setTableNumber] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [items, setItems] = useState<MenuItemView[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState<Phase>("menu");
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [myOrders, setMyOrders] = useState<MyOrderRow[]>([]);
  const [totalSpent, setTotalSpent] = useState(0);

  const loadMenu = useCallback(async () => {
    if (!ticketId) {
      setLockReason(BARRA_COPY.reasonNoTicket);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLockReason(null);
    try {
      const res = await fetch(
        `/api/bar/events/${eventId}/menu?ticketId=${encodeURIComponent(ticketId)}`,
        { credentials: "include" }
      );
      const json = await res.json();
      if (!res.ok) {
        setLockReason(json.error || BARRA_COPY.lockedTitle);
        return;
      }
      const d = json.data;
      setEventName(d.event.name);
      setBuyerName(d.ticket.buyerName);
      setTableNumber(d.ticket.tableNumber);
      setCategories(d.categories);
      setItems(d.items);
    } catch {
      setLockReason("No pudimos cargar el menú");
    } finally {
      setLoading(false);
    }
  }, [eventId, ticketId]);

  const loadMyOrders = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/bar/my-orders?eventId=${encodeURIComponent(eventId)}`,
        { credentials: "include" }
      );
      const json = await res.json();
      if (res.ok && json.data) {
        setMyOrders(json.data.orders || []);
        setTotalSpent(json.data.totalSpent ?? 0);
      }
    } catch {
      // opcional
    }
  }, [eventId]);

  useEffect(() => {
    void loadMenu();
    void loadMyOrders();
  }, [loadMenu, loadMyOrders]);

  const filteredItems = useMemo(() => {
    if (!activeCategory) return items;
    return items.filter((i) => i.category === activeCategory);
  }, [items, activeCategory]);

  const cartLines: CartLine[] = useMemo(() => {
    return items
      .filter((i) => (qty[i.id] || 0) > 0)
      .map((i) => ({
        menuItemId: i.id,
        name: i.name,
        price: i.price,
        quantity: qty[i.id] || 0,
      }));
  }, [items, qty]);

  const cartCount = cartLines.reduce((s, l) => s + l.quantity, 0);

  const submitOrder = async () => {
    if (!ticketId || cartLines.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/bar/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ticketId,
          note: note.trim() || null,
          items: cartLines.map((l) => ({
            menuItemId: l.menuItemId,
            quantity: l.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo crear el pedido");
      setActiveOrderId(json.data.id);
      setSheetOpen(false);
      setPhase("pay");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al crear el pedido");
    } finally {
      setSubmitting(false);
    }
  };

  const onPaid = () => {
    setPhase("track");
    void loadMyOrders();
  };

  const openTracker = (orderId: string) => {
    setActiveOrderId(orderId);
    setPhase("track");
  };

  if (!ticketId && !loading) {
    return (
      <div className="min-h-screen nocturna-bg-main nocturna-page-under-header">
        <SiteHeader eventsHref="/" />
        <LockedState reason={BARRA_COPY.reasonNoTicket} />
      </div>
    );
  }

  return (
    <div className="min-h-screen nocturna-bg-main nocturna-page-under-header pb-28">
      <SiteHeader eventsHref="/" />

      <header className="px-4 pt-4 pb-2 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
          <Wine className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-white/50 text-xs uppercase tracking-wider">Barra</p>
          <h1 className="text-lg font-semibold text-white leading-tight">
            {eventName || "Cargando…"}
          </h1>
        </div>
      </header>

      {loading ? (
        <div className="px-4 py-16 text-center text-white/60 text-sm">Cargando menú…</div>
      ) : lockReason ? (
        <LockedState reason={lockReason} eventName={eventName} />
      ) : phase === "pay" && activeOrderId ? (
        <BarPayment
          orderId={activeOrderId}
          eventName={eventName}
          onPaid={onPaid}
        />
      ) : phase === "track" && activeOrderId ? (
        <>
          <OrderTracker
            orderId={activeOrderId}
            initialName={buyerName}
            initialTableNumber={tableNumber}
          />
          <button
            type="button"
            onClick={() => setPhase("menu")}
            className="mx-4 text-sm text-white/70 underline"
          >
            Volver al menú
          </button>
        </>
      ) : (
        <>
          <MenuChips
            categories={categories}
            active={activeCategory}
            onSelect={setActiveCategory}
          />
          <div className="px-4 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredItems.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                quantity={qty[item.id] || 0}
                onChange={(n) =>
                  setQty((prev) => ({ ...prev, [item.id]: n }))
                }
              />
            ))}
          </div>

          <section className="px-4 mt-8 mb-4">
            <h2 className="text-white font-semibold text-lg mb-3 flex items-center gap-2">
              {BARRA_COPY.myTab}
              <span className="text-white/50 text-sm font-normal tabular-nums">
                ${totalSpent.toFixed(2)} MXN
              </span>
            </h2>
            {myOrders.length === 0 ? (
              <p className="text-white/45 text-sm">Aún no tienes pedidos en este evento.</p>
            ) : (
              <ul className="space-y-2">
                {myOrders.slice(0, 8).map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => openTracker(o.id)}
                      className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left min-h-11"
                    >
                      <div>
                        <span className="font-mono text-white font-medium">
                          {o.pickupCode}
                        </span>
                        <span className="text-white/50 text-sm ml-2">{o.status}</span>
                      </div>
                      <ChevronRight className="w-5 h-5 text-white/40" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {phase === "menu" && !lockReason && !loading && (
        <div className="fixed bottom-0 left-0 right-0 z-30 p-4 border-t border-white/10 bg-[#0a0a0a]/95 backdrop-blur-md safe-area-pb">
          <button
            type="button"
            disabled={cartCount === 0}
            onClick={() => setSheetOpen(true)}
            className="w-full min-h-11 rounded-xl bg-white text-black font-semibold py-3 flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <ShoppingBag className="w-5 h-5" />
            Ver pedido ({cartCount})
          </button>
        </div>
      )}

      <OrderSheet
        open={sheetOpen}
        lines={cartLines}
        note={note}
        onNoteChange={setNote}
        buyerName={buyerName}
        tableNumber={tableNumber}
        submitting={submitting}
        onClose={() => setSheetOpen(false)}
        onSubmit={() => void submitOrder()}
      />
    </div>
  );
}