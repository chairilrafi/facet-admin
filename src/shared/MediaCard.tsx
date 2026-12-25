import type * as React from "react";
import { Card } from "@/shared/Card";
import { HoverActions } from "@/shared/HoverActions";

/**
 * Kartu koleksi bergambar: cover + judul + meta, aksi muncul saat hover.
 * SSOT untuk tampilan grid di halaman list (sites, resources, promos, dst).
 */
export function MediaCard({
  cover,
  badge,
  title,
  subtitle,
  meta,
  actions,
  className,
}: {
  cover: React.ReactNode;
  badge?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={`group overflow-hidden transition-[transform,box-shadow] duration-200 ease-soft hover:-translate-y-0.5 ${className ?? ""}`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-[var(--bezel-radius)] bg-hairline-soft">
        {cover}
        {badge ? <div className="absolute left-2 top-2">{badge}</div> : null}
        {actions ? (
          <HoverActions className="absolute right-1.5 top-1.5">{actions}</HoverActions>
        ) : null}
      </div>
      <div className="flex flex-col gap-1 px-3 pb-3 pt-2.5">
        <h3 className="truncate font-display text-[13px] font-semibold text-fg">{title}</h3>
        {subtitle ? <p className="truncate text-[12px] text-muted">{subtitle}</p> : null}
        {meta ? <div className="mt-0.5">{meta}</div> : null}
      </div>
    </Card>
  );
}
