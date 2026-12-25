import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import * as React from "react";
import { BookingBadge } from "@/features/bookings/BookingBadge";
import { fetchBookings, fetchResourceSlots, fetchResources } from "@/features/bookings/service";
import { fetchTenantSlug } from "@/features/content/service";
import { fetchOnboardingStatus } from "@/features/onboarding/service";
import { type ResourceItem, ResourceSidePanel } from "@/features/resources/ResourceSidePanel";
import { fetchSites, type Site } from "@/features/site/service";
import { formatDateTime, formatIDR } from "@/lib/format";
import { publicSiteUrl } from "@/lib/public-site";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import {
  IconArrowLeft,
  IconBuilding,
  IconCalendar,
  IconCheck,
  IconChevronRight,
  IconCopy,
  IconEdit,
  IconExternal,
  IconGrid,
  IconLayers,
  IconMapPin,
  IconPlus,
  IconSliders,
  IconTicket,
} from "@/shared/icons";
import { StatCard } from "@/shared/StatCard";
import { EmptyState, ErrorState, LoadingState, StatSkeleton } from "@/shared/States";
import { Table, Td, Tr } from "@/shared/Table";
import { useToast } from "@/shared/Toast";

type DisplayStatus = "active" | "disabled" | "pending";

function displayStatus(s: Site, onboardingLoaded: boolean, onboardingDone: boolean): DisplayStatus {
  if (s.status === "disabled") return "disabled";
  if (onboardingLoaded && !onboardingDone) return "pending";
  return "active";
}

function statusBadge(status: DisplayStatus) {
  if (status === "disabled") return <Badge tone="danger">Nonaktif</Badge>;
  if (status === "pending") return <Badge tone="warn">Pending</Badge>;
  return <Badge tone="ok">Aktif</Badge>;
}

function resourceTypeLabel(type?: string): string {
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

function todayBoundsIso(): { from: string; to: string } {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { from: start.toISOString(), to: end.toISOString() };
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

function MetaRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-[12px] text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-right text-xs text-fg">{children}</dd>
    </div>
  );
}

function QuickLink({
  icon,
  label,
  hint,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ease-soft hover:bg-hairline-soft/55 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-[rgb(79_125_240/0.28)]"
    >
      <span className="shrink-0 text-muted transition-colors ease-soft group-hover:text-primary">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-fg">{label}</span>
        <span className="block truncate text-[12px] text-muted">{hint}</span>
      </span>
      <IconChevronRight
        size={14}
        className="shrink-0 text-muted transition-transform ease-soft group-hover:translate-x-0.5 group-hover:text-fg"
      />
    </button>
  );
}

