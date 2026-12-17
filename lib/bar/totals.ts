export type MenuItemForOrder = {
  id: string;
  name: string;
  price: number;
  isActive: boolean;
  isSoldOut: boolean;
};

export type RequestedLine = {
  menuItemId: string;
  quantity: number;
};

export type BuiltLine = {
  menuItemId: string;
  nameSnapshot: string;
  priceSnapshot: number;
  quantity: number;
  lineTotal: number;
};

export type BuildOrderResult =
  | { ok: true; lines: BuiltLine[]; subtotal: number }
  | { ok: false; error: string };

/**
 * Valida cantidades y arma líneas con precios de DB (nunca del cliente).
 */
export function buildOrderLines(
  dbItems: MenuItemForOrder[],
  requested: RequestedLine[]
): BuildOrderResult {
  if (!Array.isArray(requested) || requested.length === 0) {
    return { ok: false, error: "Agrega al menos un producto" };
  }

  const byId = new Map(dbItems.map((i) => [i.id, i]));
  const merged = new Map<string, number>();

  for (const line of requested) {
    const id = String(line.menuItemId || "");
    const qty = Math.floor(Number(line.quantity) || 0);
    if (!id) return { ok: false, error: "Producto inválido" };
    if (qty < 1 || qty > 10) {
      return { ok: false, error: "Cada producto admite entre 1 y 10 piezas" };
    }
    merged.set(id, (merged.get(id) || 0) + qty);
  }

  let totalPieces = 0;
  const lines: BuiltLine[] = [];

  for (const [id, qty] of Array.from(merged.entries())) {
    const item = byId.get(id);
    if (!item) return { ok: false, error: "Hay un producto que ya no existe" };
    if (!item.isActive) {
      return { ok: false, error: `"${item.name}" ya no está en el menú` };
    }
    if (item.isSoldOut) {
      return { ok: false, error: `"${item.name}" está agotado` };
    }
    if (qty > 10) {
      return { ok: false, error: "Cada producto admite entre 1 y 10 piezas" };
    }
    totalPieces += qty;
    const price = Math.round(Number(item.price) * 100) / 100;
    lines.push({
      menuItemId: id,
      nameSnapshot: item.name,
      priceSnapshot: price,
      quantity: qty,
      lineTotal: Math.round(price * qty * 100) / 100,
    });
  }

  if (totalPieces > 20) {
    return { ok: false, error: "Máximo 20 piezas por pedido" };
  }

  const subtotal =
    Math.round(lines.reduce((s, l) => s + l.lineTotal, 0) * 100) / 100;

  return { ok: true, lines, subtotal };
}
