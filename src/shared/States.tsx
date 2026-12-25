import { clsx } from "clsx";
import type * as React from "react";
import { twMerge } from "tailwind-merge";
import { Card } from "@/shared/Card";

export function EmptyState({
  title,
  hint,
  icon,
  action,
  className,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={twMerge(
        clsx(
          "flex flex-col items-center gap-2 rounded-[var(--bezel-radius)] border border-dashed border-hairline bg-control px-6 py-10 text-center",
          className,
        ),
      )}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-hairline text-muted">
        {icon ?? <span className="block h-3 w-3 rotate-45 rounded-[2px] border border-current" />}
      </span>
      <p className="font-display text-[13px] font-semibold text-fg">{title}</p>
      {hint ? <p className="max-w-md text-xs leading-relaxed text-muted">{hint}</p> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export function LoadingState({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div
      className={twMerge(clsx("flex flex-col gap-2", className))}
      aria-busy="true"
      aria-live="polite"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-9 animate-pulse rounded-[var(--control-radius)] bg-hairline-soft"
          style={{ animationDelay: `${i * 90}ms` }}
        />
      ))}
    </div>
  );
}

export function ErrorState({
  title = "Gagal memuat data",
  hint = "Cek koneksi ke API lalu coba lagi.",
  onRetry,
  className,
}: {
  title?: string;
  hint?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      className={twMerge(
        clsx(
          "flex flex-col items-center gap-2 rounded-[var(--bezel-radius)] border border-hairline bg-[var(--status-danger-bg)] px-6 py-8 text-center",
          className,
        ),
      )}
    >
      <p className="font-display text-[13px] font-semibold text-[var(--status-danger-fg)]">
        {title}
      </p>
      <p className="text-xs text-[var(--status-danger-fg)] opacity-80">{hint}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 text-xs font-medium underline underline-offset-4"
        >
          Coba lagi
        </button>
      ) : null}
    </div>
  );
}

export function StatSkeleton() {
  return (
    <Card>
      <div className="flex flex-col gap-3 p-3.5">
        <div className="h-3 w-24 animate-pulse rounded bg-hairline-soft" />
        <div className="h-7 w-32 animate-pulse rounded bg-hairline-soft" />
        <div className="h-2 w-20 animate-pulse rounded bg-hairline-soft" />
      </div>
    </Card>
  );
}
