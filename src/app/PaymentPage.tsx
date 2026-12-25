import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import {
  approveProof,
  createInstruction,
  deleteInstruction,
  fetchInstructions,
  fetchLedger,
  fetchPaymentSettings,
  fetchProofs,
  fetchTenantPayouts,
  type PaymentInstruction,
  type PaymentInstructionInput,
  type PaymentMode,
  type PaymentProof,
  type Payout,
  rejectProof,
  requestPayout,
  updateInstruction,
  updatePaymentSettings,
} from "@/features/payment/service";
import { formatDateTime, formatIDR } from "@/lib/format";
import { Badge, type BadgeTone } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ConfirmDialog, Dialog } from "@/shared/Dialog";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { Field, Input, Select, Textarea } from "@/shared/Input";
import {
  IconCard,
  IconCheck,
  IconClose,
  IconEdit,
  IconExternal,
  IconEye,
  IconPlus,
  IconTrash,
} from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { PageHeader } from "@/shared/PageHeader";
import { SegmentedControl } from "@/shared/SegmentedControl";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";
import { Tabs } from "@/shared/Tabs";
import { useToast } from "@/shared/Toast";

const MODE_LABEL: Record<PaymentMode, string> = {
  direct: "Direct (dana ke tenant)",
  managed: "Managed (ditampung platform)",
  manual: "Manual (verifikasi owner)",
};

const MODE_TONE: Record<PaymentMode, BadgeTone> = {
  direct: "ok",
  managed: "info",
  manual: "warn",
};

const METHOD_LABEL: Record<string, string> = {
  qris: "QRIS",
  bank: "Transfer bank",
  ewallet: "E-wallet",
};

const PROOF_TONE: Record<PaymentProof["status"], BadgeTone> = {
  pending: "warn",
  approved: "ok",
  rejected: "danger",
};

const PROOF_LABEL: Record<PaymentProof["status"], string> = {
  pending: "Menunggu",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export default function PaymentPage() {
  const [tab, setTab] = React.useState("settings");
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Pembayaran"
        description="Mode pembayaran, instruksi manual, verifikasi bukti, dan ledger tenant."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "settings", label: "Mode & Pengaturan", content: <SettingsTab /> },
          { value: "instructions", label: "Instruksi Bayar", content: <InstructionsTab /> },
          { value: "proofs", label: "Bukti Bayar", content: <ProofsTab /> },
          { value: "ledger", label: "Ledger", content: <LedgerTab /> },
          { value: "payouts", label: "Penarikan", content: <PayoutsTab /> },
        ]}
      />
    </div>
  );
}

/* ------------------------------- Settings -------------------------------- */

function SettingsTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["payment-settings"], queryFn: fetchPaymentSettings });

  const [mode, setMode] = React.useState<PaymentMode>("manual");
  const [merchantRef, setMerchantRef] = React.useState("");
  const [fee, setFee] = React.useState("0");

  React.useEffect(() => {
    if (!query.data) return;
    setMode(query.data.tenant_mode);
    setMerchantRef(query.data.merchant_ref ?? "");
    setFee(String(query.data.platform_fee_percent));
  }, [query.data]);

  const save = useMutation({
    mutationFn: () =>
      updatePaymentSettings({
        payment_mode: mode,
        // "" mengosongkan merchant_ref di server; null berarti tidak diubah.
        merchant_ref: merchantRef.trim(),
        platform_fee_percent: Number(fee) || 0,
      }),
    onSuccess: () => {
      toast({ title: "Pengaturan disimpan" });
      void qc.invalidateQueries({ queryKey: ["payment-settings"] });
    },
    onError: () => toast({ title: "Gagal menyimpan", tone: "danger" }),
  });

  if (query.isError) return <ErrorState onRetry={() => void query.refetch()} />;
  if (query.isLoading) return <LoadingState rows={3} />;

  const settings = query.data;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <Card>
        <Card.Header title="Mode pembayaran efektif" />
        <Card.Body className="flex flex-col gap-4">
          <Field label="Mode" hint="Disnapshot ke booking baru; tidak retroaktif.">
            <Select
              className="w-full"
              value={mode}
              onChange={(v) => setMode(v as PaymentMode)}
              options={[
                { value: "manual", label: MODE_LABEL.manual },
                { value: "direct", label: MODE_LABEL.direct },
                { value: "managed", label: MODE_LABEL.managed },
              ]}
            />
          </Field>
          <Field label="Merchant ref" hint="ID merchant di payment hub (mode direct).">
            <Input
              value={merchantRef}
              onChange={(e) => setMerchantRef(e.target.value)}
              placeholder="merchant_xxx"
            />
          </Field>
          <Field label="Platform fee (%)" hint="Dipakai mode managed untuk hitung fee ledger.">
            <Input
              type="number"
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              min={0}
              max={100}
            />
          </Field>
          <div className="flex gap-2">
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </Card.Body>
      </Card>

      <Card className="self-start">
        <Card.Header title="Ringkasan" />
        <Card.Body className="flex flex-col gap-3 text-[13px]">
          <Row label="Mode tenant">
            <Badge tone={MODE_TONE[settings?.tenant_mode ?? "manual"]}>
              {settings?.tenant_mode ?? "—"}
            </Badge>
          </Row>
          <Row label="Override cabang">
            {settings?.site_mode ? (
              <Badge tone={MODE_TONE[settings.site_mode]}>{settings.site_mode}</Badge>
            ) : (
              <span className="text-muted">Tidak ada</span>
            )}
          </Row>
          <Row label="Efektif">
            <Badge tone={MODE_TONE[settings?.effective_mode ?? "manual"]}>
              {settings?.effective_mode ?? "—"}
            </Badge>
          </Row>
          <div className="rounded-[var(--control-radius)] border border-hairline bg-control p-3 text-xs leading-relaxed text-muted">
            <strong className="text-fg">Manual</strong>: tamu transfer ke rekening tenant lalu
            unggah bukti; owner memverifikasi di tab Bukti Bayar.{" "}
            <strong className="text-fg">Managed</strong>: dana ditampung platform dan tercatat di
            ledger.
          </div>
        </Card.Body>
      </Card>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted">{label}</span>
      {children}
    </div>
  );
}

