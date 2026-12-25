import { useQuery } from "@tanstack/react-query";
import * as React from "react";
import { api } from "@/lib/api";
import { Badge } from "@/shared/Badge";
import { Card } from "@/shared/Card";
import { Select } from "@/shared/Input";
import { IconUsers } from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { PageHeader } from "@/shared/PageHeader";
import { SearchInput } from "@/shared/SearchInput";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";

interface ConsoleUser {
  id: string;
  email: string;
  role: string;
  tenant_id: string | null;
  name: string | null;
  is_active?: boolean;
}

interface Tenant {
  id: string;
  name: string;
}

async function fetchConsoleUsers(params: {
  tenantId: string;
  role: string;
  q: string;
}): Promise<ConsoleUser[]> {
  const qs = new URLSearchParams();
  if (params.tenantId) qs.set("tenant_id", params.tenantId);
  if (params.role) qs.set("role", params.role);
  if (params.q.trim()) qs.set("q", params.q.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await api.get(`/api/console/v1/users${suffix}`);
  return (res.data?.items ?? res.data ?? []) as ConsoleUser[];
}

export default function ConsoleUsersPage() {
  const [tenantId, setTenantId] = React.useState("");
  const [role, setRole] = React.useState("");
  const [q, setQ] = React.useState("");

  const query = useQuery({
    queryKey: ["console-users", tenantId, role, q],
    queryFn: () => fetchConsoleUsers({ tenantId, role, q }),
  });
  const tenantsQ = useQuery({
    queryKey: ["console-user-tenants"],
    queryFn: async () => {
      const res = await api.get("/api/console/v1/tenants");
      return (res.data?.items ?? res.data ?? []) as Tenant[];
    },
  });

  const items = query.data ?? [];
  const tenantName = React.useMemo(
    () => new Map((tenantsQ.data ?? []).map((t) => [t.id, t.name])),
    [tenantsQ.data],
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Semua user"
        description="Lintas tenant. Filter berdasarkan tenant, role, atau email."
      />

      <ListToolbar
        search={
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="Cari email…"
            ariaLabel="Cari user berdasarkan email"
            className="w-full"
          />
        }
        filters={
          <>
            <Select
              className="h-8 text-xs"
              value={role}
              onChange={setRole}
              placeholder="Semua role"
              ariaLabel="Filter role"
              options={[
                { value: "superadmin", label: "Superadmin" },
                { value: "owner", label: "Owner" },
                { value: "staff", label: "Staff" },
                { value: "customer", label: "Customer" },
              ]}
            />
            <Select
              className="h-8 w-44 text-xs"
              value={tenantId}
              onChange={setTenantId}
              placeholder="Semua tenant"
              ariaLabel="Filter tenant"
              options={[
                { value: "", label: "Semua tenant" },
                ...(tenantsQ.data ?? []).map((t) => ({ value: t.id, label: t.name })),
              ]}
            />
          </>
        }
      />

      <Card>
        <Card.Header title="Daftar user" meta={`${items.length} user`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={5} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconUsers size={16} />}
              title="Belum ada user"
              hint="User dari semua tenant akan tampil di sini."
            />
          ) : (
            <Table head={["Email", "Nama", "Role", "Tenant", "Status"]}>
              {items.map((u) => (
                <Tr key={u.id}>
                  <Td>{u.email}</Td>
                  <Td>{u.name ?? "-"}</Td>
                  <Td>
                    {u.role === "staff" ? (
                      <Badge>staff</Badge>
                    ) : (
                      <Badge tone="info">{u.role}</Badge>
                    )}
                  </Td>
                  <Td mono>
                    {u.tenant_id ? (tenantName.get(u.tenant_id) ?? u.tenant_id.slice(0, 8)) : "-"}
                  </Td>
                  <Td>
                    {u.is_active === false ? (
                      <Badge>Nonaktif</Badge>
                    ) : (
                      <Badge tone="ok">Aktif</Badge>
                    )}
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Tidak ada user.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
