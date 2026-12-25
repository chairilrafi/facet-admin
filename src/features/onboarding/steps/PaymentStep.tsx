import { useMutation } from "@tanstack/react-query";
import * as React from "react";
import { apiErrorMessage } from "@/features/content/service";
import { createInstruction, type InstructionInput } from "@/features/onboarding/service";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Field, Input, Select, Textarea } from "@/shared/Input";

export function PaymentStep({ done, onDone }: { done: boolean; onDone: () => void }) {
  const [method, setMethod] = React.useState<InstructionInput["method"]>("bank");
  const [label, setLabel] = React.useState("");
  const [accountNo, setAccountNo] = React.useState("");
  const [accountName, setAccountName] = React.useState("");
  const [note, setNote] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const save = useMutation({
    mutationFn: () =>
      createInstruction({
        method,
        label: label.trim(),
        account_no: accountNo.trim() || null,
        account_name: accountName.trim() || null,
        note: note.trim() || null,
      }),
    onSuccess: () => {
      setError(null);
      onDone();
    },
    onError: (err) => setError(apiErrorMessage(err, "Gagal menyimpan instruksi")),
  });

  if (done) {
    return (
      <Banner tone="ok" title="Instruksi pembayaran tersimpan">
        Tamu akan melihat instruksi ini saat memilih bayar manual.
      </Banner>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      {error ? (
        <Banner tone="danger" title="Instruksi gagal disimpan">
          {error}
        </Banner>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Metode" required htmlFor="onb-method">
          <Select
            className="w-full"
            value={method}
            onChange={(v) => setMethod(v as InstructionInput["method"])}
            options={[
              { value: "bank", label: "Transfer bank" },
              { value: "qris", label: "QRIS" },
              { value: "ewallet", label: "E-wallet" },
            ]}
          />
        </Field>
        <Field label="Label" required htmlFor="onb-label">
          <Input
            id="onb-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="BCA a/n Nama Usaha"
          />
        </Field>
        <Field label="No. rekening / akun" htmlFor="onb-acc">
          <Input
            id="onb-acc"
            value={accountNo}
            onChange={(e) => setAccountNo(e.target.value)}
            placeholder="1234567890"
          />
        </Field>
        <Field label="Atas nama" htmlFor="onb-accname">
          <Input
            id="onb-accname"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            placeholder="PT Nama Usaha"
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Catatan" htmlFor="onb-note">
            <Textarea
              id="onb-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Transfer sesuai nominal, lalu unggah bukti."
            />
          </Field>
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={save.isPending || !label.trim()}
          trailingIcon={<span aria-hidden="true">→</span>}
        >
          {save.isPending ? "Menyimpan…" : "Simpan & lanjut"}
        </Button>
      </div>
    </form>
  );
}
