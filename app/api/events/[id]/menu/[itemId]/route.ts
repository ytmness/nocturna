import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { updateMenuItemSchema } from "@/lib/validations/menu";
import {
  requireMenuEventAdmin,
  serializeMenuItem,
} from "@/lib/bar/menu-admin";

export const dynamic = "force-dynamic";

async function getOwnedItem(eventId: string, itemId: string) {
  return prisma.menuItem.findFirst({
    where: { id: itemId, eventId },
  });
}

/**
 * PATCH /api/events/[id]/menu/[itemId]
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; itemId: string } }
) {
  try {
    const gate = await requireMenuEventAdmin(params.id);
    if (gate.error) return gate.error;

    const existing = await getOwnedItem(params.id, params.itemId);
    if (!existing) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = updateMenuItemSchema.safeParse(body);
    if (!parsed.success) {
      const msg =
        parsed.error.errors[0]?.message || "Datos inválidos";
      return NextResponse.json(
        { error: msg, details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const item = await prisma.menuItem.update({
      where: { id: params.itemId },
      data: parsed.data,
    });

    return NextResponse.json({
      success: true,
      data: { item: serializeMenuItem(item) },
    });
  } catch (err) {
    console.error("[events/menu item PATCH]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al actualizar" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/events/[id]/menu/[itemId]
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string; itemId: string } }
) {
  try {
    const gate = await requireMenuEventAdmin(params.id);
    if (gate.error) return gate.error;

    const existing = await getOwnedItem(params.id, params.itemId);
    if (!existing) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    await prisma.menuItem.delete({ where: { id: params.itemId } });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[events/menu item DELETE]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al eliminar" },
      { status: 500 }
    );
  }
}