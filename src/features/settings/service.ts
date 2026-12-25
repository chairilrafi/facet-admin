import { api } from "@/lib/api";

export interface TenantSettings {
  tenant_id: string;
  slug: string;
  name: string;
  vertical: string;
  status: string;
  phone: string | null;
  address: string | null;
  description: string | null;
  logo_url: string | null;
  timezone: string;
  opening_hours: Record<string, unknown>;
}

export interface TenantSettingsInput {
  name?: string;
  phone?: string | null;
  address?: string | null;
  description?: string | null;
  logo_url?: string | null;
  timezone?: string;
  opening_hours?: Record<string, unknown>;
}

export async function fetchTenantSettings(): Promise<TenantSettings> {
  const res = await api.get("/api/tenant/v1/settings");
  return res.data as TenantSettings;
}

export async function updateTenantSettings(input: TenantSettingsInput): Promise<TenantSettings> {
  const res = await api.put("/api/tenant/v1/settings", input);
  return res.data as TenantSettings;
}
