/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** "true" mengaktifkan mock in-memory. Default mati: selalu API asli. */
  readonly VITE_USE_MOCK?: string;
  /**
   * Basis URL situs publik tenant. Default `https://{slug}.facet.app`.
   * Dev: http://localhost:3112 — placeholder `{slug}` didukung.
   */
  readonly VITE_PUBLIC_SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
