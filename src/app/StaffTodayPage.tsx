import { useQuery } from "@tanstack/react-query";
import { BookingBadge, type BookingStatus } from "@/features/bookings/BookingBadge";
import { api } from "@/lib/api";
import { formatTime } from "@/lib/format";
import { Card } from "@/shared/Card";
import { IconCalendar } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { StatCard } from "@/shared/StatCard";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";

interface Booking {
  id: string;
  status: BookingStatus;
  start_at?: string | null;
  end_at?: string | null;
  resource_name?: string | null;
  customer_name?: string | null;
}

function isToday(iso?: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

async function fetchToday(): Promise<Booking[]> {
  const res = await api.get("/api/tenant/v1/bookings?limit=200");
  const data = res.data as Booking[] | { items?: Booking[] } | null;
  const all = Array.isArray(data) ? data : (data?.items ?? []);
  return all
    .filter((b) => isToday(b.start_at))
    .sort((a, b) => String(a.start_at).localeCompare(String(b.start_at)));
}

export default function StaffTodayPage() {
  const query = useQuery({ queryKey: ["staff-today"], queryFn: fetchToday });
  const items = query.data ?? [];

  const upcoming = items.filter(
    (b) => b.status === "paid" || b.status === "pending" || b.status === "held",
  ).length;
  const arrived = items.filter((b) => b.status === "checked_in").length;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Jadwal hari ini" description="Cabang dikunci dari sesi Anda." />

      {query.isError ? <ErrorState onRetry={() => void query.refetch()} /> : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Total booking" value={items.length} hint="hari ini" />
        <StatCard label="Belum check-in" value={upcoming} hint="perlu disiapkan" />
        <StatCard label="Sudah check-in" value={arrived} tone="primary" hint="selesai" />
      </div>

      <Card>
        <Card.Header title="Daftar jadwal" meta={`${items.length} booking`} />
        <Card.Body className="p-0">
          {query.isLoading ? (
            <LoadingState className="p-3.5" rows={5} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconCalendar size={16} />}
              title="Tidak ada jadwal"
              hint="Belum ada booking untuk hari ini."
            />
          ) : (
            <Table head={["Jam", "Resource", "Pelanggan", "Status"]}>
              {items.map((t) => (
                <Tr key={t.id}>
                  <Td mono>
                    {t.start_at
                      ? `${formatTime(t.start_at)}${t.end_at ? `–${formatTime(t.end_at)}` : ""}`
                      : "-"}
                  </Td>
                  <Td>{t.resource_name ?? "-"}</Td>
                  <Td>{t.customer_name ?? "-"}</Td>
                  <Td>
                    <BookingBadge status={t.status} />
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Tidak ada jadwal.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