/* ------------------------------ Instructions ----------------------------- */

const emptyInstruction: PaymentInstructionInput = {
  method: "bank",
  label: "",
  account_no: "",
  account_name: "",
  note: "",
  is_active: true,
};

function InstructionsTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["payment-instructions"], queryFn: fetchInstructions });
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<PaymentInstruction | null>(null);
  const [form, setForm] = React.useState<PaymentInstructionInput>(emptyInstruction);
  const [pendingDelete, setPendingDelete] = React.useState<PaymentInstruction | null>(null);

  function openCreate() {
    setEditing(null);
    setForm(emptyInstruction);
    setOpen(true);
  }
  function openEdit(item: PaymentInstruction) {
    setEditing(item);
    setForm({
      method: item.method,
      label: item.label,
      account_no: item.account_no ?? "",
      account_name: item.account_name ?? "",
      note: item.note ?? "",
      is_active: item.is_active,
      sort_order: item.sort_order,
    });
    setOpen(true);
  }

  const save = useMutation({
    mutationFn: async () => {
      const payload: PaymentInstructionInput = {
        ...form,
        account_no: form.account_no?.trim() || null,
        account_name: form.account_name?.trim() || null,
        note: form.note?.trim() || null,
      };
      if (editing) return updateInstruction(editing.id, payload);
      return createInstruction(payload);
    },
    onSuccess: () => {
      toast({ title: editing ? "Instruksi diperbarui" : "Instruksi ditambahkan" });
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ["payment-instructions"] });
    },
    onError: () => toast({ title: "Gagal menyimpan instruksi", tone: "danger" }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteInstruction(id),
    onSuccess: () => {
      toast({ title: "Instruksi dihapus" });
      setPendingDelete(null);
      void qc.invalidateQueries({ queryKey: ["payment-instructions"] });
    },
  });

  const items = query.data ?? [];

  return (
    <>
      <Card>
        <Card.Header
          title="Instruksi bayar manual"
          meta={`${items.length} instruksi`}
          action={
            <Button size="sm" leadingIcon={<IconPlus size={14} />} onClick={openCreate}>
              Tambah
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
              icon={<IconCard size={16} />}
              title="Belum ada instruksi"
              hint="Tambahkan QRIS atau rekening agar tamu tahu ke mana harus transfer."
            />
          ) : (
            <Table
              head={["Metode", "Label", "Rekening", "Aktif", "Urutan", "Aksi"]}
              align={["left", "left", "left", "left", "left", "right"]}
            >
              {items.map((i) => (
                <Tr key={i.id}>
                  <Td>{METHOD_LABEL[i.method] ?? i.method}</Td>
                  <Td>{i.label}</Td>
                  <Td mono>{i.account_no ?? i.account_name ?? "—"}</Td>
                  <Td>{i.is_active ? <Badge tone="ok">Aktif</Badge> : <Badge>Nonaktif</Badge>}</Td>
                  <Td>{i.sort_order}</Td>
                  <Td align="right">
                    <HoverActions className="justify-end">
                      <ActionIconButton
                        label="Ubah"
                        icon={<IconEdit size={14} />}
                        onClick={() => openEdit(i)}
                      />
                      <ActionIconButton
                        label="Hapus"
                        tone="danger"
                        icon={<IconTrash size={14} />}
                        onClick={() => setPendingDelete(i)}
                      />
                    </HoverActions>
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Belum ada instruksi.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Ubah instruksi" : "Instruksi baru"}
        description="Ditampilkan ke tamu saat memilih mode manual."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={save.isPending}>
              Batal
            </Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending || !form.label}>
              {save.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Metode" required>
            <Select
              className="w-full"
              value={form.method}
              onChange={(v) => setForm({ ...form, method: v as PaymentInstructionInput["method"] })}
              options={[
                { value: "bank", label: "Transfer bank" },
                { value: "qris", label: "QRIS" },
                { value: "ewallet", label: "E-wallet" },
              ]}
            />
          </Field>
          <Field label="Label" required>
            <Input
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="BCA — Padel A"
            />
          </Field>
          <Field label="No. rekening / akun">
            <Input
              value={form.account_no ?? ""}
              onChange={(e) => setForm({ ...form, account_no: e.target.value })}
              placeholder="1234567890"
            />
          </Field>
          <Field label="Atas nama">
            <Input
              value={form.account_name ?? ""}
              onChange={(e) => setForm({ ...form, account_name: e.target.value })}
              placeholder="PT Padel A"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Catatan">
              <Textarea
                value={form.note ?? ""}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="Transfer sesuai nominal, lalu unggah bukti."
              />
            </Field>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus instruksi?"
        description={
          pendingDelete ? `${pendingDelete.label} tidak lagi tampil ke tamu.` : undefined
        }
        confirmLabel="Hapus"
        destructive
        busy={remove.isPending}
        onConfirm={() => pendingDelete && remove.mutate(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
}

/* -------------------------------- Proofs --------------------------------- */

type ProofFilter = "pending" | "approved" | "rejected" | "semua";

function ProofsTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [filter, setFilter] = React.useState<ProofFilter>("pending");
  const query = useQuery({
    queryKey: ["payment-proofs", filter],
    queryFn: () => fetchProofs(filter),
  });
  const [reviewing, setReviewing] = React.useState<PaymentProof | null>(null);
  const [rejecting, setRejecting] = React.useState<PaymentProof | null>(null);
  const [rejectNote, setRejectNote] = React.useState("");

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["payment-proofs"] });
    void qc.invalidateQueries({ queryKey: ["bookings"] });
    void qc.invalidateQueries({ queryKey: ["console-bookings"] });
  };

  const approve = useMutation({
    mutationFn: (id: string) => approveProof(id),
    onSuccess: (data) => {
      toast({
        title: "Bukti disetujui",
        description: data.qr_token ? `QR: ${data.qr_token}` : "Booking ditandai lunas.",
      });
      setReviewing(null);
      invalidate();
    },
    onError: () => toast({ title: "Gagal menyetujui", tone: "danger" }),
  });

  const reject = useMutation({
    mutationFn: (id: string) => rejectProof(id, rejectNote.trim() || "Bukti tidak valid."),
    onSuccess: () => {
      toast({ title: "Bukti ditolak", description: "Booking tetap menunggu." });
      setRejecting(null);
      setRejectNote("");
      invalidate();
    },
    onError: () => toast({ title: "Gagal menolak", tone: "danger" }),
  });

  const items = query.data ?? [];

  return (
    <>
      <ListToolbar
        filters={
          <SegmentedControl
            ariaLabel="Filter status bukti"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "pending", label: "Menunggu" },
              { value: "approved", label: "Disetujui" },
              { value: "rejected", label: "Ditolak" },
              { value: "semua", label: "Semua" },
            ]}
          />
        }
      />
      <Card>
        <Card.Header title="Bukti bayar" meta={`${items.length} bukti`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={4} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconCard size={16} />}
              title="Tidak ada bukti"
              hint="Bukti transfer dari tamu mode manual akan muncul di sini."
            />
          ) : (
            <Table
              head={["Booking", "Nominal", "Status", "Catatan tamu", "Diunggah", "Aksi"]}
              align={["left", "left", "left", "left", "left", "right"]}
            >
              {items.map((p) => (
                <Tr key={p.id}>
                  <Td mono>{p.booking_id.slice(0, 8)}</Td>
                  <Td>{formatIDR(p.amount)}</Td>
                  <Td>
                    <Badge tone={PROOF_TONE[p.status]}>{PROOF_LABEL[p.status]}</Badge>
                  </Td>
                  <Td>{p.guest_note ?? "—"}</Td>
                  <Td>{formatDateTime(p.created_at)}</Td>
                  <Td align="right">
                    <HoverActions className="justify-end">
                      <ActionIconButton
                        label="Lihat bukti"
                        icon={<IconEye size={14} />}
                        onClick={() => setReviewing(p)}
                      />
                      {p.status === "pending" ? (
                        <>
                          <ActionIconButton
                            label="Setujui bukti"
                            icon={<IconCheck size={14} />}
                            onClick={() => approve.mutate(p.id)}
                            disabled={approve.isPending}
                          />
                          <ActionIconButton
                            label="Tolak bukti"
                            tone="danger"
                            icon={<IconClose size={14} />}
                            onClick={() => setRejecting(p)}
                            disabled={reject.isPending}
                          />
                        </>
                      ) : null}
                    </HoverActions>
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Tidak ada bukti.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>

      <Dialog
        open={reviewing !== null}
        onClose={() => setReviewing(null)}
        title="Bukti transfer"
        description={reviewing ? `Booking ${reviewing.booking_id.slice(0, 8)}` : undefined}
        size="md"
        footer={
          reviewing?.status === "pending" ? (
            <>
              <Button variant="ghost" onClick={() => setReviewing(null)}>
                Tutup
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  setRejecting(reviewing);
                  setReviewing(null);
                }}
              >
                Tolak
              </Button>
              <Button onClick={() => approve.mutate(reviewing.id)} disabled={approve.isPending}>
                {approve.isPending ? "Memproses…" : "Setujui & tandai lunas"}
              </Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => setReviewing(null)}>
              Tutup
            </Button>
          )
        }
      >
        {reviewing ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-muted">Nominal</span>
              <strong>{formatIDR(reviewing.amount)}</strong>
            </div>
            {reviewing.guest_note ? (
              <p className="rounded-[var(--control-radius)] border border-hairline bg-control p-3 text-xs text-muted">
                {reviewing.guest_note}
              </p>
            ) : null}
            <a
              href={reviewing.image_url}
              target="_blank"
              rel="noreferrer"
              className="group relative block overflow-hidden rounded-[var(--control-radius)] border border-hairline"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={reviewing.image_url}
                alt="Bukti transfer"
                className="max-h-[420px] w-full object-contain"
              />
              <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[12px] text-white">
                Buka <IconExternal size={11} />
              </span>
            </a>
            {reviewing.review_note ? (
              <p className="text-xs text-[var(--status-danger-fg)]">{reviewing.review_note}</p>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={rejecting !== null}
        onClose={() => setRejecting(null)}
        title="Tolak bukti"
        description="Booking tetap berstatus menunggu dan tamu bisa unggah ulang."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejecting(null)} disabled={reject.isPending}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() => rejecting && reject.mutate(rejecting.id)}
              disabled={reject.isPending}
            >
              {reject.isPending ? "Memproses…" : "Tolak"}
            </Button>
          </>
        }
      >
        <Field label="Alasan">
          <Textarea
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            placeholder="Nominal tidak sesuai."
            autoFocus
          />
        </Field>
      </Dialog>
    </>
  );
}

