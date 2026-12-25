import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import * as React from "react";
import { BookingBadge, STATUS_LABELS } from "@/features/bookings/BookingBadge";
import { CheckinDialog } from "@/features/bookings/CheckinDialog";
import {
  type BookingKind,
  bookingStatsKey,
  bookingsKey,
  cancelBooking,
  fetchBooking,
} from "@/features/bookings/service";
import type { Booking } from "@/features/bookings/types";
import { formatDate, formatDateTime, formatIDR, formatTime, maskPhone } from "@/lib/format";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ConfirmDialog } from "@/shared/Dialog";
import {
  IconAlert,
  IconArrowLeft,
  IconBuilding,
  IconCheck,
  IconClock,
  IconCopy,
  IconEdit,
  IconMapPin,
  IconPrinter,
  IconQr,
  IconScan,
} from "@/shared/icons";
import { ErrorState, LoadingState } from "@/shared/States";
import { useToast } from "@/shared/Toast";

function paymentModeLabel(mode?: Booking["payment_mode"] | string): string {
  if (mode === "direct") return "Langsung (Direct)";
  if (mode === "managed") return "Dikelola (Managed)";
  if (mode === "manual") return "Manual";
  return "—";
}

function resourceTypeLabel(type?: string | null): string {
  if (!type) return "Layanan";
  const map: Record<string, string> = {
    court: "Lapangan",
    room: "Ruangan",
    studio: "Studio",
    table: "Meja",
    therapist: "Terapis",
  };
  return map[type] ?? type.charAt(0).toUpperCase() + type.slice(1);
}

function sameLocalDay(a: string, b: string): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

function initialsOf(name?: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function qrEmptyCopy(status: Booking["status"]): string {
  if (status === "cancelled") return "Booking telah dibatalkan — token QR tidak tersedia.";
  if (status === "no_show") return "Booking ditandai no-show.";
  if (status === "checked_in") return "Booking sudah check-in.";
  return "Token QR aktif setelah pembayaran lunas.";
}

const STEPS = [
  { key: "booked", label: "Dipesan" },
  { key: "paid", label: "Lunas" },
  { key: "checked_in", label: "Check-in" },
] as const;

function stepState(status: Booking["status"], stepKey: (typeof STEPS)[number]["key"]) {
  if (status === "cancelled" || status === "no_show") {
    return stepKey === "booked" ? "done" : "muted";
  }
  if (status === "checked_in") return "done";
  if (status === "paid") return stepKey === "checked_in" ? "upcoming" : "done";
  return stepKey === "booked" ? "current" : "upcoming";
}

function SoftTimeline({ status }: { status: Booking["status"] }) {
  const terminated = status === "cancelled" || status === "no_show";

  return (
    <div className="border-b border-hairline-soft px-5 py-3.5">
      <div className="flex items-center">
        {STEPS.map((step, idx) => {
          const state = stepState(status, step.key);
          const nextState = idx < STEPS.length - 1 ? stepState(status, STEPS[idx + 1].key) : null;
          const lineDone = state === "done" && (nextState === "done" || nextState === "current");

          return (
            <React.Fragment key={step.key}>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={
                    state === "done"
                      ? "flex h-5 w-5 items-center justify-center rounded-full bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]"
                      : state === "current"
                        ? "flex h-5 w-5 items-center justify-center rounded-full bg-[var(--status-info-bg)] text-[var(--status-info-fg)]"
                        : "flex h-5 w-5 items-center justify-center rounded-full bg-hairline-soft text-muted"
                  }
                  aria-hidden="true"
                >
                  {state === "done" ? (
                    <IconCheck size={11} />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </span>
                <span
                  className={
                    state === "done" || state === "current"
                      ? "text-xs font-medium text-fg"
                      : "text-xs text-muted"
                  }
                >
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 ? (
                <span
                  className={
                    lineDone
                      ? "mx-3 h-px flex-1 bg-[color-mix(in_oklab,var(--status-ok-fg)_35%,transparent)]"
                      : "mx-3 h-px flex-1 bg-hairline-soft"
                  }
                  aria-hidden="true"
                />
              ) : null}
            </React.Fragment>
          );
        })}

        {terminated ? (
          <>
            <span className="mx-3 h-px w-8 shrink-0 bg-hairline-soft" aria-hidden="true" />
            <BookingBadge status={status} />
          </>
        ) : null}
      </div>
    </div>
  );
}

function CopyButton({
  value,
  label,
  onCopied,
}: {
  value: string;
  label: string;
  onCopied?: () => void;
}) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.();
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? `${label} disalin` : `Salin ${label}`}
      title={copied ? "Disalin" : `Salin ${label}`}
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] text-muted transition-colors ease-soft hover:bg-hairline-soft hover:text-fg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgb(79_125_240/0.28)]"
    >
      {copied ? (
        <IconCheck size={13} className="text-[var(--status-ok-fg)]" />
      ) : (
        <IconCopy size={13} />
      )}
    </button>
  );
}

