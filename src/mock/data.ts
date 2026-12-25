/**
 * In-memory mock store untuk dummy dashboard.
 *
 * Semua halaman membaca/menulis lewat URL API yang sama; yang diganti hanya
 * adapter (lihat `./adapter.ts`). Saat backend asli siap, matikan mock
 * (`VITE_USE_MOCK=false`) dan halaman tidak perlu diubah.
 */

export type Role = "superadmin" | "owner" | "staff";

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  vertical: string;
  status: "trial" | "active" | "suspended";
  template_id: string;
  site_count: number;
  resource_count: number;
  created_at: string;
}

export interface Site {
  id: string;
  tenant_id: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  is_primary: boolean;
  status: "active" | "disabled";
}

export interface Resource {
  id: string;
  tenant_id: string;
  site_id: string;
  type: "court" | "doctor" | "room" | "class";
  name: string;
  capacity: number;
  duration_min: number;
  price: number;
  is_active: boolean;
}

export interface Slot {
  id: string;
  tenant_id: string;
  site_id: string;
  resource_id: string;
  start_at: string;
  end_at: string;
  cap_total: number;
  cap_booked: number;
  status: "open" | "closed";
}

export type BookingStatus = "held" | "pending" | "paid" | "cancelled" | "checked_in" | "no_show";

export interface Booking {
  id: string;
  tenant_id: string;
  site_id: string;
  site_name: string | null;
  slot_id: string;
  resource_id: string;
  resource_name: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  notes: string | null;
  status: BookingStatus;
  qr_token: string | null;
  total: number;
  start_at: string;
  end_at: string;
  hold_expires_at: string | null;
  created_at: string;
}

