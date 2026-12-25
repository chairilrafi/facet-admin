import { useQuery } from "@tanstack/react-query";
import * as React from "react";
import { fetchAuditLogs } from "@/features/audit/service";
import { formatDateTime } from "@/lib/format";
import { Badge, type BadgeTone } from "@/shared/Badge";
import { Card } from "@/shared/Card";
import { Select } from "@/shared/Input";
import { IconHistory } from "@/shared/icons";
import { ListToolbar } from "@/shared/ListToolbar";
import { PageHeader } from "@/shared/PageHeader";
import { SearchInput } from "@/shared/SearchInput";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";

const ACTION_LABEL: Record<string, string> = {
  "tenant.create": "Tenant dibuat",
  "tenant.update": "Tenant diubah",
  "tenant.approve": "Tenant disetujui",
  "tenant.suspend": "Tenant di-suspend",
  "tenant.delete": "Tenant dihapus",
  "tenant.payment.update": "Pembayaran tenant diubah",
  "payout.create": "Payout dibuat",
  "payout.paid": "Payout cair",
  "payout.request": "Penarikan diminta",
  "payment.settings.update": "Mode pembayaran diubah",
  "domain.verify": "Domain diverifikasi",
  "user.create": "User dibuat",
  "user.delete": "User dihapus",
  "user.reset_password": "Password direset",
};

function toneFor(action: string): BadgeTone {
  if (action.includes("suspend") || action.includes("delete")) return "danger";
  if (action.includes("paid") || action.includes("approve") || action.includes("verify"))
    return "ok";
  if (action.includes("create")) return "info";
  return "neutral";
}

export default function ConsoleAuditPage() {
  const [action, setAction] = React.useState("semua");
  const [q, setQ] = React.useState("");

  const query = useQuery({
    queryKey: ["console-audit", action, q],
    queryFn: () => fetchAuditLogs({ action, q }),
  });

  const items = query.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Audit log"
        description="Jejak mutasi sensitif lintas tenant: siapa, kapan, dan apa yang berubah."
      />

      <ListToolbar
        search={
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="Cari aktor / entity…"
            ariaLabel="Cari audit log berdasarkan aktor atau entity"
            className="w-full"
          />
        }
        filters={
          <Select
            className="h-8 text-xs"
            value={action}
            onChange={setAction}
            placeholder="Semua aksi"
            ariaLabel="Filter aksi audit"
            options={Object.entries(ACTION_LABEL).map(([value, label]) => ({ value, label }))}
          />
        }
      />

      <Card>
        <Card.Header title="Riwayat" meta={`${items.length} entri`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={4} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconHistory size={16} />}
              title="Belum ada aktivitas"
              hint="Mutasi tenant, payout, domain, dan user akan tercatat di sini."
            />
          ) : (
            <Table head={["Waktu", "Aksi", "Aktor", "Tenant", "Entity", "Meta"]}>
              {items.map((log) => (
                <Tr key={log.id}>
                  <Td>{formatDateTime(log.created_at)}</Td>
                  <Td>
                    <Badge tone={toneFor(log.action)}>
                      {ACTION_LABEL[log.action] ?? log.action}
                    </Badge>
                  </Td>
                  <Td>
                    <div className="flex flex-col">
                      <span>{log.actor_email ?? "—"}</span>
                      <span className="text-[12px] text-muted">{log.actor_role ?? ""}</span>
                    </div>
                  </Td>
                  <Td mono>{log.tenant_id ? log.tenant_id.slice(0, 8) : "—"}</Td>
                  <Td mono>
                    {log.entity ? `${log.entity}:${log.entity_id?.slice(0, 8) ?? ""}` : "—"}
                  </Td>
                  <Td>
                    <span
                      className="text-[12px] text-muted"
                      title={JSON.stringify(log.metadata, null, 2)}
                    >
                      {Object.entries(log.metadata)
                        .slice(0, 2)
                        .map(([k, v]) => `${k}=${String(v)}`)
                        .join(" · ") || "—"}
                    </span>
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Belum ada entri.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
