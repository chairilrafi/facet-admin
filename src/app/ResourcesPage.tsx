import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { type ResourceItem, ResourceSidePanel } from "@/features/resources/ResourceSidePanel";
import { api } from "@/lib/api";
import { formatIDR } from "@/lib/format";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ConfirmDialog } from "@/shared/Dialog";
import { FilterDropdown, type FilterDropdownOption } from "@/shared/FilterDropdown";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import {
  IconBuilding,
  IconCheck,
  IconClock,
  IconClose,
  IconEdit,
  IconLayers,
  IconPlus,
  IconSliders,
  IconTag,
  IconTrash,
  IconUsers,
  IconWallet,
} from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { PageHeader } from "@/shared/PageHeader";
import { SearchInput } from "@/shared/SearchInput";
import { StatCard } from "@/shared/StatCard";
import { EmptyState, ErrorState, LoadingState, StatSkeleton } from "@/shared/States";
import { Table, Td, Tr } from "@/shared/Table";
import { Thumbnail } from "@/shared/Thumbnail";
import { useToast } from "@/shared/Toast";
import { type ViewMode, ViewToggle } from "@/shared/ViewToggle";

interface Resource {
  id: string;
  site_id: string;
  type: string;
  name: string;
  capacity: number;
  duration_min: number;
  price: number;
  is_active?: boolean;
}

interface Site {
  id: string;
  name: string;
  slug: string;
}

const TYPE_LABEL: Record<string, string> = {
  court: "Lapangan",
  doctor: "Dokter",
  room: "Ruangan",
  class: "Kelas",
};

const TYPE_OPTIONS: FilterDropdownOption[] = [
  { value: "court", label: "Lapangan" },
  { value: "doctor", label: "Dokter" },
  { value: "room", label: "Ruangan" },
  { value: "class", label: "Kelas" },
];

const STATUS_OPTIONS: FilterDropdownOption[] = [
  { value: "active", label: "Aktif", dotColor: "var(--status-ok-fg)" },
  { value: "inactive", label: "Nonaktif", dotColor: "var(--status-neutral-fg)" },
];

