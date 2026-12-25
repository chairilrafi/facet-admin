import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { apiErrorMessage } from "@/features/content/service";
import {
  fetchTenantSettings,
  type TenantSettingsInput,
  updateTenantSettings,
} from "@/features/settings/service";
import { publicSiteUrl, waMeUrl } from "@/lib/public-site";
import { Badge } from "@/shared/Badge";
import { Banner } from "@/shared/Banner";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { ImageField } from "@/shared/ImageDropzone";
import { Field, Input, Select, Textarea } from "@/shared/Input";
import { IconAlert, IconExternal, IconGlobe } from "@/shared/icons";
import { OpeningHoursEditor } from "@/shared/OpeningHoursEditor";
import {
  countOpenDays,
  emptyWeek,
  parseWeekHours,
  summarizeWeek,
  toDayMap,
  validateWeek,
  type WeekErrors,
  type WeekHours,
} from "@/shared/opening-hours";
import { PageHeader } from "@/shared/PageHeader";
import { ErrorState, LoadingState } from "@/shared/States";
import { useToast } from "@/shared/Toast";

const TIMEZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Singapore",
  "Asia/Kuala_Lumpur",
  "UTC",
];

const FIELD_LABEL = {
  phone: "Telepon / WhatsApp",
  address: "Alamat",
  description: "Deskripsi singkat",
} as const;
type RequiredField = keyof typeof FIELD_LABEL;

