import { clsx } from "clsx";
import type * as React from "react";
import { twMerge } from "tailwind-merge";
import { IconAlert, IconCheck, IconClose } from "@/shared/icons";

export type BannerTone = "ok" | "danger" | "warn" | "info";

const TONE: Record<BannerTone, { bg: string; fg: string }> = {
  ok: { bg: "var(--status-ok-bg)", fg: "var(--status-ok-fg)" },
  danger: { bg: "var(--status-danger-bg)", fg: "var(--status-danger-fg)" },
  warn: { bg: "var(--status-warn-bg)", fg: "var(--status-warn-fg)" },
  info: { bg: "var(--status-info-bg)", fg: "var(--status-info-fg)" },
};

/**
 * Banner hasil aksi (sukses/gagal/peringatan). Dipakai halaman yang harus
 * menampilkan pesan server apa adanya, bukan hanya toast yang lewat.
 */
export function Banner({
  tone = "info",
  title,
  children,
  onDismiss,
  className,
}: {
  tone?: BannerTone;
  title: React.ReactNode;
  children?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const palette = TONE[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      aria-live="polite"
      className={twMerge(
        clsx(
          "flex items-start gap-2.5 rounded-[var(--bezel-radius)] border border-hairline px-3.5 py-2.5",
          className,
        ),
      )}
      style={{ background: palette.bg, color: palette.fg }}
    >
      <span className="mt-0.5 shrink-0">
        {tone === "ok" ? <IconCheck size={14} /> : <IconAlert size={14} />}
      </span>
      <div className="flex-1">
        <p className="font-display text-xs font-semibold">{title}</p>
        {children ? <div className="mt-0.5 text-[12px] leading-relaxed">{children}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup pesan"
          className="rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
        >
          <IconClose size={12} />
        </button>
      ) : null}
    </div>
  );
}
