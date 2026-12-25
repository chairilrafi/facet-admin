import type { AxiosRequestConfig } from "axios";
import {
  auditLogs,
  type Booking,
  type BookingStatus,
  bookings,
  type ConsoleStats,
  contents,
  customerPackages,
  domains,
  instructions,
  ledger,
  type Package,
  type PaymentInstruction,
  type PaymentMode,
  type PaymentSettings,
  type Payout,
  packages,
  paymentSettings,
  payouts,
  promos,
  proofs,
  type Role,
  redemptions,
  resources,
  roleFromEmail,
  SESSION_KEY,
  sessions,
  sites,
  slotByKey,
  slots,
  type TenantSettings,
  type TenantStats,
  tenantSettings,
  tenants,
  theme,
  type User,
  uid,
  users,
} from "@/mock/data";

export interface MockResponse {
  status: number;
  data: unknown;
}

function ok(data: unknown, status = 200): MockResponse {
  return { status, data: { success: true, code: status, data } };
}

function fail(status: number, message: string): MockResponse {
  return { status, data: { success: false, code: status, message } };
}

function listOf<T>(items: T[]): { items: T[] } {
  return { items };
}

function paginate<T>(
  items: T[],
  params: URLSearchParams,
): { items: T[]; total: number; limit: number; offset: number } {
  const raw = Number(params.get("limit") ?? 0);
  const limit = raw > 0 ? Math.min(raw, 200) : 50;
  const offset = Math.max(0, Number(params.get("offset") ?? 0));
  return { items: items.slice(offset, offset + limit), total: items.length, limit, offset };
}

function matchesBookingQuery(booking: Booking, q: string): boolean {
  const needle = q.toLowerCase();
  return (
    booking.id.toLowerCase().includes(needle) ||
    booking.customer_name.toLowerCase().includes(needle) ||
    booking.customer_phone.toLowerCase().includes(needle) ||
    (booking.customer_email ?? "").toLowerCase().includes(needle) ||
    booking.resource_name.toLowerCase().includes(needle)
  );
}

/** Ringkasan booking untuk summary cards di atas tabel. */
function bookingStats(items: Booking[]) {
  const paid = items.filter((b) => b.status === "paid" || b.status === "checked_in");
  const pending = items.filter((b) => b.status === "pending" || b.status === "held");
  return {
    total: items.length,
    paid: paid.length,
    pending: pending.length,
    revenue: paid.reduce((s, b) => s + b.total, 0),
  };
}

/** Lengkapi booking dengan nama tenant (dipakai halaman detail). */
function enrichBooking(booking: Booking): Booking & { tenant_name: string | null } {
  const tenant = tenants.find((t) => t.id === booking.tenant_id);
  return { ...booking, tenant_name: tenant?.name ?? null };
}

function persistedRole(): Role | null {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw === "superadmin" || raw === "owner" || raw === "staff" ? raw : null;
}

/** Apakah ISO timestamp jatuh pada hari kalender yang sama dengan sekarang. */
function isToday(iso?: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/** Baca klaim `email` dari payload JWT tanpa verifikasi (mock saja). */
function decodeJwtEmail(token: string): string | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const email = (JSON.parse(json) as { email?: string }).email;
    return typeof email === "string" && email ? email.toLowerCase() : null;
  } catch {
    return null;
  }
}

function currentRole(params: URLSearchParams): Role {
  const headerRole = params.get("__role");
  return (headerRole as Role | null) ?? persistedRole() ?? "owner";
}

function tenantScope(role: Role): string | null {
  if (role === "superadmin") return null;
  return sessions[role].tenant_id;
}

function upsertSlotCapacity(booking: Booking, delta: number): void {
  const slot = slots.find((s) => s.id === booking.slot_id);
  if (slot) slot.cap_booked = Math.max(0, Math.min(slot.cap_total, slot.cap_booked + delta));
}

/* ------------------------------------------------------------------ */
/* Router                                                             */
/* ------------------------------------------------------------------ */

