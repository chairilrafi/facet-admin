/**
 * URL situs publik tenant. Dasbor dan situs publik beda host (CMS di
 * dash.facet.app, situs tenant di {slug}.facet.app), jadi path relatif tidak
 * cukup. Set `VITE_PUBLIC_SITE_URL` untuk override (mis. saat dev:
 * http://localhost:3112). Placeholder `{slug}` opsional.
 */
export function publicSiteUrl(slug: string, siteSlug?: string): string | null {
  const clean = slug.trim().replace(/^\/+|\/+$/g, "");
  if (!clean) return null;

  const configured = (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.trim();
  let base: string;
  if (configured?.includes("{slug}")) {
    base = configured.replace(/\{slug\}/g, clean);
  } else if (configured) {
    base = `${configured.replace(/\/+$/, "")}/${clean}`;
  } else {
    base = `https://${clean}.facet.app`;
  }

  // Cabang tertentu: `/{tenant}/{site}` (dev) atau `{tenant}.facet.app/{site}`.
  const site = siteSlug?.trim().replace(/^\/+|\/+$/g, "");
  return site ? `${base.replace(/\/+$/, "")}/${site}` : base;
}

/** Deep link ke anchor bagian landing (mis. #harga). */
export function publicSectionUrl(slug: string, anchor: string): string | null {
  const base = publicSiteUrl(slug);
  if (!base) return null;
  return `${base}#${anchor.replace(/^#/, "")}`;
}

/** Nomor WA -> wa.me. "0812-3456 789" -> "628123456789". */
export function waMeUrl(phone: string): string | null {
  const digits = phone.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  if (!/^\d{8,15}$/.test(normalized)) return null;
  return `https://wa.me/${normalized}`;
}
