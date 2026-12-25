/**
 * Model konten landing: parsing bentuk lama, serialisasi bentuk baru, dan
 * validasi. Murni (tanpa React/axios) supaya aturannya bisa diuji langsung
 * dan tidak ada bentuk JSON mentah yang bocor ke UI.
 *
 * Bentuk tulis (kontrak API terbaru):
 *  - hero           : { eyebrow?, title, subtitle, cta_text?, wa_label?, hero_art? }
 *  - fasilitas      : { items: [{ judul, deskripsi?, ikon? }] }
 *  - galeri         : { photos: [{ src, alt }] }
 *  - faq            : { items: [{ q, a }] }
 *  - jadwal         : { days: { mon: { open, close, closed }, … } }
 *  - harga          : { mata_uang?, per_jam?, unit_label?, split_capacity?, duration_min?, hold_minutes?, payment_note? }
 *  - seo            : { title, desc?, description?, vertical? }
 *  - instruktur     : { note?, items: [{ nama, peran, bio, foto_url?, urutan? }] }
 *  - kelas          : { note?, items: [{ nama, durasi_menit, level, deskripsi, intensitas (1..5), harga (>=0), unggulan? }] }
 *  - testimoni      : { rating_avg? (0..5), rating_count? (>=0), items: [{ kutipan, nama, inisial?, bergabung_sejak?, cabang?, jumlah_sesi?, rating? (1..5) }] }
 *  - kebijakan      : { items: [{ nomor?, judul, isi }] }
 *  - panduan_pemula : { eyebrow?, judul?, langkah: [{ nomor?, judul, deskripsi }], keamanan?: string[] }
 *
 * Bentuk baca yang ditoleransi:
 *  - galeri `{ items: ["url"] }` atau `{ items: [{ src, alt }] }` atau
 *    `{ photos: ["url"] }` (string polos tanpa alt).
 *  - faq    `{ items: ["teks"] }`.
 *  - fasilitas `{ items: [{ title, description, icon }] }`.
 */

import { validateWeek, type WeekHours } from "@/shared/opening-hours";

export const CONTENT_SECTIONS = [
  "hero",
  "fasilitas",
  "harga",
  "jadwal",
  "galeri",
  "faq",
  "seo",
  "instruktur",
  "kelas",
  "testimoni",
  "kebijakan",
  "panduan_pemula",
] as const;

export type ContentSectionName = (typeof CONTENT_SECTIONS)[number];

export type SectionEnabledMap = Record<ContentSectionName, boolean>;

export function defaultEnabledMap(): SectionEnabledMap {
  return {
    hero: true,
    fasilitas: true,
    harga: true,
    jadwal: true,
    galeri: true,
    faq: true,
    seo: true,
    instruktur: true,
    kelas: true,
    testimoni: true,
    kebijakan: true,
    panduan_pemula: true,
  };
}

export interface HeroData {
  eyebrow: string;
  title: string;
  subtitle: string;
  cta_text: string;
  wa_label: string;
  hero_art: string;
}

export interface FasilitasItem {
  /** Id UI-only (bukan bagian payload) — penjaga fokus saat baris dihapus. */
  id: string;
  judul: string;
  deskripsi: string;
  ikon: string;
}

export interface PhotoItem {
  id: string;
  url: string;
  alt: string;
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
}

export interface HargaData {
  mata_uang: string;
  /** Nilai mentah input (string) supaya bisa kosong saat diketik. */
  per_jam: string;
  unit_label: string;
  split_capacity: string;
  duration_min: string;
  hold_minutes: string;
  payment_note: string;
}

export interface SeoData {
  title: string;
  description: string;
  vertical: string;
}

export interface InstrukturItem {
  id: string;
  nama: string;
  peran: string;
  bio: string;
  foto_url: string;
  urutan: string;
}

export interface InstrukturData {
  note: string;
  items: InstrukturItem[];
}

export interface KelasItem {
  id: string;
  nama: string;
  durasi_menit: string;
  level: string;
  deskripsi: string;
  intensitas: string;
  harga: string;
  unggulan: boolean;
}

export interface KelasData {
  note: string;
  items: KelasItem[];
}

