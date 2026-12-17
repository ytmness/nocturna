import type { BarOrderStatus } from "@prisma/client";

const NEXT: Partial<Record<BarOrderStatus, BarOrderStatus[]>> = {
  PENDING_PAYMENT: ["CANCELLED"],
  PAID: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function canTransition(
  from: BarOrderStatus,
  to: BarOrderStatus
): boolean {
  if (from === to) return false;
  return (NEXT[from] || []).includes(to);
}

export function timestampFor(
  status: BarOrderStatus
): "paidAt" | "preparingAt" | "readyAt" | "deliveredAt" | null {
  switch (status) {
    case "PAID":
      return "paidAt";
    case "PREPARING":
      return "preparingAt";
    case "READY":
      return "readyAt";
    case "DELIVERED":
      return "deliveredAt";
    default:
      return null;
  }
}
