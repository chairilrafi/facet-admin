import { useMutation } from "@tanstack/react-query";
import * as React from "react";
import { apiErrorMessage } from "@/features/content/service";
import { createResource, type ResourceInput, type SiteOption } from "@/features/onboarding/service";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Field, Input, Select } from "@/shared/Input";

const TYPE_OPTIONS = [
  { value: "court", label: "Lapangan" },
  { value: "doctor", label: "Dokter" },
  { value: "room", label: "Ruangan" },
  { value: "class", label: "Kelas" },
];

export function ResourceStep({
  sites,
  done,
  onDone,
}: {
  sites: SiteOption[];
  done: boolean;
  onDone: () => void;
}) {
  const primary = sites.find((s) => s.is_primary) ?? sites[0];
  const [siteId, setSiteId] = React.useState(primary?.id ?? "");
  const [type, setType] = React.useState("court");
  const [name, setName] = React.useState("");
  const [capacity, setCapacity] = React.useState("1");
  const [duration, setDuration] = React.useState("60");
  const [price, setPrice] = React.useState("150000");
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!siteId && primary) setSiteId(primary.id);
  }, [primary, siteId]);

  const save = useMutation({
    mutationFn: () => {
      const input: ResourceInput = {
        site_id: siteId,
        type: type as ResourceInput["type"],
        name: name.trim(),
        capacity: Number(capacity) || 1,
        duration_min: Number(duration) || 60,
        price: Number(price) || 0,
      };
      return createResource(input);
    },
    onSuccess: () => {
      setError(null);
      onDone();
    },
    onError: (err) => setError(apiErrorMessage(err, "Gagal menyimpan resource")),
  });

  if (done) {
    return (
      <Banner tone="ok" title="Resource pertama tersimpan">
        Langkah ini selesai. Lanjut ke slot.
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
        <Banner tone="danger" title="Resource gagal disimpan">
          {error}
        </Banner>
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Cabang" required htmlFor="onb-site">
          <Select
            className="w-full"
            value={siteId}
            onChange={setSiteId}
            options={sites.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="Pilih cabang"
          />
        </Field>
        <Field label="Tipe" required htmlFor="onb-type">
          <Select className="w-full" value={type} onChange={setType} options={TYPE_OPTIONS} />
        </Field>
        <Field label="Nama" required htmlFor="onb-name">
          <Input
            id="onb-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Lapangan 1"
          />
        </Field>
        <Field label="Kapasitas" required htmlFor="onb-cap">
          <Input
            id="onb-cap"
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </Field>
        <Field label="Durasi (menit)" required htmlFor="onb-dur">
          <Input
            id="onb-dur"
            type="number"
            min={1}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </Field>
        <Field label="Harga per sesi (Rp)" htmlFor="onb-price">
          <Input
            id="onb-price"
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </Field>
      </div>
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={save.isPending || !siteId || !name.trim()}
          trailingIcon={<span aria-hidden="true">→</span>}
        >
          {save.isPending ? "Menyimpan…" : "Simpan & lanjut"}
        </Button>
      </div>
    </form>
  );
}