export interface TestimoniItem {
  id: string;
  kutipan: string;
  nama: string;
  inisial: string;
  bergabung_sejak: string;
  cabang: string;
  jumlah_sesi: string;
  rating: string;
}

export interface TestimoniData {
  rating_avg: string;
  rating_count: string;
  items: TestimoniItem[];
}

export interface KebijakanItem {
  id: string;
  nomor: string;
  judul: string;
  isi: string;
}

export interface PanduanLangkahItem {
  id: string;
  nomor: string;
  judul: string;
  deskripsi: string;
}

export interface PanduanPemulaData {
  eyebrow: string;
  judul: string;
  langkah: PanduanLangkahItem[];
  keamanan: string[];
}

let rowSeq = 0;
/** Id baris stabil untuk editor daftar. */
export function rowId(prefix: string): string {
  rowSeq += 1;
  return `${prefix}-${rowSeq}`;
}

/** Nama ikon aman — teks slug, bukan HTML/SVG mentah dari tenant. */
export const ICON_OPTIONS: { value: string; label: string }[] = [
  { value: "parkir", label: "Parkir" },
  { value: "wifi", label: "WiFi" },
  { value: "shower", label: "Shower" },
  { value: "loker", label: "Loker" },
  { value: "ac", label: "Ber-AC" },
  { value: "kantin", label: "Kantin / kafe" },
  { value: "mushola", label: "Mushola" },
  { value: "aksesibilitas", label: "Aksesibilitas" },
  { value: "peralatan", label: "Sewa peralatan" },
  { value: "ruang-tunggu", label: "Ruang tunggu" },
];

export const ICON_CUSTOM = "__custom";

export const CURRENCIES: { value: string; label: string }[] = [
  { value: "IDR", label: "IDR — Rupiah" },
  { value: "USD", label: "USD — Dollar" },
  { value: "SGD", label: "SGD — Singapore dollar" },
  { value: "MYR", label: "MYR — Ringgit" },
];

export const VERTICAL_OPTIONS: { value: string; label: string }[] = [
  { value: "padel", label: "Padel" },
  { value: "yoga", label: "Yoga" },
  { value: "pilates", label: "Pilates" },
  { value: "clinic", label: "Klinik" },
  { value: "other", label: "Lainnya" },
];

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function numStr(v: unknown): string {
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v === "string") return v;
  return "";
}

