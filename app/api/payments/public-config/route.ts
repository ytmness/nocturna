import { NextResponse } from "next/server";
import {
  getDefaultPlatformFeePct,
  getPaymentsProvider,
  isStripePaymentsActive,
} from "@/lib/payments/codi-config";
import { isPeyMock } from "@/lib/payments/pey";

export const dynamic = "force-dynamic";

export async function GET() {
  const provider = getPaymentsProvider();
  return NextResponse.json({
    provider,
    stripeEnabled: isStripePaymentsActive(),
    codiMock: provider === "codi" && isPeyMock(),
    defaultFeePct: getDefaultPlatformFeePct(),
  });
}
