import type { SessionUser } from "@/lib/auth/session";
import { userOwnsEvent } from "@/lib/auth/event-access";
import { hasStaffRole } from "@/lib/auth/permissions";

/** ADMIN, dueño del evento, o staff VENUE_MANAGER/SUPERVISOR del evento. */
export async function canManageBar(
  user: SessionUser | null,
  eventId: string
): Promise<boolean> {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (await userOwnsEvent(user, eventId)) return true;
  return hasStaffRole(user, ["VENUE_MANAGER", "SUPERVISOR"], { eventId });
}
