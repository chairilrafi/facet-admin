import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import * as React from "react";
import { BookingBadge, STATUS_LABELS } from "@/features/bookings/BookingBadge";
import { BookingDateFilter, rangeToIso } from "@/features/bookings/BookingDateFilter";
import { CheckinDialog } from "@/features/bookings/CheckinDialog";
import {
  type BookingKind,
  bookingStatsKey,
  bookingsKey,
  fetchBookings,
} from "@/features/bookings/service";
import type { Booking, BookingStatus } from "@/features/bookings/types";
import { fetchSites } from "@/features/site/service";
import { api } from "@/lib/api";
import { formatDateTime, formatIDR } from "@/lib/format";
import { useDebounced } from "@/lib/use-debounced";
import { Button } from "@/shared/Button";
import { DataTable } from "@/shared/DataTable";
import { FilterDropdown, type FilterDropdownOption } from "@/shared/FilterDropdown";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { IconBuilding, IconEdit, IconScan, IconTag } from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { SearchInput } from "@/shared/SearchInput";
import { ErrorState } from "@/shared/States";

const STATUS_SELECT_OPTIONS: FilterDropdownOption[] = [
  { value: "held", label: STATUS_LABELS.held, dotColor: "var(--status-warn-fg)" },
  { value: "pending", label: STATUS_LABELS.pending, dotColor: "var(--status-warn-fg)" },
  { value: "paid", label: STATUS_LABELS.paid, dotColor: "var(--status-info-fg)" },
  { value: "checked_in", label: STATUS_LABELS.checked_in, dotColor: "var(--status-ok-fg)" },
  { value: "cancelled", label: STATUS_LABELS.cancelled, dotColor: "var(--status-neutral-fg)" },
  { value: "no_show", label: STATUS_LABELS.no_show, dotColor: "var(--status-danger-fg)" },
];

/**
 * Tabel booking (tenant/console) — server-driven: filter inline (Venue, Status,
 * Tanggal) di kiri, pencarian di kanan, pagination, check-in per baris, dan
 * booking walk-in. Klik baris membuka halaman detail.
 */
