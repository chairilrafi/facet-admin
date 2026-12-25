import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { type FasilitasItem, ICON_OPTIONS, rowId } from "@/features/content/model";
import {
  apiErrorMessage,
  fetchContentTheme,
  fetchSites,
  saveSingleSection,
} from "@/features/content/service";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ConfirmDialog } from "@/shared/Dialog";
import { FilterDropdown } from "@/shared/FilterDropdown";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { Field, Input, Textarea } from "@/shared/Input";
import {
  IconBuilding,
  IconCheck,
  IconEdit,
  IconEye,
  IconGrid,
  IconLayers,
  IconPlus,
  IconTrash,
} from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { PageHeader } from "@/shared/PageHeader";
import { SearchInput } from "@/shared/SearchInput";
import { SidePanel } from "@/shared/SidePanel";
import { StatCard } from "@/shared/StatCard";
import { EmptyState, ErrorState, LoadingState, StatSkeleton } from "@/shared/States";
import { Table, Td, Tr } from "@/shared/Table";
import { Thumbnail } from "@/shared/Thumbnail";
import { useToast } from "@/shared/Toast";
import { type ViewMode, ViewToggle } from "@/shared/ViewToggle";

const ICON_SELECT_OPTIONS = ICON_OPTIONS.map((o) => ({ value: o.value, label: o.label }));

function iconLabelOf(value: string): string {
  return ICON_OPTIONS.find((o) => o.value === value)?.label ?? (value || "Default");
}

function emptyItem(): FasilitasItem {
  return { id: rowId("fas"), judul: "", deskripsi: "", ikon: ICON_OPTIONS[0]?.value ?? "" };
}

