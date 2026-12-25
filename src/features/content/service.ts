import {
  CONTENT_SECTIONS,
  type ContentForm,
  type ContentSectionName,
  defaultEnabledMap,
  emptyHarga,
  emptyHero,
  emptyInstruktur,
  emptyKelas,
  emptyPanduanPemula,
  emptySeo,
  emptyTestimoni,
  parseFaq,
  parseFasilitas,
  parseGallery,
  parseHarga,
  parseHero,
  parseInstruktur,
  parseKebijakan,
  parseKelas,
  parsePanduanPemula,
  parseSeo,
  parseTestimoni,
  toFaqPayload,
  toFasilitasPayload,
  toGalleryPayload,
  toHargaPayload,
  toHeroPayload,
  toInstrukturPayload,
  toKebijakanPayload,
  toKelasPayload,
  toPanduanPemulaPayload,
  toSeoPayload,
  toTestimoniPayload,
} from "@/features/content/model";
import { api } from "@/lib/api";
import { parseWeekHours, toDaysPayload, type WeekHours } from "@/shared/opening-hours";

export { CONTENT_SECTIONS, type ContentSectionName };

export interface TenantSettingsLite {
  slug?: string;
  name?: string;
}

/** Slug tenant untuk URL publik. Gagal = null (tombol pratinjau dinonaktifkan). */
export async function fetchTenantSlug(): Promise<string> {
  const res = await api.get("/api/tenant/v1/settings");
  const data = res.data as TenantSettingsLite | null;
  return data?.slug ?? "";
}

export interface LogoUploadResult {
  /** URL logo yang kini tersimpan di server, atau null bila endpoint absen. */
  logoUrl: string | null;
  /** true bila endpoint unggah memang belum ada (404/501), bukan error lain. */
  unavailable: boolean;
  message: string;
}

/**
 * Unggah gambar apa pun milik tenant (foto galeri, gambar seksi).
 * Balasan API: 201 { url }. Melempar Error berisi pesan server apa adanya.
 *
 * Field multipart bernama "file" — sama dengan yang dibaca handler.
 */
export async function uploadTenantImage(file: File, folder: string): Promise<{ url: string }> {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);
  const res = await api.post("/api/tenant/v1/settings/images", body, {
    headers: { "Content-Type": undefined },
  });
  const url = (res.data as { url?: string } | null)?.url;
  if (!url) {
    throw new Error("Server menerima berkas tetapi tidak mengembalikan URL.");
  }
  return { url };
}

/**
 * Unggah logo ke `POST /api/tenant/v1/settings/logo` (multipart).
 * Handler membaca field bernama "image", bukan "file" — kalau salah, server
 * membalas 400 "Missing image field" dan unggahan selalu gagal.
 */
export async function uploadTenantLogo(file: File): Promise<LogoUploadResult> {
  const body = new FormData();
  body.append("image", file);
  try {
    const res = await api.post("/api/tenant/v1/settings/logo", body, {
      // Biarkan browser menulis boundary multipart sendiri.
      headers: { "Content-Type": undefined },
    });
    const data = res.data as { logo_url?: string; url?: string } | null;
    const logoUrl = data?.logo_url ?? data?.url ?? null;
    if (logoUrl) {
      return {
        logoUrl,
        unavailable: false,
        message: "Logo terunggah dan tersimpan di server.",
      };
    }
    return {
      logoUrl: null,
      unavailable: false,
      message: "Server menerima berkas tetapi tidak mengembalikan URL logo.",
    };
  } catch (err) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    if (status === 404 || status === 405 || status === 501) {
      return {
        logoUrl: null,
        unavailable: true,
        message:
          "unggah belum tersedia — API tenant belum punya endpoint unggah logo (server membalas " +
          `${status}).`,
      };
    }
    return {
      logoUrl: null,
      unavailable: false,
      message: apiErrorMessage(err, "Gagal mengunggah logo"),
    };
  }
}

export interface SiteOption {
  id: string;
  name: string;
  slug: string;
}

