import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import {
  createPromo,
  type DiscountType,
  deletePromo,
  fetchPromos,
  fetchRedemptions,
  type Promo,
  type PromoInput,
  type PromoKind,
  type PromoStatus,
  updatePromo,
} from "@/features/promo/service";
import { formatDate, formatIDR } from "@/lib/format";
import { Badge, type BadgeTone } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ConfirmDialog, Dialog } from "@/shared/Dialog";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { Field, Input, Select } from "@/shared/Input";
import { IconEdit, IconPlus, IconTag, IconTrash } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";
import { Tabs } from "@/shared/Tabs";
import { useToast } from "@/shared/Toast";

const STATUS_TONE: Record<PromoStatus, BadgeTone> = {
  active: "ok",
  paused: "warn",
  expired: "neutral",
};

const STATUS_LABEL: Record<PromoStatus, string> = {
  active: "Aktif",
  paused: "Dijeda",
  expired: "Berakhir",
};

const APPLIES_LABEL: Record<string, string> = {
  all: "Semua",
  resource: "Resource",
  site: "Cabang",
  type: "Tipe resource",
};

const emptyForm: PromoInput = {
  kind: "voucher",
  code: "",
  name: "",
  discount_type: "percent",
  discount_value: 10,
  max_discount: 0,
  min_spend: 0,
  applies_to: "all",
  max_uses: 0,
  max_uses_per_customer: 1,
  status: "active",
};

export default function PromosPage() {
  const [tab, setTab] = React.useState("promos");
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Promo & voucher"
        description="Voucher ber-kode dan promo otomatis. Diskon diterapkan saat tamu menahan slot."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "promos", label: "Promo", content: <PromosTab /> },
          { value: "redemptions", label: "Penebusan", content: <RedemptionsTab /> },
        ]}
      />
    </div>
  );
}

function PromosTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["promos"], queryFn: fetchPromos });
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Promo | null>(null);
  const [form, setForm] = React.useState<PromoInput>(emptyForm);
  const [pendingDelete, setPendingDelete] = React.useState<Promo | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setOpen(true);
  }
  function openEdit(p: Promo) {
    setEditing(p);
    setForm({
      kind: p.kind,
      code: p.code ?? "",
      name: p.name,
      discount_type: p.discount_type,
      discount_value: p.discount_value,
      max_discount: p.max_discount,
      min_spend: p.min_spend,
      applies_to: p.applies_to,
      applies_ref: p.applies_ref,
      max_uses: p.max_uses,
      max_uses_per_customer: p.max_uses_per_customer,
      valid_from: p.valid_from,
      valid_until: p.valid_until,
      status: p.status,
    });
    setOpen(true);
  }

  const save = useMutation({
    mutationFn: async () => {
      const payload: PromoInput = {
        ...form,
        code: form.kind === "voucher" ? form.code?.trim().toUpperCase() || null : null,
      };
      if (editing) return updatePromo(editing.id, payload);
      return createPromo(payload);
    },
    onSuccess: () => {
      toast({ title: editing ? "Promo diperbarui" : "Promo dibuat" });
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ["promos"] });
    },
    onError: () =>
      toast({
        title: "Gagal menyimpan promo",
        description: "Cek kode unik dan nilai diskon.",
        tone: "danger",
      }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deletePromo(id),
    onSuccess: () => {
      toast({ title: "Promo dihapus" });
      setPendingDelete(null);
      void qc.invalidateQueries({ queryKey: ["promos"] });
    },
  });

  const items = query.data ?? [];
  const isVoucher = form.kind === "voucher";

  return (
    <>
      <Card>
        <Card.Header
          title="Daftar promo"
          meta={`${items.length} promo`}
          action={
            <Button size="sm" leadingIcon={<IconPlus size={14} />} onClick={openCreate}>
              Tambah promo
            </Button>
          }
        />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={4} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconTag size={16} />}
              title="Belum ada promo"
              hint="Buat voucher ber-kode atau promo otomatis untuk menarik tamu."
            />
          ) : (
            <Table
              head={[
                "Nama",
                "Tipe",
                "Kode",
                "Diskon",
                "Berlaku untuk",
                "Kuota",
                "Periode",
                "Status",
                "Aksi",
              ]}
              align={["left", "left", "left", "left", "left", "left", "left", "left", "right"]}
            >
              {items.map((p) => (
                <Tr key={p.id}>
                  <Td>{p.name}</Td>
                  <Td>
                    <Badge tone={p.kind === "voucher" ? "info" : "neutral"}>
                      {p.kind === "voucher" ? "Voucher" : "Otomatis"}
                    </Badge>
                  </Td>
                  <Td mono>{p.code ?? "—"}</Td>
                  <Td>{describeDiscount(p)}</Td>
                  <Td>{APPLIES_LABEL[p.applies_to] ?? p.applies_to}</Td>
                  <Td>{p.max_uses > 0 ? `${p.max_uses}x` : "∞"}</Td>
                  <Td>
                    {p.valid_from || p.valid_until
                      ? `${p.valid_from ? formatDate(p.valid_from) : "…"} – ${
                          p.valid_until ? formatDate(p.valid_until) : "…"
                        }`
                      : "Selalu"}
                  </Td>
                  <Td>
                    <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Badge>
                  </Td>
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
              {items.length === 0 ? <TableEmpty>Belum ada promo.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Ubah promo" : "Promo baru"}
        size="xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={save.isPending}>
              Batal
            </Button>
            <Button
              onClick={() => save.mutate()}
              disabled={save.isPending || !form.name || (isVoucher && !form.code)}
            >
              {save.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Tipe">
            <Select
              className="w-full"
              value={form.kind}
              onChange={(v) => setForm({ ...form, kind: v as PromoKind })}
              options={[
                { value: "voucher", label: "Voucher (pakai kode)" },
                { value: "promo", label: "Promo otomatis" },
              ]}
            />
          </Field>
          <Field label="Status">
            <Select
              className="w-full"
              value={form.status ?? "active"}
              onChange={(v) => setForm({ ...form, status: v as PromoStatus })}
              options={[
                { value: "active", label: "Aktif" },
                { value: "paused", label: "Dijeda" },
                { value: "expired", label: "Berakhir" },
              ]}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Nama" required>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Diskon 10% Padel"
              />
            </Field>
          </div>
          {isVoucher ? (
            <Field label="Kode" required hint="Huruf besar, unik per tenant.">
              <Input
                value={form.code ?? ""}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="PADEL10"
              />
            </Field>
          ) : null}
          <Field label="Tipe diskon">
            <Select
              className="w-full"
              value={form.discount_type}
              onChange={(v) => setForm({ ...form, discount_type: v as DiscountType })}
              options={[
                { value: "percent", label: "Persen (%)" },
                { value: "amount", label: "Nominal (Rp)" },
              ]}
            />
          </Field>
          <Field label={form.discount_type === "percent" ? "Persen (%)" : "Nominal (Rp)"} required>
            <Input
              type="number"
              min={1}
              value={String(form.discount_value)}
              onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })}
            />
          </Field>
          {form.discount_type === "percent" ? (
            <Field label="Maks. diskon (Rp)" hint="0 = tanpa batas.">
              <Input
                type="number"
                min={0}
                value={String(form.max_discount ?? 0)}
                onChange={(e) => setForm({ ...form, max_discount: Number(e.target.value) })}
              />
            </Field>
          ) : null}
          <Field label="Min. belanja (Rp)">
            <Input
              type="number"
              min={0}
              value={String(form.min_spend ?? 0)}
              onChange={(e) => setForm({ ...form, min_spend: Number(e.target.value) })}
            />
          </Field>
          <Field label="Kuota total" hint="0 = tanpa batas.">
            <Input
              type="number"
              min={0}
              value={String(form.max_uses ?? 0)}
              onChange={(e) => setForm({ ...form, max_uses: Number(e.target.value) })}
            />
          </Field>
          <Field label="Kuota per pelanggan" hint="0 = tanpa batas.">
            <Input
              type="number"
              min={0}
              value={String(form.max_uses_per_customer ?? 0)}
              onChange={(e) => setForm({ ...form, max_uses_per_customer: Number(e.target.value) })}
            />
          </Field>
        </div>
      </Dialog>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus promo?"
        description={pendingDelete ? `${pendingDelete.name} tidak bisa dipakai lagi.` : undefined}
        confirmLabel="Hapus"
        destructive
        busy={remove.isPending}
        onConfirm={() => pendingDelete && remove.mutate(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
}

function describeDiscount(p: Promo): string {
  const base = p.discount_type === "percent" ? `${p.discount_value}%` : formatIDR(p.discount_value);
  const cap = p.max_discount > 0 ? ` (maks ${formatIDR(p.max_discount)})` : "";
  const min = p.min_spend > 0 ? ` · min ${formatIDR(p.min_spend)}` : "";
  return `${base}${cap}${min}`;
}

function RedemptionsTab() {
  const query = useQuery({ queryKey: ["promo-redemptions"], queryFn: fetchRedemptions });
  const items = query.data ?? [];
  return (
    <Card>
      <Card.Header title="Riwayat penebusan" meta={`${items.length} penebusan`} />
      <Card.Body className="p-0">
        {query.isError ? (
          <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
        ) : query.isLoading ? (
          <LoadingState className="p-3.5" rows={3} />
        ) : items.length === 0 ? (
          <EmptyState
            className="m-3.5"
            icon={<IconTag size={16} />}
            title="Belum ada penebusan"
            hint="Setiap kali tamu memakai voucher, catatannya muncul di sini."
          />
        ) : (
          <Table head={["Tanggal", "Kode", "Booking", "Diskon", "Pelanggan", "Status"]}>
            {items.map((r) => (
              <Tr key={r.id}>
                <Td>{formatDate(r.created_at)}</Td>
                <Td mono>{r.code ?? "—"}</Td>
                <Td mono>{r.booking_id.slice(0, 8)}</Td>
                <Td>{formatIDR(r.discount)}</Td>
                <Td mono>{r.customer_wa ?? "—"}</Td>
                <Td>
                  <Badge tone={r.status === "redeemed" ? "ok" : "neutral"}>{r.status}</Badge>
                </Td>
              </Tr>
            ))}
          </Table>
        )}
      </Card.Body>
    </Card>
  );
}