function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function optNum(raw: string): number | undefined {
  const v = raw.trim();
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export function emptyHero(): HeroData {
  return { eyebrow: "", title: "", subtitle: "", cta_text: "", wa_label: "", hero_art: "" };
}

export function emptyHarga(): HargaData {
  return {
    mata_uang: "IDR",
    per_jam: "",
    unit_label: "",
    split_capacity: "",
    duration_min: "",
    hold_minutes: "",
    payment_note: "",
  };
}

export function emptySeo(): SeoData {
  return { title: "", description: "", vertical: "" };
}

export function emptyInstruktur(): InstrukturData {
  return { note: "", items: [] };
}

export function emptyKelas(): KelasData {
  return { note: "", items: [] };
}

export function emptyTestimoni(): TestimoniData {
  return { rating_avg: "", rating_count: "", items: [] };
}

export function emptyPanduanPemula(): PanduanPemulaData {
  return { eyebrow: "", judul: "", langkah: [], keamanan: [] };
}

/* -------------------------------- parsing -------------------------------- */

export function parseHero(raw: unknown): HeroData {
  const h = obj(raw);
  return {
    eyebrow: str(h.eyebrow),
    title: str(h.title),
    subtitle: str(h.subtitle),
    cta_text: str(h.cta_text),
    wa_label: str(h.wa_label),
    hero_art: str(h.hero_art),
  };
}

export function parseFasilitas(raw: unknown): FasilitasItem[] {
  const o = obj(raw);
  const list = arr(o.items ?? o.fasilitas);
  return list.map((entry) => {
    const it = obj(entry);
    return {
      id: rowId("fas"),
      judul: str(it.judul ?? it.title),
      deskripsi: str(it.deskripsi ?? it.description),
      ikon: str(it.ikon ?? it.icon),
    };
  });
}

export function parseGallery(raw: unknown): PhotoItem[] {
  const gl = obj(raw);
  const source = gl.photos !== undefined ? gl.photos : gl.items;
  return arr(source).map((entry) => {
    if (typeof entry === "string") return { id: rowId("foto"), url: entry, alt: "" };
    const it = obj(entry);
    return {
      id: rowId("foto"),
      url: str(it.src ?? it.url),
      alt: str(it.alt ?? it.caption),
    };
  });
}

export function parseFaq(raw: unknown): FaqItem[] {
  const fq = obj(raw);
  return arr(fq.items).map((entry) => {
    if (typeof entry === "string") return { id: rowId("faq"), q: entry, a: "" };
    const it = obj(entry);
    return {
      id: rowId("faq"),
      q: str(it.q ?? it.question),
      a: str(it.a ?? it.answer),
    };
  });
}

export function parseHarga(raw: unknown): HargaData {
  const h = obj(raw);
  return {
    mata_uang: str(h.mata_uang) || "IDR",
    per_jam: numStr(h.per_jam),
    unit_label: str(h.unit_label),
    split_capacity: numStr(h.split_capacity),
    duration_min: numStr(h.duration_min),
    hold_minutes: numStr(h.hold_minutes),
    payment_note: str(h.payment_note),
  };
}

/** Seed lama memakai `desc`; CMS lama memakai `description`. Tulis keduanya. */
export function parseSeo(raw: unknown): SeoData {
  const s = obj(raw);
  return {
    title: str(s.title),
    description: str(s.desc ?? s.description),
    vertical: str(s.vertical),
  };
}

export function parseInstruktur(raw: unknown): InstrukturData {
  const o = obj(raw);
  return {
    note: str(o.note),
    items: arr(o.items).map((entry) => {
      const it = obj(entry);
      return {
        id: rowId("ins"),
        nama: str(it.nama),
        peran: str(it.peran),
        bio: str(it.bio),
        foto_url: str(it.foto_url),
        urutan: numStr(it.urutan),
      };
    }),
  };
}

export function parseKelas(raw: unknown): KelasData {
  const o = obj(raw);
  return {
    note: str(o.note),
    items: arr(o.items).map((entry) => {
      const it = obj(entry);
      return {
        id: rowId("kls"),
        nama: str(it.nama),
        durasi_menit: numStr(it.durasi_menit),
        level: str(it.level),
        deskripsi: str(it.deskripsi),
        intensitas: numStr(it.intensitas),
        harga: numStr(it.harga),
        unggulan: it.unggulan === true,
      };
    }),
  };
}

export function parseTestimoni(raw: unknown): TestimoniData {
  const o = obj(raw);
  return {
    rating_avg: numStr(o.rating_avg),
    rating_count: numStr(o.rating_count),
    items: arr(o.items).map((entry) => {
      const it = obj(entry);
      return {
        id: rowId("tst"),
        kutipan: str(it.kutipan),
        nama: str(it.nama),
        inisial: str(it.inisial),
        bergabung_sejak: str(it.bergabung_sejak),
        cabang: str(it.cabang),
        jumlah_sesi: numStr(it.jumlah_sesi),
        rating: numStr(it.rating),
      };
    }),
  };
}

export function parseKebijakan(raw: unknown): KebijakanItem[] {
  const o = obj(raw);
  return arr(o.items).map((entry) => {
    const it = obj(entry);
    return {
      id: rowId("kbj"),
      nomor: str(it.nomor),
      judul: str(it.judul),
      isi: str(it.isi),
    };
  });
}

export function parsePanduanPemula(raw: unknown): PanduanPemulaData {
  const o = obj(raw);
  return {
    eyebrow: str(o.eyebrow),
    judul: str(o.judul),
    langkah: arr(o.langkah).map((entry) => {
      const it = obj(entry);
      return {
        id: rowId("lng"),
        nomor: str(it.nomor),
        judul: str(it.judul),
        deskripsi: str(it.deskripsi),
      };
    }),
    keamanan: arr(o.keamanan).filter((x): x is string => typeof x === "string"),
  };
}

/* ------------------------------ serialisasi ------------------------------ */

export function toHeroPayload(hero: HeroData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    title: hero.title.trim(),
    subtitle: hero.subtitle.trim(),
  };
  if (hero.eyebrow.trim()) out.eyebrow = hero.eyebrow.trim();
  if (hero.cta_text.trim()) out.cta_text = hero.cta_text.trim();
  if (hero.wa_label.trim()) out.wa_label = hero.wa_label.trim();
  if (hero.hero_art.trim()) out.hero_art = hero.hero_art.trim();
  return out;
}

