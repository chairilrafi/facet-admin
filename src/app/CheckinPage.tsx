import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { api } from "@/lib/api";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { Field, Input } from "@/shared/Input";
import { IconScan } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { useToast } from "@/shared/Toast";

export default function CheckinPage() {
  const [code, setCode] = React.useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const checkin = useMutation({
    mutationFn: async (qr: string) => {
      const res = await api.post("/api/tenant/v1/bookings/checkin", { qr });
      return res.data as { customer_name?: string; resource_name?: string };
    },
    onSuccess: (data) => {
      toast({
        title: "Check-in berhasil",
        description: data?.customer_name
          ? `${data.customer_name}${data.resource_name ? ` · ${data.resource_name}` : ""}`
          : undefined,
      });
      setCode("");
      void qc.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: () =>
      toast({ title: "Check-in gagal", description: "Periksa token QR.", tone: "danger" }),
  });

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Check-in pelanggan"
        description="Tempel token QR dari pelanggan untuk menandai kedatangan."
      />
      <Card>
        <Card.Body className="max-w-md">
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              checkin.mutate(code.trim());
            }}
          >
            <Field label="Token QR" hint="Format QR-XXXXXX">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="QR-XXXXXX"
                autoFocus
                className="font-mono"
              />
            </Field>
            <div>
              <Button
                type="submit"
                size="md"
                leadingIcon={<IconScan size={14} />}
                disabled={checkin.isPending || code.trim().length === 0}
              >
                {checkin.isPending ? "Memproses…" : "Check-in"}
              </Button>
            </div>
          </form>
        </Card.Body>
      </Card>
    </div>
  );
}