/* --------------------------------- Ledger -------------------------------- */

function LedgerTab() {
  const query = useQuery({ queryKey: ["payment-ledger"], queryFn: fetchLedger });
  const data = query.data;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <BalanceCard label="Bruto" value={data?.balance.gross ?? 0} />
        <BalanceCard label="Fee platform" value={data?.balance.fee ?? 0} />
        <BalanceCard label="Netto" value={data?.balance.net ?? 0} highlight />
      </div>

      <Card>
        <Card.Header title="Entri ledger" meta={`${data?.items.length ?? 0} entri`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={3} />
          ) : (data?.items.length ?? 0) === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconCard size={16} />}
              title="Belum ada entri"
              hint="Ledger terisi otomatis untuk booking mode managed yang lunas."
            />
          ) : (
            <Table head={["Tanggal", "Tipe", "Bruto", "Fee", "Netto", "Ref"]}>
              {data?.items.map((e) => (
                <Tr key={e.id}>
                  <Td>{formatDateTime(e.created_at)}</Td>
                  <Td>
                    <Badge tone={e.type === "payout" ? "info" : "neutral"}>{e.type}</Badge>
                  </Td>
                  <Td>{formatIDR(e.gross)}</Td>
                  <Td>{formatIDR(e.fee)}</Td>
                  <Td>{formatIDR(e.net)}</Td>
                  <Td mono>{e.ref?.slice(0, 8) ?? "—"}</Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}

function BalanceCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <Card>
      <div className="p-3.5">
        <span className="meta-label">{label}</span>
        <p className="mt-1.5 font-display text-xl font-semibold tracking-[-0.03em] font-tabular text-fg">
          {formatIDR(value)}
        </p>
        {highlight ? <span className="absolute inset-x-0 bottom-0 prism-band" /> : null}
      </div>
    </Card>
  );
}

/* -------------------------------- Payouts -------------------------------- */

const PAYOUT_TONE: Record<Payout["status"], BadgeTone> = {
  pending: "warn",
  paid: "ok",
};

const PAYOUT_LABEL: Record<Payout["status"], string> = {
  pending: "Menunggu",
  paid: "Cair",
};

function PayoutsTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const ledger = useQuery({ queryKey: ["payment-ledger"], queryFn: fetchLedger });
  const payouts = useQuery({ queryKey: ["tenant-payouts"], queryFn: fetchTenantPayouts });
  const [open, setOpen] = React.useState(false);
  const [note, setNote] = React.useState("");

  const net = ledger.data?.balance.net ?? 0;
  const canWithdraw = net >= 10000;

  const request = useMutation({
    mutationFn: () => requestPayout(note.trim() || undefined),
    onSuccess: () => {
      toast({
        title: "Penarikan diajukan",
        description: "Superadmin akan menandai cair setelah transfer.",
      });
      setOpen(false);
      setNote("");
      void qc.invalidateQueries({ queryKey: ["tenant-payouts"] });
      void qc.invalidateQueries({ queryKey: ["payment-ledger"] });
    },
    onError: () =>
      toast({
        title: "Gagal mengajukan penarikan",
        description: "Hanya mode managed dengan saldo ≥ Rp10.000 yang bisa ditarik.",
        tone: "danger",
      }),
  });

  const items = payouts.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <BalanceCard label="Saldo tersedia" value={net} highlight />
        <Card>
          <div className="flex h-full flex-col justify-between p-3.5">
            <span className="meta-label">Penarikan</span>
            <div className="mt-2">
              <Button
                size="sm"
                onClick={() => setOpen(true)}
                disabled={!canWithdraw}
                title={canWithdraw ? undefined : "Saldo minimal Rp10.000"}
              >
                Ajukan penarikan
              </Button>
            </div>
          </div>
        </Card>
        <Card>
          <div className="p-3.5">
            <span className="meta-label">Total payout</span>
            <p className="mt-1.5 font-display text-xl font-semibold tracking-[-0.03em] font-tabular text-fg">
              {items.length}
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <Card.Header title="Riwayat penarikan" meta={`${items.length} permintaan`} />
        <Card.Body className="p-0">
          {payouts.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void payouts.refetch()} />
          ) : payouts.isLoading ? (
            <LoadingState className="p-3.5" rows={3} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconCard size={16} />}
              title="Belum ada penarikan"
              hint="Mode managed: saldo terkumpul lalu ditarik berkala. Ajukan setelah ada saldo."
            />
          ) : (
            <Table head={["Tanggal", "Bruto", "Fee", "Netto", "Status", "Ref", "Catatan"]}>
              {items.map((p) => (
                <Tr key={p.id}>
                  <Td>{formatDateTime(p.requested_at ?? p.created_at)}</Td>
                  <Td>{formatIDR(p.gross)}</Td>
                  <Td>{formatIDR(p.fee)}</Td>
                  <Td>{formatIDR(p.net)}</Td>
                  <Td>
                    <Badge tone={PAYOUT_TONE[p.status]}>{PAYOUT_LABEL[p.status]}</Badge>
                  </Td>
                  <Td mono>{p.transfer_ref ?? "—"}</Td>
                  <Td>{p.note ?? "—"}</Td>
                </Tr>
              ))}
            </Table>
          )}
        </Card.Body>
      </Card>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Ajukan penarikan"
        description={`Seluruh saldo tersedia (${formatIDR(net)}) akan masuk antrean payout.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={request.isPending}>
              Batal
            </Button>
            <Button onClick={() => request.mutate()} disabled={request.isPending}>
              {request.isPending ? "Mengajukan…" : "Ajukan"}
            </Button>
          </>
        }
      >
        <Field label="Catatan" hint="Opsional, mis. nama rekening tujuan.">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Penarikan periode September."
          />
        </Field>
      </Dialog>
    </div>
  );
}