export function toFasilitasPayload(items: FasilitasItem[]): Record<string, unknown> {
  return {
    items: items
      .filter((it) => it.judul.trim() || it.deskripsi.trim() || it.ikon.trim())
      .map((it) => {
        const row: Record<string, unknown> = { judul: it.judul.trim() };
        if (it.deskripsi.trim()) row.deskripsi = it.deskripsi.trim();
        if (it.ikon.trim()) row.ikon = it.ikon.trim();
        return row;
      }),
  };
}

export function toGalleryPayload(items: PhotoItem[]): Record<string, unknown> {
  return {
    photos: items
      .filter((it) => it.url.trim())
      .map((it) => ({ src: it.url.trim(), alt: it.alt.trim() })),
  };
}

export function toFaqPayload(items: FaqItem[]): Record<string, unknown> {
  return {
    items: items
      .filter((it) => it.q.trim() || it.a.trim())
      .map((it) => ({ q: it.q.trim(), a: it.a.trim() })),
  };
}

export function toHargaPayload(harga: HargaData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    mata_uang: harga.mata_uang || "IDR",
  };
  const perJam = optNum(harga.per_jam);
  if (perJam !== undefined) out.per_jam = perJam;
  if (harga.unit_label.trim()) out.unit_label = harga.unit_label.trim();
  const splitCap = optNum(harga.split_capacity);
  if (splitCap !== undefined) out.split_capacity = Math.round(splitCap);
  const durationMin = optNum(harga.duration_min);
  if (durationMin !== undefined) out.duration_min = Math.round(durationMin);
  const holdMin = optNum(harga.hold_minutes);
  if (holdMin !== undefined) out.hold_minutes = Math.round(holdMin);
  if (harga.payment_note.trim()) out.payment_note = harga.payment_note.trim();
  return out;
}

export function toSeoPayload(seo: SeoData): Record<string, unknown> {
  const description = seo.description.trim();
  const out: Record<string, unknown> = { title: seo.title.trim(), desc: description, description };
  if (seo.vertical.trim()) out.vertical = seo.vertical.trim();
  return out;
}

export function toInstrukturPayload(data: InstrukturData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    items: data.items
      .filter((it) => it.nama.trim() || it.peran.trim() || it.bio.trim() || it.foto_url.trim())
      .map((it) => {
        const row: Record<string, unknown> = {
          nama: it.nama.trim(),
          peran: it.peran.trim(),
          bio: it.bio.trim(),
        };
        if (it.foto_url.trim()) row.foto_url = it.foto_url.trim();
        const urutan = optNum(it.urutan);
        if (urutan !== undefined) row.urutan = Math.round(urutan);
        return row;
      }),
  };
  if (data.note.trim()) out.note = data.note.trim();
  return out;
}

export function toKelasPayload(data: KelasData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    items: data.items
      .filter((it) => it.nama.trim() || it.deskripsi.trim() || it.level.trim())
      .map((it) => {
        const durasi = optNum(it.durasi_menit);
        const intensitas = optNum(it.intensitas);
        const harga = optNum(it.harga);
        return {
          nama: it.nama.trim(),
          durasi_menit: durasi !== undefined ? Math.round(durasi) : 60,
          level: it.level.trim(),
          deskripsi: it.deskripsi.trim(),
          intensitas: intensitas !== undefined ? Math.round(intensitas) : 3,
          harga: harga ?? 0,
          unggulan: it.unggulan,
        };
      }),
  };
  if (data.note.trim()) out.note = data.note.trim();
  return out;
}