function resourceBadgeText(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

const GRID_ACTION_SURFACE =
  "bg-elevated/85 text-fg shadow-[0_1px_2px_rgb(0_0_0/0.2)] backdrop-blur hover:bg-elevated";

async function fetchResources(): Promise<Resource[]> {
  const res = await api.get("/api/tenant/v1/resources");
  return (res.data?.items ?? res.data ?? []) as Resource[];
}

async function fetchSites(): Promise<Site[]> {
  const res = await api.get("/api/tenant/v1/sites");
  return (res.data?.items ?? res.data ?? []) as Site[];
}

export default function ResourcesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["resources"], queryFn: fetchResources });
  const sitesQ = useQuery({ queryKey: ["resource-sites"], queryFn: fetchSites });

  const [view, setView] = React.useState<ViewMode>("list");
  const [siteFilter, setSiteFilter] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<ResourceItem | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<Resource | null>(null);

  const items = query.data ?? [];
  const sites = sitesQ.data ?? [];
  const siteName = React.useMemo(() => new Map(sites.map((s) => [s.id, s.name])), [sites]);

  const activeCount = items.filter((r) => r.is_active !== false).length;
  const inactiveCount = items.length - activeCount;
  const activePct = items.length > 0 ? Math.round((activeCount / items.length) * 100) : 0;
  const avgPrice =
    items.length > 0
      ? Math.round(items.reduce((sum, r) => sum + (r.price ?? 0), 0) / items.length)
      : 0;

  // 5 mini bar distribusi harga nyata (sorted naik, dinormalisasi ke max).
  const priceBars = React.useMemo(() => {
    if (items.length === 0) return [20, 20, 20, 20, 20];
    const sorted = [...items].map((r) => r.price ?? 0).sort((a, b) => a - b);
    const max = sorted[sorted.length - 1] || 1;
    const picked = Array.from({ length: 5 }, (_, i) => {
      const idx = Math.round((i / 4) * (sorted.length - 1));
      return Math.max(20, Math.round((sorted[idx] / max) * 100));
    });
    return picked;
  }, [items]);

  const dotCap = 12;
  const totalDotsFilled = Math.min(dotCap, items.length);
  const activeDotsFilled =
    items.length > 0
      ? Math.round((activeCount / items.length) * Math.min(dotCap, items.length))
      : 0;
  const inactiveDotsFilled =
    items.length > 0
      ? Math.round((inactiveCount / items.length) * Math.min(dotCap, items.length))
      : 0;

  const filtered = React.useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((r) => {
      if (siteFilter && r.site_id !== siteFilter) return false;
      if (typeFilter && r.type !== typeFilter) return false;
      if (statusFilter === "active" && r.is_active === false) return false;
      if (statusFilter === "inactive" && r.is_active !== false) return false;
      if (!needle) return true;
      const sName = siteName.get(r.site_id) ?? "";
      return [r.name, sName, TYPE_LABEL[r.type] ?? r.type].some((v) =>
        v.toLowerCase().includes(needle),
      );
    });
  }, [items, siteFilter, typeFilter, statusFilter, search, siteName]);

  const hasFilters = Boolean(siteFilter || typeFilter || statusFilter || search.trim());
  const resetFilters = () => {
    setSiteFilter("");
    setTypeFilter("");
    setStatusFilter("");
    setSearch("");
  };

  const openCreate = () => {
    setEditTarget(null);
    setPanelOpen(true);
  };

  const openEdit = (r: Resource) => {
    setEditTarget(r);
    setPanelOpen(true);
  };

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/tenant/v1/resources/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Resource dihapus", tone: "ok" });
      setPendingDelete(null);
      void qc.invalidateQueries({ queryKey: ["resources"] });
    },
    onError: () => toast({ title: "Gagal menghapus resource", tone: "danger" }),
  });

  const actionsFor = (r: Resource, overlay: boolean) => {
    const surface = overlay ? GRID_ACTION_SURFACE : undefined;
    return (
      <div className="flex items-center gap-1">
        <ActionIconButton
          label="Ubah"
          icon={<IconEdit size={14} />}
          onClick={() => openEdit(r)}
          className={surface}
        />
        <ActionIconButton
          label="Hapus"
          tone="danger"
          icon={<IconTrash size={14} />}
          onClick={() => setPendingDelete(r)}
          className={surface}
        />
      </div>
    );
  };

  const showEmpty = !query.isLoading && !query.isError && items.length === 0;
  const showNoMatch = !showEmpty && !query.isLoading && !query.isError && filtered.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Resources"
        description="Lapangan, dokter, ruangan, atau kelas yang bisa dipesan lintas cabang."
        actions={
          <Button size="sm" leadingIcon={<IconPlus size={14} />} onClick={openCreate}>
            Tambah resource
          </Button>
        }
      />

      {/* KPI SSOT Calm Crystal */}
      {query.isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Total resource"
            value={items.length}
            icon={<IconLayers size={14} />}
            hint={`${sites.length} cabang`}
            dots={{ filled: totalDotsFilled, total: dotCap, color: "var(--accent)" }}
          />
          <StatCard
            label="Aktif"
            value={activeCount}
            unit={items.length > 0 ? `dari ${items.length}` : undefined}
            icon={<IconCheck size={14} />}
            hint={items.length > 0 ? `${activePct}% dari total` : "siap dipesan"}
            dots={{ filled: activeDotsFilled, total: dotCap, color: "var(--status-ok-fg)" }}
            tone="primary"
          />
          <StatCard
            label="Rata-rata harga"
            value={formatIDR(avgPrice)}
            icon={<IconWallet size={14} />}
            hint="per sesi"
            bars={priceBars}
          />
          <StatCard
            label="Nonaktif"
            value={inactiveCount}
            icon={<IconClose size={14} />}
            hint="tidak tayang publik"
            dots={{
              filled: inactiveDotsFilled,
              total: dotCap,
              color: "var(--status-neutral-fg)",
            }}
          />
        </div>
      )}

      {/* Satu container Card — toolbar + grid/list */}
      <Card>
        <Card.Body className="p-0">
          <div className="border-b border-hairline-soft px-3.5 py-3">
            <ListToolbar
              filters={
                <>
                  <FilterDropdown
                    ariaLabel="Filter cabang"
                    placeholder="Semua cabang"
                    icon={<IconBuilding size={13} />}
                    value={siteFilter}
                    onChange={setSiteFilter}
                    options={sites.map((s) => ({ value: s.id, label: s.name }))}
                  />
                  <FilterDropdown
                    ariaLabel="Filter tipe"
                    placeholder="Semua tipe"
                    icon={<IconSliders size={13} />}
                    value={typeFilter}
                    onChange={setTypeFilter}
                    options={TYPE_OPTIONS}
                  />
                  <FilterDropdown
                    ariaLabel="Filter status"
                    placeholder="Semua status"
                    icon={<IconTag size={13} />}
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={STATUS_OPTIONS}
                  />
                  {hasFilters ? (
                    <Button size="xs" variant="ghost" onClick={resetFilters}>
                      Reset
                    </Button>
                  ) : null}
                </>
              }
              search={
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Cari nama atau cabang…"
                  ariaLabel="Cari resource"
                  className="w-full"
                />
              }
              actions={<ViewToggle value={view} onChange={setView} />}
            />
          </div>

          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <div className="p-3.5">
              <LoadingState rows={4} />
            </div>
          ) : showEmpty ? (
            <EmptyState
              className="m-3.5"
              icon={<IconSliders size={16} />}
              title="Belum ada resource"
              hint="Contoh: Lapangan 1, kapasitas 4, 60 menit, Rp250.000."
              action={
                <Button size="sm" leadingIcon={<IconPlus size={14} />} onClick={openCreate}>
                  Tambah resource
                </Button>
              }
            />
          ) : showNoMatch ? (
            <EmptyState
              className="m-3.5"
              title="Tidak ada resource cocok"
              hint="Ubah kata kunci atau filter yang dipilih."
              action={
                <Button size="sm" variant="ghost" onClick={resetFilters}>
                  Reset filter
                </Button>
              }
            />
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((r) => {
                const isActive = r.is_active !== false;
                return (
                  <article
                    key={r.id}
                    className="group relative flex cursor-pointer flex-col justify-between gap-4 rounded-[var(--card-radius)] border border-hairline bg-elevated p-4 transition-[border-color,box-shadow] duration-[var(--dur-fast)] ease-soft hover:border-accent/50"
                    style={{ boxShadow: "var(--shadow-ambient)" }}
                  >
                    {/* Header: thumb kecil + nama + cabang/tipe + status */}
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none after:absolute after:inset-0 after:rounded-[var(--card-radius)] focus-visible:text-primary focus-visible:after:ring-[3px] focus-visible:after:ring-[rgb(79_125_240/0.28)]"
                      >
                        <Thumbnail
                          seed={`${r.name}-${r.site_id}`}
                          label={resourceBadgeText(r.name)}
                          size="sm"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-display text-[14px] font-semibold tracking-[-0.015em] text-fg transition-colors ease-soft group-hover:text-primary">
                            {r.name}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted">
                            {TYPE_LABEL[r.type] ?? r.type} · {siteName.get(r.site_id) ?? "—"}
                          </span>
                        </span>
                      </button>

                      <span
                        className={
                          isActive
                            ? "inline-flex shrink-0 items-center gap-1.5 rounded-[var(--pill-radius)] bg-[var(--status-ok-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--status-ok-fg)]"
                            : "inline-flex shrink-0 items-center gap-1.5 rounded-[var(--pill-radius)] bg-[var(--status-danger-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--status-danger-fg)]"
                        }
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                        {isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>

                    {/* Specs strip */}
                    <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5 font-tabular">
                        <IconClock size={13} className="shrink-0" />
                        {r.duration_min} menit
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-tabular">
                        <IconUsers size={13} className="shrink-0" />
                        Kapasitas {r.capacity}
                      </span>
                    </div>

                    {/* Footer: harga menonjol + aksi */}
                    <div className="flex items-end justify-between gap-3 border-t border-hairline-soft pt-3">
                      <p className="font-display text-lg font-bold leading-none tracking-[-0.025em] font-tabular text-fg">
                        {formatIDR(r.price)}
                        <span className="ml-1 font-body text-[12px] font-normal tracking-normal text-muted">
                          / sesi
                        </span>
                      </p>
                      <div className="relative z-10">{actionsFor(r, false)}</div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <Table
              head={["Nama", "Cabang", "Tipe", "Kapasitas", "Durasi", "Harga", "Status", "Aksi"]}
              align={["left", "left", "left", "right", "right", "right", "left", "right"]}
            >
              {filtered.map((r) => (
                <Tr key={r.id} onClick={() => openEdit(r)}>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <Thumbnail
                        seed={`${r.name}-${r.site_id}`}
                        label={resourceBadgeText(r.name)}
                        size="sm"
                      />
                      <span className="truncate font-medium text-fg">{r.name}</span>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-muted">{siteName.get(r.site_id) ?? "—"}</span>
                  </Td>
                  <Td>
                    <Badge tone="neutral" dot={false}>
                      {TYPE_LABEL[r.type] ?? r.type}
                    </Badge>
                  </Td>
                  <Td align="right">
                    <span className="font-tabular text-muted">{r.capacity}</span>
                  </Td>
                  <Td align="right">
                    <span className="font-tabular text-muted">{r.duration_min} mnt</span>
                  </Td>
                  <Td align="right">
                    <span className="font-medium font-tabular text-fg">{formatIDR(r.price)}</span>
                  </Td>
                  <Td>
                    {r.is_active === false ? (
                      <Badge>Nonaktif</Badge>
                    ) : (
                      <Badge tone="ok">Aktif</Badge>
                    )}
                  </Td>
                  <Td align="right">
                    <HoverActions className="justify-end">{actionsFor(r, false)}</HoverActions>
                  </Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card.Body>
      </Card>

      <ResourceSidePanel
        open={panelOpen}
        target={editTarget}
        defaultSiteId={siteFilter || undefined}
        sites={sites}
        onClose={() => setPanelOpen(false)}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus resource?"
        description={
          pendingDelete ? `${pendingDelete.name} tidak akan tampil lagi di landing.` : undefined
        }
        confirmLabel="Hapus"
        destructive
        busy={remove.isPending}
        onConfirm={() => pendingDelete && remove.mutate(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
