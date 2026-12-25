import { clsx } from "clsx";
import type * as React from "react";
import { twMerge } from "tailwind-merge";

/** Strip kontrol polos untuk halaman list: filter (kiri), cari & aksi (kanan). */
export function ListToolbar({
  search,
  filters,
  actions,
  className,
}: {
  search?: React.ReactNode;
  filters?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={twMerge(clsx("flex flex-wrap items-center justify-between gap-2.5", className))}
    >
      {filters ? <div className="flex flex-1 flex-wrap items-center gap-2">{filters}</div> : null}
      {search || actions ? (
        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:ml-auto sm:w-auto">
          {search ? <div className="w-full sm:w-60">{search}</div> : null}
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
