import { api } from "@/lib/api";

export type PaymentMode = "direct" | "managed" | "manual";

export interface TenantPaymentConfig {
  tenant_id: string;
  payment_mode: PaymentMode;
  merchant_ref: string | null;
  platform_fee_percent: number;
}

export interface TenantPaymentInput {
  payment_mode?: PaymentMode;
  merchant_ref?: string | null;
  platform_fee_percent?: number;
}

export async function fetchTenantPayment(tenantId: string): Promise<TenantPaymentConfig> {
  const res = await api.get(`/api/console/v1/tenants/${encodeURIComponent(tenantId)}/payment`);
  return res.data as TenantPaymentConfig;
}

export async function updateTenantPayment(
  tenantId: string,
  input: TenantPaymentInput,
): Promise<TenantPaymentConfig> {
  const res = await api.put(
    `/api/console/v1/tenants/${encodeURIComponent(tenantId)}/payment`,
    input,
  );
  return res.data as TenantPaymentConfig;
}
