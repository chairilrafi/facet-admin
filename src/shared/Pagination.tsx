import { clsx } from "clsx";
import { Button } from "@/shared/Button";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Baris info di kiri, mis. "1–10 dari 128 booking". */
  info?: string;
  rowsPerPage?: number;
  onRowsPerPageChange?: (n: number) => void;
  className?: string;
}

/** Jendela nomor halaman dengan ellipsis — maksimal 7 elemen. */
function pageWindow(page: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, total, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev > 1) out.push("…");
    out.push(p);
    prev = p;
  }
  return out;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  info,
  rowsPerPage,
  onRowsPerPageChange,
  className,
}: PaginationProps) {
  const total = Math.max(1, totalPages);
  const win = pageWindow(page, total);

  return (
    <div
      className={clsx(
        "flex flex-wrap items-center justify-between gap-3 border-t border-hairline-soft px-3.5 py-3",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        {info ? <span className="meta-label font-tabular">{info}</span> : null}
        {rowsPerPage !== undefined && onRowsPerPageChange ? (
          <label className="flex items-center gap-1.5 text-[12px] text-muted">
            Tampilkan
            <select
              value={rowsPerPage}
              onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
              className="h-7 cursor-pointer rounded-[8px] border border-hairline bg-control px-1.5 text-[12px] font-medium text-fg outline-none transition-[border-color,box-shadow] ease-soft focus:border-primary focus:ring-[3px] focus:ring-[rgb(79_125_240/0.28)]"
              aria-label="Jumlah baris per halaman"
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="w-7 rounded-[8px] px-0"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Halaman sebelumnya"
        >
          ‹
        </Button>
        {win.map((p, i) =>
          p === "…" ? (
            <span key={`dots-${i}`} className="px-1 text-xs text-muted">
              …
            </span>
          ) : (
            <Button
              key={p}
              variant={p === page ? "primary" : "ghost"}
              size="sm"
              className="w-7 rounded-[8px] px-0 font-tabular"
              aria-current={p === page ? "page" : undefined}
              onClick={() => onPageChange(p)}
            >
              {p}
            </Button>
          ),
        )}
        <Button
          variant="ghost"
          size="sm"
          className="w-7 rounded-[8px] px-0"
          disabled={page >= total}
          onClick={() => onPageChange(page + 1)}
          aria-label="Halaman berikutnya"
        >
          ›
        </Button>
      </div>
    </div>
  );
}
