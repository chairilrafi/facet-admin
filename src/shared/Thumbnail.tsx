import { clsx } from "clsx";
import * as React from "react";
import { twMerge } from "tailwind-merge";
import { IconBuilding } from "@/shared/icons";

/**
 * Thumbnail SSOT — dipakai grid card, table row, dan halaman lain.
 *
 * Sumber gambar berurutan: `src` → gradasi token Facet + inisial `seed` →
 * ikon bangunan bila keduanya kosong. `src` yang gagal dimuat (broken/404)
 * jatuh ke gradasi, tidak pernah menampilkan ikon rusak browser.
 */

const GRADIENTS = [
  "linear-gradient(135deg, var(--facet-600), var(--facet-800))",
  "linear-gradient(135deg, var(--facet-400), var(--facet-700))",
  "linear-gradient(135deg, var(--facet-500), var(--facet-900))",
  "linear-gradient(135deg, var(--facet-300), var(--facet-600))",
];

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function initialsOf(value: string): string {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  return `${words[0][0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
}

export type ThumbnailSize = "sm" | "md" | "lg";

const sizeClass: Record<ThumbnailSize, string> = {
  sm: "h-10 w-10 rounded-[10px] text-[12px]",
  md: "h-14 w-14 rounded-[12px] text-sm",
  lg: "h-full w-full text-2xl",
};

export function Thumbnail({
  seed,
  label,
  src,
  size = "lg",
  alt,
  className,
}: {
  seed: string;
  /** Teks inisial; default diturunkan dari `seed`. */
  label?: string;
  src?: string | null;
  size?: ThumbnailSize;
  alt?: string;
  className?: string;
}) {
  // Simpan src yang gagal, bukan boolean: sumber baru otomatis dicoba lagi.
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);

  const text = (label ?? initialsOf(seed)).trim().toUpperCase();
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <span
      className={twMerge(
        clsx(
          "relative flex shrink-0 items-center justify-center overflow-hidden select-none",
          sizeClass[size],
          className,
        ),
      )}
      style={showImage ? undefined : { backgroundImage: GRADIENTS[hash(seed) % GRADIENTS.length] }}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt={alt ?? seed}
          loading="lazy"
          onError={() => setFailedSrc(src ?? null)}
          className="h-full w-full object-cover"
        />
      ) : (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_12%,rgb(255_255_255/0.18),transparent_58%)]"
          />
          {text ? (
            <span className="relative font-display font-semibold tracking-[0.02em] text-on-primary">
              {text}
            </span>
          ) : (
            <IconBuilding size={size === "sm" ? 16 : 22} className="relative text-on-primary/80" />
          )}
        </>
      )}
    </span>
  );
}
