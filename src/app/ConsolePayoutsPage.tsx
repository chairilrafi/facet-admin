import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import {
  createPayout,
  fetchConsolePayouts,
  markPayoutPaid,
  type Payout,
} from "@/features/payment/service";
import { api } from "@/lib/api";
import { formatDate, formatIDR } from "@/lib/format";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { Dialog } from "@/shared/Dialog";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { Field, Input, Select, Textarea } from "@/shared/Input";
import { IconCheck, IconPlus, IconWallet } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";
import { useToast } from "@/shared/Toast";

const STATUS_LABEL: Record<Payout["status"], string> = {
  pending: "Menunggu",
  paid: "Cair",
};

interface Tenant {
  id: string;
  name: string;
}

export default function ConsolePayoutsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["console-payouts"], queryFn: () => fetchConsolePayouts() });
  const tenantsQ = useQuery({
    queryKey: ["console-payout-tenants"],
    queryFn: async () => {
      const res = await api.get("/api/console/v1/tenants");
      return (res.data?.items ?? res.data ?? []) as Tenant[];
    },
  });

  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ tenant_id: "", note: "" });
  const [paying, setPaying] = React.useState<Payout | null>(null);
  const [transferRef, setTransferRef] = React.useState("");

  const create = useMutation({
    mutationFn: () => createPayout({ tenant_id: form.tenant_id, note: form.note || undefined }),
    onSuccess: () => {
      toast({ title: "Payout dibuat", description: "Saldo ledger tenant di-snapshot." });
      setOpen(false);
      setForm({ tenant_id: "", note: "" });
      void qc.invalidateQueries({ queryKey: ["console-payouts"] });
    },
    onError: () => toast({ title: "Gagal membuat payout", tone: "danger" }),
  });

  const pay = useMutation({
    mutationFn: () => markPayoutPaid(paying?.id ?? "", transferRef.trim() || "TRF-MANUAL"),
    onSuccess: () => {
      toast({ title: "Payout ditandai cair" });
      setPaying(null);
      setTransferRef("");
      void qc.invalidateQueries({ queryKey: ["console-payouts"] });
    },
    onError: () => toast({ title: "Gagal menandai payout", tone: "danger" }),
  });

  const nameOf = new Map((tenantsQ.data ?? []).map((t) => [t.id, t.name]));
  const items = query.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Payout"
        description="Pencairan dana tenant (mode managed). Payout menyimpan snapshot saldo ledger."
        actions={
          <Button size="sm" leadingIcon={<IconPlus size={14} />} onClick={() => setOpen(true)}>
            Buat payout
          </Button>
        }
      />

      <Card>
        <Card.Header title="Riwayat payout" meta={`${items.length} payout`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={4} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconWallet size={16} />}
              title="Belum ada payout"
              hint="Buat payout setelah ledger tenant terisi dari booking managed."
            />
          ) : (
            <Table
              head={["Tenant", "Periode", "Bruto", "Fee", "Netto", "Status", "Ref", "Aksi"]}
              align={["left", "left", "left", "left", "left", "left", "left", "right"]}
            >
              {items.map((p) => (
                <Tr key={p.id}>
                  <Td>{nameOf.get(p.tenant_id) ?? p.tenant_id.slice(0, 8)}</Td>
                  <Td>
                    {p.period_start && p.period_end
                      ? `${formatDate(p.period_start)} – ${formatDate(p.period_end)}`
                      : "—"}
                  </Td>
                  <Td>{formatIDR(p.gross)}</Td>
                  <Td>{formatIDR(p.fee)}</Td>
                  <Td>{formatIDR(p.net)}</Td>
                  <Td>
                    <Badge tone={p.status === "paid" ? "ok" : "warn"}>
                      {STATUS_LABEL[p.status]}
                    </Badge>
                  </Td>
                  <Td mono>{p.transfer_ref ?? "—"}</Td>
                  <Td align="right">
                    {p.status === "pending" ? (
                      <HoverActions className="justify-end">
                        <ActionIconButton
                          label="Tandai payout cair"
                          icon={<IconCheck size={14} />}
                          onClick={() => {
                            setPaying(p);
                            setTransferRef("");
                          }}
                        />
                      </HoverActions>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Belum ada payout.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Buat payout"
        description="Snapshot saldo ledger tenant yang belum tercakup payout."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={create.isPending}>
              Batal
            </Button>
            <Button onClick={() => create.mutate()} disabled={create.isPending || !form.tenant_id}>
              {create.isPending ? "Memproses…" : "Buat"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Field label="Tenant" required>
            <Select
              className="w-full"
              value={form.tenant_id}
              onChange={(v) => setForm({ ...form, tenant_id: v })}
              placeholder="Pilih tenant…"
              options={(tenantsQ.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
            />
          </Field>
          <Field label="Catatan">
            <Textarea
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Payout periode September."
            />
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={paying !== null}
        onClose={() => setPaying(null)}
        title="Tandai payout cair"
        description={paying ? formatIDR(paying.net) : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPaying(null)} disabled={pay.isPending}>
              Batal
            </Button>
            <Button onClick={() => pay.mutate()} disabled={pay.isPending}>
              {pay.isPending ? "Memproses…" : "Tandai cair"}
            </Button>
          </>
        }
      >
        <Field label="Referensi transfer" hint="Nomor transfer / bukti bank.">
          <Input
            value={transferRef}
            onChange={(e) => setTransferRef(e.target.value)}
            placeholder="TRF-20260901-001"
            autoFocus
          />
        </Field>
      </Dialog>
    </div>
  );
}
