import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { Badge } from "@/shared/Badge";
import { Card } from "@/shared/Card";
import { ActionIconButton, HoverActions } from "@/shared/HoverActions";
import { IconCheck, IconGlobe } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { Table, TableEmpty, Td, Tr } from "@/shared/Table";
import { useToast } from "@/shared/Toast";

interface Domain {
  domain: string;
  tenant_id: string;
  status: "pending" | "active";
  verified_at: string | null;
  created_at: string | null;
  cname_target: string;
}

interface Tenant {
  id: string;
  name: string;
}

async function fetchDomains(): Promise<Domain[]> {
  const res = await api.get("/api/console/v1/domains");
  return (res.data?.items ?? res.data ?? []) as Domain[];
}

export default function ConsoleDomainsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["console-domains"], queryFn: fetchDomains });
  const tenantsQ = useQuery({
    queryKey: ["console-domain-tenants"],
    queryFn: async () => {
      const res = await api.get("/api/console/v1/tenants");
      return (res.data?.items ?? res.data ?? []) as Tenant[];
    },
  });

  const verify = useMutation({
    mutationFn: async (domain: string) => {
      await api.post(`/api/console/v1/domains/${encodeURIComponent(domain)}/verify`);
    },
    onSuccess: () => {
      toast({ title: "Domain terverifikasi" });
      void qc.invalidateQueries({ queryKey: ["console-domains"] });
    },
    onError: () =>
      toast({
        title: "Verifikasi gagal",
        description: "Pastikan DNS mengarah ke cname.chairil.net.",
        tone: "danger",
      }),
  });

  const nameOf = new Map((tenantsQ.data ?? []).map((t) => [t.id, t.name]));
  const items = query.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Domain"
        description="Custom domain lintas tenant. Verifikasi setelah DNS mengarah ke cname.chairil.net."
      />

      <Card>
        <Card.Header title="Domain terdaftar" meta={`${items.length} domain`} />
        <Card.Body className="p-0">
          {query.isError ? (
            <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
          ) : query.isLoading ? (
            <LoadingState className="p-3.5" rows={4} />
          ) : items.length === 0 ? (
            <EmptyState
              className="m-3.5"
              icon={<IconGlobe size={16} />}
              title="Belum ada domain"
              hint="Domain yang didaftarkan tenant akan muncul di sini."
            />
          ) : (
            <Table
              head={["Domain", "Tenant", "Status", "Terverifikasi", "Aksi"]}
              align={["left", "left", "left", "left", "right"]}
            >
              {items.map((d) => (
                <Tr key={d.domain}>
                  <Td mono>{d.domain}</Td>
                  <Td>{nameOf.get(d.tenant_id) ?? d.tenant_id.slice(0, 8)}</Td>
                  <Td>
                    {d.status === "active" ? (
                      <Badge tone="ok">Aktif</Badge>
                    ) : (
                      <Badge tone="warn">Pending</Badge>
                    )}
                  </Td>
                  <Td>{d.verified_at ? formatDateTime(d.verified_at) : "—"}</Td>
                  <Td align="right">
                    {d.status !== "active" ? (
                      <HoverActions className="justify-end">
                        <ActionIconButton
                          label="Verifikasi domain"
                          icon={<IconCheck size={14} />}
                          onClick={() => verify.mutate(d.domain)}
                          disabled={verify.isPending}
                        />
                      </HoverActions>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </Td>
                </Tr>
              ))}
              {items.length === 0 ? <TableEmpty>Belum ada domain.</TableEmpty> : null}
            </Table>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
