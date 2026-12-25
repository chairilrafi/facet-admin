import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { api } from "@/lib/api";
import { Badge, type BadgeTone } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ConfirmDialog, Dialog } from "@/shared/Dialog";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { Field, Input, Select } from "@/shared/Input";
import { IconCheck, IconClose, IconEdit, IconTenants, IconTrash } from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { PageHeader } from "@/shared/PageHeader";
import { SegmentedControl } from "@/shared/SegmentedControl";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";
import { useToast } from "@/shared/Toast";

interface Tenant {
  id: string;
  slug: string;
  name: string;
  vertical: string;
  status: "trial" | "active" | "suspended";
  template_id?: string;
  site_count?: number;
  resource_count?: number;
}

const STATUS_TONE: Record<Tenant["status"], BadgeTone> = {
  active: "ok",
  trial: "warn",
  suspended: "danger",
};

const STATUS_LABEL: Record<Tenant["status"], string> = {
  active: "Aktif",
  trial: "Trial",
  suspended: "Suspended",
};

const VERTICAL_LABEL: Record<string, string> = {
  padel: "Padel",
  clinic: "Klinik",
  pilates: "Pilates",
  other: "Lainnya",
};

type Filter = "semua" | Tenant["status"];

async function fetchTenants(): Promise<Tenant[]> {
  const res = await api.get("/api/console/v1/tenants");
  return (res.data?.items ?? res.data ?? []) as Tenant[];
}

export default function ConsoleTenantsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["console-tenants"], queryFn: fetchTenants });
  const [filter, setFilter] = React.useState<Filter>("semua");
  const [pendingDelete, setPendingDelete] = React.useState<Tenant | null>(null);

  const approve = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/api/console/v1/tenants/${id}/approve`);
    },
    onSuccess: () => {
      toast({ title: "Tenant disetujui" });
      void qc.invalidateQueries({ queryKey: ["console-tenants"] });
    },
    onError: () => toast({ title: "Gagal menyetujui tenant", tone: "danger" }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/console/v1/tenants/${id}`);
    },
    onSuccess: () => {
      toast({ title: "Tenant dihapus" });
      setPendingDelete(null);
      void qc.invalidateQueries({ queryKey: ["console-tenants"] });
    },
  });

  const suspend = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/api/console/v1/tenants/${id}/suspend`);
    },
    onSuccess: () => {
      toast({ title: "Tenant disuspend" });
      void qc.invalidateQueries({ queryKey: ["console-tenants"] });
    },
    onError: () => toast({ title: "Gagal suspend tenant", tone: "danger" }),
  });

  const [editing, setEditing] = React.useState<Tenant | null>(null);
  const [editForm, setEditForm] = React.useState({ name: "", vertical: "padel", status: "trial" });

  const saveEdit = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      await api.put(`/api/console/v1/tenants/${editing.id}`, {
        name: editForm.name.trim(),
        vertical: editForm.vertical,
        status: editForm.status,
      });
    },
    onSuccess: () => {
      toast({ title: "Tenant diperbarui" });
      setEditing(null);
      void qc.invalidateQueries({ queryKey: ["console-tenants"] });
    },
    onError: () => toast({ title: "Gagal memperbarui tenant", tone: "danger" }),
  });

  const all = query.data ?? [];
  const items = filter === "semua" ? all : all.filter((t) => t.status === filter);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Tenants"
        description="Setujui trial dari main-site, pantau status, dan kelola pelanggan platform."
      />

      <ListToolbar
        filters={
          <SegmentedControl<Filter>
            ariaLabel="Filter status tenant"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "semua", label: `Semua ${all.length}` },
              { value: "trial", label: `Trial ${all.filter((t) => t.status === "trial").length}` },
              {
                value: "active",
                label: `Aktif ${all.filter((t) => t.status === "active").length}`,
              },
              { value: "suspended", label: "Suspended" },
            ]}
          />
        }
      />

      <Card>
        <Card.Header title="Daftar tenant" meta={`${items.length} tenant`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={5} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconTenants size={16} />}
              title="Belum ada tenant"
              hint="Tenant trial dari main-site akan muncul di sini."
            />
          ) : (
            <Table
              head={["Nama", "Slug", "Vertikal", "Cabang", "Resources", "Status", "Aksi"]}
              align={["left", "left", "left", "right", "right", "left", "right"]}
            >
              {items.map((t) => (
                <Tr key={t.id}>
                  <Td>{t.name}</Td>
                  <Td mono>{t.slug}</Td>
                  <Td>{VERTICAL_LABEL[t.vertical] ?? t.vertical}</Td>
                  <Td align="right">{t.site_count ?? "—"}</Td>
                  <Td align="right">{t.resource_count ?? "—"}</Td>
                  <Td>
                    <Badge tone={STATUS_TONE[t.status]}>{STATUS_LABEL[t.status]}</Badge>
                  </Td>
                  <Td align="right">
                    <HoverActions className="justify-end">
                      {t.status !== "active" ? (
                        <ActionIconButton
                          label="Setujui tenant"
                          icon={<IconCheck size={14} />}
                          onClick={() => approve.mutate(t.id)}
                          disabled={approve.isPending}
                        />
                      ) : (
                        <ActionIconButton
                          label="Suspend tenant"
                          icon={<IconClose size={14} />}
                          onClick={() => suspend.mutate(t.id)}
                          disabled={suspend.isPending}
                        />
                      )}
                      <ActionIconButton
                        label="Ubah"
                        icon={<IconEdit size={14} />}
                        onClick={() => {
                          setEditing(t);
                          setEditForm({
                            name: t.name,
                            vertical: t.vertical,
                            status: t.status,
                          });
                        }}
                      />
                      <ActionIconButton
                        label="Hapus"
                        tone="danger"
                        icon={<IconTrash size={14} />}
                        onClick={() => setPendingDelete(t)}
                      />
                    </HoverActions>
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? (
                <TableEmpty>Tidak ada tenant pada filter ini.</TableEmpty>
              ) : null}
            </Table>
          )}
        </Card.Body>
      </Card>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus tenant?"
        description={
          pendingDelete
            ? `${pendingDelete.name} beserta cabang dan datanya akan dihapus lunak.`
            : undefined
        }
        confirmLabel="Hapus"
        destructive
        busy={remove.isPending}
        onConfirm={() => pendingDelete && remove.mutate(pendingDelete.id)}
        onClose={() => setPendingDelete(null)}
      />

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Ubah tenant"
        description={editing?.slug}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saveEdit.isPending}>
              Batal
            </Button>
            <Button
              onClick={() => saveEdit.mutate()}
              disabled={saveEdit.isPending || !editForm.name.trim()}
            >
              {saveEdit.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Field label="Nama" required>
            <Input
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            />
          </Field>
          <Field label="Vertikal">
            <Select
              className="w-full"
              value={editForm.vertical}
              onChange={(v) => setEditForm({ ...editForm, vertical: v })}
              options={[
                { value: "padel", label: "Padel" },
                { value: "clinic", label: "Klinik" },
                { value: "pilates", label: "Pilates" },
                { value: "other", label: "Lainnya" },
              ]}
            />
          </Field>
          <Field label="Status">
            <Select
              className="w-full"
              value={editForm.status}
              onChange={(v) => setEditForm({ ...editForm, status: v })}
              options={[
                { value: "trial", label: "Trial" },
                { value: "active", label: "Aktif" },
                { value: "suspended", label: "Suspended" },
              ]}
            />
          </Field>
        </div>
      </Dialog>
    </div>
  );
}
