import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getSession, hasRole } from "@/lib/auth/session";
import { getOrganizerForUser } from "@/lib/auth/event-access";
import { isPeyMock, registerBankAccount, getBankAccount } from "@/lib/payments/pey";

export const dynamic = "force-dynamic";

function isValidClabe(clabe: string): boolean {
  if (!/^\d{18}$/.test(clabe)) return false;
  const weights = [3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1, 3, 7];
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += (Number(clabe[i]) * weights[i]) % 10;
  }
  const expected = (10 - (sum % 10)) % 10;
  return expected === Number(clabe[17]);
}

export async function POST(request: NextRequest) {
  try {
    const user = await getSession();
    if (!user || !hasRole(user, ["ADMIN", "ORGANIZER"])) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }

    const organizer = await getOrganizerForUser(user.id);
    if (!organizer) {
      return NextResponse.json(
        { error: "Primero crea tu perfil de organizador." },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const clabe = typeof body.clabe === "string" ? body.clabe.replace(/\D/g, "") : "";
    const entity = body.entity === "PERSON" ? "PERSON" : "BUSINESS";
    const taxId =
      typeof body.taxId === "string"
        ? body.taxId.trim().toUpperCase()
        : undefined;
    const alias =
      (typeof body.alias === "string" && body.alias.trim()) ||
      organizer.businessName.slice(0, 40);

    if (!name || clabe.length !== 18) {
      return NextResponse.json(
        { error: "Necesitamos el nombre del titular y una CLABE de 18 dígitos." },
        { status: 400 }
      );
    }
    if (!isPeyMock() && !isValidClabe(clabe)) {
      return NextResponse.json(
        { error: "La CLABE no pasó el dígito verificador. Revísala." },
        { status: 400 }
      );
    }
    if (taxId && (taxId.length < 12 || taxId.length > 13)) {
      return NextResponse.json(
        { error: "El RFC debe tener 12 (empresa) o 13 (persona) caracteres." },
        { status: 400 }
      );
    }

    const registered = await registerBankAccount({
      alias,
      name,
      clabe,
      entity,
      taxId,
    });

    const updated = await prisma.organizer.update({
      where: { id: organizer.id },
      data: {
        peyBankAccountId: registered.id,
        peyClabeLast4: clabe.slice(-4),
        peyHolderName: name,
        peyEntity: entity,
        peyCodiStatus: registered.mock ? "MOCK_ACTIVE" : registered.codiStatus,
        peyBankAccountError: null,
        peyRegisteredAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        peyBankAccountId: updated.peyBankAccountId,
        peyClabeLast4: updated.peyClabeLast4,
        peyHolderName: updated.peyHolderName,
        peyEntity: updated.peyEntity,
        peyCodiStatus: updated.peyCodiStatus,
        mock: !!registered.mock,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al registrar la CLABE";
    console.error("[organizers/codi/bank-account]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const user = await getSession();
    if (!user || !hasRole(user, ["ADMIN", "ORGANIZER"])) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
    const organizer = await getOrganizerForUser(user.id);
    if (!organizer?.peyBankAccountId) {
      return NextResponse.json({ data: null });
    }

    if (
      organizer.peyBankAccountId &&
      organizer.peyCodiStatus &&
      organizer.peyCodiStatus !== "ACTIVE" &&
      organizer.peyCodiStatus !== "MOCK_ACTIVE" &&
      !isPeyMock()
    ) {
      try {
        const remote = await getBankAccount(organizer.peyBankAccountId);
        if (remote.codiStatus !== organizer.peyCodiStatus) {
          await prisma.organizer.update({
            where: { id: organizer.id },
            data: {
              peyCodiStatus: remote.codiStatus,
              peyBankAccountError: remote.errorMessage || null,
            },
          });
          organizer.peyCodiStatus = remote.codiStatus;
          organizer.peyBankAccountError = remote.errorMessage || null;
        }
      } catch (err) {
        console.error("[organizers/codi/bank-account] refresh", err);
      }
    }

    return NextResponse.json({
      data: {
        peyBankAccountId: organizer.peyBankAccountId,
        peyClabeLast4: organizer.peyClabeLast4,
        peyHolderName: organizer.peyHolderName,
        peyEntity: organizer.peyEntity,
        peyCodiStatus: organizer.peyCodiStatus,
        peyBankAccountError: organizer.peyBankAccountError,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al consultar la cuenta";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
