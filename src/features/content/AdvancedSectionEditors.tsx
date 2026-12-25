import * as React from "react";
import {
  type ContentSectionName,
  type FieldErrors,
  type InstrukturData,
  type KebijakanItem,
  type KelasData,
  type PanduanPemulaData,
  rowId,
  type SectionEnabledMap,
  type TestimoniData,
} from "@/features/content/model";
import {
  defaultKebijakanFor,
  defaultPanduanFor,
  getVerticalPresetLabel,
} from "@/features/content/sectionDefaults";
import { publicSectionUrl } from "@/lib/public-site";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ImageField } from "@/shared/ImageDropzone";
import { Field, Input, Textarea } from "@/shared/Input";
import { IconChevronDown, IconEye, IconPlus, IconTrash } from "@/shared/icons";

function SectionHeaderActions({
  hint,
  anchor,
  slug,
  enabled,
  onToggle,
  sectionLabel,
}: {
  hint?: string;
  anchor?: string;
  slug: string;
  enabled: boolean;
  onToggle: (next: boolean) => void;
  sectionLabel: string;
}) {
  const url = anchor ? publicSectionUrl(slug, anchor) : null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {hint ? <span className="text-[12px] text-muted">{hint}</span> : null}
      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-fg">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onToggle(e.target.checked)}
          aria-label={`Aktifkan section ${sectionLabel}`}
          className="h-3.5 w-3.5 cursor-pointer accent-[var(--primary)]"
        />
        <Badge tone={enabled ? "ok" : "neutral"} dot={false}>
          {enabled ? "Aktif" : "Nonaktif"}
        </Badge>
      </label>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[12px] font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
        >
          <IconEye size={12} />
          Pratinjau
        </a>
      ) : null}
    </div>
  );
}

interface AdvancedSectionEditorsProps {
  instruktur: InstrukturData;
  kelas: KelasData;
  testimoni: TestimoniData;
  kebijakan: KebijakanItem[];
  panduanPemula: PanduanPemulaData;
  enabled: SectionEnabledMap;
  errors: FieldErrors;
  slug: string;
  onInstruktur: (next: InstrukturData) => void;
  onKelas: (next: KelasData) => void;
  onTestimoni: (next: TestimoniData) => void;
  onKebijakan: (next: KebijakanItem[]) => void;
  onPanduanPemula: (next: PanduanPemulaData) => void;
  onToggleSection: (section: ContentSectionName, value: boolean) => void;
  /** Vertikal bisnis tenant untuk preset default Kebijakan & Panduan pemula. */
  vertical?: string;
  /** Bila diisi, hanya render 1 card section terkait (untuk menu sidebar mandiri). */
  only?: "instruktur" | "kelas" | "testimoni" | "kebijakan" | "panduan_pemula";
}

