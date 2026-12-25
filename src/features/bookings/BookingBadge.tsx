import type { BookingStatus } from "@/features/bookings/types";
import { Badge, type BadgeTone } from "@/shared/Badge";

export type { BookingStatus };

const tone: Record<BookingStatus, BadgeTone> = {
  held: "warn",
  pending: "warn",
  paid: "info",
  checked_in: "ok",
  cancelled: "neutral",
  no_show: "danger",
};

export const STATUS_LABELS: Record<BookingStatus, string> = {
  held: "Hold",
  pending: "Menunggu bayar",
  paid: "Lunas",
  cancelled: "Dibatalkan",
  checked_in: "Check-in",
  no_show: "No-show",
};

export function BookingBadge({ status }: { status: BookingStatus }) {
  return <Badge tone={tone[status]}>{STATUS_LABELS[status]}</Badge>;
}