export default function FacilitiesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const [siteId, setSiteId] = React.useState("");
  const [view, setView] = React.useState<ViewMode>("list");
  const [search, setSearch] = React.useState("");
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<FasilitasItem | null>(null);
  const [draft, setDraft] = React.useState<FasilitasItem>(emptyItem);
  const [pendingDelete, setPendingDelete] = React.useState<FasilitasItem | null>(null);

  const sitesQ = useQuery({ queryKey: ["content-sites"], queryFn: fetchSites });
  const contentQ = useQuery({
    queryKey: ["content-theme", siteId],
    queryFn: () => fetchContentTheme(siteId),
  });

  const sites = sitesQ.data ?? [];
  const form = contentQ.data?.form;
  const items = form?.fasilitas ?? [];
  const isEnabled = form?.enabled.fasilitas ?? true;

  const filtered = React.useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((it) =>
      [it.judul, it.deskripsi, it.ikon].some((v) => (v ?? "").toLowerCase().includes(needle)),
    );
  }, [items, search]);

  const withDesc = items.filter((it) => it.deskripsi.trim().length > 0).length;
  const withIcon = items.filter((it) => it.ikon.trim().length > 0).length;
  const dotCap = 12;

  const persist = useMutation({
    mutationFn: async (next: { list: FasilitasItem[]; enabled?: boolean; message: string }) => {
      if (!form) throw new Error("Data belum dimuat.");
      await saveSingleSection(
        siteId,
        {
          ...form,
          fasilitas: next.list,
          enabled: { ...form.enabled, fasilitas: next.enabled ?? isEnabled },
        },
        "fasilitas",
      );
      return next.message;
    },
    onSuccess: (message) => {
      toast({ title: message, tone: "ok" });
      void qc.invalidateQueries({ queryKey: ["content-theme", siteId] });
      setPanelOpen(false);
      setPendingDelete(null);
    },
    onError: (err) =>
      toast({
        title: "Gagal menyimpan fasilitas",
        description: apiErrorMessage(err, "Periksa kembali isian."),
        tone: "danger",
      }),
  });

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyItem());
    setPanelOpen(true);
  };

  const openEdit = (item: FasilitasItem) => {
    setEditing(item);
    setDraft({ ...item });
    setPanelOpen(true);
  };

  const handleSave = () => {
    const cleaned = { ...draft, judul: draft.judul.trim(), deskripsi: draft.deskripsi.trim() };
    const nextList = editing
      ? items.map((it) => (it.id === editing.id ? cleaned : it))
      : [...items, cleaned];
    persist.mutate({
      list: nextList,
      message: editing ? "Fasilitas diperbarui" : "Fasilitas ditambahkan",
    });
  };

  const handleDelete = (item: FasilitasItem) => {
    persist.mutate({
      list: items.filter((it) => it.id !== item.id),
      message: "Fasilitas dihapus",
    });
  };

  const actionsFor = (item: FasilitasItem) => (
    <div className="flex items-center gap-1">
      <ActionIconButton label="Ubah" icon={<IconEdit size={14} />} onClick={() => openEdit(item)} />
      <ActionIconButton
        label="Hapus"
        tone="danger"
        icon={<IconTrash size={14} />}
        onClick={() => setPendingDelete(item)}
      />
    </div>
  );

  const showEmpty = !contentQ.isLoading && !contentQ.isError && items.length === 0;
  const showNoMatch =
    !showEmpty && !contentQ.isLoading && !contentQ.isError && filtered.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Fasilitas"
        description="Daftar keunggulan & fasilitas yang tampil di halaman publik venue."
        actions={
          <Button
            size="sm"
            leadingIcon={<IconPlus size={14} />}
            onClick={openCreate}
            disabled={!form}
          >
            Tambah fasilitas
          </Button>
        }
      />

      {/* KPI SSOT Calm Crystal */}
      {contentQ.isLoading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            label="Total fasilitas"
            value={items.length}
            icon={<IconGrid size={14} />}
            hint={siteId ? "override cabang" : "level tenant"}
            dots={{ filled: Math.min(dotCap, items.length), total: dotCap, color: "var(--accent)" }}
          />
          <StatCard
            label="Dengan deskripsi"
            value={withDesc}
            unit={items.length > 0 ? `dari ${items.length}` : undefined}
            icon={<IconCheck size={14} />}
            hint="info lebih jelas"
            dots={{
              filled:
                items.length > 0
                  ? Math.round((withDesc / items.length) * Math.min(dotCap, items.length))
                  : 0,
              total: dotCap,
              color: "var(--status-ok-fg)",
            }}
            tone="primary"
          />
          <StatCard
            label="Dengan ikon"
            value={withIcon}
            icon={<IconLayers size={14} />}
            hint="tampilan terstruktur"
            dots={{
              filled:
                items.length > 0
                  ? Math.round((withIcon / items.length) * Math.min(dotCap, items.length))
                  : 0,
              total: dotCap,
              color: "var(--primary)",
            }}
          />
          <StatCard
            label="Status publik"
            value={isEnabled ? "Aktif" : "Mati"}
            icon={<IconEye size={14} />}
            hint={isEnabled ? "tampil di landing" : "disembunyikan"}
          />
        </div>
      )}

      <Card>
        <Card.Body className="p-0">
          <div className="border-b border-hairline-soft px-3.5 py-3">
            <ListToolbar
              filters={
                <>
                  <FilterDropdown
                    ariaLabel="Pilih cabang"
                    placeholder="Level tenant (semua)"
                    icon={<IconBuilding size={13} />}
                    value={siteId}
                    onChange={setSiteId}
                    options={sites.map((s) => ({ value: s.id, label: s.name }))}
                  />
                  {search.trim() ? (
                    <Button size="xs" variant="ghost" onClick={() => setSearch("")}>
                      Reset
                    </Button>
                  ) : null}
                </>
              }
              search={
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Cari fasilitas…"
                  ariaLabel="Cari fasilitas"
                  className="w-full"
                />
              }
              actions={<ViewToggle value={view} onChange={setView} />}
            />
          </div>

          {contentQ.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void contentQ.refetch()} />
          ) : contentQ.isLoading ? (
            <div className="p-3.5">
              <LoadingState rows={4} />
            </div>
          ) : showEmpty ? (
            <EmptyState
              className="m-3.5"
              icon={<IconGrid size={16} />}
              title="Belum ada fasilitas"
              hint="Contoh: Parkir luas gratis, Ruang ganti & shower, Lampu LED 800 lux."
              action={
                <Button size="sm" leadingIcon={<IconPlus size={14} />} onClick={openCreate}>
                  Tambah fasilitas
                </Button>
              }
            />
          ) : showNoMatch ? (
            <EmptyState
              className="m-3.5"
              title="Tidak ada fasilitas cocok"
              hint="Ubah kata kunci pencarian."
              action={
                <Button size="sm" variant="ghost" onClick={() => setSearch("")}>
                  Reset pencarian
                </Button>
              }
            />
          ) : view === "grid" ? (
            <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="group relative flex cursor-pointer flex-col justify-between gap-3 rounded-[var(--card-radius)] border border-hairline bg-elevated p-4 transition-[border-color,box-shadow] duration-[var(--dur-fast)] ease-soft hover:border-accent/50"
                  style={{ boxShadow: "var(--shadow-ambient)" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left outline-none after:absolute after:inset-0 after:rounded-[var(--card-radius)] focus-visible:text-primary focus-visible:after:ring-[3px] focus-visible:after:ring-[rgb(79_125_240/0.28)]"
                    >
                      <Thumbnail seed={item.judul || "F"} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-[14px] font-semibold tracking-[-0.015em] text-fg transition-colors ease-soft group-hover:text-primary">
                          {item.judul}
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-muted">
                          Ikon: {iconLabelOf(item.ikon)}
                        </span>
                      </span>
                    </button>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                    {item.deskripsi || "Belum ada deskripsi."}
                  </p>

                  <div className="flex items-center justify-between gap-2 border-t border-hairline-soft pt-3">
                    <Badge tone="neutral" dot={false}>
                      {iconLabelOf(item.ikon)}
                    </Badge>
                    <div className="relative z-10">{actionsFor(item)}</div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Table
              head={["Fasilitas", "Deskripsi", "Ikon", "Aksi"]}
              align={["left", "left", "left", "right"]}
            >
              {filtered.map((item) => (
                <Tr key={item.id} onClick={() => openEdit(item)}>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <Thumbnail seed={item.judul || "F"} size="sm" />
                      <span className="truncate font-medium text-fg">{item.judul}</span>
                    </div>
                  </Td>
                  <Td>
                    <span className="line-clamp-1 text-muted">{item.deskripsi || "—"}</span>
                  </Td>
                  <Td>
                    <Badge tone="neutral" dot={false}>
                      {iconLabelOf(item.ikon)}
                    </Badge>
                  </Td>
                  <Td align="right">
                    <HoverActions className="justify-end">{actionsFor(item)}</HoverActions>
                  </Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card.Body>
      </Card>

      <SidePanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        width="w-full sm:w-[440px]"
        title={editing ? editing.judul || "Ubah fasilitas" : "Fasilitas baru"}
        description={
          editing
            ? "Perbarui judul, deskripsi, atau ikon fasilitas."
            : "Tambahkan fasilitas yang tampil di halaman publik."
        }
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            {editing ? (
              <Button
                variant="secondary"
                size="sm"
                className="text-muted hover:text-[var(--status-danger-fg)]"
                disabled={persist.isPending}
                onClick={() => setPendingDelete(editing)}
              >
                Hapus
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setPanelOpen(false)}
                disabled={persist.isPending}
              >
                Batal
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={persist.isPending || !draft.judul.trim()}
              >
                {persist.isPending ? "Menyimpan…" : "Simpan"}
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label="Judul fasilitas" required>
            <Input
              value={draft.judul}
              onChange={(e) => setDraft((d) => ({ ...d, judul: e.target.value }))}
              placeholder="Mis. Ruang ganti & shower"
              autoFocus
            />
          </Field>

          <Field label="Ikon">
            <FilterDropdown
              fullWidth
              hideEmptyOption
              ariaLabel="Pilih ikon fasilitas"
              placeholder="Pilih ikon…"
              icon={<IconLayers size={14} />}
              value={draft.ikon}
              onChange={(v) => setDraft((d) => ({ ...d, ikon: v }))}
              options={ICON_SELECT_OPTIONS}
            />
          </Field>

          <Field label="Deskripsi" hint="Penjelasan singkat fasilitas di halaman publik.">
            <Textarea
              rows={4}
              value={draft.deskripsi}
              onChange={(e) => setDraft((d) => ({ ...d, deskripsi: e.target.value }))}
              placeholder="Contoh: Ruang ganti terpisah lengkap dengan loker dan air panas."
            />
          </Field>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus fasilitas?"
        description={
          pendingDelete ? `${pendingDelete.judul} akan dihapus dari halaman publik.` : undefined
        }
        confirmLabel="Hapus"
        destructive
        busy={persist.isPending}
        onConfirm={() => pendingDelete && handleDelete(pendingDelete)}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