export function toTestimoniPayload(data: TestimoniData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    items: data.items
      .filter((it) => it.kutipan.trim() || it.nama.trim())
      .map((it) => {
        const row: Record<string, unknown> = {
          kutipan: it.kutipan.trim(),
          nama: it.nama.trim(),
        };
        if (it.inisial.trim()) row.inisial = it.inisial.trim();
        if (it.bergabung_sejak.trim()) row.bergabung_sejak = it.bergabung_sejak.trim();
        if (it.cabang.trim()) row.cabang = it.cabang.trim();
        const sesi = optNum(it.jumlah_sesi);
        if (sesi !== undefined) row.jumlah_sesi = Math.round(sesi);
        const rating = optNum(it.rating);
        if (rating !== undefined) row.rating = Math.round(rating);
        return row;
      }),
  };
  const avg = optNum(data.rating_avg);
  if (avg !== undefined) out.rating_avg = avg;
  const count = optNum(data.rating_count);
  if (count !== undefined) out.rating_count = Math.round(count);
  return out;
}

export function toKebijakanPayload(items: KebijakanItem[]): Record<string, unknown> {
  return {
    items: items
      .filter((it) => it.judul.trim() || it.isi.trim() || it.nomor.trim())
      .map((it) => {
        const row: Record<string, unknown> = {
          judul: it.judul.trim(),
          isi: it.isi.trim(),
        };
        if (it.nomor.trim()) row.nomor = it.nomor.trim();
        return row;
      }),
  };
}

export function toPanduanPemulaPayload(data: PanduanPemulaData): Record<string, unknown> {
  const out: Record<string, unknown> = {
    langkah: data.langkah
      .filter((it) => it.judul.trim() || it.deskripsi.trim() || it.nomor.trim())
      .map((it) => {
        const row: Record<string, unknown> = {
          judul: it.judul.trim(),
          deskripsi: it.deskripsi.trim(),
        };
        if (it.nomor.trim()) row.nomor = it.nomor.trim();
        return row;
      }),
    keamanan: data.keamanan.map((s) => s.trim()).filter(Boolean),
  };
  if (data.eyebrow.trim()) out.eyebrow = data.eyebrow.trim();
  if (data.judul.trim()) out.judul = data.judul.trim();
  return out;
}

/* -------------------------------- validasi ------------------------------- */

export type FieldErrors = Record<string, string>;

export function isHttpUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export interface ContentForm {
  hero: HeroData;
  fasilitas: FasilitasItem[];
  galeri: PhotoItem[];
  faq: FaqItem[];
  jadwal: WeekHours;
  harga: HargaData;
  seo: SeoData;
  instruktur: InstrukturData;
  kelas: KelasData;
  testimoni: TestimoniData;
  kebijakan: KebijakanItem[];
  panduan_pemula: PanduanPemulaData;
  enabled: SectionEnabledMap;
}

/**
 * Validasi longgar selaras aturan backend: field opsional & tenant minimal
 * tidak diblokir. Hanya item yang sudah ditambah tetapi kehilangan kunci
 * wajib (`judul`/`nama`/`kutipan`/`src`/`q`/`a`) atau bernilai angka tidak
 * valid yang ditolak.
 */
