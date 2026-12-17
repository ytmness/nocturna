import { NextResponse } from "next/server";
import { getSession, hasRole, type SessionUser } from "@/lib/auth/session";
import { userOwnsEvent } from "@/lib/auth/event-access";
import type { MenuItem } from "@prisma/client";

export function serializeMenuItem(item: MenuItem) {
  return {
    id: item.id,
    name: item.name,
    price: Number(item.price),
    imageUrl: item.imageUrl,
    category: item.category,
    isActive: item.isActive,
    isSoldOut: item.isSoldOut,
    sortOrder: item.sortOrder,
  };
}

export async function requireMenuEventAdmin(
  eventId: string
): Promise<
  | { user: SessionUser; error?: undefined }
  | { user?: undefined; error: NextResponse }
> {
  const user = await getSession();
  if (!user || !hasRole(user, ["ADMIN", "ORGANIZER"])) {
    return {
      error: NextResponse.json({ error: "No autorizado" }, { status: 403 }),
    };
  }
  if (!(await userOwnsEvent(user, eventId))) {
    return {
      error: NextResponse.json({ error: "No autorizado" }, { status: 403 }),
    };
  }
  return { user };
}