export interface User {
  id: string;
  tenant_id: string | null;
  site_id: string | null;
  email: string;
  name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface Domain {
  id: string;
  tenant_id: string;
  domain: string;
  status: "pending" | "active";
  verified_at: string | null;
  created_at: string;
}

export interface ContentSection {
  section: "hero" | "jadwal" | "harga" | "galeri" | "faq" | "seo";
  data: Record<string, unknown>;
  enabled: boolean;
}

export interface Theme {
  template_id: "sporty" | "clinical" | "wellness";
  primary_color: string;
  font: string;
  logo_url: string | null;
}

export interface Session {
  id: string;
  email: string;
  role: Role;
  tenant_id: string | null;
  site_id: string | null;
  site_name: string | null;
  tenant_name: string | null;
}

export type PaymentMode = "direct" | "managed" | "manual";

export interface PaymentSettings {
  tenant_id: string;
  tenant_mode: PaymentMode;
  site_id: string | null;
  site_mode: PaymentMode | null;
  effective_mode: PaymentMode;
  merchant_ref: string | null;
  platform_fee_percent: number;
}

export interface PaymentInstruction {
  id: string;
  tenant_id: string;
  site_id: string | null;
  method: "qris" | "bank" | "ewallet";
  label: string;
  account_no: string | null;
  account_name: string | null;
  qr_image_url: string | null;
  note: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface PaymentProof {
  id: string;
  booking_id: string;
  instruction_id: string | null;
  image_url: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  guest_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  created_at: string;
}

export interface LedgerEntry {
  id: string;
  booking_id: string | null;
  payout_id: string | null;
  type: "payment" | "payout" | "adjustment";
  gross: number;
  fee: number;
  net: number;
  currency: string;
  ref: string | null;
  note: string | null;
  created_at: string;
}

export interface Payout {
  id: string;
  tenant_id: string;
  period_start: string | null;
  period_end: string | null;
  gross: number;
  fee: number;
  net: number;
  status: "pending" | "paid";
  transfer_ref: string | null;
  paid_at: string | null;
  note: string | null;
  requested_by: string | null;
  requested_at: string | null;
  created_at: string;
}

export interface TenantSettings {
  tenant_id: string;
  slug: string;
  name: string;
  vertical: string;
  status: string;
  phone: string | null;
  address: string | null;
  description: string | null;
  logo_url: string | null;
  timezone: string;
  opening_hours: Record<string, { open: string; close: string }>;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  tenant_id: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  ip: string | null;
  created_at: string;
}

export interface Promo {
  id: string;
  tenant_id: string;
  kind: "voucher" | "promo";
  code: string | null;
  name: string;
  discount_type: "percent" | "amount";
  discount_value: number;
  max_discount: number;
  min_spend: number;
  applies_to: "all" | "resource" | "site" | "type";
  applies_ref: string | null;
  max_uses: number;
  max_uses_per_customer: number;
  valid_from: string | null;
  valid_until: string | null;
  status: "active" | "paused" | "expired";
  used_count?: number;
}

export interface PromoRedemption {
  id: string;
  promo_id: string;
  booking_id: string;
  code: string | null;
  discount: number;
  customer_wa: string | null;
  status: "reserved" | "redeemed" | "released";
  created_at: string;
}

export interface Package {
  id: string;
  tenant_id: string;
  name: string;
  type: string;
  description: string | null;
  credit_total: number;
  price: number;
  valid_days: number;
  is_active: boolean;
  created_at: string | null;
}

export interface CustomerPackage {
  id: string;
  tenant_id: string;
  package_id: string | null;
  package_name: string | null;
  credit_sisa: number;
  credit_total: number | null;
  expired_at: string | null;
  status: "active" | "used" | "expired";
  buyer_name: string | null;
  note: string | null;
  created_at: string;
}

export interface TenantStats {
  range: { from: string; to: string };
  sites: number;
  resources: number;
  bookings: {
    total: number;
    paid: number;
    pending: number;
    held: number;
    cancelled: number;
    checked_in: number;
    no_show: number;
  };
  revenue: { total: number; today: number };
  occupancy: { percent: number; booked: number; capacity: number };
  trend: { label: string; revenue: number; bookings: number }[];
}

export interface ConsoleStats {
  range: { from: string; to: string };
  tenants: { total: number; trial: number; active: number; suspended: number };
  bookings: { total: number; paid_today: number };
  revenue: { today: number; range: number };
  trend: { label: string; revenue: number; bookings: number }[];
  top_tenants: { tenant_id: string; name: string; bookings: number; revenue: number }[];
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

let seq = 1000;
export function uid(prefix: string): string {
  seq += 1;
  return `${prefix}_${seq.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function iso(daysFromToday: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/* ------------------------------------------------------------------ */
/* Session                                                             */
/* ------------------------------------------------------------------ */

export const SESSION_KEY = "booking.mock.session";

export const sessions: Record<Role, Session> = {
  superadmin: {
    id: "usr_super",
    email: "superadmin@facet.app",
    role: "superadmin",
    tenant_id: null,
    site_id: null,
    site_name: null,
    tenant_name: null,
  },
  owner: {
    id: "usr_owner",
    email: "owner@padelkuningan.id",
    role: "owner",
    tenant_id: "tnt_padel",
    site_id: "ste_kuningan",
    site_name: "Padel Kuningan",
    tenant_name: "Padel Kuningan",
  },
  staff: {
    id: "usr_staff",
    email: "staff@padelkuningan.id",
    role: "staff",
    tenant_id: "tnt_padel",
    site_id: "ste_kuningan",
    site_name: "Padel Kuningan",
    tenant_name: "Padel Kuningan",
  },
};

export function roleFromEmail(email: string): Role {
  const e = email.toLowerCase();
  if (e.includes("super")) return "superadmin";
  if (e.includes("staff")) return "staff";
  return "owner";
}

/* ------------------------------------------------------------------ */
/* Fixtures                                                            */
/* ------------------------------------------------------------------ */

export const tenants: Tenant[] = [
  {
    id: "tnt_padel",
    slug: "padel-kuningan",
    name: "Padel Kuningan",
    vertical: "padel",
    status: "active",
    template_id: "sporty",
    site_count: 3,
    resource_count: 8,
    created_at: iso(-210, 9),
  },
  {
    id: "tnt_pilates",
    slug: "pilates-senopati",
    name: "Pilates Senopati",
    vertical: "pilates",
    status: "active",
    template_id: "wellness",
    site_count: 2,
    resource_count: 5,
    created_at: iso(-160, 10),
  },
  {
    id: "tnt_klinik",
    slug: "klinik-sehat-gigi",
    name: "Klinik Sehat Gigi",
    vertical: "clinic",
    status: "active",
    template_id: "clinical",
    site_count: 1,
    resource_count: 4,
    created_at: iso(-120, 8),
  },
  {
    id: "tnt_futsal",
    slug: "futsal-bintaro",
    name: "Futsal Bintaro",
    vertical: "other",
    status: "trial",
    template_id: "sporty",
    site_count: 1,
    resource_count: 2,
    created_at: iso(-9, 14),
  },
  {
    id: "tnt_yoga",
    slug: "yoga-kemang",
    name: "Yoga Kemang",
    vertical: "pilates",
    status: "trial",
    template_id: "wellness",
    site_count: 1,
    resource_count: 3,
    created_at: iso(-4, 11),
  },
  {
    id: "tnt_tenis",
    slug: "tenis-pondok-indah",
    name: "Tenis Pondok Indah",
    vertical: "other",
    status: "suspended",
    template_id: "sporty",
    site_count: 1,
    resource_count: 4,
    created_at: iso(-60, 16),
  },
];

export const sites: Site[] = [
  {
    id: "ste_kuningan",
    tenant_id: "tnt_padel",
    slug: "kuningan",
    name: "Padel Kuningan",
    address: "Jl. Kuningan Barat No. 21",
    city: "Jakarta Selatan",
    phone: "0812-1111-2222",
    is_primary: true,
    status: "active",
  },
  {
    id: "ste_senopati",
    tenant_id: "tnt_padel",
    slug: "senopati",
    name: "Padel Senopati",
    address: "Jl. Senopati Raya No. 8",
    city: "Jakarta Selatan",
    phone: "0812-3333-4444",
    is_primary: false,
    status: "active",
  },
  {
    id: "ste_bsd",
    tenant_id: "tnt_padel",
    slug: "bsd",
    name: "Padel BSD",
    address: "Giant BSD Blok C",
    city: "Tangerang Selatan",
    phone: "0812-5555-6666",
    is_primary: false,
    status: "disabled",
  },
];

export const resources: Resource[] = [
  {
    id: "res_lap1",
    tenant_id: "tnt_padel",
    site_id: "ste_kuningan",
    type: "court",
    name: "Lapangan 1",
    capacity: 4,
    duration_min: 60,
    price: 250000,
    is_active: true,
  },
  {
    id: "res_lap2",
    tenant_id: "tnt_padel",
    site_id: "ste_kuningan",
    type: "court",
    name: "Lapangan 2",
    capacity: 4,
    duration_min: 60,
    price: 250000,
    is_active: true,
  },
  {
    id: "res_lap3",
    tenant_id: "tnt_padel",
    site_id: "ste_kuningan",
    type: "court",
    name: "Lapangan 3",
    capacity: 4,
    duration_min: 60,
    price: 200000,
    is_active: true,
  },
  {
    id: "res_lap4",
    tenant_id: "tnt_padel",
    site_id: "ste_senopati",
    type: "court",
    name: "Lapangan A",
    capacity: 4,
    duration_min: 60,
    price: 300000,
    is_active: true,
  },
  {
    id: "res_lap5",
    tenant_id: "tnt_padel",
    site_id: "ste_senopati",
    type: "court",
    name: "Lapangan B",
    capacity: 4,
    duration_min: 60,
    price: 300000,
    is_active: false,
  },
  {
    id: "res_coach",
    tenant_id: "tnt_padel",
    site_id: "ste_kuningan",
    type: "room",
    name: "Ruang Coach",
    capacity: 2,
    duration_min: 45,
    price: 150000,
    is_active: true,
  },
];

export const slots: Slot[] = [];
export const slotByKey = new Map<string, Slot>();

/* Rentang seed. Kalender mendukung scroll horizontal menerus (±180 hari),
   sedangkan dashboard butuh 30 hari + 30 hari pembanding untuk delta. */
const DAYS_BACK = 200;
const DAYS_FORWARD = 200;

/** Hash djb2 sederhana — dipakai seed mock agar tiap resource berbeda. */
function hashString(input: string): number {
  let h = 5381;
  for (let i = 0; i < input.length; i += 1) {
    h = ((h << 5) + h + input.charCodeAt(i)) % 1_000_003;
  }
  return h;
}

/** Angka deterministik 0..1 dari sebuah seed bilangan bulat. */
function rand01(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Tanggal untuk offset hari relatif hari ini (dipakai cek hari dalam minggu). */
function baseDate(daysFromToday: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  return d;
}

/* Permintaan per jam (padel): sepi pagi, turun siang, memuncak sore-malam. */
const HOUR_DEMAND: Record<number, number> = {
  8: 0.5,
  9: 0.68,
  10: 0.75,
  11: 0.7,
  13: 0.48,
  14: 0.42,
  15: 0.7,
  16: 0.88,
  17: 1.0,
  18: 1.05,
  19: 1.05,
  20: 0.92,
  21: 0.62,
};

/* Popularitas resource — lapangan 1 paling dicari, 3 paling sepi. */
const RESOURCE_POPULARITY: Record<string, number> = {
  res_lap1: 0.88,
  res_lap2: 0.66,
  res_lap3: 0.44,
  res_lap4: 0.6,
};

function seedSlots(): void {
  for (let day = -DAYS_BACK; day <= DAYS_FORWARD; day += 1) {
    /* Akhir pekan lebih ramai; Jumat sedikit lebih ramai dari hari kerja. */
    const dow = new Date(baseDate(day)).getDay();
    const weekend = dow === 0 || dow === 6;
    const dayFactor = weekend ? 1.24 : dow === 5 ? 1.12 : 0.93;

    for (const res of resources.slice(0, 4)) {
      const pop = RESOURCE_POPULARITY[res.id] ?? 0.6;
      for (const [hourStr, demand] of Object.entries(HOUR_DEMAND)) {
        const hour = Number(hourStr);
        if ((day + hour) % 7 === 0) continue;
        const capacity = res.capacity;

        /* Variasi 0.30–1.45: cukup lebar agar muncul slot kosong (0/4) dan
           slot penuh (4/4), namun tetap didominasi pola jam/resource/hari.
           Distribusi `hash % (cap+1)` yang lama seragam sempurna — tiap nilai
           tepat ~20% dan rata-rata per jam konstan 50%, sehingga timeline
           terlihat rata dan tidak informatif. */
        const variance = 0.3 + rand01(hashString(`${res.id}:${day}:${hour}`)) * 1.15;
        const pct = Math.min(1, pop * demand * dayFactor * variance);
        const booked = Math.round(pct * capacity);

        /* Penutupan terjadwal: pemeliharaan pagi tiap Senin, dan sesekali
           perbaikan tak terduga. Menjaga status "ditutup" tetap terpakai di
           kalender (legend + badge) alih-alih jadi UI mati. */
        const maintenance = dow === 1 && hour === 8;
        const repair = rand01(hashString(`repair:${res.id}:${day}:${hour}`)) < 0.012;
        const closed = maintenance || repair;

        const slot: Slot = {
          id: `slt_${res.id}_${day}_${hour}`,
          tenant_id: res.tenant_id,
          site_id: res.site_id,
          resource_id: res.id,
          start_at: iso(day, hour),
          end_at: iso(day, hour + 1),
          cap_total: capacity,
          cap_booked: closed ? 0 : booked,
          status: closed ? "closed" : "open",
        };
        slots.push(slot);
        slotByKey.set(`${res.id}:${day}:${hour}`, slot);
      }
    }
  }
}
seedSlots();

const CUSTOMERS = [
  ["Rizky Pratama", "0812-9001-0001"],
  ["Dewi Lestari", "0812-9002-0002"],
  ["Bagus Santoso", "0812-9003-0003"],
  ["Ayu Wulandari", "0812-9004-0004"],
  ["Fajar Nugraha", "0812-9005-0005"],
  ["Siti Rahmawati", "0812-9006-0006"],
  ["Andi Kurniawan", "0812-9007-0007"],
  ["Maya Sari", "0812-9008-0008"],
  ["Dimas Prayoga", "0812-9009-0009"],
  ["Nadia Putri", "0812-9010-0010"],
];

const STATUS_POOL: BookingStatus[] = [
  "paid",
  "paid",
  "checked_in",
  "paid",
  "pending",
  "held",
  "paid",
  "checked_in",
  "cancelled",
  "no_show",
];

export const bookings: Booking[] = [];

function seedBookings(): void {
  let n = 0;
  const tenantByResource: Record<string, string> = {
    res_lap1: "tnt_padel",
    res_lap2: "tnt_padel",
    res_lap3: "tnt_padel",
    res_lap4: "tnt_pilates",
    res_lap5: "tnt_klinik",
    res_coach: "tnt_futsal",
  };
  for (const slot of slots) {
    for (let i = 0; i < slot.cap_booked; i += 1) {
      const [name, phone] = CUSTOMERS[n % CUSTOMERS.length];
      const status = STATUS_POOL[n % STATUS_POOL.length];
      const resource = resources.find((r) => r.id === slot.resource_id);
      bookings.push({
        id: `bkg_${(n + 1).toString().padStart(5, "0")}`,
        tenant_id: tenantByResource[slot.resource_id] ?? slot.tenant_id,
        site_id: slot.site_id,
        site_name: sites.find((st) => st.id === slot.site_id)?.name ?? null,
        slot_id: slot.id,
        resource_id: slot.resource_id,
        resource_name: resource?.name ?? "Resource",
        customer_name: name,
        customer_phone: phone,
        customer_email: null,
        notes: null,
        status,
        qr_token:
          status === "paid" || status === "checked_in"
            ? `QR-${(n + 1).toString().padStart(6, "0")}`
            : null,
        total: resource?.price ?? 200000,
        start_at: slot.start_at,
        end_at: slot.end_at,
        hold_expires_at: status === "held" ? new Date(Date.now() + 9 * 60_000).toISOString() : null,
        created_at: new Date(new Date(slot.start_at).getTime() - 36 * 3600_000).toISOString(),
      });
      n += 1;
    }
  }
}
seedBookings();

export const users: User[] = [
  {
    id: "usr_owner",
    tenant_id: "tnt_padel",
    site_id: null,
    email: "owner@padelkuningan.id",
    name: "Rizky Pratama",
    role: "owner",
    is_active: true,
    created_at: iso(-210, 9),
  },
  {
    id: "usr_staff",
    tenant_id: "tnt_padel",
    site_id: "ste_kuningan",
    email: "staff@padelkuningan.id",
    name: "Dewi Lestari",
    role: "staff",
    is_active: true,
    created_at: iso(-180, 9),
  },
  {
    id: "usr_staff2",
    tenant_id: "tnt_padel",
    site_id: "ste_senopati",
    email: "staff2@padelkuningan.id",
    name: "Bagus Santoso",
    role: "staff",
    is_active: true,
    created_at: iso(-150, 9),
  },
  {
    id: "usr_staff3",
    tenant_id: "tnt_padel",
    site_id: "ste_bsd",
    email: "staff3@padelkuningan.id",
    name: "Ayu Wulandari",
    role: "staff",
    is_active: false,
    created_at: iso(-90, 9),
  },
  {
    id: "usr_super",
    tenant_id: null,
    site_id: null,
    email: "superadmin@facet.app",
    name: "Admin Platform",
    role: "superadmin",
    is_active: true,
    created_at: iso(-400, 9),
  },
  {
    id: "usr_pilates",
    tenant_id: "tnt_pilates",
    site_id: null,
    email: "owner@pilatessenopati.id",
    name: "Maya Sari",
    role: "owner",
    is_active: true,
    created_at: iso(-160, 9),
  },
  {
    id: "usr_klinik",
    tenant_id: "tnt_klinik",
    site_id: null,
    email: "owner@kliniksehatgigi.id",
    name: "dr. Fajar Nugraha",
    role: "owner",
    is_active: true,
    created_at: iso(-120, 9),
  },
];

export const domains: Domain[] = [
  {
    id: "dom_1",
    tenant_id: "tnt_padel",
    domain: "padelkuningan.id",
    status: "active",
    verified_at: iso(-180, 10),
    created_at: iso(-185, 10),
  },
  {
    id: "dom_2",
    tenant_id: "tnt_padel",
    domain: "booking.padelkuningan.id",
    status: "pending",
    verified_at: null,
    created_at: iso(-2, 10),
  },
];

export const contents: ContentSection[] = [
  {
    section: "hero",
    data: {
      title: "Main padel tanpa ribet",
      subtitle: "Cek jadwal lapangan, pesan, dan bayar online dalam satu menit.",
    },
    enabled: true,
  },
  { section: "jadwal", data: { note: "Slot dibuka H-7 mulai pukul 06.00." }, enabled: true },
  {
    section: "harga",
    data: { note: "Mulai Rp200.000 per jam. Weekday lebih hemat." },
    enabled: true,
  },
  { section: "galeri", data: { items: ["foto-1.jpg", "foto-2.jpg"] }, enabled: false },
  {
    section: "faq",
    data: { items: [{ q: "Bisa reschedule?", a: "Bisa, maksimal 24 jam sebelum jadwal." }] },
    enabled: true,
  },
  {
    section: "seo",
    data: {
      title: "Padel Kuningan — Booking Lapangan Online",
      description: "Sewa lapangan padel di Kuningan.",
    },
    enabled: true,
  },
];

export const theme: Theme = {
  template_id: "sporty",
  primary_color: "#16a34a",
  font: "Plus Jakarta Sans",
  logo_url: null,
};

export const payments = [
  { id: "pay_1", booking_id: "bkg_00001", provider: "ifortepay", amount: 250000, status: "paid" },
];

export const paymentSettings: Record<string, PaymentSettings> = {
  tnt_padel: {
    tenant_id: "tnt_padel",
    tenant_mode: "manual",
    site_id: null,
    site_mode: null,
    effective_mode: "manual",
    merchant_ref: null,
    platform_fee_percent: 2.5,
  },
};

export const instructions: PaymentInstruction[] = [
  {
    id: "ins_qris",
    tenant_id: "tnt_padel",
    site_id: null,
    method: "qris",
    label: "QRIS Padel Kuningan",
    account_no: null,
    account_name: "Padel Kuningan",
    qr_image_url: null,
    note: "Scan lalu unggah bukti bayar.",
    is_active: true,
    sort_order: 1,
  },
  {
    id: "ins_bca",
    tenant_id: "tnt_padel",
    site_id: null,
    method: "bank",
    label: "BCA — Padel Kuningan",
    account_no: "1234567890",
    account_name: "PT Padel Kuningan",
    qr_image_url: null,
    note: "Transfer sesuai nominal.",
    is_active: true,
    sort_order: 2,
  },
];

export const proofs: PaymentProof[] = [
  {
    id: "prf_1",
    booking_id: bookings[0]?.id ?? "bkg_00001",
    instruction_id: "ins_bca",
    image_url: "https://placehold.co/400x560?text=Bukti+Transfer",
    amount: bookings[0]?.total ?? 200000,
    status: "pending",
    guest_note: "Sudah transfer ya",
    reviewed_by: null,
    reviewed_at: null,
    review_note: null,
    created_at: iso(0, 8),
  },
  {
    id: "prf_2",
    booking_id: bookings[1]?.id ?? "bkg_00002",
    instruction_id: "ins_qris",
    image_url: "https://placehold.co/400x560?text=Bukti+QRIS",
    amount: bookings[1]?.total ?? 200000,
    status: "approved",
    guest_note: null,
    reviewed_by: "usr_owner",
    reviewed_at: iso(-1, 9),
    review_note: null,
    created_at: iso(-1, 8),
  },
];

export const ledger: LedgerEntry[] = [
  {
    id: "led_1",
    booking_id: bookings[1]?.id ?? "bkg_00002",
    payout_id: null,
    type: "payment",
    gross: bookings[1]?.total ?? 200000,
    fee: 5000,
    net: (bookings[1]?.total ?? 200000) - 5000,
    currency: "IDR",
    ref: bookings[1]?.id ?? "bkg_00002",
    note: null,
    created_at: iso(-1, 9),
  },
];

export const payouts: Payout[] = [
  {
    id: "po_1",
    tenant_id: "tnt_padel",
    period_start: iso(-30, 0),
    period_end: iso(-1, 23),
    gross: 12500000,
    fee: 312500,
    net: 12187500,
    status: "paid",
    transfer_ref: "TRF-20260901-001",
    paid_at: iso(-25, 10),
    note: "Payout periode Agustus",
    requested_by: null,
    requested_at: null,
    created_at: iso(-26, 9),
  },
];

export const tenantSettings: Record<string, TenantSettings> = {
  tnt_padel: {
    tenant_id: "tnt_padel",
    slug: "padel-kuningan",
    name: "Padel Kuningan",
    vertical: "padel",
    status: "active",
    phone: "+6281200000001",
    address: "Jl. Kuningan Barat No. 21, Jakarta",
    description: "Lapangan padel indoor berstandar internasional.",
    logo_url: null,
    timezone: "Asia/Jakarta",
    opening_hours: {
      mon: { open: "08:00", close: "22:00" },
      tue: { open: "08:00", close: "22:00" },
      wed: { open: "08:00", close: "22:00" },
      thu: { open: "08:00", close: "22:00" },
      fri: { open: "08:00", close: "23:00" },
      sat: { open: "07:00", close: "23:00" },
      sun: { open: "07:00", close: "21:00" },
    },
  },
};

export const auditLogs: AuditLog[] = [
  {
    id: "aud_1",
    actor_id: "usr_super",
    actor_email: "superadmin@facet.app",
    actor_role: "superadmin",
    tenant_id: "tnt_padel",
    action: "tenant.approve",
    entity: "tenant",
    entity_id: "tnt_padel",
    metadata: { status: "active" },
    ip: "127.0.0.1",
    created_at: iso(-2, 10, 15),
  },
  {
    id: "aud_2",
    actor_id: "usr_owner",
    actor_email: "owner@padelkuningan.id",
    actor_role: "owner",
    tenant_id: "tnt_padel",
    action: "payment.settings.update",
    entity: "payment_settings",
    entity_id: "tnt_padel",
    metadata: { tenant_mode: "manual" },
    ip: "127.0.0.1",
    created_at: iso(-1, 15, 40),
  },
  {
    id: "aud_3",
    actor_id: "usr_super",
    actor_email: "superadmin@facet.app",
    actor_role: "superadmin",
    tenant_id: "tnt_padel",
    action: "payout.paid",
    entity: "payout",
    entity_id: "po_1",
    metadata: { net: 12187500, transfer_ref: "TRF-20260901-001" },
    ip: "127.0.0.1",
    created_at: iso(-25, 10, 5),
  },
];

export const promos: Promo[] = [
  {
    id: "promo_1",
    tenant_id: "tnt_padel",
    kind: "voucher",
    code: "PADEL10",
    name: "Diskon 10% Padel",
    discount_type: "percent",
    discount_value: 10,
    max_discount: 50000,
    min_spend: 0,
    applies_to: "all",
    applies_ref: null,
    max_uses: 100,
    max_uses_per_customer: 1,
    valid_from: iso(-30, 0),
    valid_until: iso(30, 23),
    status: "active",
    used_count: 12,
  },
  {
    id: "promo_2",
    tenant_id: "tnt_padel",
    kind: "promo",
    code: null,
    name: "Promo Otomatis 20rb",
    discount_type: "amount",
    discount_value: 20000,
    max_discount: 0,
    min_spend: 150000,
    applies_to: "all",
    applies_ref: null,
    max_uses: 0,
    max_uses_per_customer: 0,
    valid_from: iso(-10, 0),
    valid_until: null,
    status: "active",
    used_count: 4,
  },
];

export const redemptions: PromoRedemption[] = [
  {
    id: "red_1",
    promo_id: "promo_1",
    booking_id: bookings[0]?.id ?? "bkg_00001",
    code: "PADEL10",
    discount: 20000,
    customer_wa: "+62812****345",
    status: "redeemed",
    created_at: iso(-1, 10),
  },
];

export const packages: Package[] = [
  {
    id: "pkg_1",
    tenant_id: "tnt_padel",
    name: "Paket 10 Sesi",
    type: "session",
    description: "10 sesi padel, berlaku 3 bulan.",
    credit_total: 10,
    price: 1800000,
    valid_days: 90,
    is_active: true,
    created_at: iso(-60, 9),
  },
  {
    id: "pkg_2",
    tenant_id: "tnt_padel",
    name: "Paket 5 Sesi",
    type: "session",
    description: "Cocok untuk pemain mingguan.",
    credit_total: 5,
    price: 950000,
    valid_days: 60,
    is_active: true,
    created_at: iso(-45, 9),
  },
];

export const customerPackages: CustomerPackage[] = [
  {
    id: "cp_1",
    tenant_id: "tnt_padel",
    package_id: "pkg_1",
    package_name: "Paket 10 Sesi",
    credit_sisa: 7,
    credit_total: 10,
    expired_at: iso(30, 23),
    status: "active",
    buyer_name: "Rizky Pratama",
    note: null,
    created_at: iso(-20, 9),
  },
  {
    id: "cp_2",
    tenant_id: "tnt_padel",
    package_id: "pkg_2",
    package_name: "Paket 5 Sesi",
    credit_sisa: 0,
    credit_total: 5,
    expired_at: iso(-2, 23),
    status: "used",
    buyer_name: "Dewi Lestari",
    note: "Sudah habis",
    created_at: iso(-40, 9),
  },
];