export function BookingsTable({ kind }: { kind: BookingKind }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [siteId, setSiteId] = React.useState("");
  const [status, setStatus] = React.useState<BookingStatus | "">("");
  const [dateFrom, setDateFrom] = React.useState<string | null>(null);
  const [dateTo, setDateTo] = React.useState<string | null>(null);
  const [searchInput, setSearchInput] = React.useState("");
  const search = useDebounced(searchInput);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [target, setTarget] = React.useState<Booking | null>(null);

  const isTenant = kind === "tenant";
  const range = rangeToIso(dateFrom, dateTo);

  const queryKey = bookingsKey(kind);
  const query = useQuery({
    queryKey: [
      queryKey,
      page,
      pageSize,
      status || "semua",
      search,
      isTenant ? siteId : null,
      isTenant ? range.from : null,
      isTenant ? range.to : null,
    ],
    queryFn: () =>
      fetchBookings({
        kind,
        page,
        pageSize,
        status: status || (isTenant ? undefined : "semua"),
        search,
        siteId: isTenant ? siteId || undefined : undefined,
        from: isTenant ? range.from : undefined,
        to: isTenant ? range.to : undefined,
      }),
  });

  const changeSite = (next: string) => {
    setSiteId(next);
    setPage(1);
  };
  const changeStatus = (next: string) => {
    setStatus(next as BookingStatus | "");
    setPage(1);
  };
  const changeDate = (nextFrom: string | null, nextTo: string | null) => {
    setDateFrom(nextFrom);
    setDateTo(nextTo);
    setPage(1);
  };
  const resetFilters = () => {
    setSiteId("");
    setStatus("");
    setDateFrom(null);
    setDateTo(null);
    setPage(1);
  };
  const changeSearch = (next: string) => {
    setSearchInput(next);
    setPage(1);
  };
  const changePageSize = (n: number) => {
    setPageSize(n);
    setPage(1);
  };

  const tenantsQ = useQuery({
    queryKey: ["booking-tenant-names"],
    queryFn: async () =>
      (await api.get("/api/console/v1/tenants")).data as { id: string; name: string }[],
    enabled: kind === "console",
  });
  const names = React.useMemo(
    () => new Map((tenantsQ.data ?? []).map((t) => [t.id, t.name])),
    [tenantsQ.data],
  );

  const sitesQ = useQuery({
    queryKey: ["booking-sites"],
    queryFn: fetchSites,
    enabled: isTenant,
  });
  const siteOptions = React.useMemo(
    () => (sitesQ.data ?? []).map((s) => ({ value: s.id, label: s.name })),
    [sitesQ.data],
  );

  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: [queryKey] });
    void qc.invalidateQueries({ queryKey: [bookingStatsKey(kind)] });
  };

  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const hasFilters =
    Boolean(status) || (isTenant && (Boolean(siteId) || Boolean(dateFrom || dateTo)));

  const columns = React.useMemo<ColumnDef<Booking, unknown>[]>(() => {
    const base: ColumnDef<Booking, unknown>[] = [
      {
        accessorKey: "id",
        header: "ID",
        cell: ({ getValue }) => (
          <span className="font-mono text-xs text-muted">{String(getValue()).slice(0, 8)}</span>
        ),
      },
    ];
    if (kind === "console") {
      base.push({
        id: "tenant",
        header: "Tenant",
        cell: ({ row }) =>
          names.get(row.original.tenant_id ?? "") ??
          (row.original.tenant_id ? row.original.tenant_id.slice(0, 8) : "—"),
      });
    }
    base.push(
      {
        accessorKey: "site_name",
        header: "Venue",
        cell: ({ getValue }) => (getValue() as string | null | undefined) ?? "—",
      },
      {
        accessorKey: "customer_name",
        header: "Pelanggan",
        cell: ({ getValue }) => (
          <span className="font-medium text-fg">{(getValue() as string | null) ?? "—"}</span>
        ),
      },
      {
        accessorKey: "start_at",
        header: "Jadwal",
        cell: ({ getValue }) => (
          <span className="text-xs font-tabular text-muted">
            {getValue() ? formatDateTime(getValue() as string) : "—"}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ getValue }) => <BookingBadge status={getValue() as BookingStatus} />,
      },
      {
        accessorKey: "total",
        header: "Total",
        meta: { align: "right" },
        cell: ({ getValue }) => (
          <span className="font-medium font-tabular text-fg">
            {formatIDR((getValue() as number | undefined) ?? 0)}
          </span>
        ),
      },
    );
    return base;
  }, [kind, names]);

  return (
    <>
      <div className="border-b border-hairline-soft px-3.5 py-3">
        <ListToolbar
          filters={
            <>
              {isTenant ? (
                <FilterDropdown
                  ariaLabel="Filter venue"
                  placeholder="Semua venue"
                  icon={<IconBuilding size={13} />}
                  value={siteId}
                  onChange={changeSite}
                  options={siteOptions}
                />
              ) : null}
              <FilterDropdown
                ariaLabel="Filter status"
                placeholder="Semua status"
                icon={<IconTag size={13} />}
                value={status}
                onChange={changeStatus}
                options={STATUS_SELECT_OPTIONS}
              />
              {isTenant ? (
                <BookingDateFilter from={dateFrom} to={dateTo} onChange={changeDate} />
              ) : null}
              {hasFilters ? (
                <Button size="xs" variant="ghost" onClick={resetFilters}>
                  Reset
                </Button>
              ) : null}
            </>
          }
          search={
            <SearchInput
              value={searchInput}
              onChange={changeSearch}
              placeholder="Cari pelanggan, ID, resource…"
              ariaLabel="Cari booking"
              className="w-full"
            />
          }
        />
      </div>

      {query.isError ? (
        <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
      ) : (
        <DataTable<Booking>
          columns={columns}
          data={items}
          isLoading={query.isLoading}
          getRowId={(row) => row.id}
          onRowClick={(b) =>
            navigate({
              to: kind === "console" ? "/console/bookings/$id" : "/bookings/$id",
              params: { id: b.id },
            })
          }
          rowActions={(b) => (
            <div data-row-action>
              <HoverActions className="justify-end">
                {isTenant ? (
                  <ActionIconButton
                    label="Ubah"
                    icon={<IconEdit size={14} />}
                    onClick={() =>
                      void navigate({ to: "/bookings/$id/edit", params: { id: b.id } })
                    }
                  />
                ) : null}
                <ActionIconButton
                  label="Check-in"
                  icon={<IconScan size={14} />}
                  onClick={() => setTarget(b)}
                  disabled={b.status !== "paid"}
                />
              </HoverActions>
            </div>
          )}
          pagination={{
            page,
            totalPages,
            onPageChange: setPage,
            rowsPerPage: pageSize,
            onRowsPerPageChange: changePageSize,
            info: `${from} – ${to} dari ${total} booking`,
          }}
          emptyIcon={<IconScan size={16} />}
          emptyTitle="Belum ada booking"
          emptyDescription="Booking dari landing (hold 12 menit → bayar → QR) akan muncul di sini."
        />
      )}

      <CheckinDialog
        open={target !== null}
        target={target}
        onClose={() => setTarget(null)}
        onDone={invalidateAll}
      />
    </>
  );
}