export default function SiteDetailPage() {
  const { id } = useParams({ strict: false }) as { id: string };
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activePhotoIdx, setActivePhotoIdx] = React.useState(0);
  const [failedSrcs, setFailedSrcs] = React.useState<Record<string, boolean>>({});
  const [resPanelOpen, setResPanelOpen] = React.useState(false);
  const [resTarget, setResTarget] = React.useState<ResourceItem | null>(null);

  const sitesQ = useQuery({ queryKey: ["sites"], queryFn: fetchSites });
  const site = React.useMemo(() => (sitesQ.data ?? []).find((s) => s.id === id), [sitesQ.data, id]);

  const tenantSlugQ = useQuery({
    queryKey: ["tenant-slug"],
    queryFn: fetchTenantSlug,
    staleTime: 5 * 60_000,
  });

  const onboardingQ = useQuery({ queryKey: ["onboarding"], queryFn: fetchOnboardingStatus });
  const onboardingDone =
    !!onboardingQ.data &&
    onboardingQ.data.checklist.resource &&
    onboardingQ.data.checklist.slot &&
    onboardingQ.data.checklist.payment;

  const resourcesQ = useQuery({
    queryKey: ["site-detail-resources"],
    queryFn: fetchResources,
    enabled: Boolean(site),
  });

  const bookingsQ = useQuery({
    queryKey: ["site-detail-bookings", id],
    queryFn: () => fetchBookings({ kind: "tenant", page: 1, pageSize: 5, siteId: id }),
    enabled: Boolean(id),
  });

  const todayBounds = React.useMemo(() => todayBoundsIso(), []);
  const slotsQ = useQuery({
    queryKey: ["site-detail-slots", id, todayBounds.from],
    queryFn: () => fetchResourceSlots({ from: todayBounds.from, to: todayBounds.to }),
    enabled: Boolean(site),
  });

  if (sitesQ.isError) {
    return (
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5">
        <button
          type="button"
          onClick={() => void navigate({ to: "/sites" })}
          className="inline-flex w-fit items-center gap-1.5 text-xs text-muted transition-colors ease-soft hover:text-fg"
        >
          <IconArrowLeft size={14} />
          Semua cabang
        </button>
        <Card>
          <Card.Body>
            <ErrorState
              title="Gagal memuat cabang"
              hint="Data cabang tidak dapat diambil saat ini."
              onRetry={() => void sitesQ.refetch()}
            />
          </Card.Body>
        </Card>
      </div>
    );
  }

  if (sitesQ.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5">
        <div className="h-4 w-28 animate-pulse rounded bg-hairline-soft" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatSkeleton key={i} />
          ))}
        </div>
        <Card>
          <Card.Body>
            <LoadingState rows={6} />
          </Card.Body>
        </Card>
      </div>
    );
  }

  if (!site) {
    return (
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5">
        <button
          type="button"
          onClick={() => void navigate({ to: "/sites" })}
          className="inline-flex w-fit items-center gap-1.5 text-xs text-muted transition-colors ease-soft hover:text-fg"
        >
          <IconArrowLeft size={14} />
          Semua cabang
        </button>
        <Card>
          <Card.Body>
            <EmptyState
              icon={<IconBuilding size={16} />}
              title="Cabang tidak ditemukan"
              hint="Data mungkin sudah dihapus atau tautan tidak valid."
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void navigate({ to: "/sites" })}
                >
                  Kembali ke daftar
                </Button>
              }
            />
          </Card.Body>
        </Card>
      </div>
    );
  }

  const status = displayStatus(site, Boolean(onboardingQ.data), onboardingDone);
  const tenantSlug = tenantSlugQ.data ?? "";
  const publicUrl = tenantSlug ? publicSiteUrl(tenantSlug, site.slug) : null;
  const photos = site.photos ?? [];
  const safeIdx = activePhotoIdx < photos.length ? activePhotoIdx : 0;
  const activePhoto = photos[safeIdx];
  const venueAddress = [site.address, site.city].filter(Boolean).join(", ");

  const siteResources = (resourcesQ.data ?? []).filter((r) => r.site_id === site.id);
  const activeResources = siteResources.filter((r) => r.is_active !== false).length;
  const resourcePct =
    siteResources.length > 0 ? Math.round((activeResources / siteResources.length) * 100) : 0;

  const siteSlotsToday = (slotsQ.data ?? []).filter((s) => s.site_id === site.id);
  const openSlotsToday = siteSlotsToday.filter((s) => s.status === "open").length;
  const capTotal = siteSlotsToday.reduce((acc, s) => acc + (s.cap_total ?? 0), 0);
  const capBooked = siteSlotsToday.reduce((acc, s) => acc + (s.cap_booked ?? 0), 0);
  const capPct = capTotal > 0 ? Math.round((capBooked / capTotal) * 100) : 0;

  const recentBookings = bookingsQ.data?.items ?? [];
  const totalBookings = bookingsQ.data?.total ?? 0;

  const markFailed = (src: string) => {
    setFailedSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-5">
      {/* Header bersih */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => void navigate({ to: "/sites" })}
          className="inline-flex w-fit items-center gap-1.5 text-xs text-muted transition-colors ease-soft hover:text-fg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgb(79_125_240/0.28)]"
        >
          <IconArrowLeft size={14} />
          Semua cabang
        </button>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <h1 className="truncate font-display text-[20px] font-semibold leading-tight tracking-[-0.025em] text-fg">
              {site.name}
            </h1>
            {statusBadge(status)}
            {site.is_primary ? (
              <Badge tone="info" dot={false}>
                Utama
              </Badge>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {publicUrl ? (
              <a
                href={publicUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--pill-radius)] border border-hairline bg-elevated px-3.5 text-xs font-medium text-fg transition-[border-color,color] ease-soft hover:border-accent hover:text-primary"
              >
                <IconExternal size={14} />
                Pratinjau
              </a>
            ) : null}
            <Button
              size="sm"
              leadingIcon={<IconEdit size={14} />}
              onClick={() => void navigate({ to: "/sites/$id/edit", params: { id: site.id } })}
            >
              Ubah cabang
            </Button>
          </div>
        </div>
      </div>

      {/* KPI ringkasan cabang — SSOT StatCard */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Resources"
          value={resourcesQ.isLoading ? "—" : siteResources.length}
          icon={<IconLayers size={15} />}
          hint={
            resourcesQ.isLoading
              ? "memuat…"
              : siteResources.length > 0
                ? `${activeResources} aktif`
                : "belum ada resource"
          }
          progress={siteResources.length > 0 ? resourcePct : undefined}
        />
        <StatCard
          label="Total booking"
          value={bookingsQ.isLoading ? "—" : totalBookings}
          icon={<IconTicket size={15} />}
          hint="seluruh periode"
          tone="primary"
        />
        <StatCard
          label="Slot hari ini"
          value={slotsQ.isLoading ? "—" : openSlotsToday}
          icon={<IconCalendar size={15} />}
          hint={
            slotsQ.isLoading
              ? "memuat…"
              : capTotal > 0
                ? `${capBooked}/${capTotal} kapasitas`
                : "belum ada slot"
          }
          progress={capTotal > 0 ? capPct : undefined}
        />
        <StatCard
          label="Foto galeri"
          value={photos.length}
          icon={<IconGrid size={15} />}
          hint={photos.length > 0 ? "siap tampil publik" : "belum ada foto"}
        />
      </div>

      {/* Konten utama 2 kolom */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_304px]">
        <div className="flex flex-col gap-4">
          {/* Galeri Foto */}
          <Card>
            <Card.Header title="Galeri cabang" meta={`${photos.length} foto`} />
            {activePhoto && !failedSrcs[activePhoto.src] ? (
              <div className="flex flex-col gap-2.5 p-4">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-[var(--control-radius)] border border-hairline-soft bg-bg">
                  <img
                    src={activePhoto.src}
                    alt={activePhoto.alt || site.name}
                    onError={() => markFailed(activePhoto.src)}
                    className="h-full w-full object-cover"
                  />
                </div>
                {photos.length > 1 ? (
                  <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                    {photos.map((p, idx) => {
                      const active = idx === safeIdx;
                      return (
                        <button
                          key={`${p.src}-${idx}`}
                          type="button"
                          onClick={() => setActivePhotoIdx(idx)}
                          aria-label={`Lihat foto ${idx + 1}`}
                          aria-pressed={active}
                          className={
                            active
                              ? "h-12 w-18 shrink-0 overflow-hidden rounded-[8px] border-2 border-primary"
                              : "h-12 w-18 shrink-0 overflow-hidden rounded-[8px] border border-hairline-soft opacity-70 transition-opacity ease-soft hover:opacity-100"
                          }
                        >
                          {!failedSrcs[p.src] ? (
                            <img
                              src={p.src}
                              alt={p.alt || `${site.name} ${idx + 1}`}
                              onError={() => markFailed(p.src)}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center bg-bg text-muted">
                              <IconBuilding size={14} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="p-4">
                <div className="flex flex-col items-center justify-center gap-2 rounded-[var(--control-radius)] border border-dashed border-hairline bg-bg px-4 py-10 text-center">
                  <IconBuilding size={24} className="text-muted opacity-45" />
                  <p className="text-xs font-medium text-fg">Belum ada foto cabang</p>
                  <p className="text-[12px] text-muted">
                    Tambahkan foto agar tampilan booking & halaman publik lebih meyakinkan.
                  </p>
                  <Button
                    size="xs"
                    variant="secondary"
                    className="mt-1"
                    leadingIcon={<IconPlus size={12} />}
                    onClick={() =>
                      void navigate({ to: "/sites/$id/edit", params: { id: site.id } })
                    }
                  >
                    Tambah foto
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Resources cabang */}
          <Card>
            <Card.Header
              title="Resources di cabang ini"
              meta={`${siteResources.length} item`}
              action={
                <Button
                  size="xs"
                  variant="secondary"
                  leadingIcon={<IconPlus size={12} />}
                  onClick={() => {
                    setResTarget(null);
                    setResPanelOpen(true);
                  }}
                >
                  Tambah
                </Button>
              }
            />
            <Card.Body className="p-0">
              {resourcesQ.isError ? (
                <ErrorState className="m-3.5" onRetry={() => void resourcesQ.refetch()} />
              ) : resourcesQ.isLoading ? (
                <div className="p-4">
                  <LoadingState rows={3} />
                </div>
              ) : siteResources.length === 0 ? (
                <EmptyState
                  className="m-3.5"
                  icon={<IconSliders size={16} />}
                  title="Belum ada resource"
                  hint="Tambahkan lapangan, studio, atau ruangan untuk cabang ini."
                  action={
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => void navigate({ to: "/resources" })}
                    >
                      Ke Resources
                    </Button>
                  }
                />
              ) : (
                <Table
                  head={["Nama", "Tipe", "Durasi", "Kapasitas", "Harga", "Status"]}
                  align={["left", "left", "right", "right", "right", "left"]}
                >
                  {siteResources.map((r) => (
                    <Tr
                      key={r.id}
                      onClick={() => {
                        setResTarget({
                          id: r.id,
                          site_id: r.site_id ?? site.id,
                          type: r.type ?? "court",
                          name: r.name,
                          capacity: r.capacity ?? 1,
                          duration_min: r.duration_min,
                          price: r.price,
                          is_active: r.is_active,
                        });
                        setResPanelOpen(true);
                      }}
                    >
                      <Td>
                        <span className="font-medium text-fg">{r.name}</span>
                      </Td>
                      <Td>
                        <span className="text-muted">{resourceTypeLabel(r.type)}</span>
                      </Td>
                      <Td align="right">
                        <span className="font-tabular text-muted">{r.duration_min} mnt</span>
                      </Td>
                      <Td align="right">
                        <span className="font-tabular text-muted">{r.capacity ?? 1}</span>
                      </Td>
                      <Td align="right">
                        <span className="font-medium font-tabular text-fg">
                          {formatIDR(r.price)}
                        </span>
                      </Td>
                      <Td>
                        {r.is_active === false ? (
                          <Badge tone="neutral">Nonaktif</Badge>
                        ) : (
                          <Badge tone="ok">Aktif</Badge>
                        )}
                      </Td>
                    </Tr>
                  ))}
                </Table>
              )}
            </Card.Body>
          </Card>

          {/* Booking terbaru cabang */}
          <Card>
            <Card.Header
              title="Booking terbaru"
              meta={`${totalBookings} total`}
              action={
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => void navigate({ to: "/bookings" })}
                >
                  Lihat semua
                </Button>
              }
            />
            <Card.Body className="p-0">
              {bookingsQ.isError ? (
                <ErrorState className="m-3.5" onRetry={() => void bookingsQ.refetch()} />
              ) : bookingsQ.isLoading ? (
                <div className="p-4">
                  <LoadingState rows={3} />
                </div>
              ) : recentBookings.length === 0 ? (
                <EmptyState
                  className="m-3.5"
                  icon={<IconTicket size={16} />}
                  title="Belum ada booking"
                  hint="Booking pelanggan untuk cabang ini akan tampil di sini."
                />
              ) : (
                <Table
                  head={["Pelanggan", "Layanan", "Jadwal", "Status", "Total"]}
                  align={["left", "left", "left", "left", "right"]}
                >
                  {recentBookings.map((b) => (
                    <Tr
                      key={b.id}
                      onClick={() => void navigate({ to: "/bookings/$id", params: { id: b.id } })}
                      className="cursor-pointer"
                    >
                      <Td>
                        <span className="font-medium text-fg">{b.customer_name ?? "—"}</span>
                      </Td>
                      <Td>
                        <span className="text-muted">{b.resource_name ?? "—"}</span>
                      </Td>
                      <Td>
                        <span className="text-xs font-tabular text-muted">
                          {b.start_at ? formatDateTime(b.start_at) : "—"}
                        </span>
                      </Td>
                      <Td>
                        <BookingBadge status={b.status} />
                      </Td>
                      <Td align="right">
                        <span className="font-medium font-tabular text-fg">
                          {formatIDR(b.total ?? 0)}
                        </span>
                      </Td>
                    </Tr>
                  ))}
                </Table>
              )}
            </Card.Body>
          </Card>
        </div>

        {/* Kolom kanan sticky */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-20">
          {/* Informasi lokasi */}
          <Card>
            <Card.Header title="Informasi lokasi" />
            <div className="flex flex-col gap-3 px-4 py-3.5">
              <div className="flex items-start gap-2.5 text-xs">
                <IconMapPin size={14} className="mt-0.5 shrink-0 text-muted" />
                <div className="min-w-0">
                  <p className="font-medium text-fg">{venueAddress || "Alamat belum dilengkapi"}</p>
                  {site.phone ? (
                    <p className="mt-0.5 font-tabular text-muted">{site.phone}</p>
                  ) : (
                    <p className="mt-0.5 text-muted">Nomor telepon belum diisi</p>
                  )}
                </div>
              </div>

              <dl className="divide-y divide-hairline-soft border-t border-hairline-soft pt-2.5">
                <MetaRow label="Slug">
                  <span className="inline-flex items-center gap-1 font-mono text-[12px] text-fg">
                    /{site.slug}
                    <CopyButton
                      value={site.slug}
                      label="slug"
                      onCopied={() => toast({ title: "Slug disalin", tone: "ok" })}
                    />
                  </span>
                </MetaRow>
                {publicUrl ? (
                  <MetaRow label="Halaman publik">
                    <span className="inline-flex max-w-[180px] items-center gap-1">
                      <a
                        href={publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-xs text-primary hover:underline"
                      >
                        {publicUrl.replace(/^https?:\/\//, "")}
                      </a>
                      <CopyButton
                        value={publicUrl}
                        label="URL publik"
                        onCopied={() => toast({ title: "URL publik disalin", tone: "ok" })}
                      />
                    </span>
                  </MetaRow>
                ) : null}
              </dl>
            </div>
          </Card>

          {/* Aksi cepat */}
          <Card>
            <Card.Header title="Aksi cepat" />
            <div className="divide-y divide-hairline-soft">
              <QuickLink
                icon={<IconCalendar size={15} />}
                label="Kelola jadwal"
                hint="Buka atau tutup slot cabang"
                onClick={() => void navigate({ to: "/calendar" })}
              />
              <QuickLink
                icon={<IconSliders size={15} />}
                label="Kelola resources"
                hint="Atur lapangan, harga & durasi"
                onClick={() => void navigate({ to: "/resources" })}
              />
              <QuickLink
                icon={<IconPlus size={15} />}
                label="Buat booking walk-in"
                hint="Catat reservasi langsung lunas"
                onClick={() => void navigate({ to: "/bookings/new" })}
              />
            </div>
          </Card>

          {/* Referensi */}
          <Card>
            <Card.Header title="Referensi" />
            <dl className="divide-y divide-hairline-soft px-4 py-3">
              <MetaRow label="Site ID">
                <span className="inline-flex items-center gap-1 font-mono text-[12px] text-muted">
                  <span>{site.id.slice(0, 12)}…</span>
                  <CopyButton
                    value={site.id}
                    label="Site ID"
                    onCopied={() => toast({ title: "Site ID disalin", tone: "ok" })}
                  />
                </span>
              </MetaRow>
              <MetaRow label="Cabang utama">{site.is_primary ? "Ya" : "Tidak"}</MetaRow>
              <MetaRow label="Kota">{site.city || "—"}</MetaRow>
            </dl>
          </Card>
        </div>
      </div>
      <ResourceSidePanel
        open={resPanelOpen}
        target={resTarget}
        defaultSiteId={site.id}
        sites={(sitesQ.data ?? []).map((s) => ({ id: s.id, name: s.name, slug: s.slug }))}
        onClose={() => setResPanelOpen(false)}
      />
    </div>
  );
}
