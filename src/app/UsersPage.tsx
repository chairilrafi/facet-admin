import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { api } from "@/lib/api";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ConfirmDialog, Dialog } from "@/shared/Dialog";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { Field, Input, Select } from "@/shared/Input";
import { IconEdit, IconPlus, IconSettings, IconTrash, IconUsers } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";
import { useToast } from "@/shared/Toast";

interface StaffUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  site_id: string | null;
  is_active?: boolean;
}

interface Site {
  id: string;
  name: string;
}

async function fetchUsers(): Promise<StaffUser[]> {
  const res = await api.get("/api/tenant/v1/users");
  return (res.data?.items ?? res.data ?? []) as StaffUser[];
}

const empty = { id: "", email: "", password: "", name: "", role: "staff", site_id: "" };

export default function UsersPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["users"], queryFn: fetchUsers });
  const sitesQ = useQuery({
    queryKey: ["user-sites"],
    queryFn: async () => {
      const res = await api.get("/api/tenant/v1/sites");
      return (res.data?.items ?? res.data ?? []) as Site[];
    },
  });

  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState(empty);
  const [resetTarget, setResetTarget] = React.useState<StaffUser | null>(null);
  const [newPassword, setNewPassword] = React.useState("");
  const [pendingDelete, setPendingDelete] = React.useState<StaffUser | null>(null);

  const items = query.data ?? [];
  const sites = sitesQ.data ?? [];
  const siteName = React.useMemo(() => new Map(sites.map((s) => [s.id, s.name])), [sites]);
  const isEdit = form.id !== "";

  const save = useMutation({
    mutationFn: async () => {
      if (isEdit) {
        await api.put(`/api/tenant/v1/users/${form.id}`, {
          name: form.name,
          role: form.role,
          site_id: form.site_id || null,
        });
        return;
      }
      await api.post("/api/tenant/v1/users", {
        email: form.email,
        password: form.password,
        name: form.name,
        role: form.role,
        site_id: form.site_id || undefined,
      });
    },
    onSuccess: () => {
      toast({ title: isEdit ? "User diperbarui" : "User dibuat" });
      setOpen(false);
      setForm(empty);
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: () =>
      toast({
        title: "Gagal menyimpan user",
        description: "Email mungkin sudah dipakai atau password < 8 karakter.",
        tone: "danger",
      }),
  });

  const reset = useMutation({
    mutationFn: async () => {
      await api.post(`/api/tenant/v1/users/${resetTarget?.id}/reset-password`, {
        new_password: newPassword,
      });
    },
    onSuccess: () => {
      toast({ title: "Password direset" });
      setResetTarget(null);
      setNewPassword("");
    },
    onError: () =>
      toast({ title: "Reset gagal", description: "Password minimal 8 karakter.", tone: "danger" }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/tenant/v1/users/${id}`);
    },
    onSuccess: () => {
      toast({ title: "User dihapus" });
      setPendingDelete(null);
      void qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: () => toast({ title: "Gagal menghapus user", tone: "danger" }),
  });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Tim & akses"
        description="Kelola owner dan staff tenant. Hanya owner yang bisa mengubah."
        actions={
          <Button
            size="sm"
            leadingIcon={<IconPlus size={14} />}
            onClick={() => {
              setForm(empty);
              setOpen(true);
            }}
          >
            Tambah user
          </Button>
        }
      />

      <Card>
        <Card.Header title="Daftar user" meta={`${items.length} user`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={4} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconUsers size={16} />}
              title="Belum ada user"
              hint="Owner dan staff tenant akan tampil di sini."
            />
          ) : (
            <Table
              head={["Email", "Nama", "Role", "Cabang", "Status", "Aksi"]}
              align={["left", "left", "left", "left", "left", "right"]}
            >
              {items.map((u) => (
                <Tr key={u.id}>
                  <Td>{u.email}</Td>
                  <Td>{u.name ?? "—"}</Td>
                  <Td>
                    {u.role === "owner" ? <Badge tone="info">owner</Badge> : <Badge>staff</Badge>}
                  </Td>
                  <Td>{u.site_id ? (siteName.get(u.site_id) ?? "—") : "Semua cabang"}</Td>
                  <Td>
                    {u.is_active === false ? (
                      <Badge>Nonaktif</Badge>
                    ) : (
                      <Badge tone="ok">Aktif</Badge>
                    )}
                  </Td>
                  <Td align="right">
                    <HoverActions className="justify-end">
                      <ActionIconButton
                        label="Ubah"
                        icon={<IconEdit size={14} />}
                        onClick={() => {
                          setForm({
                            id: u.id,
                            email: u.email,
                            password: "",
                            name: u.name ?? "",
                            role: u.role,
                            site_id: u.site_id ?? "",
                          });
                          setOpen(true);
                        }}
                      />
                      <ActionIconButton
                        label="Reset password"
                        icon={<IconSettings size={14} />}
                        onClick={() => {
                          setResetTarget(u);
                          setNewPassword("");
                        }}
                      />
                      <ActionIconButton
                        label="Hapus"
                        tone="danger"
                        icon={<IconTrash size={14} />}
                        onClick={() => setPendingDelete(u)}
                      />
                    </HoverActions>
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Belum ada user.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={isEdit ? "Ubah user" : "User baru"}
        description={isEdit ? "Email tidak bisa diubah." : "Password minimal 8 karakter."}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={save.isPending}>
              Batal
            </Button>
            <Button
              onClick={() => save.mutate()}
              disabled={
                save.isPending ||
                !form.name ||
                (!isEdit && (!form.email || form.password.length < 8))
              }
            >
              {save.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Email" required={!isEdit}>
            <Input
              type="email"
              value={form.email}
              disabled={isEdit}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="staf@padel.id"
            />
          </Field>
          {!isEdit ? (
            <Field label="Password" hint="Minimal 8 karakter" required>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </Field>
          ) : null}
          <Field label="Nama" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Role">
            <Select
              className="w-full"
              value={form.role}
              onChange={(v) => setForm({ ...form, role: v })}
              options={[
                { value: "staff", label: "staff" },
                { value: "owner", label: "owner" },
              ]}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Cabang" hint="Kosongkan bila user boleh melihat semua cabang.">
              <Select
                className="w-full"
                value={form.site_id}
                onChange={(v) => setForm({ ...form, site_id: v })}
                placeholder="Semua cabang"
                options={sites.map((s) => ({ value: s.id, label: s.name }))}
              />
            </Field>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={resetTarget !== null}
        onClose={() => setResetTarget(null)}
        title="Reset password"
        description={resetTarget?.email}
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetTarget(null)} disabled={reset.isPending}>
              Batal
            </Button>
            <Button
              onClick={() => reset.mutate()}
              disabled={reset.isPending || newPassword.length < 8}
            >
              {reset.isPending ? "Menyimpan…" : "Reset"}
            </Button>
          </>
        }
      >
        <Field label="Password baru" hint="Minimal 8 karakter">
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoFocus
          />
        </Field>
      </Dialog>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus user?"
        description={
          pendingDelete ? `${pendingDelete.email} tidak akan bisa login lagi.` : undefined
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
