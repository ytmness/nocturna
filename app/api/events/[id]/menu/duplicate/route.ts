import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { menuDuplicateSchema } from "@/lib/validations/menu";
import {
  requireMenuEventAdmin,
  serializeMenuItem,
} from "@/lib/bar/menu-admin";

export const dynamic = "force-dynamic";

/**
 * POST /api/events/[id]/menu/duplicate — copiar ítems de otro evento (mismo organizador)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const gate = await requireMenuEventAdmin(params.id);
    if (gate.error) return gate.error;

    const body = await request.json();
    const parsed = menuDuplicateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { fromEventId } = parsed.data;
    if (fromEventId === params.id) {
      return NextResponse.json(
        { error: "Elige un evento distinto" },
        { status: 400 }
      );
    }

    const [target, source] = await Promise.all([
      prisma.event.findUnique({
        where: { id: params.id },
        select: { id: true, organizerId: true },
      }),
      prisma.event.findUnique({
        where: { id: fromEventId },
        select: { id: true, organizerId: true },
      }),
    ]);

    if (!target || !source) {
      return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
    }

    if (
      !target.organizerId ||
      target.organizerId !== source.organizerId
    ) {
      return NextResponse.json(
        { error: "Ambos eventos deben ser del mismo organizador" },
        { status: 403 }
      );
    }

    const sourceOwn = await requireMenuEventAdmin(fromEventId);
    if (sourceOwn.error) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const sourceItems = await prisma.menuItem.findMany({
      where: { eventId: fromEventId },
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
    });

    if (sourceItems.length === 0) {
      return NextResponse.json(
        { error: "El evento origen no tiene productos" },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      await tx.menuItem.deleteMany({ where: { eventId: params.id } });
      const rows = [];
      for (const item of sourceItems) {
        const row = await tx.menuItem.create({
          data: {
            eventId: params.id,
            name: item.name,
            price: item.price,
            imageUrl: item.imageUrl,
            category: item.category,
            isActive: item.isActive,
            isSoldOut: false,
            sortOrder: item.sortOrder,
          },
        });
        rows.push(row);
      }
      return rows;
    });

    return NextResponse.json({
      success: true,
      data: { items: created.map(serializeMenuItem), count: created.length },
    });
  } catch (err) {
    console.error("[events/menu duplicate]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al copiar menú" },
      { status: 500 }
    );
  }
}