export function validateContent(form: ContentForm): FieldErrors {
  const errors: FieldErrors = {};

  if (form.harga.per_jam.trim()) {
    const price = Number(form.harga.per_jam);
    if (!Number.isFinite(price) || price < 0) {
      errors["harga.per_jam"] = "Harga per jam harus berupa angka >= 0.";
    }
  }
  if (form.harga.split_capacity.trim()) {
    const v = Number(form.harga.split_capacity);
    if (!Number.isFinite(v) || v < 1) {
      errors["harga.split_capacity"] = "Kapasitas patungan minimal 1.";
    }
  }
  if (form.harga.duration_min.trim()) {
    const v = Number(form.harga.duration_min);
    if (!Number.isFinite(v) || v < 1) {
      errors["harga.duration_min"] = "Durasi minimal 1 menit.";
    }
  }
  if (form.harga.hold_minutes.trim()) {
    const v = Number(form.harga.hold_minutes);
    if (!Number.isFinite(v) || v < 0) {
      errors["harga.hold_minutes"] = "Waktu hold tidak boleh negatif.";
    }
  }

  form.fasilitas.forEach((it, i) => {
    if (!it.judul.trim()) errors[`fasilitas.${i}.judul`] = "Nama fasilitas wajib diisi.";
  });

  form.galeri.forEach((it, i) => {
    if (!it.url.trim()) {
      errors[`galeri.${i}.url`] = "URL foto wajib diisi.";
    } else if (!isHttpUrl(it.url)) {
      errors[`galeri.${i}.url`] = "URL harus diawali http:// atau https://.";
    }
  });

  form.faq.forEach((it, i) => {
    if (!it.q.trim()) errors[`faq.${i}.q`] = "Pertanyaan wajib diisi.";
    if (!it.a.trim()) errors[`faq.${i}.a`] = "Jawaban wajib diisi.";
  });

  for (const [key, message] of Object.entries(validateWeek(form.jadwal))) {
    errors[`jadwal.${key}`] = message;
  }

  form.instruktur.items.forEach((it, i) => {
    if (!it.nama.trim()) errors[`instruktur.${i}.nama`] = "Nama instruktur wajib diisi.";
    if (it.foto_url.trim() && !isHttpUrl(it.foto_url)) {
      errors[`instruktur.${i}.foto_url`] = "URL foto harus diawali http:// atau https://.";
    }
  });

  form.kelas.items.forEach((it, i) => {
    if (!it.nama.trim()) errors[`kelas.${i}.nama`] = "Nama kelas wajib diisi.";
    if (it.intensitas.trim()) {
      const v = Number(it.intensitas);
      if (!Number.isInteger(v) || v < 1 || v > 5) {
        errors[`kelas.${i}.intensitas`] = "Intensitas harus bilangan bulat 1–5.";
      }
    }
    if (it.harga.trim()) {
      const v = Number(it.harga);
      if (!Number.isFinite(v) || v < 0) {
        errors[`kelas.${i}.harga`] = "Harga kelas harus >= 0.";
      }
    }
    if (it.durasi_menit.trim()) {
      const v = Number(it.durasi_menit);
      if (!Number.isFinite(v) || v < 1) {
        errors[`kelas.${i}.durasi_menit`] = "Durasi kelas minimal 1 menit.";
      }
    }
  });

  if (form.testimoni.rating_avg.trim()) {
    const v = Number(form.testimoni.rating_avg);
    if (!Number.isFinite(v) || v < 0 || v > 5) {
      errors["testimoni.rating_avg"] = "Rating rata-rata harus 0–5.";
    }
  }
  if (form.testimoni.rating_count.trim()) {
    const v = Number(form.testimoni.rating_count);
    if (!Number.isFinite(v) || v < 0) {
      errors["testimoni.rating_count"] = "Jumlah ulasan tidak boleh negatif.";
    }
  }
  form.testimoni.items.forEach((it, i) => {
    if (!it.kutipan.trim()) errors[`testimoni.${i}.kutipan`] = "Kutipan testimoni wajib diisi.";
    if (!it.nama.trim()) errors[`testimoni.${i}.nama`] = "Nama pemberi testimoni wajib diisi.";
    if (it.jumlah_sesi.trim()) {
      const v = Number(it.jumlah_sesi);
      if (!Number.isFinite(v) || v < 0) {
        errors[`testimoni.${i}.jumlah_sesi`] = "Jumlah sesi tidak boleh negatif.";
      }
    }
    if (it.rating.trim()) {
      const v = Number(it.rating);
      if (!Number.isInteger(v) || v < 1 || v > 5) {
        errors[`testimoni.${i}.rating`] = "Rating harus bilangan bulat 1–5.";
      }
    }
  });

  form.kebijakan.forEach((it, i) => {
    if (!it.judul.trim()) errors[`kebijakan.${i}.judul`] = "Judul kebijakan wajib diisi.";
  });

  form.panduan_pemula.langkah.forEach((it, i) => {
    if (!it.judul.trim()) errors[`panduan_pemula.${i}.judul`] = "Judul langkah wajib diisi.";
  });

  return errors;
}

/** Pesan error pertama per grup field, untuk ringkasan di banner. */
export function firstError(errors: FieldErrors): string | null {
  const values = Object.values(errors);
  return values.length > 0 ? values[0] : null;
}

export function errorCount(errors: FieldErrors): number {
  return Object.keys(errors).length;
}
