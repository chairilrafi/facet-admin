/**
 * Logika jam operasional 7 hari — murni (tanpa React) supaya bisa diuji
 * langsung dengan node. Dipakai section konten `jadwal` DAN
 * `settings.opening_hours`, jadi semua bentuk lama ditoleransi di sini.
 *
 * Bentuk yang dibaca:
 *  - `{ days: { mon: { open, close, closed? } } }`   (section jadwal, baru)
 *  - `{ open: "06:00", close: "23:00" }`             (section jadwal, legacy flat)
 *  - `{ mon: "06:00-23:00", tue: "tutup" }`          (settings, legacy string)
 *  - `{ mon: { open, close, closed } }`              (settings, baru)
 */

export interface DayHours {
  open: string;
  close: string;
  closed: boolean;
}

export type WeekHours = Record<string, DayHours>;
export type WeekErrors = Record<string, string>;

export const WEEK_DAYS: { key: string; label: string }[] = [
  { key: "mon", label: "Senin" },
  { key: "tue", label: "Selasa" },
  { key: "wed", label: "Rabu" },
  { key: "thu", label: "Kamis" },
  { key: "fri", label: "Jumat" },
  { key: "sat", label: "Sabtu" },
  { key: "sun", label: "Minggu" },
];

const TIME_RE = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;
const CLOSED_RE = /tutup|closed|libur|off/i;

/** "6:00" / "06:00:00" -> "06:00" agar cocok dengan <input type="time">. */
export function normalizeTime(value: unknown): string {
  if (typeof value !== "string") return "";
  const m = value.trim().match(TIME_RE);
  if (!m) return "";
  const hh = Math.min(23, Number(m[1]));
  const mm = Math.min(59, Number(m[2]));
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function emptyDay(): DayHours {
  return { open: "", close: "", closed: false };
}

/**
 * Minggu kosong: semua hari TUTUP. Hari tanpa jam tidak pernah ditulis ke API
 * (validator konten menolak hari dengan open/close kosong), jadi "tanpa jam"
 * dan "tutup" adalah hal yang sama.
 */
export function emptyWeek(): WeekHours {
  const out: WeekHours = {};
  for (const d of WEEK_DAYS) {
    out[d.key] = { open: "", close: "", closed: true };
  }
  return out;
}

function parseDay(value: unknown): DayHours {
  if (typeof value === "string") {
    const raw = value.trim();
    if (!raw) return { open: "", close: "", closed: true };
    if (CLOSED_RE.test(raw)) return { open: "", close: "", closed: true };
    const m = raw.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—~]\s*(\d{1,2}:\d{2}(?::\d{2})?)$/);
    if (m) return { open: normalizeTime(m[1]), close: normalizeTime(m[2]), closed: false };
    return { open: "", close: "", closed: false };
  }
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    const open = normalizeTime(o.open ?? o.from);
    const close = normalizeTime(o.close ?? o.to);
    const closedFlag =
      o.closed === true ||
      o.is_closed === true ||
      o.open === null ||
      CLOSED_RE.test(String(o.status ?? ""));
    // Tanpa jam buka & tutup, hari itu praktis tutup — jangan tampilkan
    // sebagai hari buka yang belum diisi.
    return { open, close, closed: closedFlag || (!open && !close) };
  }
  return { open: "", close: "", closed: true };
}

/**
 * Baca jam operasional dari bentuk apa pun.
 * `flatFallback` = izinkan `{open,close}` lama diekspansi ke ketujuh hari.
 */
export function parseWeekHours(raw: unknown, flatFallback = true): WeekHours {
  // Mulai dari semua tutup: hari yang tidak ada di data = tutup.
  const out = emptyWeek();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;

  const days = obj.days;
  if (days && typeof days === "object" && !Array.isArray(days)) {
    const dayMap = days as Record<string, unknown>;
    for (const d of WEEK_DAYS) {
      if (dayMap[d.key] !== undefined) out[d.key] = parseDay(dayMap[d.key]);
    }
    return out;
  }

  if (WEEK_DAYS.some((d) => obj[d.key] !== undefined)) {
    for (const d of WEEK_DAYS) {
      if (obj[d.key] !== undefined) out[d.key] = parseDay(obj[d.key]);
    }
    return out;
  }

  // Bentuk lama: satu jam untuk semua hari (seed `{"open","close"}`).
  if (flatFallback && (obj.open !== undefined || obj.close !== undefined)) {
    const open = normalizeTime(obj.open);
    const close = normalizeTime(obj.close);
    if (open || close) {
      const closed = CLOSED_RE.test(String(obj.status ?? ""));
      for (const d of WEEK_DAYS) out[d.key] = { open, close, closed };
    }
  }
  return out;
}

export type DaysPayload = {
  days: Record<string, { open: string; close: string; closed: boolean }>;
};

/**
 * Bentuk `{ days: { mon: { open, close } } }` untuk section `jadwal`.
 *
 * Hari tutup DIHILANGKAN, bukan dikirim dengan jam kosong: validator konten
 * menolak hari yang punya `open`/`close` bukan HH:MM, dan hari yang tidak ada
 * di `days` berarti tutup. Ini juga persis contoh bentuk yang diminta API.
 */
export function toDaysPayload(week: WeekHours): DaysPayload {
  const days: DaysPayload["days"] = {};
  for (const d of WEEK_DAYS) {
    const v = week[d.key] ?? emptyDay();
    if (v.closed || !v.open || !v.close) continue;
    days[d.key] = { open: v.open, close: v.close, closed: false };
  }
  return { days };
}

/**
 * Peta per hari untuk `settings.opening_hours`. Backend settings menerima
 * objek bebas, jadi status tutup ditulis eksplisit agar tidak hilang.
 */
export function toDayMap(week: WeekHours): DaysPayload["days"] {
  const days: DaysPayload["days"] = {};
  for (const d of WEEK_DAYS) {
    const v = week[d.key] ?? emptyDay();
    days[d.key] = v.closed
      ? { open: "", close: "", closed: true }
      : { open: v.open, close: v.close, closed: false };
  }
  return days;
}

/** Hari yang buka wajib punya jam buka & tutup; tutup harus setelah buka. */
export function validateWeek(week: WeekHours): WeekErrors {
  const errors: WeekErrors = {};
  for (const d of WEEK_DAYS) {
    const v = week[d.key];
    if (!v || v.closed) continue;
    if (!v.open || !v.close) {
      errors[d.key] = "Isi jam buka dan jam tutup, atau tandai hari ini tutup.";
      continue;
    }
    if (v.close <= v.open) errors[d.key] = "Jam tutup harus setelah jam buka.";
  }
  return errors;
}

export function countOpenDays(week: WeekHours): number {
  return WEEK_DAYS.filter((d) => !week[d.key]?.closed).length;
}

/** Ringkasan satu baris, mis. "Senin–Jumat 06:00–23:00, Sabtu tutup". */
export function summarizeWeek(week: WeekHours): string {
  const parts: string[] = [];
  for (const d of WEEK_DAYS) {
    const v = week[d.key];
    if (!v) continue;
    if (v.closed) parts.push(`${d.label} tutup`);
    else if (v.open && v.close) parts.push(`${d.label} ${v.open}–${v.close}`);
  }
  return parts.join(", ");
}
