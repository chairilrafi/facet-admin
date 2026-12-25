import { api } from "@/lib/api";

export type PromoKind = "voucher" | "promo";
export type DiscountType = "percent" | "amount";
export type AppliesTo = "all" | "resource" | "site" | "type";
export type PromoStatus = "active" | "paused" | "expired";

export interface Promo {
  id: string;
  tenant_id: string;
  kind: PromoKind;
  code: string | null;
  name: string;
  discount_type: DiscountType;
  discount_value: number;
  max_discount: number;
  min_spend: number;
  applies_to: AppliesTo;
  applies_ref: string | null;
  max_uses: number;
  max_uses_per_customer: number;
  valid_from: string | null;
  valid_until: string | null;
  status: PromoStatus;
}

export interface PromoInput {
  kind: PromoKind;
  code?: string | null;
  name: string;
  discount_type: DiscountType;
  discount_value: number;
  max_discount?: number;
  min_spend?: number;
  applies_to?: AppliesTo;
  applies_ref?: string | null;
  max_uses?: number;
  max_uses_per_customer?: number;
  valid_from?: string | null;
  valid_until?: string | null;
  status?: PromoStatus;
}

export interface PromoRedemption {
  id: string;
  promo_id: string;
  booking_id: string;
  code: string | null;
  discount: number;
  customer_wa: string | null;
  status: string;
  created_at: string;
}

function asItems<T>(data: T[] | { items?: T[] } | null | undefined): T[] {
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchPromos(): Promise<Promo[]> {
  const res = await api.get("/api/tenant/v1/promos");
  return asItems(res.data as Promo[] | { items?: Promo[] });
}

export async function createPromo(input: PromoInput): Promise<Promo> {
  const res = await api.post("/api/tenant/v1/promos", input);
  return res.data as Promo;
}

export async function updatePromo(id: string, input: Partial<PromoInput>): Promise<Promo> {
  const res = await api.put(`/api/tenant/v1/promos/${encodeURIComponent(id)}`, input);
  return res.data as Promo;
}

export async function deletePromo(id: string): Promise<void> {
  await api.delete(`/api/tenant/v1/promos/${encodeURIComponent(id)}`);
}

export async function fetchRedemptions(): Promise<PromoRedemption[]> {
  const res = await api.get("/api/tenant/v1/promos/redemptions");
  return asItems(res.data as PromoRedemption[] | { items?: PromoRedemption[] });
}
