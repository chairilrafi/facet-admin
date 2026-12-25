import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type RowData,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import * as React from "react";
import { cn } from "@/lib/cn";
import { Pagination, type PaginationProps } from "@/shared/Pagination";
import { EmptyState } from "@/shared/States";

/** Meta kolom: kontrol perataan header & sel (default left). */
declare module "@tanstack/react-table" {
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: "left" | "center" | "right";
  }
}

export interface DataTableProps<T extends object> {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  isLoading?: boolean;
  /** Filter global: controlled bila disediakan, else internal. */
  globalFilter?: string;
  onGlobalFilterChange?: (v: string) => void;
  /** Pagination server-driven; bila diisi, pagination internal di-nonaktifkan. */
  pagination?: PaginationProps;
  /** Slot aksi baris — dirender sebagai kolom terakhir. */
  rowActions?: (row: T) => React.ReactNode;
  /** Klik baris (navigasi detail). Sel aksi otomatis di-stop dari event ini. */
  onRowClick?: (row: T) => void;
  emptyIcon?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Id unik baris; default `id` bila ada, else index. */
  getRowId?: (row: T) => string;
  className?: string;
}

/**
 * Tabel generik (SSoT) berbasis TanStack Table. Semua halaman list memakai
 * komponen ini — cukup beri `columns` + `data`, tidak perlu menyusun table
 * atau pagination sendiri.
 */
export function DataTable<T extends object>({
  columns,
  data,
  isLoading,
  globalFilter,
  onGlobalFilterChange,
  pagination,
  rowActions,
  onRowClick,
  emptyIcon,
  emptyTitle = "Belum ada data",
  emptyDescription,
  getRowId,
  className,
}: DataTableProps<T>) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [internalGlobalFilter, setInternalGlobalFilter] = React.useState("");
  const [internalPagination, setInternalPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const filterValue = globalFilter ?? internalGlobalFilter;
  const onFilterChange = onGlobalFilterChange ?? setInternalGlobalFilter;

  const serverPaginated = Boolean(pagination);
  const tableData = React.useMemo(() => (isLoading ? [] : data), [isLoading, data]);

  const displayColumns = React.useMemo(() => {
    if (!rowActions) return columns;
    return [
      ...columns,
      {
        id: "__actions",
        header: () => null,
        cell: ({ row }) => rowActions(row.original),
      } as ColumnDef<T, unknown>,
    ];
  }, [columns, rowActions]);

  const table = useReactTable({
    data: tableData,
    columns: displayColumns,
    state: {
      sorting,
      globalFilter: filterValue,
      pagination: serverPaginated ? undefined : internalPagination,
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: onFilterChange,
    onPaginationChange: setInternalPagination,
    globalFilterFn: "includesString",
    getRowId: getRowId
      ? (row) => getRowId(row)
      : (row) => String((row as { id?: unknown }).id ?? ""),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: serverPaginated,
    autoResetPageIndex: false,
  });

  if (isLoading) {
    return <TableSkeleton columnCount={displayColumns.length} />;
  }

  if (table.getRowModel().rows.length === 0) {
    return (
      <EmptyState className="m-3.5" icon={emptyIcon} title={emptyTitle} hint={emptyDescription} />
    );
  }

  return (
    <div className={className}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-hairline-soft">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const align = header.column.columnDef.meta?.align;
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={
                        sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : undefined
                      }
                      className={cn(
                        "meta-label whitespace-nowrap px-3 py-2.5 font-normal",
                        align === "right" && "text-right",
                        align === "center" && "text-center",
                        sorted && "text-primary",
                      )}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={cn(
                            "inline-flex items-center gap-1 transition-colors ease-soft hover:text-fg",
                            align === "right" && "flex-row-reverse",
                          )}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <SortIcon state={sorted} />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-hairline-soft">
            {table.getRowModel().rows.map((row) => {
              const clickable = Boolean(onRowClick);
              return (
                <tr
                  key={row.id}
                  data-clickable={clickable || undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onClick={
                    onRowClick
                      ? (e) => {
                          // Abaikan klik pada sel aksi (tombol per baris).
                          if ((e.target as HTMLElement).closest("[data-row-action]")) return;
                          onRowClick(row.original);
                        }
                      : undefined
                  }
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.key !== "Enter" && e.key !== " ") return;
                          if ((e.target as HTMLElement).closest("[data-row-action]")) return;
                          e.preventDefault();
                          onRowClick(row.original);
                        }
                      : undefined
                  }
                  className={cn(
                    "group transition-colors ease-soft hover:bg-hairline-soft/60",
                    clickable &&
                      "cursor-pointer focus-visible:relative focus-visible:z-10 focus-visible:bg-hairline-soft/60",
                  )}
                >
                  {row.getVisibleCells().map((cell) => {
                    const align = cell.column.columnDef.meta?.align;
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          "px-3 py-2 text-fg",
                          align === "right" && "text-right font-tabular",
                          align === "center" && "text-center",
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {serverPaginated && pagination ? (
        <Pagination {...pagination} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline-soft px-3.5 py-3">
          <span className="meta-label font-tabular">{table.getRowModel().rows.length} baris</span>
          <Pagination
            page={internalPagination.pageIndex + 1}
            totalPages={Math.max(1, table.getPageCount())}
            onPageChange={(p) => setInternalPagination((s) => ({ ...s, pageIndex: p - 1 }))}
          />
        </div>
      )}
    </div>
  );
}

function TableSkeleton({ columnCount }: { columnCount: number }) {
  const cols = Math.max(1, columnCount);
  return (
    <div className="p-3.5" aria-busy="true" aria-live="polite">
      {[0, 1, 2, 3, 4].map((r) => (
        <div
          key={r}
          className="flex gap-4 border-t border-hairline-soft py-3 first:border-t-0 first:pt-0"
          style={{ animationDelay: `${r * 80}ms` }}
        >
          {Array.from({ length: cols }).map((_, c) => (
            <div
              key={c}
              className="h-3.5 flex-1 animate-pulse rounded bg-hairline-soft"
              style={{ animationDelay: `${r * 80}ms` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function SortIcon({ state }: { state: false | "asc" | "desc" }) {
  const active = state === "asc" || state === "desc";
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0 opacity-40", active && "opacity-100 text-primary")}
      aria-hidden
    >
      {state === "asc" ? (
        <path d="m18 15-6-6-6 6" />
      ) : state === "desc" ? (
        <path d="m6 9 6 6 6-6" />
      ) : (
        <>
          <path d="m8 9 4-4 4 4" />
          <path d="m16 15-4 4-4-4" />
        </>
      )}
    </svg>
  );
}
