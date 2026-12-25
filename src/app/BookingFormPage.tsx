import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { clsx } from "clsx";
import * as React from "react";
import { BookingBadge } from "@/features/bookings/BookingBadge";
import {
  bookingStatsKey,
  bookingsKey,
  createBooking,
  fetchBooking,
  fetchResourceSlots,
  fetchResources,
  updateBooking,
} from "@/features/bookings/service";
import type { Booking, BookingPayload, Resource, Slot } from "@/features/bookings/types";
import { formatDate, formatIDR, formatTime } from "@/lib/format";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { DateCalendar } from "@/shared/DateCalendar";
import { Field, Input, Textarea } from "@/shared/Input";
import { IconCheck, IconClock, IconUsers } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { useToast } from "@/shared/Toast";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MAX_NOTES = 500;
const DAYS_AHEAD = 60;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function startOfToday(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function slotRemain(slot: Slot): number {
  return slot.remain ?? slot.cap_total - slot.cap_booked;
}

function slotPrice(slot: Slot, resource?: Resource): number {
  return slot.price ?? resource?.price ?? 0;
}

/** Slot yang boleh dipilih: open, belum mulai, dan masih ada kapasitas. */
function isSelectableSlot(slot: Slot, now: number, currentSlotId?: string): boolean {
  if (slot.id === currentSlotId) return true;
  return slot.status === "open" && slotRemain(slot) > 0 && new Date(slot.start_at).getTime() > now;
}

function errMessage(err: unknown, fallback: string): string {
  return (
    (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback
  );
}

export default function BookingFormPage() {
  const { id } = useParams({ strict: false }) as { id?: string };
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();

  const bookingQ = useQuery({
    queryKey: ["booking", "tenant", id],
    queryFn: () => fetchBooking("tenant", id as string),
    enabled: isEdit,
  });
  const booking: Booking | undefined = bookingQ.data;

  const resourcesQ = useQuery({ queryKey: ["booking-resources"], queryFn: fetchResources });
  const resources = React.useMemo(
    () => (resourcesQ.data ?? []).filter((r) => r.is_active !== false),
    [resourcesQ.data],
  );

  const [resourceId, setResourceId] = React.useState("");
  const [date, setDate] = React.useState<string | null>(null);
  const [slotId, setSlotId] = React.useState("");
  const [name, setName] = React.useState("");
  const [wa, setWa] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const initializedFor = React.useRef<string | null>(null);

  const locked = isEdit && (booking?.status === "checked_in" || booking?.status === "no_show");
  const cancelled = isEdit && booking?.status === "cancelled";
  const currentSlotId = isEdit ? booking?.slot_id : undefined;

  /** Slot booking saat ini — dipakai untuk mengisi resource & tetap tampil. */
  const currentSlotQ = useQuery({
    queryKey: ["booking-slot", booking?.slot_id],
    queryFn: () =>
      fetchResourceSlots({
        from: booking?.start_at as string,
        to: new Date(new Date(booking?.start_at as string).getTime() + 1000).toISOString(),
      }),
    enabled: isEdit && Boolean(booking?.start_at),
  });
  const currentSlot = React.useMemo(
    () => currentSlotQ.data?.find((s) => s.id === currentSlotId),
    [currentSlotQ.data, currentSlotId],
  );

  /* Prefill sekali saat data edit (booking + slot) tiba. */
  React.useEffect(() => {
    if (!booking || initializedFor.current === booking.id) return;
    if (isEdit && currentSlotQ.isLoading) return;
    initializedFor.current = booking.id;
    if (currentSlot) setResourceId(currentSlot.resource_id);
    setSlotId(booking.slot_id ?? "");
    setDate(booking.start_at ? dateKey(new Date(booking.start_at)) : null);
    setName(booking.customer_name ?? "");
    setWa(booking.customer_phone ?? "");
    setEmail(booking.customer_email ?? "");
    setNotes(booking.notes ?? "");
  }, [booking, currentSlot, currentSlotQ.isLoading, isEdit]);

  const now = React.useMemo(() => Date.now(), []);
  const today = React.useMemo(() => startOfToday(), []);

  /* Kalender selalu mulai hari ini; hanya booking lama (tanggal lewat) yang
     menggeser jendela agar slot saat ini tetap tampil. */
  const windowFrom = React.useMemo(() => {
    const bookingDate = booking?.start_at ? new Date(booking.start_at) : null;
    return bookingDate && bookingDate.getTime() < today.getTime()
      ? new Date(bookingDate.getFullYear(), bookingDate.getMonth(), bookingDate.getDate())
      : today;
  }, [booking?.start_at, today]);
  const windowTo = React.useMemo(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate() + DAYS_AHEAD),
    [today],
  );
  const minDate = dateKey(windowFrom);

  const slotsQ = useQuery({
    queryKey: ["booking-slots", resourceId, windowFrom.toISOString(), windowTo.toISOString()],
    queryFn: () =>
      fetchResourceSlots({
        resourceId,
        from: windowFrom.toISOString(),
        to: windowTo.toISOString(),
      }),
    enabled: Boolean(resourceId),
  });

  const slots = React.useMemo(() => {
    const base = slotsQ.data ?? [];
    if (
      currentSlot &&
      currentSlot.resource_id === resourceId &&
      !base.some((s) => s.id === currentSlot.id)
    ) {
      return [...base, currentSlot];
    }
    return base;
  }, [slotsQ.data, currentSlot, resourceId]);

  const availability = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const slot of slots) {
      if (!isSelectableSlot(slot, now, currentSlotId)) continue;
      const key = dateKey(new Date(slot.start_at));
      map[key] = (map[key] ?? 0) + 1;
    }
    return map;
  }, [slots, now, currentSlotId]);

  const selectedResource = resources.find((r) => r.id === resourceId);
  const daySlots = React.useMemo(() => {
    if (!date) return [];
    return slots
      .filter((s) => dateKey(new Date(s.start_at)) === date)
      .filter((s) => isSelectableSlot(s, now, currentSlotId))
      .sort((a, b) => a.start_at.localeCompare(b.start_at));
  }, [slots, date, now, currentSlotId]);

  const selectedSlot = slots.find((s) => s.id === slotId);

  const pickResource = (nextId: string) => {
    if (locked || nextId === resourceId) return;
    setResourceId(nextId);
    setSlotId("");
    setDate(null);
  };

  const pickDate = (next: string) => {
    if (locked) return;
    setDate(next);
    setSlotId("");
  };

  const notesValue = notes.trim();
  const emailValid = EMAIL_RE.test(email.trim());
  const valid =
    Boolean(slotId) &&
    name.trim().length > 0 &&
    wa.trim().length > 0 &&
    emailValid &&
    notesValue.length <= MAX_NOTES;

  const save = useMutation({
    mutationFn: (payload: BookingPayload) =>
      isEdit ? updateBooking(id as string, payload) : createBooking(payload),
    onSuccess: (saved) => {
      toast({
        title: isEdit ? "Booking diperbarui" : "Booking dibuat",
        description: isEdit ? undefined : "Status lunas + QR siap dipakai.",
        tone: "ok",
      });
      void qc.invalidateQueries({ queryKey: [bookingsKey("tenant")] });
      void qc.invalidateQueries({ queryKey: [bookingStatsKey("tenant")] });
      if (isEdit) void qc.invalidateQueries({ queryKey: ["booking", "tenant", id] });
      void navigate({ to: "/bookings/$id", params: { id: saved.id } });
    },
    onError: (err) => {
      toast({
        title: isEdit ? "Gagal memperbarui booking" : "Gagal membuat booking",
        description: errMessage(err, "Periksa data lalu coba lagi."),
        tone: "danger",
      });
    },
  });

  const submit = () => {
    if (!valid || cancelled) return;
    save.mutate({
      slot_id: slotId,
      customer_name: name.trim(),
      customer_wa: wa.trim(),
      customer_email: email.trim(),
      notes: notesValue || null,
    });
  };

  if (isEdit && bookingQ.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4">
        <Card>
          <Card.Body>
            <LoadingState rows={6} />
          </Card.Body>
        </Card>
      </div>
    );
  }

  if (isEdit && bookingQ.isError) {
    return (
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4">
        <ErrorState
          title="Booking tidak ditemukan"
          hint="Data mungkin sudah dihapus atau tautan tidak valid."
          onRetry={() => void bookingQ.refetch()}
        />
      </div>
    );
  }

  if (isEdit && bookingQ.isSuccess && !booking) {
    return (
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4">
        <EmptyState
          title="Booking tidak ditemukan"
          action={
            <Button variant="secondary" onClick={() => void navigate({ to: "/bookings" })}>
              Kembali ke daftar
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4">
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {isEdit ? "Ubah booking" : "Booking baru"}
            {booking ? <BookingBadge status={booking.status} /> : null}
          </span>
        }
        description="Catat booking manual — langsung lunas beserta token QR."
      />

      {cancelled ? (
        <Banner tone="danger" title="Booking sudah dibatalkan">
          Booking berstatus batal tidak bisa diubah. Buat booking baru bila pelanggan ingin memesan
          ulang.
        </Banner>
      ) : null}
      {locked ? (
        <Banner tone="info" title="Jadwal dikunci">
          Booking sudah check-in / no-show. Data pelanggan masih bisa diubah, tetapi resource dan
          slot tidak bisa dipindah.
        </Banner>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,640px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card>
            <Card.Header title="Resource" meta={selectedResource ? "terpilih" : "wajib"} />
            <Card.Body className="flex flex-col gap-2">
              {resourcesQ.isLoading ? (
                <LoadingState rows={2} />
              ) : resourcesQ.isError ? (
                <ErrorState onRetry={() => void resourcesQ.refetch()} />
              ) : resources.length === 0 ? (
                <EmptyState
                  title="Belum ada resource"
                  hint="Tambahkan resource di menu Resources sebelum menerima booking."
                />
              ) : (
                <fieldset className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <legend className="sr-only">Pilih resource</legend>
                  {resources.map((r) => {
                    const on = r.id === resourceId;
                    return (
                      <label
                        key={r.id}
                        className={clsx(
                          "relative flex cursor-pointer flex-col gap-1 rounded-[var(--control-radius)] border px-3 py-2.5 transition-colors ease-soft",
                          on
                            ? "border-primary bg-[var(--status-info-bg)]"
                            : "border-hairline bg-control hover:border-accent",
                          locked && "cursor-not-allowed opacity-60",
                        )}
                      >
                        <input
                          type="radio"
                          name="resource"
                          value={r.id}
                          checked={on}
                          disabled={locked}
                          onChange={() => pickResource(r.id)}
                          className="sr-only"
                        />
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-fg">{r.name}</span>
                          {on ? <IconCheck size={13} className="shrink-0 text-primary" /> : null}
                        </span>
                        <span className="text-[12px] text-muted">
                          {[r.type, `${r.duration_min} mnt`].filter(Boolean).join(" · ")}
                        </span>
                        <span className="font-tabular text-[12px] font-semibold text-fg">
                          {formatIDR(r.price)}
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
              )}
            </Card.Body>
          </Card>

          <Card>
            <Card.Header title="Jadwal" meta={selectedSlot ? "terpilih" : "wajib"} />
            <Card.Body className="flex flex-col gap-3">
              {!resourceId ? (
                <p className="text-xs text-muted">Pilih resource dulu untuk melihat slot.</p>
              ) : (
                <div
                  className={clsx(
                    "flex flex-col gap-3",
                    locked && "pointer-events-none opacity-60",
                  )}
                >
                  <DateCalendar
                    value={date}
                    onChange={pickDate}
                    minDate={minDate}
                    availability={availability}
                    loading={slotsQ.isLoading}
                    disabled={locked}
                    ariaLabel="Pilih tanggal booking"
                  />
                  {slotsQ.isError ? (
                    <ErrorState onRetry={() => void slotsQ.refetch()} />
                  ) : slotsQ.isLoading ? (
                    <LoadingState rows={2} />
                  ) : !date ? (
                    <p className="text-[12px] text-muted">
                      Tanggal bertitik memiliki slot tersedia. Pilih tanggal untuk melihat jam.
                    </p>
                  ) : daySlots.length === 0 ? (
                    <EmptyState
                      title="Tidak ada slot tersedia"
                      hint="Pilih tanggal lain atau buat slot di menu Jadwal."
                    />
                  ) : (
                    <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <legend className="sr-only">Pilih jam slot</legend>
                      {daySlots.map((s) => {
                        const on = s.id === slotId;
                        const remain = slotRemain(s);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            aria-pressed={on}
                            disabled={locked && !on}
                            onClick={() => setSlotId(s.id)}
                            className={clsx(
                              "flex flex-col items-start gap-0.5 rounded-[var(--control-radius)] border px-2.5 py-2 text-left transition-colors ease-soft",
                              on
                                ? "border-primary bg-primary text-on-primary"
                                : "border-hairline bg-control text-fg hover:border-accent",
                            )}
                          >
                            <span className="flex w-full items-center justify-between gap-1">
                              <span className="font-tabular text-[13px] font-semibold">
                                {formatTime(s.start_at)}
                              </span>
                              <span
                                className={clsx(
                                  "text-[10px]",
                                  on ? "text-on-primary/80" : "text-muted",
                                )}
                              >
                                {remain} sisa
                              </span>
                            </span>
                            <span
                              className={clsx(
                                "font-tabular text-[12px]",
                                on ? "text-on-primary/90" : "text-muted",
                              )}
                            >
                              {formatIDR(slotPrice(s, selectedResource))}
                            </span>
                            {s.id === currentSlotId ? (
                              <span className="text-[10px] font-medium">Slot saat ini</span>
                            ) : null}
                          </button>
                        );
                      })}
                    </fieldset>
                  )}
                </div>
              )}
            </Card.Body>
          </Card>

          <Card>
            <Card.Header title="Data pelanggan" />
            <Card.Body className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Nama pelanggan" required htmlFor="booking-name">
                <Input
                  id="booking-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama tamu"
                  maxLength={200}
                  autoFocus={!isEdit}
                />
              </Field>
              <Field label="Nomor WA" required htmlFor="booking-wa">
                <Input
                  id="booking-wa"
                  value={wa}
                  onChange={(e) => setWa(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  inputMode="tel"
                  maxLength={32}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field
                  label="Email"
                  required
                  htmlFor="booking-email"
                  error={
                    email.trim() && !emailValid
                      ? "Format email belum benar (mis. nama@email.com)."
                      : undefined
                  }
                >
                  <Input
                    id="booking-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    maxLength={254}
                  />
                </Field>
              </div>
              <Field label="Catatan" hint="Opsional, maks 500 karakter." htmlFor="booking-notes">
                <Textarea
                  id="booking-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={MAX_NOTES}
                  rows={3}
                  placeholder="Permintaan khusus, alat sewa, dll."
                />
              </Field>
              <p className="meta-label self-end font-tabular">
                {notesValue.length}/{MAX_NOTES}
              </p>
            </Card.Body>
          </Card>

          <div className="flex items-center justify-end gap-2 pb-2">
            <Button
              variant="ghost"
              onClick={() =>
                isEdit
                  ? void navigate({ to: "/bookings/$id", params: { id: id as string } })
                  : void navigate({ to: "/bookings" })
              }
              disabled={save.isPending}
            >
              Batal
            </Button>
            <Button onClick={submit} disabled={save.isPending || !valid || cancelled}>
              {save.isPending ? "Menyimpan…" : isEdit ? "Simpan perubahan" : "Simpan booking"}
            </Button>
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <Card.Header title="Ringkasan" />
            <Card.Body className="flex flex-col gap-3">
              <div className="rounded-[var(--control-radius)] border border-hairline bg-control px-3.5 py-3">
                <p className="meta-label">Resource</p>
                <p className="mt-1 text-[13px] font-medium text-fg">
                  {selectedResource?.name ?? "Belum dipilih"}
                </p>
              </div>
              <div className="flex items-start gap-2 text-[12px] text-muted">
                <IconClock size={13} className="mt-0.5 shrink-0" />
                <span>
                  {selectedSlot
                    ? `${formatDate(selectedSlot.start_at)} · ${formatTime(selectedSlot.start_at)}–${formatTime(selectedSlot.end_at)}`
                    : "Pilih tanggal dan jam slot."}
                </span>
              </div>
              <div className="flex items-start gap-2 text-[12px] text-muted">
                <IconUsers size={13} className="mt-0.5 shrink-0" />
                <span>
                  {selectedSlot ? `${slotRemain(selectedSlot)} slot tersisa` : "Kapasitas slot"}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-hairline-soft pt-2.5">
                <span className="meta-label">Total</span>
                <span className="font-display font-tabular text-lg font-semibold text-fg">
                  {formatIDR(selectedSlot ? slotPrice(selectedSlot, selectedResource) : 0)}
                </span>
              </div>
            </Card.Body>
          </Card>

          <Card>
            <Card.Header title="Tips" />
            <Card.Body>
              <ul className="flex flex-col gap-2.5 text-[12px] text-muted">
                {[
                  "Booking manual langsung berstatus lunas dan dapat QR untuk check-in.",
                  "Tanggal bertitik berarti masih ada slot yang bisa dipesan.",
                  "Slot yang sudah mulai atau penuh tidak bisa dipilih.",
                  isEdit
                    ? "Mengganti slot memindahkan kapasitas dari slot lama ke slot baru."
                    : "Hubungi pelanggan lewat nomor WA yang diisi.",
                ].map((tip) => (
                  <li key={tip} className="flex gap-2">
                    <IconCheck size={12} className="mt-0.5 shrink-0 text-primary" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card.Body>
          </Card>
        </aside>
      </div>
    </div>
  );
}