export function AdvancedSectionEditors({
  instruktur,
  kelas,
  testimoni,
  kebijakan,
  panduanPemula,
  enabled,
  errors,
  slug,
  onInstruktur,
  onKelas,
  onTestimoni,
  onKebijakan,
  onPanduanPemula,
  onToggleSection,
  vertical,
  only,
}: AdvancedSectionEditorsProps) {
  const show = (key: NonNullable<AdvancedSectionEditorsProps["only"]>) => !only || only === key;
  return (
    <div className="flex flex-col gap-3">
      {!only ? (
        <p className="text-xs text-muted">
          Section di bawah bersifat opsional dan hanya tampil di halaman publik jika diaktifkan
          serta memiliki data. Daftar kosong tetap bisa disimpan.
        </p>
      ) : null}
      <div className={only ? "grid grid-cols-1 gap-3" : "grid grid-cols-1 gap-3 lg:grid-cols-2"}>
        {show("instruktur") ? (
          <InstrukturCard
            data={instruktur}
            enabled={enabled.instruktur}
            errors={errors}
            slug={slug}
            onChange={onInstruktur}
            onToggle={(v) => onToggleSection("instruktur", v)}
          />
        ) : null}
        {show("kelas") ? (
          <KelasCard
            data={kelas}
            enabled={enabled.kelas}
            errors={errors}
            slug={slug}
            onChange={onKelas}
            onToggle={(v) => onToggleSection("kelas", v)}
          />
        ) : null}
        {show("testimoni") ? (
          <TestimoniCard
            data={testimoni}
            enabled={enabled.testimoni}
            errors={errors}
            slug={slug}
            onChange={onTestimoni}
            onToggle={(v) => onToggleSection("testimoni", v)}
          />
        ) : null}
        {show("kebijakan") ? (
          <KebijakanCard
            items={kebijakan}
            enabled={enabled.kebijakan}
            errors={errors}
            vertical={vertical}
            onChange={onKebijakan}
            onToggle={(v) => onToggleSection("kebijakan", v)}
          />
        ) : null}
        {show("panduan_pemula") ? (
          <PanduanPemulaCard
            data={panduanPemula}
            enabled={enabled.panduan_pemula}
            errors={errors}
            vertical={vertical}
            onChange={onPanduanPemula}
            onToggle={(v) => onToggleSection("panduan_pemula", v)}
          />
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------- Instruktur ------------------------------- */

function InstrukturCard({
  data,
  enabled,
  errors,
  slug,
  onChange,
  onToggle,
}: {
  data: InstrukturData;
  enabled: boolean;
  errors: FieldErrors;
  slug: string;
  onChange: (next: InstrukturData) => void;
  onToggle: (next: boolean) => void;
}) {
  function updateItem(id: string, patch: Partial<InstrukturData["items"][number]>) {
    onChange({
      ...data,
      items: data.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  }

  function addItem() {
    onChange({
      ...data,
      items: [
        ...data.items,
        {
          id: rowId("ins"),
          nama: "",
          peran: "",
          bio: "",
          foto_url: "",
          urutan: String(data.items.length + 1),
        },
      ],
    });
  }

  function removeItem(id: string) {
    onChange({ ...data, items: data.items.filter((it) => it.id !== id) });
  }

  return (
    <Card className="lg:col-span-2">
      <Card.Header
        title="Instruktur"
        action={
          <SectionHeaderActions
            hint={`${data.items.length} orang`}
            anchor="instruktur"
            slug={slug}
            enabled={enabled}
            onToggle={onToggle}
            sectionLabel="Instruktur"
          />
        }
      />
      <Card.Body className="flex flex-col gap-3">
        <Field label="Catatan section (opsional)">
          <Input
            value={data.note}
            onChange={(e) => onChange({ ...data, note: e.target.value })}
            placeholder="Semua instruktur bersertifikat dan siap mendampingi pemula."
          />
        </Field>
        {data.items.length === 0 ? (
          <p className="rounded-[var(--control-radius)] border border-dashed border-hairline px-3 py-4 text-center text-[12px] text-muted">
            Belum ada instruktur. Section ini tidak akan tampil sampai diisi.
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {data.items.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-[var(--control-radius)] border border-hairline bg-control p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="meta-label font-tabular">Instruktur {index + 1}</span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Hapus instruktur ${index + 1}`}
                  leadingIcon={<IconTrash size={12} />}
                >
                  Hapus
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-[1fr_90px]">
                <Field label="Nama" required error={errors[`instruktur.${index}.nama`]}>
                  <Input
                    value={item.nama}
                    aria-invalid={Boolean(errors[`instruktur.${index}.nama`])}
                    onChange={(e) => updateItem(item.id, { nama: e.target.value })}
                    placeholder="Sari Dewi"
                  />
                </Field>
                <Field label="Urutan">
                  <Input
                    inputMode="numeric"
                    value={item.urutan}
                    onChange={(e) =>
                      updateItem(item.id, { urutan: e.target.value.replace(/[^\d]/g, "") })
                    }
                    placeholder="1"
                  />
                </Field>
              </div>
              <Field label="Peran">
                <Input
                  value={item.peran}
                  onChange={(e) => updateItem(item.id, { peran: e.target.value })}
                  placeholder="Lead Vinyasa Teacher"
                />
              </Field>
              <Field label="Bio singkat">
                <Textarea
                  className="min-h-[48px]"
                  value={item.bio}
                  onChange={(e) => updateItem(item.id, { bio: e.target.value })}
                  placeholder="Bersertifikat RYT-500 dengan pengalaman 8 tahun mengajar."
                />
              </Field>
              <ImageField
                label="Foto (opsional)"
                value={item.foto_url}
                alt={item.nama || `Foto instruktur ${index + 1}`}
                folder="instruktur"
                onChange={(foto_url) => updateItem(item.id, { foto_url })}
              />
              {errors[`instruktur.${index}.foto_url`] ? (
                <p className="text-xs text-[var(--status-danger-fg)]">
                  {errors[`instruktur.${index}.foto_url`]}
                </p>
              ) : null}
            </div>
          ))}
        </div>
        <div>
          <Button
            size="sm"
            variant="secondary"
            onClick={addItem}
            leadingIcon={<IconPlus size={12} />}
          >
            Tambah instruktur
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
}

/* ---------------------------------- Kelas --------------------------------- */

function KelasCard({
  data,
  enabled,
  errors,
  slug,
  onChange,
  onToggle,
}: {
  data: KelasData;
  enabled: boolean;
  errors: FieldErrors;
  slug: string;
  onChange: (next: KelasData) => void;
  onToggle: (next: boolean) => void;
}) {
  function updateItem(id: string, patch: Partial<KelasData["items"][number]>) {
    onChange({
      ...data,
      items: data.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  }

  function addItem() {
    onChange({
      ...data,
      items: [
        ...data.items,
        {
          id: rowId("kls"),
          nama: "",
          durasi_menit: "60",
          level: "",
          deskripsi: "",
          intensitas: "3",
          harga: "",
          unggulan: false,
        },
      ],
    });
  }

  function removeItem(id: string) {
    onChange({ ...data, items: data.items.filter((it) => it.id !== id) });
  }

  return (
    <Card className="lg:col-span-2">
      <Card.Header
        title="Jenis kelas"
        action={
          <SectionHeaderActions
            hint={`${data.items.length} kelas`}
            anchor="kelas"
            slug={slug}
            enabled={enabled}
            onToggle={onToggle}
            sectionLabel="Kelas"
          />
        }
      />
      <Card.Body className="flex flex-col gap-3">
        <Field label="Catatan section (opsional)">
          <Input
            value={data.note}
            onChange={(e) => onChange({ ...data, note: e.target.value })}
            placeholder="Pilih kelas sesuai energi dan pengalaman Anda."
          />
        </Field>
        {data.items.length === 0 ? (
          <p className="rounded-[var(--control-radius)] border border-dashed border-hairline px-3 py-4 text-center text-[12px] text-muted">
            Belum ada jenis kelas. Tambahkan bila studio memiliki beberapa tipe sesi.
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {data.items.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-[var(--control-radius)] border border-hairline bg-control p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="meta-label font-tabular">Kelas {index + 1}</span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-fg">
                    <input
                      type="checkbox"
                      checked={item.unggulan}
                      onChange={(e) => updateItem(item.id, { unggulan: e.target.checked })}
                      className="h-3.5 w-3.5 cursor-pointer accent-[var(--primary)]"
                    />
                    Unggulan
                  </label>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Hapus kelas ${index + 1}`}
                    leadingIcon={<IconTrash size={12} />}
                  >
                    Hapus
                  </Button>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Nama kelas" required error={errors[`kelas.${index}.nama`]}>
                  <Input
                    value={item.nama}
                    aria-invalid={Boolean(errors[`kelas.${index}.nama`])}
                    onChange={(e) => updateItem(item.id, { nama: e.target.value })}
                    placeholder="Vinyasa Flow"
                  />
                </Field>
                <Field label="Level">
                  <Input
                    value={item.level}
                    onChange={(e) => updateItem(item.id, { level: e.target.value })}
                    placeholder="Pemula – Menengah"
                  />
                </Field>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <Field label="Durasi (menit)" error={errors[`kelas.${index}.durasi_menit`]}>
                  <Input
                    inputMode="numeric"
                    value={item.durasi_menit}
                    aria-invalid={Boolean(errors[`kelas.${index}.durasi_menit`])}
                    onChange={(e) =>
                      updateItem(item.id, { durasi_menit: e.target.value.replace(/[^\d]/g, "") })
                    }
                    placeholder="60"
                  />
                </Field>
                <Field label="Intensitas (1–5)" error={errors[`kelas.${index}.intensitas`]}>
                  <Input
                    inputMode="numeric"
                    value={item.intensitas}
                    aria-invalid={Boolean(errors[`kelas.${index}.intensitas`])}
                    onChange={(e) =>
                      updateItem(item.id, { intensitas: e.target.value.replace(/[^\d]/g, "") })
                    }
                    placeholder="3"
                  />
                </Field>
                <Field label="Harga" error={errors[`kelas.${index}.harga`]}>
                  <Input
                    inputMode="numeric"
                    value={item.harga}
                    aria-invalid={Boolean(errors[`kelas.${index}.harga`])}
                    onChange={(e) =>
                      updateItem(item.id, { harga: e.target.value.replace(/[^\d.]/g, "") })
                    }
                    placeholder="95000"
                  />
                </Field>
              </div>
              <Field label="Deskripsi">
                <Textarea
                  className="min-h-[48px]"
                  value={item.deskripsi}
                  onChange={(e) => updateItem(item.id, { deskripsi: e.target.value })}
                  placeholder="Rangkaian gerak dinamis yang selaras dengan napas."
                />
              </Field>
            </div>
          ))}
        </div>
        <div>
          <Button
            size="sm"
            variant="secondary"
            onClick={addItem}
            leadingIcon={<IconPlus size={12} />}
          >
            Tambah kelas
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
}

/* -------------------------------- Testimoni ------------------------------- */

function TestimoniCard({
  data,
  enabled,
  errors,
  slug,
  onChange,
  onToggle,
}: {
  data: TestimoniData;
  enabled: boolean;
  errors: FieldErrors;
  slug: string;
  onChange: (next: TestimoniData) => void;
  onToggle: (next: boolean) => void;
}) {
  function updateItem(id: string, patch: Partial<TestimoniData["items"][number]>) {
    onChange({
      ...data,
      items: data.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  }

  function addItem() {
    onChange({
      ...data,
      items: [
        ...data.items,
        {
          id: rowId("tst"),
          kutipan: "",
          nama: "",
          inisial: "",
          bergabung_sejak: "",
          cabang: "",
          jumlah_sesi: "",
          rating: "5",
        },
      ],
    });
  }

  function removeItem(id: string) {
    onChange({ ...data, items: data.items.filter((it) => it.id !== id) });
  }

  return (
    <Card className="lg:col-span-2">
      <Card.Header
        title="Testimoni"
        action={
          <SectionHeaderActions
            hint={`${data.items.length} ulasan`}
            anchor="testimoni"
            slug={slug}
            enabled={enabled}
            onToggle={onToggle}
            sectionLabel="Testimoni"
          />
        }
      />
      <Card.Body className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Rating rata-rata (0–5)" error={errors["testimoni.rating_avg"]}>
            <Input
              inputMode="decimal"
              value={data.rating_avg}
              aria-invalid={Boolean(errors["testimoni.rating_avg"])}
              onChange={(e) =>
                onChange({ ...data, rating_avg: e.target.value.replace(/[^\d.]/g, "") })
              }
              placeholder="4.9"
            />
          </Field>
          <Field label="Jumlah ulasan" error={errors["testimoni.rating_count"]}>
            <Input
              inputMode="numeric"
              value={data.rating_count}
              aria-invalid={Boolean(errors["testimoni.rating_count"])}
              onChange={(e) =>
                onChange({ ...data, rating_count: e.target.value.replace(/[^\d]/g, "") })
              }
              placeholder="128"
            />
          </Field>
        </div>
        {data.items.length === 0 ? (
          <p className="rounded-[var(--control-radius)] border border-dashed border-hairline px-3 py-4 text-center text-[12px] text-muted">
            Belum ada testimoni.
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {data.items.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 rounded-[var(--control-radius)] border border-hairline bg-control p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="meta-label font-tabular">Testimoni {index + 1}</span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Hapus testimoni ${index + 1}`}
                  leadingIcon={<IconTrash size={12} />}
                >
                  Hapus
                </Button>
              </div>
              <Field label="Kutipan" required error={errors[`testimoni.${index}.kutipan`]}>
                <Textarea
                  className="min-h-[56px]"
                  value={item.kutipan}
                  aria-invalid={Boolean(errors[`testimoni.${index}.kutipan`])}
                  onChange={(e) => updateItem(item.id, { kutipan: e.target.value })}
                  placeholder="Suasana tenang, instruktur sabar, dan jadwal selalu tepat waktu."
                />
              </Field>
              <div className="grid gap-2 sm:grid-cols-[1fr_80px_80px]">
                <Field label="Nama" required error={errors[`testimoni.${index}.nama`]}>
                  <Input
                    value={item.nama}
                    aria-invalid={Boolean(errors[`testimoni.${index}.nama`])}
                    onChange={(e) => updateItem(item.id, { nama: e.target.value })}
                    placeholder="Dina P."
                  />
                </Field>
                <Field label="Inisial">
                  <Input
                    value={item.inisial}
                    onChange={(e) => updateItem(item.id, { inisial: e.target.value })}
                    placeholder="DP"
                  />
                </Field>
                <Field label="Rating" error={errors[`testimoni.${index}.rating`]}>
                  <Input
                    inputMode="numeric"
                    value={item.rating}
                    aria-invalid={Boolean(errors[`testimoni.${index}.rating`])}
                    onChange={(e) =>
                      updateItem(item.id, { rating: e.target.value.replace(/[^\d]/g, "") })
                    }
                    placeholder="5"
                  />
                </Field>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <Field label="Bergabung sejak">
                  <Input
                    value={item.bergabung_sejak}
                    onChange={(e) => updateItem(item.id, { bergabung_sejak: e.target.value })}
                    placeholder="2024"
                  />
                </Field>
                <Field label="Cabang">
                  <Input
                    value={item.cabang}
                    onChange={(e) => updateItem(item.id, { cabang: e.target.value })}
                    placeholder="Ubud"
                  />
                </Field>
                <Field label="Jumlah sesi" error={errors[`testimoni.${index}.jumlah_sesi`]}>
                  <Input
                    inputMode="numeric"
                    value={item.jumlah_sesi}
                    aria-invalid={Boolean(errors[`testimoni.${index}.jumlah_sesi`])}
                    onChange={(e) =>
                      updateItem(item.id, { jumlah_sesi: e.target.value.replace(/[^\d]/g, "") })
                    }
                    placeholder="24"
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
        <div>
          <Button
            size="sm"
            variant="secondary"
            onClick={addItem}
            leadingIcon={<IconPlus size={12} />}
          >
            Tambah testimoni
          </Button>
        </div>
      </Card.Body>
    </Card>
  );
}

/* -------------------------------- Kebijakan ------------------------------- */

function KebijakanCard({
  items,
  enabled,
  errors,
  vertical,
  onChange,
  onToggle,
}: {
  items: KebijakanItem[];
  enabled: boolean;
  errors: FieldErrors;
  vertical?: string;
  onChange: (next: KebijakanItem[]) => void;
  onToggle: (next: boolean) => void;
}) {
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const presetLabel = getVerticalPresetLabel(vertical);

  function updateItem(id: string, patch: Partial<KebijakanItem>) {
    onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function addItem() {
    const id = rowId("kbj");
    onChange([...items, { id, nomor: String(items.length + 1), judul: "", isi: "" }]);
    setExpandedId(id);
  }

  function removeItem(id: string) {
    if (expandedId === id) setExpandedId(null);
    onChange(items.filter((it) => it.id !== id).map((it, i) => ({ ...it, nomor: String(i + 1) })));
  }

  function applyPreset() {
    const seeded = defaultKebijakanFor(vertical);
    onChange(seeded);
    onToggle(true);
    setExpandedId(seeded[0]?.id ?? null);
  }

  return (
    <Card>
      <Card.Header
        title="Kebijakan"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-fg">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => onToggle(e.target.checked)}
                aria-label="Aktifkan section Kebijakan"
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--primary)]"
              />
              <Badge tone={enabled ? "ok" : "neutral"} dot={false}>
                {enabled ? "Aktif" : "Nonaktif"}
              </Badge>
            </label>
            <Button
              size="sm"
              variant="secondary"
              onClick={addItem}
              leadingIcon={<IconPlus size={12} />}
            >
              Tambah kebijakan
            </Button>
          </div>
        }
      />
      <Card.Body className="flex flex-col gap-2.5">
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-[12px] border border-dashed border-hairline px-4 py-8 text-center">
            <p className="text-[13px] font-semibold text-fg">Belum ada kebijakan</p>
            <p className="max-w-[360px] text-[12px] text-muted">
              Tambahkan aturan reschedule, kedatangan, dan pembatalan agar pelanggan paham sebelum
              booking.
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <Button size="sm" onClick={applyPreset}>
                Isi template {presetLabel}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={addItem}
                leadingIcon={<IconPlus size={12} />}
              >
                Tulis manual
              </Button>
            </div>
          </div>
        ) : (
          items.map((item, index) => {
            const isOpen = expandedId === item.id;
            const err = errors[`kebijakan.${index}.judul`];
            return (
              <div
                key={item.id}
                className={
                  isOpen
                    ? "overflow-hidden rounded-[12px] border border-hairline bg-elevated shadow-[var(--shadow-ambient)]"
                    : "overflow-hidden rounded-[12px] border border-hairline-soft bg-control transition-colors hover:border-hairline"
                }
              >
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-hairline-soft font-tabular text-[12px] font-semibold text-muted">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={
                          item.judul.trim()
                            ? "truncate text-[13.5px] font-medium text-fg"
                            : "truncate text-[13.5px] font-medium text-muted"
                        }
                      >
                        {item.judul.trim() || "Kebijakan baru…"}
                      </p>
                      {!isOpen && item.isi.trim() ? (
                        <p className="truncate text-[12px] text-muted">{item.isi}</p>
                      ) : !isOpen && err ? (
                        <p className="text-[12px] text-[var(--status-danger-fg)]">{err}</p>
                      ) : null}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Hapus kebijakan ${index + 1}`}
                      title="Hapus kebijakan"
                      className="flex h-7 w-7 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-fg)]"
                    >
                      <IconTrash size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      aria-label={isOpen ? "Tutup kebijakan" : "Buka kebijakan"}
                      className="flex h-7 w-7 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-hairline-soft hover:text-fg"
                    >
                      <IconChevronDown
                        size={14}
                        className={
                          isOpen
                            ? "rotate-180 transition-transform duration-[var(--dur-fast)] ease-soft"
                            : "transition-transform duration-[var(--dur-fast)] ease-soft"
                        }
                      />
                    </button>
                  </div>
                </div>

                {isOpen ? (
                  <div className="flex flex-col gap-3 border-t border-hairline-soft bg-bg/40 px-3.5 py-3">
                    <Field label="Judul kebijakan" required error={err}>
                      <Input
                        value={item.judul}
                        aria-invalid={Boolean(err)}
                        onChange={(e) => updateItem(item.id, { judul: e.target.value })}
                        placeholder="Reschedule gratis H-1"
                      />
                    </Field>
                    <Field label="Isi kebijakan">
                      <Textarea
                        className="min-h-[64px]"
                        value={item.isi}
                        onChange={(e) => updateItem(item.id, { isi: e.target.value })}
                        placeholder="Jadwal dapat diubah maksimal 12 jam sebelum sesi dimulai."
                      />
                    </Field>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </Card.Body>
    </Card>
  );
}

/* ----------------------------- Panduan pemula ----------------------------- */

function PanduanPemulaCard({
  data,
  enabled,
  errors,
  vertical,
  onChange,
  onToggle,
}: {
  data: PanduanPemulaData;
  enabled: boolean;
  errors: FieldErrors;
  vertical?: string;
  onChange: (next: PanduanPemulaData) => void;
  onToggle: (next: boolean) => void;
}) {
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [keamananText, setKeamananText] = React.useState(() => data.keamanan.join("\n"));
  const presetLabel = getVerticalPresetLabel(vertical);

  // Sinkronkan kembali saat data dimuat ulang dari server.
  const joinedKeamanan = data.keamanan.join("\n");
  React.useEffect(() => {
    setKeamananText((prev) => (prev.trim() === joinedKeamanan.trim() ? prev : joinedKeamanan));
  }, [joinedKeamanan]);

  function updateLangkah(id: string, patch: Partial<PanduanPemulaData["langkah"][number]>) {
    onChange({
      ...data,
      langkah: data.langkah.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  }

  function addLangkah() {
    const id = rowId("lng");
    onChange({
      ...data,
      langkah: [
        ...data.langkah,
        { id, nomor: String(data.langkah.length + 1), judul: "", deskripsi: "" },
      ],
    });
    setExpandedId(id);
  }

  function removeLangkah(id: string) {
    if (expandedId === id) setExpandedId(null);
    onChange({
      ...data,
      langkah: data.langkah
        .filter((it) => it.id !== id)
        .map((it, i) => ({ ...it, nomor: String(i + 1) })),
    });
  }

  function applyPreset() {
    const seeded = defaultPanduanFor(vertical);
    onChange(seeded);
    onToggle(true);
    setKeamananText(seeded.keamanan.join("\n"));
    setExpandedId(seeded.langkah[0]?.id ?? null);
  }

  return (
    <Card>
      <Card.Header
        title="Panduan pemula"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-fg">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => onToggle(e.target.checked)}
                aria-label="Aktifkan section Panduan pemula"
                className="h-3.5 w-3.5 cursor-pointer accent-[var(--primary)]"
              />
              <Badge tone={enabled ? "ok" : "neutral"} dot={false}>
                {enabled ? "Aktif" : "Nonaktif"}
              </Badge>
            </label>
            <Button
              size="sm"
              variant="secondary"
              onClick={addLangkah}
              leadingIcon={<IconPlus size={12} />}
            >
              Tambah langkah
            </Button>
          </div>
        }
      />
      <Card.Body className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field
            label="Eyebrow (opsional)"
            tooltip="Teks kecil di atas judul section. Contoh: Baru pertama kali?"
          >
            <Input
              value={data.eyebrow}
              onChange={(e) => onChange({ ...data, eyebrow: e.target.value })}
              placeholder="Baru pertama kali?"
            />
          </Field>
          <Field label="Judul section (opsional)">
            <Input
              value={data.judul}
              onChange={(e) => onChange({ ...data, judul: e.target.value })}
              placeholder="3 langkah mudah memulai"
            />
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-fg">Langkah-langkah</span>
          {data.langkah.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-[12px] border border-dashed border-hairline px-4 py-8 text-center">
              <p className="text-[13px] font-semibold text-fg">Belum ada langkah panduan</p>
              <p className="max-w-[360px] text-[12px] text-muted">
                Bantu pengunjung baru memahami alur booking dari pilih jadwal sampai datang ke
                lokasi.
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                <Button size="sm" onClick={applyPreset}>
                  Isi template {presetLabel}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={addLangkah}
                  leadingIcon={<IconPlus size={12} />}
                >
                  Tulis manual
                </Button>
              </div>
            </div>
          ) : (
            data.langkah.map((item, index) => {
              const isOpen = expandedId === item.id;
              const err = errors[`panduan_pemula.${index}.judul`];
              return (
                <div
                  key={item.id}
                  className={
                    isOpen
                      ? "overflow-hidden rounded-[12px] border border-hairline bg-elevated shadow-[var(--shadow-ambient)]"
                      : "overflow-hidden rounded-[12px] border border-hairline-soft bg-control transition-colors hover:border-hairline"
                  }
                >
                  <div className="flex items-center gap-2.5 px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : item.id)}
                      aria-expanded={isOpen}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-hairline-soft font-tabular text-[12px] font-semibold text-muted">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={
                            item.judul.trim()
                              ? "truncate text-[13.5px] font-medium text-fg"
                              : "truncate text-[13.5px] font-medium text-muted"
                          }
                        >
                          {item.judul.trim() || "Langkah baru…"}
                        </p>
                        {!isOpen && item.deskripsi.trim() ? (
                          <p className="truncate text-[12px] text-muted">{item.deskripsi}</p>
                        ) : !isOpen && err ? (
                          <p className="text-[12px] text-[var(--status-danger-fg)]">{err}</p>
                        ) : null}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => removeLangkah(item.id)}
                        aria-label={`Hapus langkah ${index + 1}`}
                        title="Hapus langkah"
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger-fg)]"
                      >
                        <IconTrash size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        aria-label={isOpen ? "Tutup langkah" : "Buka langkah"}
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-hairline-soft hover:text-fg"
                      >
                        <IconChevronDown
                          size={14}
                          className={
                            isOpen
                              ? "rotate-180 transition-transform duration-[var(--dur-fast)] ease-soft"
                              : "transition-transform duration-[var(--dur-fast)] ease-soft"
                          }
                        />
                      </button>
                    </div>
                  </div>

                  {isOpen ? (
                    <div className="flex flex-col gap-3 border-t border-hairline-soft bg-bg/40 px-3.5 py-3">
                      <Field label="Judul langkah" required error={err}>
                        <Input
                          value={item.judul}
                          aria-invalid={Boolean(err)}
                          onChange={(e) => updateLangkah(item.id, { judul: e.target.value })}
                          placeholder="Datang 10 menit lebih awal"
                        />
                      </Field>
                      <Field label="Deskripsi">
                        <Textarea
                          className="min-h-[60px]"
                          value={item.deskripsi}
                          onChange={(e) => updateLangkah(item.id, { deskripsi: e.target.value })}
                          placeholder="Tim resepsionis akan membantu check-in dan persiapan."
                        />
                      </Field>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-hairline-soft pt-3.5">
          <Field
            label="Poin keamanan pembayaran (opsional)"
            tooltip="Tulis satu poin per baris untuk ditampilkan sebagai jaminan kepercayaan di bawah panduan."
          >
            <Textarea
              className="min-h-[64px]"
              value={keamananText}
              onChange={(e) => {
                const next = e.target.value;
                setKeamananText(next);
                onChange({
                  ...data,
                  keamanan: next.split("\n"),
                });
              }}
              placeholder={
                "Pembayaran QRIS terverifikasi otomatis\nReschedule aman lewat tautan resmi"
              }
            />
          </Field>
        </div>
      </Card.Body>
    </Card>
  );
}
