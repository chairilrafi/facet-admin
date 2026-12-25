import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as React from "react";
import { fetchTenantSlug } from "@/features/content/service";
import { fetchOnboardingStatus } from "@/features/onboarding/service";
import { fetchSites, type Site } from "@/features/site/service";
import { publicSiteUrl } from "@/lib/public-site";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { FilterDropdown, type FilterDropdownOption } from "@/shared/FilterDropdown";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import {
  IconBuilding,
  IconCheck,
  IconClock,
  IconClose,
  IconEdit,
  IconExternal,
  IconEye,
  IconPlus,
  IconTag,
} from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { MediaCard } from "@/shared/MediaCard";
import { PageHeader } from "@/shared/PageHeader";
import { SearchInput } from "@/shared/SearchInput";
import { StatCard } from "@/shared/StatCard";
import { EmptyState, ErrorState, LoadingState, StatSkeleton } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";
import { Thumbnail } from "@/shared/Thumbnail";
import { type ViewMode, ViewToggle } from "@/shared/ViewToggle";

type StatusFilter = "" | "active" | "disabled" | "pending";
type DisplayStatus = "active" | "disabled" | "pending";

// Nonaktif menang atas pending; pending hanya bila onboarding sudah termuat.
function displayStatus(s: Site, onboardingLoaded: boolean, onboardingDone: boolean): DisplayStatus {
  if (s.status === "disabled") return "disabled";
  if (onboardingLoaded && !onboardingDone) return "pending";
  return "active";
}

const statusBadge = (status: DisplayStatus) =>
  status === "disabled" ? (
    <Badge tone="danger">Nonaktif</Badge>
  ) : status === "pending" ? (
    <Badge tone="warn">Pending</Badge>
  ) : (
    <Badge tone="ok">Aktif</Badge>
  );

const STATUS_OPTIONS: FilterDropdownOption[] = [
  { value: "active", label: "Aktif", dotColor: "var(--status-ok-fg)" },
  { value: "pending", label: "Pending", dotColor: "var(--status-warn-fg)" },
  { value: "disabled", label: "Nonaktif", dotColor: "var(--status-danger-fg)" },
];

const GRID_ACTION_SURFACE =
  "bg-elevated/85 text-fg shadow-[0_1px_2px_rgb(0_0_0/0.2)] backdrop-blur hover:bg-elevated";

function SiteCover({ site, size = "card" }: { site: Site; size?: "card" | "sm" }) {
  const src = site.photos?.[0]?.src;
  const [failed, setFailed] = React.useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={site.photos?.[0]?.alt || site.name}
        onError={() => setFailed(true)}
        className={
          size === "sm"
            ? "h-8 w-11 shrink-0 rounded-[6px] border border-hairline-soft object-cover"
            : "h-full w-full object-cover transition-transform duration-300 ease-soft group-hover:scale-[1.03]"
        }
      />
    );
  }

  return size === "sm" ? (
    <Thumbnail seed={site.name} size="sm" />
  ) : (
    <Thumbnail
      seed={site.name}
      className="transition-transform duration-300 ease-soft group-hover:scale-[1.03]"
    />
  );
}