export default function SettingsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const query = useQuery({ queryKey: ["tenant-settings"], queryFn: fetchTenantSettings });

  const [form, setForm] = React.useState({
    name: "",
    phone: "",
    address: "",
    description: "",
    logo_url: "",
    timezone: "Asia/Jakarta",
  });
  const [hours, setHours] = React.useState<WeekHours>(emptyWeek());
  const [errors, setErrors] = React.useState<{ name?: string; hours?: WeekErrors }>({});
  const [banner, setBanner] = React.useState<{
    tone: "ok" | "danger" | "warn";
    title: string;
    detail?: string;
  } | null>(null);

  React.useEffect(() => {
    if (!query.data) return;
    const s = query.data;
    setForm({
      name: s.name ?? "",
      phone: s.phone ?? "",
      address: s.address ?? "",
      description: s.description ?? "",
      logo_url: s.logo_url ?? "",
      timezone: s.timezone || "Asia/Jakarta",
    });
    // opening_hours lama bisa berupa "06:00-23:00" per hari; parser menormalkan.
    setHours(parseWeekHours(s.opening_hours));
    setErrors({});
  }, [query.data]);

  const save = useMutation({
    mutationFn: async () => {
      const payload: TenantSettingsInput = {
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        description: form.description.trim() || null,
        logo_url: form.logo_url.trim() || null,
        timezone: form.timezone,
        opening_hours: toDayMap(hours),
      };
      return updateTenantSettings(payload);
    },
    // Respons PUT berisi setting terbaru: pakai untuk verifikasi, bukan asumsi.
    onSuccess: (updated) => {
      setBanner({
        tone: "ok",
        title: "Pengaturan tersimpan.",
        detail: `Profil "${updated.name}" dan jam operasional sudah diperbarui di server.`,
      });
      toast({ title: "Pengaturan disimpan" });
      void qc.invalidateQueries({ queryKey: ["tenant-settings"] });
    },
    onError: (err) => {
      const message = apiErrorMessage(err, "Gagal menyimpan pengaturan");
      setBanner({ tone: "danger", title: "Gagal menyimpan.", detail: message });
      toast({ title: "Gagal menyimpan", description: message, tone: "danger" });
    },
  });

  function submit() {
    const nextErrors: { name?: string; hours?: WeekErrors } = {};
    if (!form.name.trim()) nextErrors.name = "Nama tenant wajib diisi.";
    const hoursErrors = validateWeek(hours);
    if (Object.keys(hoursErrors).length > 0) nextErrors.hours = hoursErrors;
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.hours) {
      setBanner({
        tone: "warn",
        title: "Periksa isian bertanda merah.",
        detail: nextErrors.name ?? "Ada hari dengan jam operasional yang belum lengkap.",
      });
      return;
    }
    setBanner(null);
    save.mutate();
  }

  if (query.isError) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Pengaturan" description="Profil tenant dan jam operasional." />
        <Card>
          <ErrorState className="m-3.5" onRetry={() => void query.refetch()} />
        </Card>
      </div>
    );
  }

  const settings = query.data;
  // Peringatan mengikuti isian form (bukan nilai tersimpan): begitu pengguna
  // mengisi kolomnya, peringatan langsung menyusut tanpa menunggu simpan.
  const missing: RequiredField[] = (["description", "phone", "address"] as RequiredField[]).filter(
    (key) => form[key].trim() === "",
  );
  const waUrl = waMeUrl(form.phone);
  const siteUrl = settings?.slug ? publicSiteUrl(settings.slug) : null;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Pengaturan"
        description="Profil tenant yang tampil di halaman publik, invoice, dan instruksi bayar."
        actions={
          <div className="flex items-center gap-2">
            {siteUrl ? (
              <Button
                size="sm"
                variant="secondary"
                leadingIcon={<IconExternal size={13} />}
                onClick={() => window.open(siteUrl, "_blank", "noopener,noreferrer")}
              >
                Lihat halaman
              </Button>
            ) : null}
            <Button size="sm" onClick={submit} disabled={save.isPending}>
              {save.isPending ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        }
      />

      {banner ? (
        <Banner tone={banner.tone} title={banner.title} onDismiss={() => setBanner(null)}>
          {banner.detail}
        </Banner>
      ) : null}

      {query.isLoading ? (
        <Card>
          <LoadingState className="p-3.5" rows={4} />
        </Card>
      ) : (
        <>
          {missing.length > 0 ? <CompletionWarning missing={missing} /> : null}

          <div className="grid gap-4 lg:grid-cols-2">
            <ProfileCard
              form={form}
              onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
              nameError={errors.name}
              waUrl={waUrl}
              slug={settings?.slug ?? ""}
              status={settings?.status}
            />

            <Card>
              <Card.Header
                title="Jam operasional"
                action={
                  <span className="text-[12px] text-muted">
                    {errors.hours ? "Perlu diperbaiki" : `${countOpenDays(hours)}/7 hari buka`}
                  </span>
                }
              />
              <Card.Body className="flex flex-col gap-3">
                <OpeningHoursEditor
                  idPrefix="settings-hours"
                  value={hours}
                  errors={errors.hours}
                  onChange={setHours}
                  showSummary={false}
                />
                <p className="text-[12px] leading-relaxed text-muted">
                  {summarizeWeek(hours) || "Belum ada hari yang buka."}
                </p>
                <p className="text-[12px] text-muted">
                  Jam ini dipakai untuk validasi jadwal booking dan tampil di halaman publik. Zona
                  waktu: <span className="font-mono">{form.timezone}</span>.
                </p>
              </Card.Body>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------------------- completion warning --------------------------- */

function CompletionWarning({ missing }: { missing: RequiredField[] }) {
  return (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-[var(--bezel-radius)] border border-hairline px-3.5 py-3"
      style={{ background: "var(--status-warn-bg)", color: "var(--status-warn-fg)" }}
    >
      <span className="mt-0.5 shrink-0">
        <IconAlert size={14} />
      </span>
      <div className="flex-1">
        <p className="font-display text-xs font-semibold">
          Profil publik belum lengkap ({missing.length} dari 3 isian)
        </p>
        <p className="mt-0.5 text-[12px] leading-relaxed">
          Halaman publik dan invoice menampilkan isian ini. Yang masih kosong:
        </p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
          {missing.map((key) => (
            <li key={key}>
              <a
                href={`#${fieldAnchor(key)}`}
                onClick={(e) => {
                  e.preventDefault();
                  focusField(key);
                }}
                className="font-medium underline underline-offset-4"
              >
                {FIELD_LABEL[key]} — isi sekarang
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Anchor stabil per field: #field-phone, #field-address, #field-description. */
function fieldAnchor(key: RequiredField): string {
  return `field-${key}`;
}

function focusField(key: RequiredField) {
  if (typeof document === "undefined") return;
  const el = document.getElementById(fieldAnchor(key));
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.focus();
}

/* -------------------------------- profil ---------------------------------- */

function ProfileCard({
  form,
  onChange,
  nameError,
  waUrl,
  slug,
  status,
}: {
  form: {
    name: string;
    phone: string;
    address: string;
    description: string;
    logo_url: string;
    timezone: string;
  };
  onChange: (patch: Partial<typeof form>) => void;
  nameError?: string;
  waUrl: string | null;
  slug: string;
  status?: string;
}) {
  return (
    <Card>
      <Card.Header
        title="Profil tenant"
        meta={status ? <Badge tone="neutral">{status}</Badge> : undefined}
      />
      <Card.Body className="flex flex-col gap-3">
        <Field label="Nama tenant" required error={nameError} htmlFor="field-name">
          <Input
            id="field-name"
            value={form.name}
            aria-invalid={Boolean(nameError)}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="Padel Kuningan"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Telepon / WA" hint="Tampil sebagai tombol WhatsApp." htmlFor="field-phone">
            <Input
              id="field-phone"
              value={form.phone}
              onChange={(e) => onChange({ phone: e.target.value })}
              placeholder="+62812…"
            />
          </Field>
          <Field label="Timezone" hint="Untuk tampilan jam operasional." htmlFor="field-timezone">
            <Select
              className="w-full"
              value={form.timezone}
              onChange={(timezone) => onChange({ timezone })}
              options={TIMEZONES.map((tz) => ({ value: tz, label: tz }))}
            />
          </Field>
        </div>

        {waUrl ? (
          <div className="flex flex-wrap items-center gap-2 rounded-[var(--control-radius)] border border-hairline bg-hairline-soft px-3 py-2">
            <span className="meta-label">Pratinjau WhatsApp</span>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
            >
              <IconExternal size={12} />
              {waUrl.replace(/^https:\/\//, "")}
            </a>
          </div>
        ) : (
          <p className="rounded-[var(--control-radius)] border border-dashed border-hairline px-3 py-2 text-[12px] text-muted">
            Isi nomor WhatsApp untuk melihat pratinjau tautan wa.me.
          </p>
        )}

        <Field label="Alamat" htmlFor="field-address">
          <Textarea
            id="field-address"
            value={form.address}
            onChange={(e) => onChange({ address: e.target.value })}
            placeholder="Jl. Kuningan Barat No. 21, Jakarta"
          />
        </Field>

        <Field
          label="Deskripsi singkat"
          hint="Muncul di hero landing bila konten hero kosong."
          htmlFor="field-description"
        >
          <Textarea
            id="field-description"
            value={form.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Lapangan padel indoor berstandar internasional."
          />
        </Field>

        <ImageField
          label="Logo"
          hint="PNG · JPG · WebP, maks 8 MB"
          value={form.logo_url}
          alt={form.name}
          folder="logo"
          tenantName={form.name}
          onChange={(logo_url) => onChange({ logo_url })}
        />

        <div className="flex items-center gap-2 text-xs text-muted">
          <IconGlobe size={14} />
          <span>
            Slug publik: <span className="font-mono">{slug || "—"}</span>
          </span>
        </div>
      </Card.Body>
    </Card>
  );
}
