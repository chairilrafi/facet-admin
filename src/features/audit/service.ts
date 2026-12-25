import { api } from "@/lib/api";

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  tenant_id: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  ip: string | null;
  created_at: string;
}

export interface AuditFilter {
  action?: string;
  tenant_id?: string;
  q?: string;
}

export async function fetchAuditLogs(filter: AuditFilter = {}): Promise<AuditLog[]> {
  const params: Record<string, string> = {};
  if (filter.action && filter.action !== "semua") params.action = filter.action;
  if (filter.tenant_id) params.tenant_id = filter.tenant_id;
  if (filter.q) params.q = filter.q;
  const res = await api.get("/api/console/v1/audit-logs", {
    params: Object.keys(params).length ? params : undefined,
  });
  const data = res.data as AuditLog[] | { items?: AuditLog[] };
  return Array.isArray(data) ? data : (data?.items ?? []);
}
