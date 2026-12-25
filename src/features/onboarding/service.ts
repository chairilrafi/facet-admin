import { api } from "@/lib/api";

export interface OnboardingChecklist {
  resource: boolean;
  slot: boolean;
  payment: boolean;
  published: boolean;
}

export interface OnboardingStatus {
  step: number;
  checklist: OnboardingChecklist;
}

export async function fetchOnboardingStatus(): Promise<OnboardingStatus> {
  const res = await api.get("/api/tenant/v1/onboarding");
  return res.data as OnboardingStatus;
}

export async function saveOnboardingStep(step: number): Promise<OnboardingStatus> {
  const res = await api.put("/api/tenant/v1/onboarding", { step });
  return res.data as OnboardingStatus;
}

export interface SiteOption {
  id: string;
  slug: string;
  name: string;
  is_primary?: boolean;
}

export async function fetchSites(): Promise<SiteOption[]> {
  const res = await api.get("/api/tenant/v1/sites");
  const data = res.data as { items?: SiteOption[] } | SiteOption[] | null;
  return Array.isArray(data) ? data : (data?.items ?? []);
}

export interface ResourceInput {
  site_id: string;
  type: "court" | "doctor" | "room" | "class";
  name: string;
  capacity: number;
  duration_min: number;
  price: number;
}

export async function createResource(input: ResourceInput): Promise<{ id: string }> {
  const res = await api.post("/api/tenant/v1/resources", input);
  return res.data as { id: string };
}

export interface GenerateSlotInput {
  resource_id: string;
  date: string;
  start_hour: number;
  end_hour: number;
}

export async function generateSlots(input: GenerateSlotInput): Promise<{
  created: number;
  skipped: number;
}> {
  const res = await api.post("/api/tenant/v1/slots/generate", input);
  return res.data as { created: number; skipped: number };
}

export interface ResourceOption {
  id: string;
  name: string;
  site_id: string;
}

export async function fetchResources(): Promise<ResourceOption[]> {
  const res = await api.get("/api/tenant/v1/resources");
  const data = res.data as { items?: ResourceOption[] } | ResourceOption[] | null;
  return Array.isArray(data) ? data : (data?.items ?? []);
}

export interface InstructionInput {
  method: "qris" | "bank" | "ewallet";
  label: string;
  account_no?: string | null;
  account_name?: string | null;
  note?: string | null;
}

export async function createInstruction(input: InstructionInput): Promise<{ id: string }> {
  const res = await api.post("/api/tenant/v1/payment/instructions", input);
  return res.data as { id: string };
}
