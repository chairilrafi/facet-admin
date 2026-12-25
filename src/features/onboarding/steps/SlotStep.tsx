import { useMutation, useQuery } from "@tanstack/react-query";
import * as React from "react";
import { apiErrorMessage } from "@/features/content/service";
import { fetchResources, generateSlots } from "@/features/onboarding/service";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Field, Input, Select } from "@/shared/Input";

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function SlotStep({ done, onDone }: { done: boolean; onDone: () => void }) {
  const resourcesQ = useQuery({ queryKey: ["onb-resources"], queryFn: fetchResources });
  const resources = resourcesQ.data ?? [];
  const [resourceId, setResourceId] = React.useState("");
  const [date, setDate] = React.useState(todayKey());
  const [startHour, setStartHour] = React.useState("8");
  const [endHour, setEndHour] = React.useState("22");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!resourceId && resources.length > 0) setResourceId(resources[0]?.id ?? "");
  }, [resources, resourceId]);

  const save = useMutation({
    mutationFn: () =>
      generateSlots({
        resource_id: resourceId,
        date,
        start_hour: Number(startHour),
        end_hour: Number(endHour),
      }),
    onSuccess: () => {
      setError(null);
      onDone();
    },
    onError: (err) => setError(apiErrorMessage(err, "Gagal membuat slot")),
  });

  if (done) {
    return (
      <Banner tone="ok" title="Slot tersedia">
        Tamu sekarang bisa memilih jam booking. Lanjut ke instruksi pembayaran.
      </Banner>
    );
  }

  if (resourcesQ.isLoading) {
    return <p className="text-xs text-muted">Memuat resource…</p>;
  }

  if (resources.length === 0) {
    return (
      <Banner tone="warn" title="Belum ada resource">
        Selesaikan langkah 1 dulu supaya slot bisa dibuat.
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
        <Banner tone="danger" title="Slot gagal dibuat">
          {error}
        </Banner>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Resource" required htmlFor="onb-res">
          <Select
            className="w-full"
            value={resourceId}
            onChange={setResourceId}
            options={resources.map((r) => ({ value: r.id, label: r.name }))}
            placeholder="Pilih resource"
          />
        </Field>
        <Field label="Tanggal" required htmlFor="onb-date">
          <Input id="onb-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Jam mulai" required htmlFor="onb-start">
          <Input
            id="onb-start"
            type="number"
            min={0}
            max={23}
            value={startHour}
            onChange={(e) => setStartHour(e.target.value)}
          />
        </Field>
        <Field label="Jam selesai" required htmlFor="onb-end">
          <Input
            id="onb-end"
            type="number"
            min={1}
            max={24}
            value={endHour}
            onChange={(e) => setEndHour(e.target.value)}
          />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={save.isPending || !resourceId || !date}
          trailingIcon={<span aria-hidden="true">→</span>}
        >
          {save.isPending ? "Membuat…" : "Buat slot & lanjut"}
        </Button>
      </div>
    </form>
  );
}
