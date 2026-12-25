import { api } from "@/lib/api";

export type PaymentMode = "direct" | "managed" | "manual";

export interface PaymentSettings {
  tenant_id: string;
  tenant_mode: PaymentMode;
  site_id: string | null;
  site_mode: PaymentMode | null;
  effective_mode: PaymentMode;
  merchant_ref: string | null;
  platform_fee_percent: number;
}

export interface PaymentInstructionInput {
  method: "qris" | "bank" | "ewallet";
  label: string;
  account_no?: string | null;
  account_name?: string | null;
  qr_image_url?: string | null;
  note?: string | null;
  is_active?: boolean;
  sort_order?: number;
  site_id?: string | null;
}

export interface PaymentInstruction extends PaymentInstructionInput {
  id: string;
  tenant_id: string;
  is_active: boolean;
  sort_order: number;
}

export interface PaymentProof {
  id: string;
  booking_id: string;
  instruction_id: string | null;
  image_url: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  guest_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  created_at: string;
}

export interface LedgerEntry {
  id: string;
  booking_id: string | null;
  payout_id: string | null;
  type: string;
  gross: number;
  fee: number;
  net: number;
  currency: string;
  ref: string | null;
  note: string | null;
  created_at: string;
}

export interface LedgerBalance {
  gross: number;
  fee: number;
  net: number;
}

export interface LedgerResult {
  balance: LedgerBalance;
  items: LedgerEntry[];
  total: number;
}

export interface Payout {
  id: string;
  tenant_id: string;
  period_start: string | null;
  period_end: string | null;
  gross: number;
  fee: number;
  net: number;
  status: "pending" | "paid";
  transfer_ref: string | null;
  paid_at: string | null;
  note: string | null;
  requested_by: string | null;
  requested_at: string | null;
  created_at: string;
}

function asItems<T>(data: T[] | { items?: T[] } | null | undefined): T[] {
  if (Array.isArray(data)) return data;
  return data?.items ?? [];
}

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  const res = await api.get("/api/tenant/v1/payment/settings");
  return res.data as PaymentSettings;
}

export async function updatePaymentSettings(input: {
  payment_mode?: PaymentMode;
  merchant_ref?: string | null;
  platform_fee_percent?: number;
}): Promise<PaymentSettings> {
  const res = await api.put("/api/tenant/v1/payment/settings", input);
  return res.data as PaymentSettings;
}

export async function fetchInstructions(): Promise<PaymentInstruction[]> {
  const res = await api.get("/api/tenant/v1/payment/instructions");
  return asItems(res.data as PaymentInstruction[] | { items?: PaymentInstruction[] });
}

export async function createInstruction(
  input: PaymentInstructionInput,
): Promise<PaymentInstruction> {
  const res = await api.post("/api/tenant/v1/payment/instructions", input);
  return res.data as PaymentInstruction;
}

export async function updateInstruction(
  id: string,
  input: PaymentInstructionInput,
): Promise<PaymentInstruction> {
  const res = await api.put(`/api/tenant/v1/payment/instructions/${encodeURIComponent(id)}`, input);
  return res.data as PaymentInstruction;
}

export async function deleteInstruction(id: string): Promise<void> {
  await api.delete(`/api/tenant/v1/payment/instructions/${encodeURIComponent(id)}`);
}

export async function fetchProofs(status?: string): Promise<PaymentProof[]> {
  const res = await api.get("/api/tenant/v1/payment/proofs", {
    params: status && status !== "semua" ? { status } : undefined,
  });
  return asItems(res.data as PaymentProof[] | { items?: PaymentProof[] });
}

export async function approveProof(
  id: string,
): Promise<{ proof: PaymentProof; qr_token: string | null }> {
  const res = await api.post(`/api/tenant/v1/payment/proofs/${encodeURIComponent(id)}/approve`);
  return res.data as { proof: PaymentProof; qr_token: string | null };
}

export async function rejectProof(id: string, note: string): Promise<PaymentProof> {
  const res = await api.post(`/api/tenant/v1/payment/proofs/${encodeURIComponent(id)}/reject`, {
    note,
  });
  return res.data as PaymentProof;
}

export async function fetchLedger(): Promise<LedgerResult> {
  const res = await api.get("/api/tenant/v1/payment/ledger");
  return res.data as LedgerResult;
}

export async function fetchTenantPayouts(): Promise<Payout[]> {
  const res = await api.get("/api/tenant/v1/payment/payouts");
  return asItems(res.data as Payout[] | { items?: Payout[] });
}

export async function requestPayout(note?: string): Promise<Payout> {
  const res = await api.post("/api/tenant/v1/payment/payouts", { note });
  return res.data as Payout;
}

/* -------------------------------- console -------------------------------- */

export async function fetchConsolePayouts(tenantId?: string): Promise<Payout[]> {
  const res = await api.get("/api/console/v1/payouts", {
    params: tenantId ? { tenant_id: tenantId } : undefined,
  });
  return asItems(res.data as Payout[] | { items?: Payout[] });
}

export async function createPayout(input: {
  tenant_id: string;
  period_start?: string;
  period_end?: string;
  note?: string;
}): Promise<Payout> {
  const res = await api.post("/api/console/v1/payouts", input);
  return res.data as Payout;
}

export async function markPayoutPaid(id: string, transferRef: string): Promise<Payout> {
  const res = await api.post(`/api/console/v1/payouts/${encodeURIComponent(id)}/paid`, {
    transfer_ref: transferRef,
  });
  return res.data as Payout;
}
