import { useMutation } from "@tanstack/react-query";
import * as React from "react";
import { checkinByQr } from "@/features/bookings/service";
import type { Booking } from "@/features/bookings/types";
import { Button } from "@/shared/Button";
import { Dialog } from "@/shared/Dialog";
import { Field, Input } from "@/shared/Input";
import { useToast } from "@/shared/Toast";

/** Dialog input token QR untuk check-in booking terpilih. */
export function CheckinDialog({
  open,
  target,
  onClose,
  onDone,
}: {
  open: boolean;
  target: Booking | null;
  onClose: () => void;
  onDone?: () => void;
}) {
  const { toast } = useToast();
  const [code, setCode] = React.useState("");

  React.useEffect(() => {
    if (open) setCode(target?.qr_token ?? "");
  }, [open, target]);

  const checkin = useMutation({
    mutationFn: (qr: string) => checkinByQr(qr),
    onSuccess: (data) => {
      toast({
        title: "Check-in berhasil",
        description: data?.customer_name
          ? `${data.customer_name}${data.resource_name ? ` · ${data.resource_name}` : ""}`
          : undefined,
        tone: "ok",
      });
      onClose();
      onDone?.();
    },
    onError: () =>
      toast({ title: "Check-in gagal", description: "Periksa token QR.", tone: "danger" }),
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Check-in booking"
      description={
        target ? `${target.customer_name ?? "Pelanggan"} · ${target.id.slice(0, 8)}` : undefined
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={checkin.isPending}>
            Batal
          </Button>
          <Button
            onClick={() => checkin.mutate(code.trim())}
            disabled={checkin.isPending || code.trim().length === 0}
          >
            {checkin.isPending ? "Memproses…" : "Check-in"}
          </Button>
        </>
      }
    >
      <Field label="Token QR" hint="Tempel atau ketik token dari pelanggan.">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="QR-XXXXXX"
          className="font-mono"
          autoFocus
        />
      </Field>
    </Dialog>
  );
}