export function handleMock(method: string, rawUrl: string, body: unknown): MockResponse {
  const url = new URL(rawUrl, "http://mock.local");
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const params = url.searchParams;
  const role = currentRole(params);
  const scope = tenantScope(role);
  const m = method.toUpperCase();
  const payload = (body ?? {}) as Record<string, unknown>;

  /* ---------------- auth ---------------- */
  if (path === "/api/public/v1/auth/login" && m === "POST") {
    const email = String(payload.email ?? "");
    const password = String(payload.password ?? "");
    if (!email || password.length < 4) return fail(401, "Email atau password salah.");
    const nextRole = roleFromEmail(email);
    localStorage.setItem(SESSION_KEY, nextRole);
    return ok({
      tokens: { access_token: `mock.${nextRole}.token`, refresh_token: `mock.${nextRole}.refresh` },
      user: sessions[nextRole],
    });
  }

  if (path === "/api/public/v1/auth/forgot-password" && m === "POST") {
    const email = String(payload.email ?? "");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(400, "Invalid email");
    return ok({ sent: true });
  }

  if (path === "/api/public/v1/auth/reset-password" && m === "POST") {
    const token = String(payload.token ?? "");
    const password = String(payload.password ?? "");
    if (!token) return fail(400, "Invalid or expired reset token");
    if (password.length < 8) return fail(400, "Password must be at least 8 characters");
    return ok({ reset: true });
  }

  if (path === "/api/public/v1/auth/refresh" && m === "POST") {
    const r = persistedRole() ?? "owner";
    return ok({ access_token: `mock.${r}.token`, refresh_token: `mock.${r}.refresh` });
  }

  /* Google OAuth — backend asli: verifikasi ID token Google (JWT) lalu
     terbitkan pasangan token internal. Mock membaca klaim `email` dari
     payload JWT agar alur frontend identik dengan produksi. */
  if (path === "/api/public/v1/auth/google" && m === "POST") {
    const credential = String(payload.credential ?? "");
    if (!credential) return fail(400, "Kredensial Google tidak diterima.");
    const email = decodeJwtEmail(credential);
    if (!email) return fail(401, "ID token Google tidak valid.");
    /* Email yang belum terdaftar → 404, agar CMS mengarahkan ke /register. */
    const known =
      email.includes("super") ||
      email.includes("staff") ||
      email === sessions.owner.email ||
      email.endsWith("@padela.id") ||
      email.endsWith("@padelkuningan.id");
    if (!known) {
      return {
        status: 404,
        data: {
          success: false,
          code: 404,
          message: "No account is registered for this Google email",
          error: { code: "GOOGLE_ACCOUNT_NOT_REGISTERED" },
        },
      };
    }
    const nextRole = roleFromEmail(email);
    localStorage.setItem(SESSION_KEY, nextRole);
    return ok({
      tokens: { access_token: `mock.${nextRole}.token`, refresh_token: `mock.${nextRole}.refresh` },
      user: { ...sessions[nextRole], email },
    });
  }

  /* Register — backend asli membuat tenant + owner. Mock memakai role owner. */
  if (path === "/api/public/v1/auth/register" && m === "POST") {
    const email = String(payload.email ?? "");
    const password = String(payload.password ?? "");
    const credential = String(payload.google_credential ?? "");
    if (!email) return fail(400, "Email wajib diisi.");
    if (!password && !credential) {
      return fail(400, "A password or a Google credential is required");
    }
    if (password && password.length < 8) {
      return fail(400, "Password must be at least 8 characters");
    }
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return fail(409, "Email is already registered");
    }
    localStorage.setItem(SESSION_KEY, "owner");
    return ok(
      {
        tokens: { access_token: "mock.owner.token", refresh_token: "mock.owner.refresh" },
        user: { ...sessions.owner, email },
      },
      201,
    );
  }

  if (path === "/api/console/v1/auth/me" && m === "GET") {
    const session = sessions[role];
    return ok({ ...session, id: session.id });
  }

  /* ---------------- console: tenants ---------------- */
  if (path === "/api/console/v1/tenants" && m === "GET") {
    return ok(listOf(tenants));
  }
  if (path === "/api/console/v1/tenants" && m === "POST") {
    const name = String(payload.name ?? "Tenant Baru");
    const tenant = {
      id: uid("tnt"),
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name,
      vertical: String(payload.vertical ?? "other"),
      status: "trial" as const,
      template_id: String(payload.template_id ?? "sporty"),
      site_count: 0,
      resource_count: 0,
      created_at: new Date().toISOString(),
    };
    tenants.push(tenant);
    return ok(tenant, 201);
  }
  const tenantApprove = path.match(/^\/api\/console\/v1\/tenants\/([^/]+)\/approve$/);
  if (tenantApprove && m === "POST") {
    const t = tenants.find((x) => x.id === tenantApprove[1]);
    if (!t) return fail(404, "Tenant tidak ditemukan.");
    t.status = "active";
    return ok(t);
  }
  const tenantSuspend = path.match(/^\/api\/console\/v1\/tenants\/([^/]+)\/suspend$/);
  if (tenantSuspend && m === "POST") {
    const t = tenants.find((x) => x.id === tenantSuspend[1]);
    if (!t) return fail(404, "Tenant tidak ditemukan.");
    t.status = "suspended";
    return ok(t);
  }
  const tenantDetail = path.match(/^\/api\/console\/v1\/tenants\/([^/]+)$/);
  if (tenantDetail && m === "GET") {
    const t = tenants.find((x) => x.id === tenantDetail[1]);
    return t ? ok(t) : fail(404, "Tenant tidak ditemukan.");
  }
  if (tenantDetail && m === "DELETE") {
    const i = tenants.findIndex((x) => x.id === tenantDetail[1]);
    if (i < 0) return fail(404, "Tenant tidak ditemukan.");
    tenants.splice(i, 1);
    return ok({ deleted: true });
  }
  if (tenantDetail && m === "PUT") {
    const t = tenants.find((x) => x.id === tenantDetail[1]);
    if (!t) return fail(404, "Tenant tidak ditemukan.");
    Object.assign(t, payload);
    return ok(t);
  }

  /* ---------------- console: users / sites / domains ---------------- */
  if (path === "/api/console/v1/users" && m === "GET") {
    const tid = params.get("tenant_id");
    const roleFilter = params.get("role");
    const q = params.get("q")?.trim().toLowerCase();
    let items = users;
    if (tid) items = items.filter((u) => u.tenant_id === tid);
    if (roleFilter) items = items.filter((u) => u.role === roleFilter);
    if (q) items = items.filter((u) => u.email.toLowerCase().includes(q));
    return ok(listOf(items));
  }
  if (path === "/api/console/v1/sites" && m === "GET") {
    const tid = params.get("tenant_id");
    return ok(listOf(tid ? sites.filter((s) => s.tenant_id === tid) : sites));
  }
  if (path === "/api/console/v1/domains" && m === "GET") {
    return ok(listOf(domains));
  }
  const consoleDomainVerify = path.match(/^\/api\/console\/v1\/domains\/([^/]+)\/verify$/);
  if (consoleDomainVerify && m === "POST") {
    const d = domains.find((x) => x.domain === decodeURIComponent(consoleDomainVerify[1]));
    if (!d) return fail(404, "Domain tidak ditemukan.");
    d.status = "active";
    d.verified_at = new Date().toISOString();
    return ok(d);
  }

  /* ---------------- console: bookings ---------------- */
  if (path === "/api/console/v1/bookings/stats" && m === "GET") {
    return ok(bookingStats(bookings));
  }
  if (path === "/api/console/v1/bookings" && m === "GET") {
    const status = params.get("status");
    const tid = params.get("tenant_id");
    const q = params.get("q")?.trim();
    let items = bookings;
    if (status) items = items.filter((b) => b.status === status);
    if (tid) items = items.filter((b) => b.tenant_id === tid);
    if (q) items = items.filter((b) => matchesBookingQuery(b, q));
    return ok(paginate(items, params));
  }
  const consoleBookingId = path.match(/^\/api\/console\/v1\/bookings\/([^/]+)$/);
  if (consoleBookingId && m === "GET") {
    const booking = bookings.find((b) => b.id === consoleBookingId[1]);
    return booking ? ok(enrichBooking(booking)) : fail(404, "Booking tidak ditemukan.");
  }

  /* ---------------- tenant: sites ---------------- */
  if (path === "/api/tenant/v1/sites" && m === "GET") {
    return ok(listOf(sites.filter((s) => (scope ? s.tenant_id === scope : true))));
  }
  if (path === "/api/tenant/v1/sites" && m === "POST") {
    const site = {
      id: uid("ste"),
      tenant_id: scope ?? "tnt_padel",
      slug: String(payload.slug ?? "cabang-baru"),
      name: String(payload.name ?? "Cabang Baru"),
      address: String(payload.address ?? ""),
      city: String(payload.city ?? ""),
      phone: String(payload.phone ?? ""),
      is_primary: false,
      status: payload.status === "disabled" ? ("disabled" as const) : ("active" as const),
    };
    sites.push(site);
    return ok(site, 201);
  }
  const siteId = path.match(/^\/api\/tenant\/v1\/sites\/([^/]+)$/);
  if (siteId && m === "PUT") {
    const s = sites.find((x) => x.id === siteId[1]);
    if (!s) return fail(404, "Cabang tidak ditemukan.");
    Object.assign(s, payload);
    return ok(s);
  }
  if (siteId && m === "DELETE") {
    const i = sites.findIndex((x) => x.id === siteId[1]);
    if (i < 0) return fail(404, "Cabang tidak ditemukan.");
    sites.splice(i, 1);
    return ok({ deleted: true });
  }

  /* ---------------- tenant: resources ---------------- */
  if (path === "/api/tenant/v1/resources" && m === "GET") {
    return ok(listOf(resources.filter((r) => (scope ? r.tenant_id === scope : true))));
  }
  if (path === "/api/tenant/v1/resources" && m === "POST") {
    const resource = {
      id: uid("res"),
      tenant_id: scope ?? "tnt_padel",
      site_id: String(payload.site_id ?? ""),
      type: String(payload.type ?? "court") as (typeof resources)[number]["type"],
      name: String(payload.name ?? "Resource Baru"),
      capacity: Number(payload.capacity ?? 1),
      duration_min: Number(payload.duration_min ?? 60),
      price: Number(payload.price ?? 0),
      is_active: true,
    };
    resources.push(resource);
    return ok(resource, 201);
  }
  const resourceId = path.match(/^\/api\/tenant\/v1\/resources\/([^/]+)$/);
  if (resourceId && m === "PUT") {
    const r = resources.find((x) => x.id === resourceId[1]);
    if (!r) return fail(404, "Resource tidak ditemukan.");
    Object.assign(r, payload);
    return ok(r);
  }
  if (resourceId && m === "DELETE") {
    const i = resources.findIndex((x) => x.id === resourceId[1]);
    if (i < 0) return fail(404, "Resource tidak ditemukan.");
    resources.splice(i, 1);
    return ok({ deleted: true });
  }

  /* ---------------- tenant: slots ---------------- */
  if (path === "/api/tenant/v1/slots" && m === "GET") {
    const from = params.get("from");
    const to = params.get("to");
    const site = params.get("site_id");
    const resource = params.get("resource_id");
    let items = slots.filter((s) => (scope ? s.tenant_id === scope : true));
    if (from) items = items.filter((s) => s.start_at >= from);
    if (to) items = items.filter((s) => s.start_at <= to);
    if (site) items = items.filter((s) => s.site_id === site);
    if (resource) items = items.filter((s) => s.resource_id === resource);
    const status = params.get("status");
    if (status) items = items.filter((s) => s.status === status);
    return ok(listOf(items));
  }
  if (path === "/api/tenant/v1/slots/generate" && m === "POST") {
    const resourceId = String(payload.resource_id ?? "");
    const date = String(payload.date ?? "");
    const startHour = Number(payload.start_hour ?? 8);
    const endHour = Number(payload.end_hour ?? 22);
    const res = resources.find((r) => r.id === resourceId);
    if (!res) return fail(404, "Resource tidak ditemukan.");
    if (endHour <= startHour) return fail(400, "Jam selesai harus lebih besar dari jam mulai.");
    const base = new Date(`${date}T00:00:00`);
    const dayStart = Math.round((base.getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
    let created = 0;
    for (let hour = startHour; hour < endHour; hour += 1) {
      const key = `${res.id}:${dayStart}:${hour}`;
      if (slotByKey.has(key)) continue;
      const slot = {
        id: uid("slt"),
        tenant_id: res.tenant_id,
        site_id: res.site_id,
        resource_id: res.id,
        start_at: new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour).toISOString(),
        end_at: new Date(
          base.getFullYear(),
          base.getMonth(),
          base.getDate(),
          hour + 1,
        ).toISOString(),
        cap_total: res.capacity,
        cap_booked: 0,
        status: "open" as const,
      };
      slots.push(slot);
      slotByKey.set(key, slot);
      created += 1;
    }
    return ok({ created });
  }
  const slotId = path.match(/^\/api\/tenant\/v1\/slots\/([^/]+)$/);
  if (slotId && m === "PUT") {
    const s = slots.find((x) => x.id === slotId[1]);
    if (!s) return fail(404, "Slot tidak ditemukan.");
    if (payload.status === "open" || payload.status === "closed") s.status = payload.status;
    if (payload.cap_total !== undefined) s.cap_total = Number(payload.cap_total);
    return ok(s);
  }
  if (slotId && m === "DELETE") {
    const i = slots.findIndex((x) => x.id === slotId[1]);
    if (i < 0) return fail(404, "Slot tidak ditemukan.");
    slots.splice(i, 1);
    return ok({ deleted: true });
  }

  /* ---------------- tenant: bookings ---------------- */
  if (path === "/api/tenant/v1/bookings/stats" && m === "GET") {
    return ok(bookingStats(bookings.filter((b) => (scope ? b.tenant_id === scope : true))));
  }
  if (path === "/api/tenant/v1/bookings" && m === "POST") {
    const slot = slots.find((sl) => sl.id === String(payload.slot_id ?? ""));
    if (!slot) return fail(404, "Slot not found");
    const name = String(payload.customer_name ?? "").trim();
    if (!name) return fail(400, "Validation failed on field 'customer_name'");
    const wa = String(payload.customer_wa ?? "").trim();
    if (!wa) return fail(400, "Validation failed on field 'customer_wa'");
    const email = String(payload.customer_email ?? "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return fail(400, "Validation failed on field 'customer_email'");
    }
    const rawNotes = String(payload.notes ?? "").trim();
    if (rawNotes.length > 500) return fail(400, "Validation failed on field 'notes'");
    const notes = rawNotes || null;
    if (slot.status !== "open" || slot.cap_booked >= slot.cap_total) {
      return fail(409, "Slot is full");
    }
    if (new Date(slot.start_at).getTime() <= Date.now()) {
      return fail(409, "Slot has already started");
    }
    const resource = resources.find((r) => r.id === slot.resource_id);
    slot.cap_booked += 1;
    const booking: Booking = {
      id: uid("bkg"),
      tenant_id: slot.tenant_id,
      site_id: slot.site_id,
      site_name: sites.find((st) => st.id === slot.site_id)?.name ?? null,
      slot_id: slot.id,
      resource_id: slot.resource_id,
      resource_name: resource?.name ?? "Resource",
      customer_name: name,
      customer_phone: wa,
      customer_email: email,
      notes,
      status: "paid",
      qr_token: `QR-${Math.floor(Math.random() * 900000 + 100000)}`,
      total: resource?.price ?? 200000,
      start_at: slot.start_at,
      end_at: slot.end_at,
      hold_expires_at: null,
      created_at: new Date().toISOString(),
    };
    bookings.push(booking);
    return ok(booking, 201);
  }
  if (path === "/api/tenant/v1/bookings" && m === "GET") {
    const status = params.get("status");
    const site = params.get("site_id");
    const from = params.get("from");
    const to = params.get("to");
    const q = params.get("q")?.trim();
    let items = bookings.filter((b) => (scope ? b.tenant_id === scope : true));
    if (status) items = items.filter((b) => b.status === status);
    if (site) {
      const siteId = sites.find((st) => st.id === site || st.slug === site)?.id ?? site;
      items = items.filter((b) => b.site_id === siteId);
    }
    if (q) items = items.filter((b) => matchesBookingQuery(b, q));
    /* Rentang berbasis `start_at` (ISO UTC) — perbandingan string aman untuk
       format ISO yang seragam. Tanpa ini, `limit` akan memotong dari ujung
       terbaru sehingga jendela yang diminta dashboard bisa kosong. */
    if (from) items = items.filter((b) => b.start_at >= from);
    if (to) items = items.filter((b) => b.start_at <= to);
    items = [...items].sort((a, b) => (a.start_at < b.start_at ? 1 : -1));
    return ok(paginate(items, params));
  }
  if (path === "/api/tenant/v1/bookings/checkin" && m === "POST") {
    const qr = String(payload.qr ?? "").trim();
    const booking = bookings.find((b) => b.qr_token === qr);
    if (!booking) return fail(404, "Token QR tidak dikenal.");
    if (booking.status !== "paid") return fail(409, "Booking belum lunas atau sudah check-in.");
    booking.status = "checked_in";
    return ok(booking);
  }
  const bookingCheckin = path.match(/^\/api\/tenant\/v1\/bookings\/([^/]+)\/checkin$/);
  if (bookingCheckin && m === "POST") {
    const booking = bookings.find((b) => b.id === bookingCheckin[1]);
    if (!booking) return fail(404, "Booking tidak ditemukan.");
    booking.status = "checked_in";
    return ok(booking);
  }
  const bookingCancel = path.match(/^\/api\/tenant\/v1\/bookings\/([^/]+)\/cancel$/);
  if (bookingCancel && m === "POST") {
    const booking = bookings.find((b) => b.id === bookingCancel[1]);
    if (!booking) return fail(404, "Booking tidak ditemukan.");
    if (booking.status === "cancelled" || booking.status === "checked_in") {
      return fail(409, "Booking tidak bisa dibatalkan.");
    }
    booking.status = "cancelled";
    upsertSlotCapacity(booking, -1);
    return ok(booking);
  }
  const bookingId = path.match(/^\/api\/tenant\/v1\/bookings\/([^/]+)$/);
  if (bookingId && m === "GET") {
    const booking = bookings.find((b) => b.id === bookingId[1]);
    return booking ? ok(enrichBooking(booking)) : fail(404, "Booking tidak ditemukan.");
  }
  if (bookingId && m === "PUT") {
    const booking = bookings.find((b) => b.id === bookingId[1]);
    if (!booking) return fail(404, "Booking not found");
    if (booking.status === "cancelled") return fail(409, "Booking is cancelled");
    const name = String(payload.customer_name ?? "").trim();
    if (!name) return fail(400, "Validation failed on field 'customer_name'");
    const wa = String(payload.customer_wa ?? "").trim();
    if (!wa) return fail(400, "Validation failed on field 'customer_wa'");
    const email = String(payload.customer_email ?? "").trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return fail(400, "Validation failed on field 'customer_email'");
    }
    const rawNotes = String(payload.notes ?? "").trim();
    if (rawNotes.length > 500) return fail(400, "Validation failed on field 'notes'");
    const nextSlotId = String(payload.slot_id ?? "");
    const nextSlot = slots.find((sl) => sl.id === nextSlotId);
    if (!nextSlot) return fail(404, "Slot not found");
    if (nextSlot.tenant_id !== booking.tenant_id || nextSlot.site_id !== booking.site_id) {
      return fail(404, "Slot not found");
    }
    if (nextSlot.id !== booking.slot_id) {
      if (booking.status === "checked_in" || booking.status === "no_show") {
        return fail(409, "A finished booking cannot be moved to another slot");
      }
      if (nextSlot.status !== "open" || nextSlot.cap_booked >= nextSlot.cap_total) {
        return fail(409, "Slot is full");
      }
      if (new Date(nextSlot.start_at).getTime() <= Date.now()) {
        return fail(409, "Slot has already started");
      }
      upsertSlotCapacity(booking, -1);
      booking.slot_id = nextSlot.id;
      booking.resource_id = nextSlot.resource_id;
      const nextResource = resources.find((r) => r.id === nextSlot.resource_id);
      booking.resource_name = nextResource?.name ?? "Resource";
      booking.start_at = nextSlot.start_at;
      booking.end_at = nextSlot.end_at;
      booking.total = nextResource?.price ?? 200000;
      nextSlot.cap_booked += 1;
    }
    booking.customer_name = name;
    booking.customer_phone = wa;
    booking.customer_email = email;
    booking.notes = rawNotes || null;
    return ok(enrichBooking(booking));
  }

  /* ---------------- tenant: users ---------------- */
  if (path === "/api/tenant/v1/users" && m === "GET") {
    return ok(listOf(users.filter((u) => (scope ? u.tenant_id === scope : true))));
  }
  if (path === "/api/tenant/v1/users" && m === "POST") {
    if (users.some((u) => u.email.toLowerCase() === String(payload.email ?? "").toLowerCase())) {
      return fail(409, "Email sudah dipakai.");
    }
    const user: User = {
      id: uid("usr"),
      tenant_id: scope ?? "tnt_padel",
      site_id: (payload.site_id as string | null) ?? null,
      email: String(payload.email ?? ""),
      name: String(payload.name ?? ""),
      role: (payload.role as Role) ?? "staff",
      is_active: true,
      created_at: new Date().toISOString(),
    };
    users.push(user);
    return ok(user, 201);
  }
  const userId = path.match(/^\/api\/tenant\/v1\/users\/([^/]+)$/);
  if (userId && m === "PUT") {
    const u = users.find((x) => x.id === userId[1]);
    if (!u) return fail(404, "User tidak ditemukan.");
    if (payload.name !== undefined) u.name = String(payload.name);
    if (payload.role !== undefined) u.role = payload.role as Role;
    if (payload.site_id !== undefined) u.site_id = (payload.site_id as string | null) ?? null;
    if (payload.is_active !== undefined) u.is_active = Boolean(payload.is_active);
    return ok(u);
  }
  if (userId && m === "DELETE") {
    const i = users.findIndex((x) => x.id === userId[1]);
    if (i < 0) return fail(404, "User tidak ditemukan.");
    users.splice(i, 1);
    return ok({ deleted: true });
  }
  const userReset = path.match(/^\/api\/tenant\/v1\/users\/([^/]+)\/reset-password$/);
  if (userReset && m === "POST") {
    const np = String(payload.new_password ?? payload.password ?? "");
    if (np.length < 8) return fail(400, "Password minimal 8 karakter.");
    return ok({ reset: true });
  }

  /* ---------------- tenant: domains ---------------- */
  if (path === "/api/tenant/v1/domains" && m === "GET") {
    return ok(listOf(domains.filter((d) => (scope ? d.tenant_id === scope : true))));
  }
  if (path === "/api/tenant/v1/domains" && m === "POST") {
    const value = String(payload.domain ?? "").trim();
    if (!value) return fail(400, "Domain wajib diisi.");
    if (domains.some((d) => d.domain === value)) return fail(409, "Domain sudah terdaftar.");
    const domain = {
      id: uid("dom"),
      tenant_id: scope ?? "tnt_padel",
      domain: value,
      status: "pending" as const,
      verified_at: null,
      created_at: new Date().toISOString(),
    };
    domains.push(domain);
    return ok(domain, 201);
  }
  const tenantDomainVerify = path.match(/^\/api\/tenant\/v1\/domains\/([^/]+)\/verify$/);
  if (tenantDomainVerify && m === "POST") {
    const d = domains.find((x) => x.domain === decodeURIComponent(tenantDomainVerify[1]));
    if (!d) return fail(404, "Domain tidak ditemukan.");
    d.status = "active";
    d.verified_at = new Date().toISOString();
    return ok(d);
  }
  const tenantDomain = path.match(/^\/api\/tenant\/v1\/domains\/([^/]+)$/);
  if (tenantDomain && m === "DELETE") {
    const i = domains.findIndex((x) => x.domain === decodeURIComponent(tenantDomain[1]));
    if (i < 0) return fail(404, "Domain tidak ditemukan.");
    domains.splice(i, 1);
    return ok({ deleted: true });
  }

  /* ---------------- tenant: content + theme ---------------- */
  if (path === "/api/tenant/v1/content" && m === "GET") {
    return ok(contents);
  }
  if (path === "/api/tenant/v1/content" && m === "PUT") {
    const section = String(payload.section ?? "");
    const existing = contents.find((c) => c.section === section);
    if (existing) {
      existing.data = (payload.data as Record<string, unknown>) ?? existing.data;
      if (payload.enabled !== undefined) existing.enabled = Boolean(payload.enabled);
    } else {
      contents.push({
        section: section as (typeof contents)[number]["section"],
        data: (payload.data as Record<string, unknown>) ?? {},
        enabled: payload.enabled === undefined ? true : Boolean(payload.enabled),
      });
    }
    return ok(existing ?? contents[contents.length - 1]);
  }
  if (path === "/api/tenant/v1/theme" && m === "GET") {
    return ok(theme);
  }
  if (path === "/api/tenant/v1/theme" && m === "PUT") {
    if (payload.template_id !== undefined)
      theme.template_id = payload.template_id as typeof theme.template_id;
    if (payload.primary_color !== undefined) theme.primary_color = String(payload.primary_color);
    if (payload.font !== undefined) theme.font = String(payload.font);
    if (payload.logo_url !== undefined)
      theme.logo_url = (payload.logo_url as string | null) ?? null;
    return ok(theme);
  }

  /* ---------------- tenant: payment ---------------- */
  if (path === "/api/tenant/v1/payment/settings" && m === "GET") {
    const tid = scope ?? "tnt_padel";
    const base: PaymentSettings = paymentSettings[tid] ?? {
      tenant_id: tid,
      tenant_mode: "manual",
      site_id: null,
      site_mode: null,
      effective_mode: "manual",
      merchant_ref: null,
      platform_fee_percent: 0,
    };
    return ok(base);
  }
  if (path === "/api/tenant/v1/payment/settings" && m === "PUT") {
    const tid = scope ?? "tnt_padel";
    const current = paymentSettings[tid] ?? {
      tenant_id: tid,
      tenant_mode: "manual",
      site_id: null,
      site_mode: null,
      effective_mode: "manual",
      merchant_ref: null,
      platform_fee_percent: 0,
    };
    if (payload.payment_mode !== undefined) {
      current.tenant_mode = payload.payment_mode as PaymentSettings["tenant_mode"];
      current.site_mode = null;
      current.effective_mode = current.tenant_mode;
    }
    if (payload.merchant_ref !== undefined)
      current.merchant_ref = (payload.merchant_ref as string | null) ?? null;
    if (payload.platform_fee_percent !== undefined)
      current.platform_fee_percent = Number(payload.platform_fee_percent);
    paymentSettings[tid] = current;
    return ok(current);
  }

  const instructionScope = () => instructions.filter((i) => i.tenant_id === (scope ?? "tnt_padel"));
  if (path === "/api/tenant/v1/payment/instructions" && m === "GET") {
    return ok(listOf(instructionScope()));
  }
  if (path === "/api/tenant/v1/payment/instructions" && m === "POST") {
    const item: PaymentInstruction = {
      id: uid("ins"),
      tenant_id: scope ?? "tnt_padel",
      site_id: (payload.site_id as string | null) ?? null,
      method: (payload.method as PaymentInstruction["method"]) ?? "bank",
      label: String(payload.label ?? "Instruksi"),
      account_no: (payload.account_no as string | null) ?? null,
      account_name: (payload.account_name as string | null) ?? null,
      qr_image_url: (payload.qr_image_url as string | null) ?? null,
      note: (payload.note as string | null) ?? null,
      is_active: payload.is_active === undefined ? true : Boolean(payload.is_active),
      sort_order: Number(payload.sort_order ?? instructions.length + 1),
    };
    instructions.push(item);
    return ok(item, 201);
  }
  const instructionId = path.match(/^\/api\/tenant\/v1\/payment\/instructions\/([^/]+)$/);
  if (instructionId && m === "PUT") {
    const item = instructions.find((i) => i.id === instructionId[1]);
    if (!item) return fail(404, "Instruksi tidak ditemukan.");
    Object.assign(item, {
      method: payload.method ?? item.method,
      label: payload.label ?? item.label,
      account_no: payload.account_no ?? item.account_no,
      account_name: payload.account_name ?? item.account_name,
      qr_image_url: payload.qr_image_url ?? item.qr_image_url,
      note: payload.note ?? item.note,
      is_active: payload.is_active === undefined ? item.is_active : Boolean(payload.is_active),
      sort_order: payload.sort_order === undefined ? item.sort_order : Number(payload.sort_order),
    });
    return ok(item);
  }
  if (instructionId && m === "DELETE") {
    const i = instructions.findIndex((x) => x.id === instructionId[1]);
    if (i < 0) return fail(404, "Instruksi tidak ditemukan.");
    instructions.splice(i, 1);
    return ok({ success: true });
  }

  if (path === "/api/tenant/v1/payment/proofs" && m === "GET") {
    const status = params.get("status");
    let items = proofs;
    if (status) items = items.filter((p) => p.status === status);
    return ok(listOf(items));
  }
  const proofApprove = path.match(/^\/api\/tenant\/v1\/payment\/proofs\/([^/]+)\/approve$/);
  if (proofApprove && m === "POST") {
    const proof = proofs.find((p) => p.id === proofApprove[1]);
    if (!proof) return fail(404, "Bukti tidak ditemukan.");
    proof.status = "approved";
    proof.reviewed_by = "usr_owner";
    proof.reviewed_at = new Date().toISOString();
    const booking = bookings.find((b) => b.id === proof.booking_id);
    if (booking) {
      booking.status = "paid";
      booking.qr_token = booking.qr_token ?? `QR-${Math.floor(Math.random() * 900000 + 100000)}`;
    }
    return ok({ proof, qr_token: booking?.qr_token ?? null });
  }
  const proofReject = path.match(/^\/api\/tenant\/v1\/payment\/proofs\/([^/]+)\/reject$/);
  if (proofReject && m === "POST") {
    const proof = proofs.find((p) => p.id === proofReject[1]);
    if (!proof) return fail(404, "Bukti tidak ditemukan.");
    proof.status = "rejected";
    proof.reviewed_by = "usr_owner";
    proof.reviewed_at = new Date().toISOString();
    proof.review_note = String(payload.note ?? "Bukti tidak valid.");
    return ok(proof);
  }

  if (path === "/api/tenant/v1/payment/ledger" && m === "GET") {
    const balance = ledger.reduce(
      (acc, e) => ({ gross: acc.gross + e.gross, fee: acc.fee + e.fee, net: acc.net + e.net }),
      { gross: 0, fee: 0, net: 0 },
    );
    return ok({ balance, items: ledger, total: ledger.length });
  }
  if (path === "/api/tenant/v1/payment/payouts" && m === "GET") {
    return ok(listOf(payouts.filter((p) => (scope ? p.tenant_id === scope : true))));
  }
  if (path === "/api/tenant/v1/payment/payouts" && m === "POST") {
    const tid = scope ?? "tnt_padel";
    const balance = ledger.reduce(
      (acc, e) => ({ gross: acc.gross + e.gross, fee: acc.fee + e.fee, net: acc.net + e.net }),
      { gross: 0, fee: 0, net: 0 },
    );
    if (balance.net < 10000) {
      return fail(409, "Saldo tersedia belum mencapai batas minimum penarikan.");
    }
    const payout: Payout = {
      id: uid("po"),
      tenant_id: tid,
      period_start: null,
      period_end: null,
      gross: balance.gross,
      fee: balance.fee,
      net: balance.net,
      status: "pending",
      transfer_ref: null,
      paid_at: null,
      note: (payload.note as string | null) ?? null,
      requested_by: "usr_owner",
      requested_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    payouts.push(payout);
    return ok(payout, 201);
  }

  /* ---------------- tenant: onboarding ---------------- */
  if (path === "/api/tenant/v1/onboarding" && m === "GET") {
    return ok({
      step: Number(localStorage.getItem("booking.mock.onboarding") ?? 0),
      checklist: {
        resource: resources.some((r) => r.tenant_id === (scope ?? "tnt_padel")),
        slot: slots.some((sl) => sl.tenant_id === (scope ?? "tnt_padel")),
        payment: instructions.some((i) => i.tenant_id === (scope ?? "tnt_padel")),
        published: true,
      },
    });
  }
  if (path === "/api/tenant/v1/onboarding" && m === "PUT") {
    const step = Number(payload.step ?? 0);
    if (!Number.isInteger(step) || step < 0 || step > 4) {
      return fail(400, "step must be between 0 and 4");
    }
    localStorage.setItem("booking.mock.onboarding", String(step));
    return ok({
      step,
      checklist: {
        resource: resources.some((r) => r.tenant_id === (scope ?? "tnt_padel")),
        slot: slots.some((sl) => sl.tenant_id === (scope ?? "tnt_padel")),
        payment: instructions.some((i) => i.tenant_id === (scope ?? "tnt_padel")),
        published: true,
      },
    });
  }

  /* ---------------- tenant: settings ---------------- */
  if (path === "/api/tenant/v1/settings" && m === "GET") {
    const tid = scope ?? "tnt_padel";
    const s = tenantSettings[tid] ?? tenantSettings.tnt_padel;
    return ok(s);
  }
  if (path === "/api/tenant/v1/settings" && m === "PUT") {
    const tid = scope ?? "tnt_padel";
    const s = tenantSettings[tid] ?? tenantSettings.tnt_padel;
    if (payload.name !== undefined) s.name = String(payload.name);
    if (payload.phone !== undefined) s.phone = (payload.phone as string | null) ?? null;
    if (payload.address !== undefined) s.address = (payload.address as string | null) ?? null;
    if (payload.description !== undefined)
      s.description = (payload.description as string | null) ?? null;
    if (payload.logo_url !== undefined) s.logo_url = (payload.logo_url as string | null) ?? null;
    if (payload.timezone !== undefined) s.timezone = String(payload.timezone);
    if (payload.opening_hours !== undefined) {
      s.opening_hours = (payload.opening_hours ?? {}) as TenantSettings["opening_hours"];
    }
    return ok(s);
  }

  /* ---------------- console: tenant payment mapping ---------------- */
  const tenantPayment = path.match(/^\/api\/console\/v1\/tenants\/([^/]+)\/payment$/);
  if (tenantPayment && m === "GET") {
    const tid = tenantPayment[1];
    const ps = paymentSettings[tid];
    if (ps) return ok(ps);
    return ok({
      tenant_id: tid,
      payment_mode: "manual",
      merchant_ref: null,
      platform_fee_percent: 0,
    });
  }
  if (tenantPayment && m === "PUT") {
    const tid = tenantPayment[1];
    const ps: PaymentSettings = paymentSettings[tid] ?? {
      tenant_id: tid,
      tenant_mode: "manual",
      site_id: null,
      site_mode: null,
      effective_mode: "manual",
      merchant_ref: null,
      platform_fee_percent: 0,
    };
    if (payload.payment_mode) {
      ps.tenant_mode = payload.payment_mode as PaymentMode;
      ps.effective_mode = ps.tenant_mode;
    }
    if (payload.merchant_ref !== undefined)
      ps.merchant_ref = (payload.merchant_ref as string | null) ?? null;
    if (payload.platform_fee_percent !== undefined)
      ps.platform_fee_percent = Number(payload.platform_fee_percent);
    paymentSettings[tid] = ps;
    auditLogs.unshift({
      id: uid("aud"),
      actor_id: "usr_super",
      actor_email: "superadmin@facet.app",
      actor_role: "superadmin",
      tenant_id: tid,
      action: "tenant.payment.update",
      entity: "tenant",
      entity_id: tid,
      metadata: {
        payment_mode: ps.tenant_mode,
        merchant_ref: ps.merchant_ref,
        platform_fee_percent: ps.platform_fee_percent,
      },
      ip: "127.0.0.1",
      created_at: new Date().toISOString(),
    });
    return ok(ps);
  }

  /* ---------------- console: audit logs ---------------- */
  if (path === "/api/console/v1/audit-logs" && m === "GET") {
    const action = params.get("action");
    const tid = params.get("tenant_id");
    const q = params.get("q")?.trim().toLowerCase();
    let items = auditLogs;
    if (action) items = items.filter((a) => a.action === action);
    if (tid) items = items.filter((a) => a.tenant_id === tid);
    if (q)
      items = items.filter(
        (a) =>
          (a.actor_email ?? "").toLowerCase().includes(q) ||
          (a.entity_id ?? "").toLowerCase().includes(q) ||
          a.action.toLowerCase().includes(q),
      );
    return ok(listOf(items));
  }

  /* ---------------- console: payouts ---------------- */
  if (path === "/api/console/v1/payouts" && m === "GET") {
    const tid = params.get("tenant_id");
    return ok(listOf(tid ? payouts.filter((p) => p.tenant_id === tid) : payouts));
  }
  if (path === "/api/console/v1/payouts" && m === "POST") {
    const tid = String(payload.tenant_id ?? "");
    const tenant = tenants.find((t) => t.id === tid);
    if (!tenant) return fail(404, "Tenant tidak ditemukan.");
    const payout: Payout = {
      id: uid("po"),
      tenant_id: tid,
      period_start: (payload.period_start as string | null) ?? null,
      period_end: (payload.period_end as string | null) ?? null,
      gross: 0,
      fee: 0,
      net: 0,
      status: "pending",
      transfer_ref: null,
      paid_at: null,
      note: (payload.note as string | null) ?? null,
      requested_by: null,
      requested_at: null,
      created_at: new Date().toISOString(),
    };
    payouts.push(payout);
    return ok(payout, 201);
  }
  const payoutPaid = path.match(/^\/api\/console\/v1\/payouts\/([^/]+)\/paid$/);
  if (payoutPaid && m === "POST") {
    const p = payouts.find((x) => x.id === payoutPaid[1]);
    if (!p) return fail(404, "Payout tidak ditemukan.");
    p.status = "paid";
    p.transfer_ref = String(payload.transfer_ref ?? "TRF-MANUAL");
    p.paid_at = new Date().toISOString();
    return ok(p);
  }

  /* ---------------- tenant: promo ---------------- */
  if (path === "/api/tenant/v1/promos" && m === "GET") {
    return ok(listOf(promos.filter((p) => (scope ? p.tenant_id === scope : true))));
  }
  if (path === "/api/tenant/v1/promos/redemptions" && m === "GET") {
    return ok(listOf(redemptions));
  }
  if (path === "/api/tenant/v1/promos" && m === "POST") {
    const promo = {
      id: uid("promo"),
      tenant_id: scope ?? "tnt_padel",
      kind: (payload.kind as "voucher" | "promo") ?? "voucher",
      code: (payload.code as string | null) ?? null,
      name: String(payload.name ?? "Promo"),
      discount_type: (payload.discount_type as "percent" | "amount") ?? "amount",
      discount_value: Number(payload.discount_value ?? 0),
      max_discount: Number(payload.max_discount ?? 0),
      min_spend: Number(payload.min_spend ?? 0),
      applies_to: (payload.applies_to as "all" | "resource" | "site" | "type") ?? "all",
      applies_ref: (payload.applies_ref as string | null) ?? null,
      max_uses: Number(payload.max_uses ?? 0),
      max_uses_per_customer: Number(payload.max_uses_per_customer ?? 0),
      valid_from: (payload.valid_from as string | null) ?? null,
      valid_until: (payload.valid_until as string | null) ?? null,
      status: (payload.status as "active" | "paused" | "expired") ?? "active",
      used_count: 0,
    };
    promos.push(promo);
    return ok(promo, 201);
  }
  const promoId = path.match(/^\/api\/tenant\/v1\/promos\/([^/]+)$/);
  if (promoId && m === "GET") {
    const p = promos.find((x) => x.id === promoId[1]);
    return p ? ok(p) : fail(404, "Promo tidak ditemukan.");
  }
  if (promoId && m === "PUT") {
    const p = promos.find((x) => x.id === promoId[1]);
    if (!p) return fail(404, "Promo tidak ditemukan.");
    Object.assign(p, payload);
    return ok(p);
  }
  if (promoId && m === "DELETE") {
    const i = promos.findIndex((x) => x.id === promoId[1]);
    if (i < 0) return fail(404, "Promo tidak ditemukan.");
    promos.splice(i, 1);
    return ok({ success: true });
  }

  /* ---------------- tenant: membership ---------------- */
  if (path === "/api/tenant/v1/packages" && m === "GET") {
    return ok(listOf(packages.filter((p) => (scope ? p.tenant_id === scope : true))));
  }
  if (path === "/api/tenant/v1/packages" && m === "POST") {
    const item: Package = {
      id: uid("pkg"),
      tenant_id: scope ?? "tnt_padel",
      name: String(payload.name ?? "Paket"),
      type: String(payload.type ?? "session"),
      description: (payload.description as string | null) ?? null,
      credit_total: Number(payload.credit_total ?? 1),
      price: Number(payload.price ?? 0),
      valid_days: Number(payload.valid_days ?? 30),
      is_active: payload.is_active === undefined ? true : Boolean(payload.is_active),
      created_at: new Date().toISOString(),
    };
    packages.push(item);
    return ok(item, 201);
  }
  const packageId = path.match(/^\/api\/tenant\/v1\/packages\/([^/]+)$/);
  if (packageId && m === "GET") {
    const p = packages.find((x) => x.id === packageId[1]);
    return p ? ok(p) : fail(404, "Paket tidak ditemukan.");
  }
  if (packageId && m === "PUT") {
    const p = packages.find((x) => x.id === packageId[1]);
    if (!p) return fail(404, "Paket tidak ditemukan.");
    Object.assign(p, payload);
    return ok(p);
  }
  if (packageId && m === "DELETE") {
    const i = packages.findIndex((x) => x.id === packageId[1]);
    if (i < 0) return fail(404, "Paket tidak ditemukan.");
    packages.splice(i, 1);
    return ok({ success: true });
  }

  if (path === "/api/tenant/v1/customer-packages" && m === "GET") {
    const status = params.get("status");
    let items = customerPackages;
    if (status) items = items.filter((c) => c.status === status);
    return ok(listOf(items));
  }
  if (path === "/api/tenant/v1/customer-packages" && m === "POST") {
    const pkg = packages.find((x) => x.id === String(payload.package_id ?? ""));
    if (!pkg) return fail(404, "Paket tidak ditemukan.");
    const expired = new Date();
    expired.setDate(expired.getDate() + pkg.valid_days);
    const cp = {
      id: uid("cp"),
      tenant_id: scope ?? "tnt_padel",
      package_id: pkg.id,
      package_name: pkg.name,
      credit_sisa: pkg.credit_total,
      credit_total: pkg.credit_total,
      expired_at: expired.toISOString(),
      status: "active" as const,
      buyer_name: String(payload.name ?? "Pelanggan"),
      note: (payload.note as string | null) ?? null,
      created_at: new Date().toISOString(),
    };
    customerPackages.push(cp);
    return ok(cp, 201);
  }
  const cpId = path.match(/^\/api\/tenant\/v1\/customer-packages\/([^/]+)$/);
  if (cpId && m === "GET") {
    const cp = customerPackages.find((x) => x.id === cpId[1]);
    return cp ? ok(cp) : fail(404, "Paket pelanggan tidak ditemukan.");
  }
  const cpAdjust = path.match(/^\/api\/tenant\/v1\/customer-packages\/([^/]+)\/adjust$/);
  if (cpAdjust && m === "POST") {
    const cp = customerPackages.find((x) => x.id === cpAdjust[1]);
    if (!cp) return fail(404, "Paket pelanggan tidak ditemukan.");
    cp.credit_sisa = Math.max(0, cp.credit_sisa + Number(payload.delta ?? 0));
    cp.status = cp.credit_sisa > 0 ? "active" : "used";
    if (payload.note) cp.note = String(payload.note);
    return ok(cp);
  }

  /* ---------------- tenant: overview stats ---------------- */
  if (path === "/api/tenant/v1/stats" && m === "GET") {
    const scoped = bookings.filter((b) => (scope ? b.tenant_id === scope : true));
    const count = (s: BookingStatus) => scoped.filter((b) => b.status === s).length;
    const paid = count("paid") + count("checked_in");
    const revenue = scoped
      .filter((b) => b.status === "paid" || b.status === "checked_in")
      .reduce((s, b) => s + b.total, 0);
    const capacity = scoped.length;
    const stats: TenantStats = {
      range: { from: new Date().toISOString(), to: new Date().toISOString() },
      sites: sites.filter((s) => (scope ? s.tenant_id === scope : true)).length,
      resources: resources.filter((r) => (scope ? r.tenant_id === scope : true)).length,
      bookings: {
        total: scoped.length,
        paid: count("paid"),
        pending: count("pending"),
        held: count("held"),
        cancelled: count("cancelled"),
        checked_in: count("checked_in"),
        no_show: count("no_show"),
      },
      revenue: { total: revenue, today: revenue },
      occupancy: {
        percent: capacity ? Math.round((paid / capacity) * 100) : 0,
        booked: paid,
        capacity,
      },
      trend: [
        "2026-09-13",
        "2026-09-14",
        "2026-09-15",
        "2026-09-16",
        "2026-09-17",
        "2026-09-18",
        "2026-09-19",
      ].map((label, i) => ({
        label,
        revenue: i === 6 ? revenue : 0,
        bookings: i === 6 ? scoped.length : 0,
      })),
    };
    return ok(stats);
  }

  /* ---------------- console: overview stats ---------------- */
  if (path === "/api/console/v1/stats" && m === "GET") {
    const trial = tenants.filter((t) => t.status === "trial").length;
    const active = tenants.filter((t) => t.status === "active").length;
    const suspended = tenants.filter((t) => t.status === "suspended").length;
    const paidToday = bookings.filter(
      (b) => (b.status === "paid" || b.status === "checked_in") && isToday(b.start_at),
    ).length;
    const revenueRange = bookings
      .filter((b) => b.status === "paid" || b.status === "checked_in")
      .reduce((s, b) => s + b.total, 0);
    const stats: ConsoleStats = {
      range: { from: new Date().toISOString(), to: new Date().toISOString() },
      tenants: { total: tenants.length, trial, active, suspended },
      bookings: { total: bookings.length, paid_today: paidToday },
      revenue: { today: 0, range: revenueRange },
      trend: [
        "2026-09-13",
        "2026-09-14",
        "2026-09-15",
        "2026-09-16",
        "2026-09-17",
        "2026-09-18",
        "2026-09-19",
      ].map((label, i) => ({
        label,
        revenue: i === 6 ? revenueRange : 0,
        bookings: i === 6 ? bookings.length : 0,
      })),
      top_tenants: tenants.map((t) => {
        const tb = bookings.filter((b) => b.tenant_id === t.id);
        return {
          tenant_id: t.id,
          name: t.name,
          bookings: tb.length,
          revenue: tb
            .filter((b) => b.status === "paid" || b.status === "checked_in")
            .reduce((s, b) => s + b.total, 0),
        };
      }),
    };
    return ok(stats);
  }

  /* ---------------- public ---------------- */
  if (path === "/api/public/v1/trials" && m === "POST") {
    const name = String(payload.nama_usaha ?? payload.name ?? "Usaha Baru");
    const tenant = {
      id: uid("tnt"),
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name,
      vertical: String(payload.vertical ?? "other"),
      status: "trial" as const,
      template_id: "sporty",
      site_count: 1,
      resource_count: 2,
      created_at: new Date().toISOString(),
    };
    tenants.push(tenant);
    return ok({ tenant_id: tenant.id, slug: tenant.slug, status: "trial" }, 201);
  }

  /* ---------------- internal ---------------- */
  if (path === "/api/internal/v1/pay-callback" && m === "POST") {
    const booking = bookings.find((b) => b.id === String(payload.external_id ?? ""));
    if (!booking) return fail(404, "Booking tidak ditemukan.");
    booking.status = "paid";
    booking.qr_token = `QR-${Math.floor(Math.random() * 900000 + 100000)}`;
    return ok({ booking_id: booking.id, status: "paid", qr_token: booking.qr_token });
  }

  return fail(404, `Mock belum menangani ${m} ${path}`);
}

export function parseMockBody(data: unknown): unknown {
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  return data;
}

export function mockHeaders(config: AxiosRequestConfig): void {
  void config;
}

/** Slug helper dipakai test manual. */
export function statusOrder(status: BookingStatus): number {
  return ["held", "pending", "paid", "checked_in", "cancelled", "no_show"].indexOf(status);
}