export default function SitesPage() {
  const navigate = useNavigate();
  const query = useQuery({ queryKey: ["sites"], queryFn: fetchSites });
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
  const tenantSlug = tenantSlugQ.data ?? "";
  const [view, setView] = React.useState<ViewMode>("grid");
  const [q, setQ] = React.useState("");
  const [filter, setFilter] = React.useState<StatusFilter>("");

  const items = query.data ?? [];
  const onboardingLoaded = Boolean(onboardingQ.data);
  const statusOf = (s: Site) => displayStatus(s, onboardingLoaded, onboardingDone);

  const counts = React.useMemo(() => {
    const c = { active: 0, disabled: 0, pending: 0 };
    for (const s of items) c[displayStatus(s, onboardingLoaded, onboardingDone)] += 1;
    return c;
  }, [items, onboardingLoaded, onboardingDone]);

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((s) => {
      if (filter && displayStatus(s, onboardingLoaded, onboardingDone) !== filter) return false;
      if (!needle) return true;
      return [s.name, s.slug, s.city, s.address].some((v) =>
        (v ?? "").toLowerCase().includes(needle),
      );
    });
  }, [items, q, filter, onboardingLoaded, onboardingDone]);

  const openDetail = (s: Site) => {
    void navigate({ to: "/sites/$id", params: { id: s.id } });
  };

  const openEdit = (s: Site) => {
    void navigate({ to: "/sites/$id/edit", params: { id: s.id } });
  };

  const resetFilters = () => {
    setQ("");
    setFilter("");
  };

  const hasFilters = Boolean(filter) || Boolean(q.trim());

  const actionsFor = (s: Site, overlay: boolean) => {
    const url = tenantSlug ? publicSiteUrl(tenantSlug, s.slug) : null;
    const surface = overlay ? GRID_ACTION_SURFACE : undefined;
    const previewLabel = url ? "Pratinjau" : "Pratinjau (slug tenant belum ada)";
    return (
      <div className="flex items-center gap-1">
        <ActionIconButton
          label="Lihat detail"
          icon={<IconEye size={14} />}
          onClick={() => openDetail(s)}
          className={surface}
        />
        <ActionIconButton
          label={previewLabel}
          icon={<IconExternal size={14} />}
          href={url ?? undefined}
          disabled={!url}
          className={surface}
        />
        <ActionIconButton
          label="Ubah"
          icon={<IconEdit size={14} />}
          onClick={() => openEdit(s)}
          className={surface}
        />
      </div>
    );
  };

  const activePct = items.length > 0 ? Math.round((counts.active / items.length) * 100) : 0;
  const pendingPct = items.length > 0 ? Math.round((counts.pending / items.length) * 100) : 0;
  const showEmpty = !query.isLoading && !query.isError && items.length === 0;
  const showNoMatch = !showEmpty && !query.isLoading && !query.isError && filtered.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Cabang"
        description="Kelola cabang, alamat, foto, dan status tayang publik."
        actions={
          <Button
            size="sm"
            leadingIcon={<IconPlus size={14} />}
            onClick={() => void navigate({ to: "/sites/new" })}
          >
            Tambah cabang
          </Button>
        }
      />

      {/* Ringkasan KPI — SSOT seperti halaman Booking */}
      {query.isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Total cabang"
            value={items.length}
            icon={<IconBuilding size={15} />}
            hint="seluruh lokasi"
          />
          <StatCard
            label="Aktif"
            value={counts.active}
            icon={<IconCheck size={15} />}
            hint={items.length > 0 ? `${activePct}% dari total` : "siap terima booking"}
            progress={activePct}
            tone="primary"
          />
          <StatCard
            label="Pending"
            value={counts.pending}
            icon={<IconClock size={15} />}
            hint={items.length > 0 ? `${pendingPct}% dari total` : "perlu onboarding"}
            progress={pendingPct}
          />
          <StatCard
            label="Nonaktif"
            value={counts.disabled}
            icon={<IconClose size={15} />}
            hint="tidak tayang publik"
          />
        </div>
      )}

      {/* Satu container Card — toolbar di atas, grid/list di bawah */}
      <Card>
        <Card.Body className="p-0">
          <div className="border-b border-hairline-soft px-3.5 py-3">
            <ListToolbar
              filters={
                <>
                  <FilterDropdown
                    ariaLabel="Filter status cabang"
                    placeholder="Semua status"
                    icon={<IconTag size={13} />}
                    value={filter}
                    onChange={(v) => setFilter(v as StatusFilter)}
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
                  value={q}
                  onChange={setQ}
                  placeholder="Cari nama, slug, atau kota…"
                  ariaLabel="Cari cabang"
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
              icon={<IconBuilding size={16} />}
              title="Belum ada cabang"
              hint="Contoh: Kuningan dan Senopati untuk Padel A."
              action={
                <Button
                  size="sm"
                  leadingIcon={<IconPlus size={14} />}
                  onClick={() => void navigate({ to: "/sites/new" })}
                >
                  Tambah cabang
                </Button>
              }
            />
          ) : showNoMatch ? (
            <EmptyState
              className="m-3.5"
              title="Tidak ada cabang cocok"
              hint="Ubah kata kunci atau filter status."
              action={
                <Button size="sm" variant="ghost" onClick={resetFilters}>
                  Reset filter
                </Button>
              }
            />
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((s) => (
                <MediaCard
                  key={s.id}
                  cover={<SiteCover site={s} />}
                  badge={
                    <div className="flex items-center gap-1">
                      {statusBadge(statusOf(s))}
                      {s.is_primary ? (
                        <Badge tone="info" dot={false}>
                          Utama
                        </Badge>
                      ) : null}
                    </div>
                  }
                  title={
                    <button
                      type="button"
                      onClick={() => openDetail(s)}
                      className="max-w-full truncate text-left transition-colors ease-soft hover:text-primary focus-visible:outline-none focus-visible:text-primary"
                    >
                      {s.name}
                    </button>
                  }
                  subtitle={[s.city, s.address].filter(Boolean).join(" · ") || "Alamat belum diisi"}
                  meta={
                    <span className="inline-flex rounded-[6px] bg-hairline-soft px-1.5 py-0.5 font-mono text-[12px] text-muted">
                      /{s.slug}
                    </span>
                  }
                  actions={actionsFor(s, true)}
                />
              ))}
            </div>
          ) : (
            <Table
              head={["Cabang", "Slug", "Kota", "Alamat", "Status", "Aksi"]}
              align={["left", "left", "left", "left", "left", "right"]}
            >
              {filtered.map((s) => (
                <Tr key={s.id} onClick={() => openDetail(s)}>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <SiteCover site={s} size="sm" />
                      <span className="truncate font-medium text-fg">{s.name}</span>
                    </div>
                  </Td>
                  <Td mono>{s.slug}</Td>
                  <Td>{s.city || "—"}</Td>
                  <Td>
                    <span className="text-muted">{s.address || "—"}</span>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-1">
                      {statusBadge(statusOf(s))}
                      {s.is_primary ? (
                        <Badge tone="info" dot={false}>
                          Utama
                        </Badge>
                      ) : null}
                    </div>
                  </Td>
                  <Td align="right">
                    <HoverActions className="justify-end">{actionsFor(s, false)}</HoverActions>
                  </Td>
                </Tr>
              ))}
              {filtered.length === 0 ? <TableEmpty>Tidak ada cabang cocok.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
