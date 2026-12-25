import { clsx } from "clsx";
import type * as React from "react";
import { twMerge } from "tailwind-merge";

/**
 * Kluster aksi yang muncul saat baris/kartu di-hover atau fokus keyboard.
 * Parent wajib punya class `group`. Di layar sentuh (tanpa hover) aksi
 * tetap terlihat supaya bisa diketuk.
 */
export function HoverActions({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={twMerge(
        clsx(
          "flex items-center gap-1 opacity-100 transition-opacity duration-150 ease-soft",
          "md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100",
          className,
        ),
      )}
    >
      {children}
    </div>
  );
}

/** Tombol ikon ghost persegi untuk aksi baris/kartu. */
export function ActionIconButton({
  label,
  icon,
  onClick,
  href,
  tone = "default",
  disabled,
  className,
}: {
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "default" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  const classes = twMerge(
    clsx(
      "inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-muted transition-colors ease-soft",
      "hover:bg-hairline-soft hover:text-fg disabled:pointer-events-none disabled:opacity-40",
      tone === "danger" && "hover:text-[var(--status-danger-fg)]",
      className,
    ),
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        title={label}
        aria-label={label}
        className={classes}
      >
        {icon}
      </a>
    );
  }

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={classes}
    >
      {icon}
    </button>
  );
}
