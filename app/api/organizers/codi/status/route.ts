import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession, hasRole } from "@/lib/auth/session";
import { getOrganizerForUser } from "@/lib/auth/event-access";
import { isPeyMock } from "@/lib/payments/pey";
import { getPaymentsProvider } from "@/lib/payments/codi-config";
import {
  getEventEndAt,
  isEventClosed,
  unpaidCommissionPesos,
} from "@/lib/payments/event-close";
import { getUnpaidClosedCommissions } from "@/lib/payments/publish-gate";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSession();
    if (!user || !hasRole(user, ["ADMIN", "ORGANIZER"])) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const organizer = await getOrganizerForUser(user.id);
    if (!organizer) {
      return NextResponse.json({
        provider: getPaymentsProvider(),
        mock: isPeyMock(),
        hasOrganizer: false,
      });
    }

    const events = await prisma.event.findMany({
      where: { organizerId: organizer.id },
      select: {
        id: true,
        name: true,
        eventDate: true,
        eventTime: true,
        endDate: true,
        endTime: true,
        closedAt: true,
        settlementStatus: true,
        commissionAccruedPesos: true,
        commissionSettledPesos: true,
        commissionSettledAt: true,
        status: true,
      },
      orderBy: { eventDate: "desc" },
    });

    const eventSummaries = events.map((event) => {
      const unpaid = unpaidCommissionPesos(event);
      const closed = isEventClosed(event);
      return {
        id: event.id,
        name: event.name,
        status: event.status,
        closed,
        endsAt: getEventEndAt(event),
        closedAt: event.closedAt,
        settlementStatus: event.settlementStatus,
        accruedPesos: Number(event.commissionAccruedPesos || 0),
        settledPesos: Number(event.commissionSettledPesos || 0),
        unpaidPesos: unpaid,
        settledAt: event.commissionSettledAt,
      };
    });

    const blocked = await getUnpaidClosedCommissions(organizer.id);
    const pendingSettlement = await prisma.commissionSettlement.findFirst({
      where: { organizerId: organizer.id, status: "AWAITING_PAYMENT" },
      orderBy: { createdAt: "desc" },
      include: {
        charges: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    const pendingCharge = pendingSettlement?.charges[0] || null;

    return NextResponse.json({
      provider: getPaymentsProvider(),
      mock: isPeyMock(),
      hasOrganizer: true,
      account: {
        peyBankAccountId: organizer.peyBankAccountId,
        peyClabeLast4: organizer.peyClabeLast4,
        peyHolderName: organizer.peyHolderName,
        peyEntity: organizer.peyEntity,
        peyCodiStatus: organizer.peyCodiStatus,
        peyBankAccountError: organizer.peyBankAccountError,
      },
      events: eventSummaries,
      publishBlocked: blocked.length > 0,
      blockedEvents: blocked,
      pendingSettlement: pendingSettlement
        ? {
            id: pendingSettlement.id,
            eventId: pendingSettlement.eventId,
            amountPesos: Number(pendingSettlement.amountPesos),
            status: pendingSettlement.status,
            qrImage: pendingCharge?.qrImageBase64
              ? `data:image/png;base64,${pendingCharge.qrImageBase64}`
              : null,
            qrString: pendingCharge?.qrString || null,
            expiresAt: pendingCharge?.expiresAt || null,
            chargeId: pendingCharge?.id || null,
            mock: pendingCharge?.mock ?? isPeyMock(),
          }
        : null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al cargar CoDi";
    console.error("[organizers/codi/status]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
