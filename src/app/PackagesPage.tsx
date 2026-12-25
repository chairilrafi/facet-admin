import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import {
  adjustCustomerPackage,
  type CustomerPackage,
  createPackage,
  deletePackage,
  fetchCustomerPackages,
  fetchPackages,
  type Package,
  type PackageInput,
  sellPackage,
  updatePackage,
} from "@/features/membership/service";
import { formatDate, formatIDR } from "@/lib/format";
import { Badge, type BadgeTone } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ConfirmDialog, Dialog } from "@/shared/Dialog";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { Field, Input, Select, Textarea } from "@/shared/Input";
import { IconEdit, IconPackage, IconPlus, IconSliders, IconTrash } from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { PageHeader } from "@/shared/PageHeader";
import { SegmentedControl } from "@/shared/SegmentedControl";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";
import { Tabs } from "@/shared/Tabs";
import { useToast } from "@/shared/Toast";

const CP_TONE: Record<CustomerPackage["status"], BadgeTone> = {
  active: "ok",
  used: "neutral",
  expired: "danger",
};

const CP_LABEL: Record<CustomerPackage["status"], string> = {
  active: "Aktif",
  used: "Habis",
  expired: "Kedaluwarsa",
};

const emptyForm: PackageInput = {
  name: "",
  description: "",
  credit_total: 10,
  price: 0,
  valid_days: 90,
  is_active: true,
};

export default function PackagesPage() {
  const [tab, setTab] = React.useState("catalog");
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Paket & membership"
        description="Jual paket kredit sesi. Kredit otomatis terpakai saat member booking lewat WA."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "catalog", label: "Katalog paket", content: <CatalogTab /> },
          { value: "members", label: "Member", content: <MembersTab /> },
        ]}
      />
    </div>
  );
}

/* ------------------------------- Catalog --------------------------------- */

function CatalogTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["packages"], queryFn: fetchPackages });
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Package | null>(null);
  const [form, setForm] = React.useState<PackageInput>(emptyForm);
  const [pendingDelete, setPendingDelete] = React.useState<Package | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }
  function openEdit(p: Package) {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description ?? "",
      credit_total: p.credit_total,
      price: p.price,
      valid_days: p.valid_days,
      is_active: p.is_active,
    });
    setOpen(true);
  }

  const save = useMutation({
    mutationFn: async () => {
      const payload: PackageInput = { ...form, description: form.description?.trim() || null };
      if (editing) return updatePackage(editing.id, payload);
      return createPackage(payload);
    },
    onSuccess: () => {
      toast({ title: editing ? "Paket diperbarui" : "Paket dibuat" });
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ["packages"] });
    },
    onError: () => toast({ title: "Gagal menyimpan paket", tone: "danger" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deletePackage(id),
    onSuccess: () => {
      toast({ title: "Paket dihapus" });
      setPendingDelete(null);
      void qc.invalidateQueries({ queryKey: ["packages"] });
    },
  });

  const items = query.data ?? [];

  return (
    <>
      <Card>
        <Card.Header
          title="Katalog paket"
          meta={`${items.length} paket`}
          action={
            <Button size="sm" leadingIcon={<IconPlus size={14} />} onClick={openCreate}>
              Tambah paket
            </Button>
          }
        />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={3} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconPackage size={16} />}
              title="Belum ada paket"
              hint="Contoh: Paket 10 sesi Rp1.800.000 berlaku 90 hari."
            />
          ) : (
            <Table
              head={["Nama", "Kredit", "Harga", "Masa berlaku", "Status", "Aksi"]}
              align={["left", "left", "left", "left", "left", "right"]}
            >
              {items.map((p) => (
                <Tr key={p.id}>
                  <Td>
                    <div className="flex flex-col">
                      <span>{p.name}</span>
                      {p.description ? (
                        <span className="text-[12px] text-muted">{p.description}</span>
                      ) : null}
                    </div>
                  </Td>
                  <Td>{p.credit_total} sesi</Td>
                  <Td>{formatIDR(p.price)}</Td>
                  <Td>{p.valid_days} hari</Td>
                  <Td>{p.is_active ? <Badge tone="ok">Aktif</Badge> : <Badge>Nonaktif</Badge>}</Td>
                  <Td align="right">
                    <HoverActions className="justify-end">
                      <ActionIconButton
                        label="Ubah"
                        icon={<IconEdit size={14} />}
                        onClick={() => openEdit(p)}
                      />
                      <ActionIconButton
                        label="Hapus"
                        tone="danger"
                        icon={<IconTrash size={14} />}
                        onClick={() => setPendingDelete(p)}
                      />
                    </HoverActions>
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Belum ada paket.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Ubah paket" : "Paket baru"}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={save.isPending}>
              Batal
            </Button>
            <Button
              onClick={() => save.mutate()}
              disabled={save.isPending || !form.name || form.credit_total < 1}
            >
              {save.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nama" required>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Paket 10 Sesi"
              />
            </Field>
          </div>
          <Field label="Jumlah kredit (sesi)" required>
            <Input
              type="number"
              min={1}
              value={String(form.credit_total)}
              onChange={(e) => setForm({ ...form, credit_total: Number(e.target.value) })}
            />
          </Field>
          <Field label="Harga (Rp)">
            <Input
              type="number"
              min={0}
              value={String(form.price)}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            />
          </Field>
          <Field label="Masa berlaku (hari)" required>
            <Input
              type="number"
              min={1}
              value={String(form.valid_days)}
              onChange={(e) => setForm({ ...form, valid_days: Number(e.target.value) })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Deskripsi">
              <Textarea
                value={form.description ?? ""}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="10 sesi padel, berlaku 3 bulan."
              />
            </Field>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus paket?"
        description={pendingDelete ? `${pendingDelete.name} tidak bisa dijual lagi.` : undefined}
        confirmLabel="Hapus"
        destructive
        busy={remove.isPending}
        onConfirm={() => pendingDelete && remove.mutate(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
}

/* -------------------------------- Members -------------------------------- */

type MemberFilter = "active" | "used" | "expired" | "semua";

function MembersTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = React.useState<MemberFilter>("active");
  const query = useQuery({
    queryKey: ["customer-packages", filter],
    queryFn: () => fetchCustomerPackages(filter),
  });
  const packagesQuery = useQuery({ queryKey: ["packages"], queryFn: fetchPackages });

  const [sellOpen, setSellOpen] = React.useState(false);
  const [sellForm, setSellForm] = React.useState({
    package_id: "",
    name: "",
    wa: "",
    note: "",
  });
  const [adjusting, setAdjusting] = React.useState<CustomerPackage | null>(null);
  const [delta, setDelta] = React.useState("1");
  const [adjustNote, setAdjustNote] = React.useState("");

  const sell = useMutation({
    mutationFn: () =>
      sellPackage({
        package_id: sellForm.package_id,
        name: sellForm.name.trim() || undefined,
        wa: sellForm.wa.trim(),
        note: sellForm.note.trim() || null,
      }),
    onSuccess: () => {
      toast({ title: "Paket terjual", description: "Kredit member langsung aktif." });
      setSellOpen(false);
      setSellForm({ package_id: "", name: "", wa: "", note: "" });
      void qc.invalidateQueries({ queryKey: ["customer-packages"] });
    },
    onError: () => toast({ title: "Gagal menjual paket", tone: "danger" }),
  });

  const adjust = useMutation({
    mutationFn: () =>
      adjustCustomerPackage(adjusting?.id ?? "", Number(delta), adjustNote || undefined),
    onSuccess: () => {
      toast({ title: "Kredit disesuaikan" });
      setAdjusting(null);
      setDelta("1");
      setAdjustNote("");
      void qc.invalidateQueries({ queryKey: ["customer-packages"] });
    },
    onError: () => toast({ title: "Gagal menyesuaikan kredit", tone: "danger" }),
  });

  const items = query.data ?? [];
  const packages = packagesQuery.data ?? [];

  return (
    <>
      <ListToolbar
        filters={
          <SegmentedControl
            ariaLabel="Filter status member"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "active", label: "Aktif" },
              { value: "used", label: "Habis" },
              { value: "expired", label: "Kedaluwarsa" },
              { value: "semua", label: "Semua" },
            ]}
          />
        }
        actions={
          <Button
            size="sm"
            leadingIcon={<IconPlus size={14} />}
            onClick={() => {
              setSellForm({ package_id: packages[0]?.id ?? "", name: "", wa: "", note: "" });
              setSellOpen(true);
            }}
            disabled={packages.length === 0}
          >
            Jual paket
          </Button>
        }
      />
      <Card>
        <Card.Header title="Member & kredit" meta={`${items.length} paket aktif`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={4} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconPackage size={16} />}
              title="Belum ada member"
              hint="Jual paket ke pelanggan untuk mulai melacak kredit sesi."
            />
          ) : (
            <Table
              head={["Pelanggan", "Paket", "Sisa kredit", "Kedaluwarsa", "Status", "Aksi"]}
              align={["left", "left", "left", "left", "left", "right"]}
            >
              {items.map((c) => (
                <Tr key={c.id}>
                  <Td>{c.buyer_name ?? "—"}</Td>
                  <Td>{c.package_name ?? "—"}</Td>
                  <Td>
                    {c.credit_sisa}
                    {c.credit_total !== null ? ` / ${c.credit_total}` : ""} sesi
                  </Td>
                  <Td>{c.expired_at ? formatDate(c.expired_at) : "—"}</Td>
                  <Td>
                    <Badge tone={CP_TONE[c.status]}>{CP_LABEL[c.status]}</Badge>
                  </Td>
                  <Td align="right">
                    <HoverActions className="justify-end">
                      <ActionIconButton
                        label="Sesuaikan kredit"
                        icon={<IconSliders size={14} />}
                        onClick={() => {
                          setAdjusting(c);
                          setDelta("1");
                          setAdjustNote("");
                        }}
                      />
                    </HoverActions>
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Belum ada member.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>

      <Dialog
        open={sellOpen}
        onClose={() => setSellOpen(false)}
        title="Jual paket"
        description="Kredit langsung ditambahkan ke member."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSellOpen(false)} disabled={sell.isPending}>
              Batal
            </Button>
            <Button
              onClick={() => sell.mutate()}
              disabled={sell.isPending || !sellForm.package_id || !sellForm.wa.trim()}
            >
              {sell.isPending ? "Memproses…" : "Jual"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Field label="Paket" required>
            <Select
              className="w-full"
              value={sellForm.package_id}
              onChange={(v) => setSellForm({ ...sellForm, package_id: v })}
              placeholder="Pilih paket…"
              options={packages.map((p) => ({
                value: p.id,
                label: `${p.name} · ${p.credit_total} sesi · ${formatIDR(p.price)}`,
              }))}
            />
          </Field>
          <Field label="Nama pelanggan">
            <Input
              value={sellForm.name}
              onChange={(e) => setSellForm({ ...sellForm, name: e.target.value })}
              placeholder="Rizky Pratama"
            />
          </Field>
          <Field label="Nomor WhatsApp" required hint="Dipakai untuk mencocokkan saat booking.">
            <Input
              inputMode="tel"
              value={sellForm.wa}
              onChange={(e) => setSellForm({ ...sellForm, wa: e.target.value })}
              placeholder="0812xxxxxxx"
            />
          </Field>
          <Field label="Catatan">
            <Textarea
              value={sellForm.note}
              onChange={(e) => setSellForm({ ...sellForm, note: e.target.value })}
              placeholder="Bayar via transfer."
            />
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={adjusting !== null}
        onClose={() => setAdjusting(null)}
        title="Sesuaikan kredit"
        description={
          adjusting
            ? `${adjusting.buyer_name ?? "Member"} · sisa ${adjusting.credit_sisa}`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdjusting(null)} disabled={adjust.isPending}>
              Batal
            </Button>
            <Button
              onClick={() => adjust.mutate()}
              disabled={adjust.isPending || Number(delta) === 0}
            >
              {adjust.isPending ? "Memproses…" : "Simpan"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Field label="Perubahan" hint="Angka negatif mengurangi kredit.">
            <Input type="number" value={delta} onChange={(e) => setDelta(e.target.value)} />
          </Field>
          <Field label="Catatan">
            <Textarea
              value={adjustNote}
              onChange={(e) => setAdjustNote(e.target.value)}
              placeholder="Kompensasi sesi batal."
            />
          </Field>
        </div>
      </Dialog>
    </>
  );
}
