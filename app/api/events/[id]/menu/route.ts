import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import {
  barEnabledPatchSchema,
  createMenuItemSchema,
} from "@/lib/validations/menu";
import {
  requireMenuEventAdmin,
  serializeMenuItem,
} from "@/lib/bar/menu-admin";
import { sortCategories } from "@/lib/bar/menu-categories";

export const dynamic = "force-dynamic";

/**
 * GET /api/events/[id]/menu — listado admin (incluye ocultos)
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const gate = await requireMenuEventAdmin(params.id);
    if (gate.error) return gate.error;

    const event = await prisma.event.findUnique({
      where: { id: params.id },
      select: { id: true, name: true, barEnabled: true },
    });
    if (!event) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }

    const items = await prisma.menuItem.findMany({
      where: { eventId: params.id },
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    });

    const categories = sortCategories(
      Array.from(new Set(items.map((i) => i.category)))
    );

    return NextResponse.json({
      success: true,
      data: {
        event,
        categories,
        items: items.map(serializeMenuItem),
      },
    });
  } catch (err) {
    console.error("[events/menu GET]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al cargar el menú" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/events/[id]/menu — crear producto
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const gate = await requireMenuEventAdmin(params.id);
    if (gate.error) return gate.error;

    const body = await request.json();
    const parsed = createMenuItemSchema.safeParse(body);
    if (!parsed.success) {
      const msg =
        parsed.error.errors[0]?.message || "Datos inválidos";
      return NextResponse.json(
        { error: msg, details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const event = await prisma.event.findUnique({
      where: { id: params.id },
      select: { id: true },
    });
    if (!event) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }

    const { name, price, category, imageUrl } = parsed.data;

    const maxOrder = await prisma.menuItem.aggregate({
      where: { eventId: params.id, category },
      _max: { sortOrder: true },
    });
    const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

    const item = await prisma.menuItem.create({
      data: {
        eventId: params.id,
        name,
        price,
        category,
        imageUrl: imageUrl ?? null,
        sortOrder,
      },
    });

    return NextResponse.json({
      success: true,
      data: { item: serializeMenuItem(item) },
    });
  } catch (err) {
    console.error("[events/menu POST]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al crear producto" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/events/[id]/menu — activar/desactivar barra en el cel
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const gate = await requireMenuEventAdmin(params.id);
    if (gate.error) return gate.error;

    const body = await request.json();
    const parsed = barEnabledPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const event = await prisma.event.update({
      where: { id: params.id },
      data: { barEnabled: parsed.data.barEnabled },
      select: { id: true, barEnabled: true },
    });

    return NextResponse.json({
      success: true,
      data: { event },
    });
  } catch (err) {
    console.error("[events/menu PATCH]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Error al actualizar la barra",
      },
      { status: 500 }
    );
  }
}