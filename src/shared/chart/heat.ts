/**
 * Skala warna okupansi bersama (heatmap & timeline kalender).
 *
 * Alpha eksplisit dari `--facet-500` (47 95 224) — bukan `color-mix()`, agar
 * nilainya deterministik di semua browser dan intensitasnya benar-benar
 * menyandi kepadatan (prinsip Calibration).
 *
 * Batas alpha 0.83 bukan angka asal: dengan teks `var(--fg)` di atas sel,
 * alpha di atas 0.83 membuat kontras mode terang jatuh di bawah 4.5:1
 * (terukur 0.83 → 4.52:1, 1.0 → 3.82:1). Skala 0.06–0.83 lolos WCAG AA di
 * kedua tema untuk semua tingkat kepadatan.
 */
const HEAT_ALPHA_MIN = 0.06;
const HEAT_ALPHA_MAX = 0.83;

export function heatColor(pct: number): string {
  if (pct <= 0) return "var(--hairline-soft)";
  const clamped = Math.min(1, pct);
  const alpha = HEAT_ALPHA_MIN + clamped * (HEAT_ALPHA_MAX - HEAT_ALPHA_MIN);
  return `rgb(47 95 224 / ${alpha.toFixed(3)})`;
}

/** Label tingkat kepadatan untuk legend. */
export const HEAT_STEPS = [0, 30, 60, 85, 100] as const;

export function heatLabel(pct: number): string {
  if (pct <= 0) return "kosong";
  if (pct >= 0.85) return "hampir penuh";
  if (pct >= 0.6) return "ramai";
  if (pct >= 0.3) return "sedang";
  return "sepi";
}