/** Daftar cabang tenant untuk pemilih "per cabang". */
export async function fetchSites(): Promise<SiteOption[]> {
  const res = await api.get("/api/tenant/v1/sites");
  const payload = res.data as { items?: SiteOption[] } | SiteOption[] | null;
  const list = Array.isArray(payload) ? payload : (payload?.items ?? []);
  return list.map((s) => ({ id: s.id, name: s.name, slug: s.slug ?? "" }));
}

export interface ThemePayload {
  template_id?: "sporty" | "clinical" | "wellness";
  primary_color?: string | null;
  font?: string | null;
  logo_url?: string | null;
}

export interface ContentSection {
  section: string;
  data: Record<string, unknown>;
  enabled?: boolean;
}

export interface LoadedContent {
  theme: ThemePayload;
  bySection: Record<string, Record<string, unknown>>;
  form: ContentForm & { jadwal: WeekHours };
}

function siteQuery(siteId: string): string {
  return siteId ? `?site_id=${encodeURIComponent(siteId)}` : "";
}

/**
 * Muat tema + seluruh section konten dalam satu query. Tema boleh gagal
 * (older API) tanpa menggagalkan halaman; konten tidak boleh — error-nya
 * diteruskan ke ErrorState.
 */
export async function fetchContentTheme(siteId: string): Promise<LoadedContent> {
  const q = siteQuery(siteId);
  const [themeRes, contentRes] = await Promise.all([
    api.get(`/api/tenant/v1/theme${q}`).catch(() => null),
    api.get(`/api/tenant/v1/content${q}`),
  ]);
  const theme = (themeRes?.data as ThemePayload | null) ?? {};
  const sections = (contentRes.data as ContentSection[] | null) ?? [];
  const bySection: Record<string, Record<string, unknown>> = {};
  const enabled = defaultEnabledMap();
  for (const s of sections) {
    bySection[s.section] = (s.data ?? {}) as Record<string, unknown>;
    if (
      (CONTENT_SECTIONS as readonly string[]).includes(s.section) &&
      typeof s.enabled === "boolean"
    ) {
      enabled[s.section as ContentSectionName] = s.enabled;
    }
  }

  return {
    theme,
    bySection,
    form: {
      hero: bySection.hero ? parseHero(bySection.hero) : emptyHero(),
      fasilitas: parseFasilitas(bySection.fasilitas),
      galeri: parseGallery(bySection.galeri),
      faq: parseFaq(bySection.faq),
      harga: bySection.harga ? parseHarga(bySection.harga) : emptyHarga(),
      jadwal: parseWeekHours(bySection.jadwal),
      seo: bySection.seo ? parseSeo(bySection.seo) : emptySeo(),
      instruktur: bySection.instruktur ? parseInstruktur(bySection.instruktur) : emptyInstruktur(),
      kelas: bySection.kelas ? parseKelas(bySection.kelas) : emptyKelas(),
      testimoni: bySection.testimoni ? parseTestimoni(bySection.testimoni) : emptyTestimoni(),
      kebijakan: parseKebijakan(bySection.kebijakan),
      panduan_pemula: bySection.panduan_pemula
        ? parsePanduanPemula(bySection.panduan_pemula)
        : emptyPanduanPemula(),
      enabled,
    },
  };
}

export interface SaveContentInput {
  siteId: string;
  form: ContentForm & { jadwal: WeekHours };
  theme: {
    template_id: string;
    primary_color: string;
    font: string;
    logo_url: string;
  };
}

export interface SaveFailure {
  section: string;
  message: string;
}

export interface SaveResult {
  saved: string[];
  failed: SaveFailure[];
}

export async function saveThemeOnly(
  siteId: string,
  theme: SaveContentInput["theme"],
): Promise<void> {
  await api.put(`/api/tenant/v1/theme${siteQuery(siteId)}`, {
    template_id: theme.template_id,
    primary_color: theme.primary_color,
    font: theme.font,
    logo_url: theme.logo_url.trim() || null,
  });
}

