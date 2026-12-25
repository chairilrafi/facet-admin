import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { type InstrukturItem, rowId } from "@/features/content/model";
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
import { ImageField } from "@/shared/ImageDropzone";
import { Field, Input, Textarea } from "@/shared/Input";
import {
  IconBuilding,
  IconCheck,
  IconEdit,
  IconEye,
  IconPlus,
  IconTrash,
  IconUsers,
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

function emptyItem(nextOrder: number): InstrukturItem {
  return {
    id: rowId("ins"),
    nama: "",
    peran: "",
    bio: "",
    foto_url: "",
    urutan: String(nextOrder),
  };
}

export default function InstructorsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const [siteId, setSiteId] = React.useState("");
  const [view, setView] = React.useState<ViewMode>("list");
  const [search, setSearch] = React.useState("");
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<InstrukturItem | null>(null);
  const [draft, setDraft] = React.useState<InstrukturItem>(() => emptyItem(1));
  const [pendingDelete, setPendingDelete] = React.useState<InstrukturItem | null>(null);

  const sitesQ = useQuery({ queryKey: ["content-sites"], queryFn: fetchSites });
  const contentQ = useQuery({
    queryKey: ["content-theme", siteId],
    queryFn: () => fetchContentTheme(siteId),
  });

  const sites = sitesQ.data ?? [];
  const form = contentQ.data?.form;
  const items = form?.instruktur.items ?? [];
  const isEnabled = form?.enabled.instruktur ?? true;

  const filtered = React.useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((it) =>
      [it.nama, it.peran, it.bio].some((v) => (v ?? "").toLowerCase().includes(needle)),
    );
  }, [items, search]);

  const withPhoto = items.filter((it) => it.foto_url.trim().length > 0).length;
  const withBio = items.filter((it) => it.bio.trim().length > 0).length;
  const dotCap = 12;

  const persist = useMutation({
    mutationFn: async (next: { list: InstrukturItem[]; message: string }) => {
      if (!form) throw new Error("Data belum dimuat.");
      await saveSingleSection(
        siteId,
        {
          ...form,
          instruktur: { ...form.instruktur, items: next.list },
        },
        "instruktur",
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
        title: "Gagal menyimpan instruktur",
        description: apiErrorMessage(err, "Periksa kembali isian."),
        tone: "danger",
      }),
  });

  const openCreate = () => {
    setEditing(null);
    setDraft(emptyItem(items.length + 1));
    setPanelOpen(true);
  };

  const openEdit = (item: InstrukturItem) => {
    setEditing(item);
    setDraft({ ...item });
    setPanelOpen(true);
  };

  const handleSave = () => {
    const cleaned = {
      ...draft,
      nama: draft.nama.trim(),
      peran: draft.peran.trim(),
      bio: draft.bio.trim(),
    };
    const nextList = editing
      ? items.map((it) => (it.id === editing.id ? cleaned : it))
      : [...items, cleaned];
    persist.mutate({
      list: nextList,
      message: editing ? "Instruktur diperbarui" : "Instruktur ditambahkan",
    });
  };

  const handleDelete = (item: InstrukturItem) => {
    persist.mutate({
      list: items.filter((it) => it.id !== item.id),
      message: "Instruktur dihapus",
    });
  };

  const actionsFor = (item: InstrukturItem) => (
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
        title="Instruktur"
        description="Profil pelatih, dokter, atau instruktur yang tampil di halaman publik."
        actions={
          <Button
            size="sm"
            leadingIcon={<IconPlus size={14} />}
            onClick={openCreate}
            disabled={!form}
          >
            Tambah instruktur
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
            label="Total instruktur"
            value={items.length}
            icon={<IconUsers size={14} />}
            hint={siteId ? "override cabang" : "level tenant"}
            dots={{ filled: Math.min(dotCap, items.length), total: dotCap, color: "var(--accent)" }}
          />
          <StatCard
            label="Dengan foto"
            value={withPhoto}
            unit={items.length > 0 ? `dari ${items.length}` : undefined}
            icon={<IconCheck size={14} />}
            hint="profil lebih hidup"
            dots={{
              filled:
                items.length > 0
                  ? Math.round((withPhoto / items.length) * Math.min(dotCap, items.length))
                  : 0,
              total: dotCap,
              color: "var(--status-ok-fg)",
            }}
            tone="primary"
          />
          <StatCard
            label="Dengan bio"
            value={withBio}
            icon={<IconEdit size={14} />}
            hint="latar & spesialisasi"
            dots={{
              filled:
                items.length > 0
                  ? Math.round((withBio / items.length) * Math.min(dotCap, items.length))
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
                  placeholder="Cari nama atau peran…"
                  ariaLabel="Cari instruktur"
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
              icon={<IconUsers size={16} />}
              title="Belum ada instruktur"
              hint="Tambahkan profil pelatih atau instruktur agar pengunjung lebih yakin."
              action={
                <Button size="sm" leadingIcon={<IconPlus size={14} />} onClick={openCreate}>
                  Tambah instruktur
                </Button>
              }
            />
          ) : showNoMatch ? (
            <EmptyState
              className="m-3.5"
              title="Tidak ada instruktur cocok"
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
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="flex min-w-0 items-center gap-3 text-left outline-none after:absolute after:inset-0 after:rounded-[var(--card-radius)] focus-visible:text-primary focus-visible:after:ring-[3px] focus-visible:after:ring-[rgb(79_125_240/0.28)]"
                  >
                    <Thumbnail seed={item.nama || "I"} src={item.foto_url || null} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-[14px] font-semibold tracking-[-0.015em] text-fg transition-colors ease-soft group-hover:text-primary">
                        {item.nama}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {item.peran || "Instruktur"}
                      </span>
                    </span>
                  </button>

                  <p className="line-clamp-2 text-xs leading-relaxed text-muted">
                    {item.bio || "Belum ada bio."}
                  </p>

                  <div className="flex items-center justify-between gap-2 border-t border-hairline-soft pt-3">
                    <Badge tone="neutral" dot={false}>
                      Urutan {item.urutan || "—"}
                    </Badge>
                    <div className="relative z-10">{actionsFor(item)}</div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Table
              head={["Nama", "Peran", "Bio", "Urutan", "Aksi"]}
              align={["left", "left", "left", "right", "right"]}
            >
              {filtered.map((item) => (
                <Tr key={item.id} onClick={() => openEdit(item)}>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <Thumbnail seed={item.nama || "I"} src={item.foto_url || null} size="sm" />
                      <span className="truncate font-medium text-fg">{item.nama}</span>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-muted">{item.peran || "—"}</span>
                  </Td>
                  <Td>
                    <span className="line-clamp-1 text-muted">{item.bio || "—"}</span>
                  </Td>
                  <Td align="right">
                    <span className="font-tabular text-muted">{item.urutan || "—"}</span>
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
        title={editing ? editing.nama || "Ubah instruktur" : "Instruktur baru"}
        description={
          editing
            ? "Perbarui foto, peran, bio, atau urutan tampil."
            : "Tambahkan profil instruktur atau pelatih."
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
                disabled={persist.isPending || !draft.nama.trim()}
              >
                {persist.isPending ? "Menyimpan…" : "Simpan"}
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <ImageField
            label="Foto profil"
            hint="PNG/JPG/WebP maks 8 MB"
            value={draft.foto_url}
            alt={draft.nama || "Foto instruktur"}
            folder="instruktur"
            onChange={(foto_url) => setDraft((d) => ({ ...d, foto_url }))}
          />

          <Field label="Nama lengkap" required>
            <Input
              value={draft.nama}
              onChange={(e) => setDraft((d) => ({ ...d, nama: e.target.value }))}
              placeholder="Mis. Coach Dimas"
              autoFocus
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Field label="Peran / Spesialisasi">
                <Input
                  value={draft.peran}
                  onChange={(e) => setDraft((d) => ({ ...d, peran: e.target.value }))}
                  placeholder="Mis. Head Coach Padel"
                />
              </Field>
            </div>
            <Field label="Urutan">
              <Input
                type="number"
                min={1}
                value={draft.urutan}
                onChange={(e) => setDraft((d) => ({ ...d, urutan: e.target.value }))}
                className="font-tabular"
              />
            </Field>
          </div>

          <Field label="Bio singkat" hint="Pengalaman atau sertifikasi utama.">
            <Textarea
              rows={4}
              value={draft.bio}
              onChange={(e) => setDraft((d) => ({ ...d, bio: e.target.value }))}
              placeholder="Ceritakan pengalaman singkat…"
            />
          </Field>
        </div>
      </SidePanel>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus instruktur?"
        description={
          pendingDelete ? `${pendingDelete.nama} akan dihapus dari halaman publik.` : undefined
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
