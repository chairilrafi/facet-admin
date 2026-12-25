import type {
  Booking,
  BookingPayload,
  BookingStats,
  Resource,
  Slot,
} from "@/features/bookings/types";
import { api } from "@/lib/api";

export interface BookingListResult {
  items: Booking[];
  total: number;
}

export type BookingKind = "tenant" | "console";

function basePath(kind: BookingKind): string {
  return kind === "console" ? "/api/console/v1/bookings" : "/api/tenant/v1/bookings";
}

export function bookingsKey(kind: BookingKind): string {
  return kind === "console" ? "console-bookings" : "bookings";
}

export function bookingStatsKey(kind: BookingKind): string {
  return `${bookingsKey(kind)}-stats`;
}

/**
 * Satu halaman booking — server-driven (`limit`/`offset`/`q`/`status`).
 * `siteId`/`from`/`to` hanya didukung endpoint tenant (console: status saja).
 */
export async function fetchBookings(params: {
  kind: BookingKind;
  page: number;
  pageSize: number;
  status?: string;
  search?: string;
  siteId?: string;
  from?: string;
  to?: string;
}): Promise<BookingListResult> {
  const { kind, page, pageSize, status, search, siteId, from, to } = params;
  const qs = new URLSearchParams({
    limit: String(pageSize),
    offset: String((page - 1) * pageSize),
  });
  if (status && status !== "semua") qs.set("status", status);
  if (search?.trim()) qs.set("q", search.trim());
  if (kind === "tenant") {
    if (siteId) qs.set("site_id", siteId);
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
  }

  const res = await api.get(`${basePath(kind)}?${qs.toString()}`);
  const data = res.data as Booking[] | { items?: Booking[]; total?: number } | null;
  const items = Array.isArray(data) ? data : (data?.items ?? []);
  const total = Array.isArray(data) ? items.length : (data?.total ?? items.length);
  return { items, total };
}

export async function fetchBookingStats(kind: BookingKind): Promise<BookingStats> {
  const res = await api.get(`${basePath(kind)}/stats`);
  return res.data as BookingStats;
}

export async function fetchBooking(kind: BookingKind, id: string): Promise<Booking> {
  const res = await api.get(`${basePath(kind)}/${encodeURIComponent(id)}`);
  return res.data as Booking;
}

export async function fetchResources(): Promise<Resource[]> {
  const res = await api.get("/api/tenant/v1/resources");
  const data = res.data as Resource[] | { items?: Resource[] } | null;
  return Array.isArray(data) ? data : (data?.items ?? []);
}

/** Slot milik satu resource (opsional) pada rentang RFC3339. */
export async function fetchResourceSlots(params: {
  resourceId?: string;
  from: string;
  to: string;
  status?: "open" | "closed";
}): Promise<Slot[]> {
  const qs = new URLSearchParams({ from: params.from, to: params.to });
  if (params.resourceId) qs.set("resource_id", params.resourceId);
  if (params.status) qs.set("status", params.status);
  const res = await api.get(`/api/tenant/v1/slots?${qs.toString()}`);
  const data = res.data as Slot[] | { items?: Slot[] } | null;
  return Array.isArray(data) ? data : (data?.items ?? []);
}

/** Booking manual (walk-in) — langsung lunas + QR siap check-in. */
export async function createBooking(values: BookingPayload): Promise<Booking> {
  const res = await api.post("/api/tenant/v1/bookings", values);
  return res.data as Booking;
}

export async function updateBooking(id: string, values: BookingPayload): Promise<Booking> {
  const res = await api.put(`/api/tenant/v1/bookings/${encodeURIComponent(id)}`, values);
  return res.data as Booking;
}

export async function checkinByQr(qr: string): Promise<Booking> {
  const res = await api.post("/api/tenant/v1/bookings/checkin", { qr });
  return res.data as Booking;
}

export async function checkinById(id: string): Promise<Booking> {
  const res = await api.post(`/api/tenant/v1/bookings/${encodeURIComponent(id)}/checkin`, {});
  return res.data as Booking;
}

export async function cancelBooking(id: string): Promise<Booking> {
  const res = await api.post(`/api/tenant/v1/bookings/${encodeURIComponent(id)}/cancel`, {});
  return res.data as Booking;
}
