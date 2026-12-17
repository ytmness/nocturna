import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { menuReorderSchema } from "@/lib/validations/menu";
import { requireMenuEventAdmin } from "@/lib/bar/menu-admin";

export const dynamic = "force-dynamic";

/**
 * POST /api/events/[id]/menu/reorder — { orderedIds }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const gate = await requireMenuEventAdmin(params.id);
    if (gate.error) return gate.error;

    const body = await request.json();
    const parsed = menuReorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.errors[0]?.message || "Datos inválidos",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { orderedIds } = parsed.data;

    const existing = await prisma.menuItem.findMany({
      where: { eventId: params.id, id: { in: orderedIds } },
      select: { id: true },
    });
    if (existing.length !== orderedIds.length) {
      return NextResponse.json(
        { error: "Algunos productos no pertenecen a este evento" },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      orderedIds.map((id, index) =>
        prisma.menuItem.update({
          where: { id },
          data: { sortOrder: index },
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[events/menu reorder]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al reordenar" },
      { status: 500 }
    );
  }
}