function sectionDataOf(
  form: ContentForm & { jadwal: WeekHours },
  section: ContentSectionName,
): Record<string, unknown> {
  switch (section) {
    case "hero":
      return toHeroPayload(form.hero);
    case "fasilitas":
      return toFasilitasPayload(form.fasilitas);
    case "harga":
      return toHargaPayload(form.harga);
    case "jadwal":
      return toDaysPayload(form.jadwal);
    case "galeri":
      return toGalleryPayload(form.galeri);
    case "faq":
      return toFaqPayload(form.faq);
    case "seo":
      return toSeoPayload(form.seo);
    case "instruktur":
      return toInstrukturPayload(form.instruktur);
    case "kelas":
      return toKelasPayload(form.kelas);
    case "testimoni":
      return toTestimoniPayload(form.testimoni);
    case "kebijakan":
      return toKebijakanPayload(form.kebijakan);
    case "panduan_pemula":
      return toPanduanPemulaPayload(form.panduan_pemula);
  }
}

export async function saveSingleSection(
  siteId: string,
  form: ContentForm & { jadwal: WeekHours },
  section: ContentSectionName,
): Promise<void> {
  await api.put(`/api/tenant/v1/content${siteQuery(siteId)}`, {
    section,
    data: sectionDataOf(form, section),
    enabled: form.enabled[section] ?? true,
  });
}

/**
 * Tulis tema + setiap section, lalu laporkan hasil per section.
 *
 * Sengaja TIDAK berhenti pada kegagalan pertama: API bisa menolak satu section
 * dan kita tetap ingin section lain tersimpan. Setiap penolakan dilaporkan apa
 * adanya ke pemanggil.
 */
export async function saveContentTheme(input: SaveContentInput): Promise<SaveResult> {
  const { siteId, form, theme } = input;
  const saved: string[] = [];
  const failed: SaveFailure[] = [];

  try {
    await api.put(`/api/tenant/v1/theme${siteQuery(siteId)}`, {
      template_id: theme.template_id,
      primary_color: theme.primary_color,
      font: theme.font,
      logo_url: theme.logo_url.trim() || null,
    });
    saved.push("tema");
  } catch (err) {
    failed.push({ section: "tema", message: apiErrorMessage(err, "Gagal menyimpan tema") });
  }

  const sections: { section: ContentSectionName; data: Record<string, unknown> }[] = [
    { section: "hero", data: toHeroPayload(form.hero) },
    { section: "fasilitas", data: toFasilitasPayload(form.fasilitas) },
    { section: "harga", data: toHargaPayload(form.harga) },
    { section: "jadwal", data: toDaysPayload(form.jadwal) },
    { section: "galeri", data: toGalleryPayload(form.galeri) },
    { section: "faq", data: toFaqPayload(form.faq) },
    { section: "seo", data: toSeoPayload(form.seo) },
    { section: "instruktur", data: toInstrukturPayload(form.instruktur) },
    { section: "kelas", data: toKelasPayload(form.kelas) },
    { section: "testimoni", data: toTestimoniPayload(form.testimoni) },
    { section: "kebijakan", data: toKebijakanPayload(form.kebijakan) },
    { section: "panduan_pemula", data: toPanduanPemulaPayload(form.panduan_pemula) },
  ];

  for (const item of sections) {
    try {
      await api.put(`/api/tenant/v1/content${siteQuery(siteId)}`, {
        section: item.section,
        data: item.data,
        enabled: form.enabled[item.section] ?? true,
      });
      saved.push(item.section);
    } catch (err) {
      failed.push({
        section: item.section,
        message: apiErrorMessage(err, `Gagal menyimpan section ${item.section}`),
      });
    }
  }

  return { saved, failed };
}

/** Ambil pesan error API apa adanya (envelope {message}); jangan ditelan. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: unknown; status?: number };
    message?: string;
  };
  const body = e?.response?.data;
  if (body && typeof body === "object") {
    const envelope = body as { message?: unknown; error?: unknown };
    for (const candidate of [envelope.message, envelope.error]) {
      if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    }
  }
  if (typeof body === "string" && body.trim() && body.trim().length <= 200) {
    return `${fallback}: ${body.trim()}`;
  }
  if (e?.response?.status) return `${fallback} (HTTP ${e.response.status}).`;
  if (e?.message) return `${fallback} (${e.message}).`;
  return fallback;
}

export {
  emptyHarga,
  emptyHero,
  emptyInstruktur,
  emptyKelas,
  emptyPanduanPemula,
  emptySeo,
  emptyTestimoni,
};
