import { api } from "@/lib/api";

export interface Package {
  id: string;
  tenant_id: string;
  name: string;
  type: string;
  description: string | null;
  credit_total: number;
  price: number;
  valid_days: number;
  is_active: boolean;
  created_at: string | null;
}

export interface PackageInput {
  name: string;
  type?: string;
  description?: string | null;
  credit_total: number;
  price: number;
  valid_days: number;
  is_active?: boolean;
}

export interface CustomerPackage {
  id: string;
  tenant_id: string;
  package_id: string | null;
  package_name: string | null;
  credit_sisa: number;
  credit_total: number | null;
  expired_at: string | null;
  status: "active" | "used" | "expired";
  buyer_name: string | null;
  note: string | null;
  created_at: string;
}

export interface SellInput {
  package_id: string;
  name?: string;
  wa: string;
  note?: string | null;
}

function asItems<T>(data: T[] | { items?: T[] } | null | undefined): T[] {
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchPackages(): Promise<Package[]> {
  const res = await api.get("/api/tenant/v1/packages");
  return asItems(res.data as Package[] | { items?: Package[] });
}

export async function createPackage(input: PackageInput): Promise<Package> {
  const res = await api.post("/api/tenant/v1/packages", input);
  return res.data as Package;
}

export async function updatePackage(id: string, input: Partial<PackageInput>): Promise<Package> {
  const res = await api.put(`/api/tenant/v1/packages/${encodeURIComponent(id)}`, input);
  return res.data as Package;
}

export async function deletePackage(id: string): Promise<void> {
  await api.delete(`/api/tenant/v1/packages/${encodeURIComponent(id)}`);
}

export async function fetchCustomerPackages(status?: string): Promise<CustomerPackage[]> {
  const res = await api.get("/api/tenant/v1/customer-packages", {
    params: status && status !== "semua" ? { status } : undefined,
  });
  return asItems(res.data as CustomerPackage[] | { items?: CustomerPackage[] });
}

export async function sellPackage(input: SellInput): Promise<CustomerPackage> {
  const res = await api.post("/api/tenant/v1/customer-packages", input);
  return res.data as CustomerPackage;
}

export async function adjustCustomerPackage(id: string, delta: number, note?: string) {
  const res = await api.post(`/api/tenant/v1/customer-packages/${encodeURIComponent(id)}/adjust`, {
    delta,
    note,
  });
  return res.data as CustomerPackage;
}
