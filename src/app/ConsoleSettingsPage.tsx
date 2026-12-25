import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import {
  fetchTenantPayment,
  type PaymentMode,
  updateTenantPayment,
} from "@/features/console/service";
import { api } from "@/lib/api";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { Field, Input, Select } from "@/shared/Input";
import { IconCard, IconSettings } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { useToast } from "@/shared/Toast";

interface Tenant {
  id: string;
  name: string;
  vertical: string;
  status: string;
}

const MODE_LABEL: Record<PaymentMode, string> = {
  direct: "Direct — dana ke rekening tenant (butuh merchant payment-api)",
  managed: "Managed — ditampung platform + ledger",
  manual: "Manual — transfer + verifikasi owner",
};

export default function ConsoleSettingsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [tenantId, setTenantId] = React.useState("");

  const tenantsQ = useQuery({
    queryKey: ["console-settings-tenants"],
    queryFn: async () => {
      const res = await api.get("/api/console/v1/tenants");
      return (res.data?.items ?? res.data ?? []) as Tenant[];
    },
  });

  const paymentQ = useQuery({
    queryKey: ["console-tenant-payment", tenantId],
    queryFn: () => fetchTenantPayment(tenantId),
    enabled: tenantId !== "",
  });

  const [mode, setMode] = React.useState<PaymentMode>("manual");
  const [merchantRef, setMerchantRef] = React.useState("");
  const [fee, setFee] = React.useState("0");

  React.useEffect(() => {
    if (!paymentQ.data) return;
    setMode(paymentQ.data.payment_mode);
    setMerchantRef(paymentQ.data.merchant_ref ?? "");
    setFee(String(paymentQ.data.platform_fee_percent ?? 0));
  }, [paymentQ.data]);

  const save = useMutation({
    mutationFn: () =>
      updateTenantPayment(tenantId, {
        payment_mode: mode,
        // "" mengosongkan merchant_ref di server; null berarti tidak diubah.
        merchant_ref: merchantRef.trim(),
        platform_fee_percent: Number(fee) || 0,
      }),
    onSuccess: () => {
      toast({ title: "Konfigurasi pembayaran disimpan" });
      void qc.invalidateQueries({ queryKey: ["console-tenant-payment", tenantId] });
    },
    onError: () =>
      toast({
        title: "Gagal menyimpan",
        description: "Periksa fee (0–100) dan merchant ref.",
        tone: "danger",
      }),
  });

  const selected = (tenantsQ.data ?? []).find((t) => t.id === tenantId);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Pengaturan platform"
        description="Pemetaan pembayaran tiap tenant: mode, merchant payment-api, dan fee platform."
      />

      <Card>
        <Card.Header title="Pilih tenant" meta={`${tenantsQ.data?.length ?? 0} tenant`} />
        <Card.Body>
          <Field label="Tenant" required hint="Hanya superadmin yang boleh mengaktifkan direct.">
            <Select
              className="w-full sm:w-96"
              value={tenantId}
              onChange={setTenantId}
              placeholder="Pilih tenant…"
              options={(tenantsQ.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
            />
          </Field>
        </Card.Body>
      </Card>

      {tenantId === "" ? (
        <Card>
          <EmptyState
            className="m-3.5"
            icon={<IconSettings size={16} />}
            title="Belum ada tenant dipilih"
            hint="Pilih tenant untuk melihat dan mengubah konfigurasi pembayarannya."
          />
        </Card>
      ) : paymentQ.isError ? (
        <Card>
          <ErrorState className="m-3.5" onRetry={() => void paymentQ.refetch()} />
        </Card>
      ) : paymentQ.isLoading ? (
        <Card>
          <LoadingState className="p-3.5" rows={3} />
        </Card>
      ) : (
        <Card>
          <Card.Header
            title="Konfigurasi pembayaran"
            meta={selected ? <Badge tone="neutral">{selected.status}</Badge> : undefined}
          />
          <Card.Body className="grid gap-3 sm:max-w-lg">
            <Field label="Mode pembayaran" required>
              <Select
                className="w-full"
                value={mode}
                onChange={(v) => setMode(v as PaymentMode)}
                options={(["manual", "managed", "direct"] as PaymentMode[]).map((m) => ({
                  value: m,
                  label: MODE_LABEL[m],
                }))}
              />
            </Field>
            <Field
              label="Merchant ref"
              hint="UUID merchant di payment-api — wajib untuk mode direct."
            >
              <Input
                value={merchantRef}
                onChange={(e) => setMerchantRef(e.target.value)}
                placeholder="00000000-0000-0000-0000-000000000000"
              />
            </Field>
            <Field label="Platform fee (%)" hint="Dipakai mode managed untuk hitung fee ledger.">
              <Input
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
            </Field>
            <div className="flex items-center gap-2 text-xs text-muted">
              <IconCard size={14} />
              <span>Perubahan disnapshot ke booking baru — booking lama tidak berubah.</span>
            </div>
            <div className="flex justify-end">
              <Button onClick={() => save.mutate()} disabled={save.isPending}>
                {save.isPending ? "Menyimpan…" : "Simpan konfigurasi"}
              </Button>
            </div>
          </Card.Body>
        </Card>
      )}
    </div>
  );
}
