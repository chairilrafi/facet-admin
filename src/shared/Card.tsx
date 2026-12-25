import { clsx } from "clsx";
import type * as React from "react";
import { twMerge } from "tailwind-merge";

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section className={twMerge(clsx("bezel", className))}>
      <div className="bezel-core bg-elevated">{children}</div>
    </section>
  );
}

export function CardHeader({
  title,
  meta,
  action,
  className,
}: {
  title: React.ReactNode;
  meta?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={twMerge(
        clsx(
          "flex items-center justify-between gap-3 border-b border-hairline-soft px-3.5 py-2.5",
          className,
        ),
      )}
    >
      <h2 className="font-display text-[14px] font-semibold tracking-[-0.012em] text-fg">
        {title}
      </h2>
      {action ?? (meta ? <span className="meta-label font-tabular">{meta}</span> : null)}
    </header>
  );
}

export function CardBody({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={twMerge(clsx("p-3.5", className))}>{children}</div>;
}

Card.Header = CardHeader;
Card.Body = CardBody;

/**
 * @deprecated Pakai `Card.Header`. Dipertahankan agar halaman yang belum
 * dimigrasikan tetap berjalan.
 */
export function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display text-[14px] font-semibold tracking-[-0.012em] text-fg">
      {children}
    </h2>
  );
}
