import { clsx } from "clsx";
import type * as React from "react";
import { twMerge } from "tailwind-merge";

export type BadgeTone = "ok" | "warn" | "info" | "danger" | "neutral";

const toneClass: Record<BadgeTone, string> = {
  ok: "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]",
  warn: "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)]",
  info: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)]",
  danger: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
  neutral: "bg-[var(--status-neutral-bg)] text-[var(--status-neutral-fg)]",
};

export function Badge({
  tone = "neutral",
  children,
  dot = true,
  className,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={twMerge(
        clsx(
          "inline-flex items-center gap-1.5 rounded-[var(--pill-radius)] px-2.5 py-0.5 text-[12px] font-medium leading-tight",
          toneClass[tone],
          className,
        ),
      )}
    >
      {dot ? <span className="h-1 w-1 rounded-full bg-current opacity-85" /> : null}
      {children}
    </span>
  );
}