function DetailCell({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[12px] text-muted">{label}</p>
      <p className="mt-1 truncate text-[14px] font-medium tracking-[-0.01em] text-fg">{value}</p>
      {sub ? <p className="mt-0.5 truncate text-xs text-muted">{sub}</p> : null}
    </div>
  );
}

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-[12px] text-muted">{label}</dt>
      <dd className="min-w-0 text-right text-xs text-fg">{children}</dd>
    </div>
  );
}

function PrintableInvoice({
  booking,
  timeRange,
  durationMin,
  subtotal,
  hasDiscount,
}: {
  booking: Booking;
  timeRange: string;
  durationMin: number | null;
  subtotal: number;
  hasDiscount: boolean;
}) {
  const venueAddress = [booking.site_address, booking.site_city].filter(Boolean).join(", ");
  return (
    <section className="hidden bg-white p-8 text-black print:block">
      <div className="flex items-start justify-between border-b border-black/15 pb-5">
        <div>
          <h1 className="text-xl font-semibold">{booking.site_name ?? "Invoice Booking"}</h1>
          {venueAddress ? <p className="mt-1 text-xs text-black/70">{venueAddress}</p> : null}
          {booking.site_phone ? (
            <p className="mt-0.5 text-xs text-black/70">{booking.site_phone}</p>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-xs font-medium uppercase tracking-wider text-black/60">Invoice</p>
          <p className="mt-0.5 font-mono text-sm font-semibold">#{booking.id.slice(0, 8)}</p>
          <p className="mt-1 text-xs text-black/70">{STATUS_LABELS[booking.status]}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 py-5 text-xs">
        <div>
          <p className="text-black/60">Pelanggan</p>
          <p className="mt-1 text-sm font-medium">{booking.customer_name ?? "—"}</p>
          {booking.customer_phone ? <p className="mt-0.5">{booking.customer_phone}</p> : null}
          {booking.customer_email ? (
            <p className="mt-0.5 text-black/70">{booking.customer_email}</p>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-black/60">Tanggal cetak</p>
          <p className="mt-1 font-medium">{formatDateTime(new Date().toISOString())}</p>
          {booking.created_at ? (
            <p className="mt-0.5 text-black/70">Dipesan {formatDateTime(booking.created_at)}</p>
          ) : null}
        </div>
      </div>

      <table className="w-full border-y border-black/15 text-xs">
        <thead>
          <tr className="border-b border-black/10 text-left text-black/60">
            <th className="py-2.5 font-medium">Layanan</th>
            <th className="py-2.5 font-medium">Jadwal</th>
            <th className="py-2.5 text-right font-medium">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="py-3">
              <p className="font-medium">{booking.resource_name ?? "Booking"}</p>
              {durationMin ? <p className="text-black/60">{durationMin} menit</p> : null}
            </td>
            <td className="py-3">
              <p>{booking.start_at ? formatDate(booking.start_at) : "—"}</p>
              <p className="text-black/60">{timeRange}</p>
            </td>
            <td className="py-3 text-right font-medium">{formatIDR(subtotal)}</td>
          </tr>
        </tbody>
      </table>

      <div className="ml-auto mt-4 flex w-64 flex-col gap-1.5 text-xs">
        <div className="flex justify-between">
          <span className="text-black/60">Metode bayar</span>
          <span>{paymentModeLabel(booking.payment_mode)}</span>
        </div>
        {hasDiscount ? (
          <div className="flex justify-between">
            <span className="text-black/60">
              Diskon{booking.promo_code ? ` (${booking.promo_code})` : ""}
            </span>
            <span>-{formatIDR(booking.discount ?? 0)}</span>
          </div>
        ) : null}
        <div className="mt-1 flex justify-between border-t border-black/15 pt-2 text-sm font-semibold">
          <span>Total</span>
          <span>{formatIDR(booking.total ?? 0)}</span>
        </div>
      </div>

      {booking.notes ? (
        <div className="mt-6 border-t border-black/10 pt-4 text-xs">
          <p className="text-black/60">Catatan</p>
          <p className="mt-1 whitespace-pre-line">{booking.notes}</p>
        </div>
      ) : null}

      {booking.qr_token ? (
        <p className="mt-6 text-center font-mono text-xs text-black/70">
          Kode check-in: {booking.qr_token}
        </p>
      ) : null}
    </section>
  );
}

function BookingDetailView({ kind }: { kind: BookingKind }) {
  const { id } = useParams({ strict: false }) as { id: string };
  const qc = useQueryClient();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [checkinOpen, setCheckinOpen] = React.useState(false);
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [failedPhotoUrl, setFailedPhotoUrl] = React.useState<string | null>(null);

  const query = useQuery({
    queryKey: ["booking", kind, id],
    queryFn: () => fetchBooking(kind, id),
    enabled: Boolean(id),
  });

  const booking: Booking | undefined = query.data;

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["booking", kind, id] });
    void qc.invalidateQueries({ queryKey: [bookingsKey(kind)] });
    void qc.invalidateQueries({ queryKey: [bookingStatsKey(kind)] });
  };

  const cancel = useMutation({
    mutationFn: () => cancelBooking(id),
    onSuccess: () => {
      toast({ title: "Booking dibatalkan", tone: "ok" });
      setCancelOpen(false);
      invalidate();
    },
    onError: (err) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Booking tidak bisa dibatalkan.";
      toast({ title: "Gagal membatalkan", description: message, tone: "danger" });
    },
  });

  const listPath = kind === "console" ? "/console/bookings" : "/bookings";

  if (query.isError) {
    return (
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5">
        <button
          type="button"
          onClick={() => navigate({ to: listPath })}
          className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-muted transition-colors ease-soft hover:text-fg"
        >
          <IconArrowLeft size={14} />
          Semua booking
        </button>
        <Card>
          <Card.Body>
            <ErrorState
              title="Booking tidak ditemukan"
              hint="Data mungkin sudah dihapus atau tautan tidak valid."
              onRetry={() => void query.refetch()}
            />
          </Card.Body>
        </Card>
      </div>
    );
  }

  if (query.isLoading || !booking) {
    return (
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5">
        <div className="h-4 w-28 animate-pulse rounded bg-hairline-soft" />
        <Card>
          <Card.Body>
            <LoadingState rows={7} />
          </Card.Body>
        </Card>
      </div>
    );
  }

  const canCheckin = booking.status === "paid";
  const canCancel = booking.status === "held" || booking.status === "pending";
  const canEdit = kind === "tenant" && booking.status !== "cancelled";
  const durationMin =
    booking.start_at && booking.end_at
      ? Math.round(
          (new Date(booking.end_at).getTime() - new Date(booking.start_at).getTime()) / 60_000,
        )
      : null;

  const timeRange =
    booking.start_at && booking.end_at
      ? sameLocalDay(booking.start_at, booking.end_at)
        ? `${formatTime(booking.start_at)} – ${formatTime(booking.end_at)}`
        : `${formatDateTime(booking.start_at)} – ${formatDateTime(booking.end_at)}`
      : booking.start_at
        ? formatTime(booking.start_at)
        : "—";

  const hasDiscount = Boolean(booking.discount && booking.discount > 0);
  const subtotal = (booking.total ?? 0) + (hasDiscount ? (booking.discount ?? 0) : 0);
  const venueAddress = [booking.site_address, booking.site_city].filter(Boolean).join(", ");
  const hasCapacity =
    typeof booking.slot_cap_booked === "number" && typeof booking.slot_cap_total === "number";
  const showPhoto = Boolean(booking.site_photo) && booking.site_photo !== failedPhotoUrl;

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5 print:hidden">
        {/* Header bersih: hanya back link, nama + status, dan tombol aksi */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => navigate({ to: listPath })}
            className="inline-flex w-fit items-center gap-1.5 text-xs text-muted transition-colors ease-soft hover:text-fg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgb(79_125_240/0.28)]"
          >
            <IconArrowLeft size={14} />
            Semua booking
          </button>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <h1 className="truncate font-display text-[20px] font-semibold leading-tight tracking-[-0.025em] text-fg">
                {booking.customer_name ?? "Booking"}
              </h1>
              <BookingBadge status={booking.status} />
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                leadingIcon={<IconPrinter size={14} />}
                onClick={() => window.print()}
              >
                Cetak Invoice
              </Button>
              {canEdit ? (
                <Button
                  variant="secondary"
                  size="sm"
                  leadingIcon={<IconEdit size={14} />}
                  onClick={() => navigate({ to: "/bookings/$id/edit", params: { id: booking.id } })}
                >
                  Ubah
                </Button>
              ) : null}
              {canCancel ? (
                <Button variant="danger" size="sm" onClick={() => setCancelOpen(true)}>
                  Batalkan
                </Button>
              ) : null}
              {canCheckin ? (
                <Button
                  size="sm"
                  leadingIcon={<IconScan size={14} />}
                  onClick={() => setCheckinOpen(true)}
                >
                  Check-in
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Layout utama 2 kolom */}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_304px]">
          <div className="flex flex-col gap-4">
            {/* Ringkasan: progres status + venue thumbnail + 3 kolom lapang */}
            <Card>
              <SoftTimeline status={booking.status} />

              {/* Venue strip dengan gambar */}
              <div className="flex items-center gap-4 border-b border-hairline-soft px-5 py-4">
                {showPhoto ? (
                  <img
                    src={booking.site_photo ?? ""}
                    alt={booking.site_name ?? "Foto venue"}
                    onError={() => setFailedPhotoUrl(booking.site_photo ?? null)}
                    className="h-16 w-24 shrink-0 rounded-[10px] border border-hairline-soft object-cover"
                  />
                ) : (
                  <div
                    className="flex h-16 w-24 shrink-0 items-center justify-center rounded-[10px] border border-hairline-soft bg-bg text-muted"
                    aria-hidden="true"
                  >
                    <IconBuilding size={20} className="opacity-55" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15px] font-semibold tracking-[-0.015em] text-fg">
                    {booking.site_name ?? "—"}
                  </p>
                  {venueAddress ? (
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
                      <IconMapPin size={12} className="shrink-0" />
                      <span className="truncate">{venueAddress}</span>
                    </p>
                  ) : null}
                  {booking.site_phone ? (
                    <p className="mt-0.5 text-xs font-tabular text-muted">{booking.site_phone}</p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-3">
                <DetailCell
                  label="Jadwal"
                  value={
                    <span className="font-tabular">
                      {booking.start_at ? formatDate(booking.start_at) : "—"}
                    </span>
                  }
                  sub={<span className="font-tabular">{timeRange}</span>}
                />
                <DetailCell
                  label="Durasi"
                  value={
                    <span className="font-tabular">
                      {durationMin ? `${durationMin} menit` : "—"}
                    </span>
                  }
                  sub={
                    hasCapacity ? (
                      <span className="font-tabular">
                        Kapasitas {booking.slot_cap_booked}/{booking.slot_cap_total} terisi
                      </span>
                    ) : (
                      "1 slot"
                    )
                  }
                />
                <DetailCell
                  label={resourceTypeLabel(booking.resource_type)}
                  value={booking.resource_name ?? "—"}
                  sub={booking.covered ? "Termasuk membership" : undefined}
                />
              </div>

              {canCancel && booking.hold_expires_at ? (
                <div className="mx-5 mb-4 flex items-center gap-2 rounded-[10px] bg-[var(--status-warn-bg)] px-3.5 py-2.5 text-xs text-[var(--status-warn-fg)]">
                  <IconClock size={14} className="shrink-0" />
                  <span>
                    Hold berakhir pada{" "}
                    <strong className="font-medium font-tabular">
                      {formatDateTime(booking.hold_expires_at)}
                    </strong>
                    .
                  </span>
                </div>
              ) : null}
            </Card>

            {/* Pelanggan */}
            <Card>
              <Card.Header title="Pelanggan" />
              <div className="flex flex-col divide-y divide-hairline-soft">
                <div className="flex items-center gap-3.5 px-5 py-4">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--status-info-bg)] font-display text-xs font-semibold text-primary"
                    aria-hidden="true"
                  >
                    {initialsOf(booking.customer_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">
                      {booking.customer_name ?? "—"}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                      <span className="font-tabular">
                        {booking.customer_phone ? maskPhone(booking.customer_phone) : "Tanpa WA"}
                      </span>
                      {booking.customer_email ? (
                        <span className="truncate">{booking.customer_email}</span>
                      ) : null}
                    </div>
                  </div>
                  {booking.reminder_sent_at ? (
                    <Badge tone="ok" dot={false}>
                      WA terkirim
                    </Badge>
                  ) : null}
                </div>

                {booking.notes ? (
                  <div className="px-5 py-3.5">
                    <p className="text-[12px] text-muted">Catatan</p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-fg">
                      {booking.notes}
                    </p>
                  </div>
                ) : null}

                {kind === "console" ? (
                  <div className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs">
                    <span className="text-muted">Tenant</span>
                    <span className="min-w-0 truncate font-medium text-fg">
                      {booking.tenant_name ?? (
                        <span className="font-mono text-[12px] text-muted">
                          {booking.tenant_id ?? "—"}
                        </span>
                      )}
                    </span>
                  </div>
                ) : null}
              </div>
            </Card>

            {/* Rincian pembayaran */}
            <Card>
              <Card.Header title="Pembayaran" />
              <div className="flex flex-col gap-2.5 px-5 py-4">
                {booking.payment_degraded ? (
                  <div className="mb-1 flex items-center gap-2 rounded-[10px] bg-[var(--status-warn-bg)] px-3 py-2 text-xs text-[var(--status-warn-fg)]">
                    <IconAlert size={14} className="shrink-0" />
                    <span>Pembayaran otomatis gagal — dialihkan ke mode manual.</span>
                  </div>
                ) : null}

                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-muted">Metode</span>
                  <span className="flex items-center gap-2 font-medium text-fg">
                    {paymentModeLabel(booking.payment_mode)}
                    {booking.covered ? (
                      <Badge tone="info" dot={false}>
                        Membership
                      </Badge>
                    ) : null}
                  </span>
                </div>

                {booking.payment_ref ? (
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-muted">Ref pembayaran</span>
                    <span className="inline-flex min-w-0 items-center gap-1 font-mono text-[12px] text-fg">
                      <span className="truncate">{booking.payment_ref}</span>
                      <CopyButton
                        value={booking.payment_ref}
                        label="referensi pembayaran"
                        onCopied={() => toast({ title: "Referensi disalin", tone: "ok" })}
                      />
                    </span>
                  </div>
                ) : null}

                {hasDiscount ? (
                  <>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-muted">Subtotal</span>
                      <span className="font-tabular text-fg">{formatIDR(subtotal)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="flex items-center gap-1.5 text-muted">
                        Diskon
                        {booking.promo_code ? (
                          <span className="rounded bg-hairline-soft px-1.5 py-0.5 font-mono text-[10px] text-fg">
                            {booking.promo_code}
                          </span>
                        ) : null}
                      </span>
                      <span className="font-tabular text-[var(--status-ok-fg)]">
                        -{formatIDR(booking.discount ?? 0)}
                      </span>
                    </div>
                  </>
                ) : null}

                <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-hairline-soft pt-3.5">
                  <span className="text-xs font-medium text-fg">
                    {booking.covered ? "Total (membership)" : "Total"}
                  </span>
                  <span className="font-display text-lg font-semibold tracking-[-0.02em] font-tabular text-fg">
                    {formatIDR(booking.total ?? 0)}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* Kolom kanan sticky */}
          <div className="flex flex-col gap-4 lg:sticky lg:top-20">
            <Card>
              <Card.Header title="Tiket QR" />
              <Card.Body className="flex flex-col items-center gap-3.5 p-5">
                {booking.qr_token ? (
                  <>
                    <div className="flex h-36 w-36 items-center justify-center rounded-[var(--control-radius)] border border-hairline-soft bg-bg">
                      <IconQr size={80} className="text-fg" />
                    </div>
                    <div className="flex w-full items-center gap-1.5 rounded-[var(--control-radius)] border border-hairline-soft bg-bg py-1.5 pl-3 pr-1.5">
                      <span className="min-w-0 flex-1 truncate font-mono text-xs text-fg">
                        {booking.qr_token}
                      </span>
                      <CopyButton
                        value={booking.qr_token}
                        label="token QR"
                        onCopied={() =>
                          toast({
                            title: "Token disalin",
                            description: booking.qr_token ?? undefined,
                            tone: "ok",
                          })
                        }
                      />
                    </div>
                    <p className="text-center text-[12px] leading-relaxed text-muted">
                      Tunjukkan ke pelanggan atau tempel saat check-in.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex h-32 w-32 items-center justify-center rounded-[var(--control-radius)] border border-dashed border-hairline bg-bg">
                      <IconQr size={44} className="text-muted opacity-30" />
                    </div>
                    <p className="text-center text-xs leading-relaxed text-muted">
                      {qrEmptyCopy(booking.status)}
                    </p>
                  </>
                )}
              </Card.Body>
            </Card>

            <Card>
              <Card.Header title="Referensi" />
              <dl className="divide-y divide-hairline-soft px-5 py-3.5">
                <MetaRow label="Dibuat">
                  <span className="font-tabular">
                    {booking.created_at ? formatDateTime(booking.created_at) : "—"}
                  </span>
                </MetaRow>
                {booking.updated_at && booking.updated_at !== booking.created_at ? (
                  <MetaRow label="Diperbarui">
                    <span className="font-tabular">{formatDateTime(booking.updated_at)}</span>
                  </MetaRow>
                ) : null}
                <MetaRow label="Pengingat WA">
                  <span className="font-tabular">
                    {booking.reminder_sent_at
                      ? formatDateTime(booking.reminder_sent_at)
                      : "Belum terkirim"}
                  </span>
                </MetaRow>
                <MetaRow label="Booking ID">
                  <span className="inline-flex max-w-full items-center gap-1 font-mono text-[12px] text-muted">
                    <span className="truncate">{booking.id.slice(0, 12)}…</span>
                    <CopyButton
                      value={booking.id}
                      label="ID booking"
                      onCopied={() => toast({ title: "ID booking disalin", tone: "ok" })}
                    />
                  </span>
                </MetaRow>
                {booking.slot_id ? (
                  <MetaRow label="Slot ID">
                    <span className="inline-flex max-w-full items-center gap-1 font-mono text-[12px] text-muted">
                      <span className="truncate">{booking.slot_id.slice(0, 12)}…</span>
                      <CopyButton
                        value={booking.slot_id}
                        label="Slot ID"
                        onCopied={() => toast({ title: "Slot ID disalin", tone: "ok" })}
                      />
                    </span>
                  </MetaRow>
                ) : null}
                {booking.resource_id ? (
                  <MetaRow label="Resource ID">
                    <span className="inline-flex max-w-full items-center gap-1 font-mono text-[12px] text-muted">
                      <span className="truncate">{booking.resource_id.slice(0, 12)}…</span>
                      <CopyButton
                        value={booking.resource_id}
                        label="Resource ID"
                        onCopied={() => toast({ title: "Resource ID disalin", tone: "ok" })}
                      />
                    </span>
                  </MetaRow>
                ) : null}
                {booking.customer_package_id ? (
                  <MetaRow label="Paket ID">
                    <span className="inline-flex max-w-full items-center gap-1 font-mono text-[12px] text-muted">
                      <span className="truncate">{booking.customer_package_id.slice(0, 12)}…</span>
                      <CopyButton
                        value={booking.customer_package_id}
                        label="Paket ID"
                        onCopied={() => toast({ title: "Paket ID disalin", tone: "ok" })}
                      />
                    </span>
                  </MetaRow>
                ) : null}
              </dl>
            </Card>
          </div>
        </div>

        <CheckinDialog
          open={checkinOpen}
          target={booking}
          onClose={() => setCheckinOpen(false)}
          onDone={invalidate}
        />
        <ConfirmDialog
          open={cancelOpen}
          title="Batalkan booking?"
          description={`Booking ${booking.customer_name ?? booking.id.slice(0, 8)} akan ditandai batal dan kapasitas slot dikembalikan.`}
          confirmLabel="Batalkan booking"
          cancelLabel="Batal"
          destructive
          busy={cancel.isPending}
          onClose={() => setCancelOpen(false)}
          onConfirm={() => cancel.mutate()}
        />
      </div>

      <PrintableInvoice
        booking={booking}
        timeRange={timeRange}
        durationMin={durationMin}
        subtotal={subtotal}
        hasDiscount={hasDiscount}
      />
    </>
  );
}

export function TenantBookingDetailPage() {
  return <BookingDetailView kind="tenant" />;
}

export function ConsoleBookingDetailPage() {
  return <BookingDetailView kind="console" />;
}
