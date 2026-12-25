import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { api } from "@/lib/api";
import { formatIDR } from "@/lib/format";
import { buttonClass, IconChip } from "@/shared/Button";
import { Card } from "@/shared/Card";
import type { Point } from "@/shared/chart";
import { BarChart, DonutChart, LineChart } from "@/shared/chart";
import { IconArrowUpRight } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { SegmentedControl } from "@/shared/SegmentedControl";
import { StatCard } from "@/shared/StatCard";
import { ErrorState, StatSkeleton } from "@/shared/States";

interface Tenant {
  id: string;
  name: string;
  status: string;
  vertical: string;
  created_at?: string;
}

interface Booking {
  id: string;
  status: string;
  total: number;
  start_at?: string | null;
  tenant_id?: string;
}

interface ConsoleStats {
  range: { from: string; to: string };
  tenants: { total: number; trial: number; active: number; suspended: number };
  bookings: { total: number; paid_today: number };
  revenue: { today: number; range: number };
  trend: { label: string; revenue: number; bookings: number }[];
  top_tenants: { tenant_id: string; name: string; bookings: number; revenue: number }[];
}

type Range = "7" | "30" | "90";

export default function ConsoleOverviewPage() {
  const [range, setRange] = React.useState<Range>("7");

  const tenantsQ = useQuery({
    queryKey: ["console-overview-tenants"],
    queryFn: async () => (await api.get("/api/console/v1/tenants")).data as Tenant[],
  });
  const booksQ = useQuery({
    queryKey: ["console-overview-bookings"],
    queryFn: async () => (await api.get("/api/console/v1/bookings?limit=200")).data as Booking[],
  });
  const statsQ = useQuery({
    queryKey: ["console-overview-stats", range],
    queryFn: async () => {
      const from = new Date();
      from.setDate(from.getDate() - (Number(range) - 1));
      const res = await api.get("/api/console/v1/stats", {
        params: { from: from.toISOString() },
      });
      return res.data as ConsoleStats;
    },
  });

  const tenants = tenantsQ.data ?? [];
  const books = booksQ.data ?? [];
  const stats = statsQ.data;
  const trialCount = stats?.tenants.trial ?? tenants.filter((t) => t.status === "trial").length;
  const revenueToday = stats?.revenue.today ?? 0;

  const trend = React.useMemo<Point[]>(
    () =>
      (stats?.trend ?? []).map((t) => ({
        label: new Date(t.label).toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
        value: t.revenue,
      })),
    [stats],
  );

  const statusSlices = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of books) counts.set(b.status, (counts.get(b.status) ?? 0) + 1);
    return [
      { label: "Lunas", value: counts.get("paid") ?? 0 },
      { label: "Check-in", value: counts.get("checked_in") ?? 0 },
      { label: "Menunggu", value: counts.get("pending") ?? 0 },
      { label: "Hold", value: counts.get("held") ?? 0 },
    ];
  }, [books]);

  const topTenants = React.useMemo<Point[]>(() => {
    if (stats?.top_tenants?.length) {
      return stats.top_tenants.slice(0, 5).map((t) => ({ label: t.name, value: t.bookings }));
    }
    const counts = new Map<string, number>();
    for (const b of books) {
      if (!b.tenant_id) continue;
      counts.set(b.tenant_id, (counts.get(b.tenant_id) ?? 0) + 1);
    }
    const nameById = new Map(tenants.map((t) => [t.id, t.name]));
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, v]) => ({ label: nameById.get(id) ?? id.slice(0, 6), value: v }));
  }, [stats, books, tenants]);

  const loading = tenantsQ.isLoading || statsQ.isLoading || booksQ.isLoading;
  const failed = tenantsQ.isError || statsQ.isError || booksQ.isError;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Status platform"
        description="Ringkasan lintas tenant, pendapatan, dan sebaran status booking."
        actions={
          <SegmentedControl<Range>
            ariaLabel="Rentang waktu"
            value={range}
            onChange={setRange}
            options={[
              { value: "7", label: "7 hari" },
              { value: "30", label: "30 hari" },
              { value: "90", label: "90 hari" },
            ]}
          />
        }
      />

      {failed ? (
        <ErrorState
          onRetry={() => void Promise.all([tenantsQ.refetch(), statsQ.refetch(), booksQ.refetch()])}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)
        ) : (
          <>
            <StatCard
              label="Total tenant"
              value={tenants.length}
              hint={`${tenants.filter((t) => t.status === "active").length} aktif`}
            />
            <StatCard
              label="Trial menunggu"
              value={trialCount}
              hint="perlu ditinjau"
              tone={trialCount > 0 ? "default" : "primary"}
            />
            <StatCard
              label="Booking lunas hari ini"
              value={stats?.bookings.paid_today ?? 0}
              hint="paid + check-in"
            />
            <StatCard
              label="Omset platform hari ini"
              value={formatIDR(revenueToday)}
              tone="primary"
              hint={`omset ${range} hari: ${formatIDR(stats?.revenue.range ?? 0)}`}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <Card.Header
            title="Tren omset platform"
            action={
              <span className="meta-label font-tabular">
                {trend.reduce((s, p) => s + p.value, 0) > 0
                  ? formatIDR(trend.reduce((s, p) => s + p.value, 0))
                  : "—"}
              </span>
            }
          />
          <Card.Body>
            {loading ? (
              <div className="h-[180px] animate-pulse rounded bg-hairline-soft" />
            ) : (
              <LineChart series={[{ name: "Omset", data: trend }]} />
            )}
          </Card.Body>
        </Card>

        <Card>
          <Card.Header title="Sebaran status booking" />
          <Card.Body>
            {loading ? (
              <div className="h-[160px] animate-pulse rounded bg-hairline-soft" />
            ) : (
              <DonutChart
                slices={statusSlices}
                centerValue={String(books.length)}
                centerLabel="booking"
              />
            )}
          </Card.Body>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <Card.Header title="Tenant tersibuk" meta="booking terbaru" />
          <Card.Body>
            {loading ? (
              <div className="h-[160px] animate-pulse rounded bg-hairline-soft" />
            ) : (
              <BarChart data={topTenants} horizontal />
            )}
          </Card.Body>
        </Card>

        <Card>
          <Card.Header
            title="Booking lintas tenant"
            meta={`${books.length} data`}
            action={
              <Link
                to="/console/bookings"
                className={buttonClass({ variant: "ghost", size: "xs", className: "group" })}
              >
                Lihat semua
                <IconChip>
                  <IconArrowUpRight size={11} />
                </IconChip>
              </Link>
            }
          />
          <Card.Body className="p-0">
            <ul className="divide-y divide-hairline-soft">
              {books.slice(0, 6).map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 px-3.5 py-2">
                  <span className="font-mono text-[12px] text-muted">{b.id.slice(0, 8)}</span>
                  <span className="flex items-center gap-2 text-[12px]">
                    <span
                      className="rounded-[var(--pill-radius)] px-2 py-0.5"
                      style={{
                        background: "var(--status-neutral-bg)",
                        color: "var(--status-neutral-fg)",
                      }}
                    >
                      {b.status}
                    </span>
                    <span className="font-tabular text-fg">{formatIDR(b.total ?? 0)}</span>
                  </span>
                </li>
              ))}
              {books.length === 0 && !loading ? (
                <li className="px-3.5 py-6 text-center text-[12px] text-muted">
                  Belum ada booking.
                </li>
              ) : null}
            </ul>
          </Card.Body>
        </Card>
      </div>
    </div>
  );
}
