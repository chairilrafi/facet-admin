import { useQuery } from "@tanstack/react-query";
import { type BookingKind, bookingStatsKey, fetchBookingStats } from "@/features/bookings/service";
import { formatIDR } from "@/lib/format";
import { IconCheck, IconClock, IconTicket, IconWallet } from "@/shared/icons";
import { StatCard } from "@/shared/StatCard";
import { ErrorState, StatSkeleton } from "@/shared/States";

/**
 * Empat kartu ringkasan booking — dirender terpisah di atas kartu tabel
 * (bukan di dalam container tabel) agar tiap KPI berdiri sendiri.
 */
export function BookingStatsCards({ kind }: { kind: BookingKind }) {
  const statsQ = useQuery({
    queryKey: [bookingStatsKey(kind)],
    queryFn: () => fetchBookingStats(kind),
  });

  if (statsQ.isError) {
    return (
      <ErrorState
        title="Gagal memuat ringkasan booking"
        hint="Data statistik tidak dapat diambil saat ini."
        onRetry={() => void statsQ.refetch()}
      />
    );
  }

  if (statsQ.isLoading || !statsQ.data) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatSkeleton key={i} />
        ))}
      </div>
    );
  }

  const { total, paid, pending, revenue } = statsQ.data;
  const paidPct = total > 0 ? Math.round((paid / total) * 100) : 0;
  const pendingPct = total > 0 ? Math.round((pending / total) * 100) : 0;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard
        label="Total booking"
        value={total}
        icon={<IconTicket size={15} />}
        hint="seluruh periode"
      />
      <StatCard
        label="Lunas / check-in"
        value={paid}
        icon={<IconCheck size={15} />}
        hint={total > 0 ? `${paidPct}% dari total` : "siap masuk"}
        progress={paidPct}
        tone="primary"
      />
      <StatCard
        label="Menunggu bayar"
        value={pending}
        icon={<IconClock size={15} />}
        hint={total > 0 ? `${pendingPct}% dari total` : "hold + pending"}
        progress={pendingPct}
      />
      <StatCard
        label="Omset"
        value={formatIDR(revenue)}
        icon={<IconWallet size={15} />}
        hint={`dari ${paid} booking lunas`}
      />
    </div>
  );
}
