import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { clsx } from "clsx";
import * as React from "react";
import { fetchSites, type SitePhoto, type SiteStatus, saveSite } from "@/features/site/service";
import { Badge } from "@/shared/Badge";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { type GalleryRow, ImageListField } from "@/shared/ImageDropzone";
import { Field, Input } from "@/shared/Input";
import { IconCheck, IconExternal, IconMapPin } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";
import { SegmentedControl } from "@/shared/SegmentedControl";
import { EmptyState, ErrorState, LoadingState } from "@/shared/States";
import { useToast } from "@/shared/Toast";

const MAX_PHOTOS = 10;

function toRows(photos: SitePhoto[] | undefined): GalleryRow[] {
  return (photos ?? []).map((p, i) => ({ id: `photo-${i}`, url: p.src, alt: p.alt }));
}

export default function SiteFormPage() {
  const { id } = useParams({ strict: false }) as { id?: string };
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast } = useToast();

  const listQ = useQuery({ queryKey: ["sites"], queryFn: fetchSites });
  const site = id ? listQ.data?.find((s) => s.id === id) : undefined;

  const [slug, setSlug] = React.useState("");
  const [name, setName] = React.useState("");
  const [city, setCity] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [status, setStatus] = React.useState<SiteStatus>("active");
  const [photos, setPhotos] = React.useState<GalleryRow[]>([]);
  const initializedFor = React.useRef<string | null>(null);

  // Isi form sekali saat data edit tiba; refetch berikutnya tidak menimpa editan.
  React.useEffect(() => {
    if (!site || initializedFor.current === site.id) return;
    initializedFor.current = site.id;
    setSlug(site.slug);
    setName(site.name);
    setCity(site.city ?? "");
    setAddress(site.address ?? "");
    setPhone(site.phone ?? "");
    setStatus(site.status ?? "active");
    setPhotos(toRows(site.photos));
  }, [site]);

  const save = useMutation({
    mutationFn: () =>
      saveSite(id, {
        slug: slug.trim(),
        name: name.trim(),
        city: city.trim() || undefined,
        address: address.trim() || undefined,
        phone: phone.trim() || undefined,
        status,
        photos: photos
          .filter((p) => p.url.trim())
          .map((p) => ({ src: p.url.trim(), alt: p.alt.trim() })),
      }),
    onSuccess: () => {
      toast({ title: isEdit ? "Cabang diperbarui" : "Cabang ditambahkan", tone: "ok" });
      void qc.invalidateQueries({ queryKey: ["sites"] });
      void navigate({ to: "/sites" });
    },
    onError: (err) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        "Cek slug unik dan nama terisi.";
      toast({ title: "Gagal menyimpan cabang", description: message, tone: "danger" });
    },
  });

  const updatePhoto = (rowId: string, patch: Partial<GalleryRow>) => {
    setPhotos((prev) => prev.map((p) => (p.id === rowId ? { ...p, ...patch } : p)));
  };
  const removePhoto = (rowId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== rowId));
  };

  const photoCount = photos.filter((p) => p.url.trim()).length;
  const mapQuery = [address.trim(), city.trim()].filter(Boolean).join(", ");
  const mapSrcQuery = React.useDeferredValue(mapQuery);
  const mapsUrl = mapQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
    : null;

  if (isEdit && listQ.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4">
        <Card>
          <Card.Body>
            <LoadingState rows={5} />
          </Card.Body>
        </Card>
      </div>
    );
  }

  if (isEdit && listQ.isError) {
    return (
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4">
        <ErrorState onRetry={() => void listQ.refetch()} />
      </div>
    );
  }

  if (isEdit && listQ.isSuccess && !site) {
    return (
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4">
        <EmptyState
          title="Cabang tidak ditemukan"
          hint="Cabang mungkin sudah dihapus atau tautannya salah."
          action={
            <Button variant="secondary" onClick={() => void navigate({ to: "/sites" })}>
              Kembali ke daftar
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4">
      <PageHeader
        title={isEdit ? "Ubah cabang" : "Cabang baru"}
        description="Satu cabang punya jadwal, resource, dan halaman publik sendiri."
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,640px)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card>
            <Card.Header title="Identitas" />
            <Card.Body className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="Nama" required>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Padel Kuningan"
                    autoFocus
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field
                  label="Slug"
                  hint="Dipakai di URL publik; huruf kecil dan tanda hubung."
                  required
                >
                  <div className="flex items-center gap-1.5">
                    <span className="shrink-0 text-[12px] text-muted">facet.app/</span>
                    <Input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="kuningan"
                    />
                  </div>
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Status">
                  <SegmentedControl<SiteStatus>
                    ariaLabel="Status cabang"
                    value={status}
                    onChange={setStatus}
                    options={[
                      { value: "active", label: "Aktif" },
                      { value: "disabled", label: "Nonaktif" },
                    ]}
                  />
                </Field>
              </div>
            </Card.Body>
          </Card>

          <Card>
            <Card.Header title="Lokasi" />
            <Card.Body className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Kota">
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Jakarta"
                  />
                </Field>
                <Field label="Telepon">
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812-…"
                  />
                </Field>
              </div>
              <Field label="Alamat">
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. …"
                />
              </Field>

              {mapsUrl ? (
                <div className="overflow-hidden rounded-[var(--control-radius)] border border-hairline">
                  <iframe
                    title="Pratinjau peta lokasi"
                    src={`https://www.google.com/maps?q=${encodeURIComponent(mapSrcQuery)}&output=embed`}
                    loading="lazy"
                    className="h-44 w-full border-0"
                  />
                  <div className="flex items-center justify-between gap-2 border-t border-hairline bg-control px-3 py-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted">
                      <IconMapPin size={12} className="shrink-0" />
                      <span className="truncate">{mapQuery}</span>
                    </span>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-primary hover:underline"
                    >
                      Buka di Maps
                      <IconExternal size={11} />
                    </a>
                  </div>
                </div>
              ) : (
                <div
                  className={clsx(
                    "flex h-28 flex-col items-center justify-center gap-1 rounded-[var(--control-radius)]",
                    "border border-dashed border-hairline bg-control text-[12px] text-muted",
                  )}
                >
                  <IconMapPin size={18} className="opacity-60" />
                  Isi alamat atau kota untuk melihat peta.
                </div>
              )}
            </Card.Body>
          </Card>

          <Card>
            <Card.Header
              title="Foto"
              action={
                <span className="meta-label font-tabular">
                  {photoCount}/{MAX_PHOTOS}
                </span>
              }
            />
            <Card.Body className="flex flex-col gap-2.5">
              <p className="text-[12px] text-muted">
                Foto pertama jadi sampul. Maks {MAX_PHOTOS} foto, PNG/JPG/WebP.
              </p>
              <ImageListField
                items={photos}
                onChange={updatePhoto}
                onAdd={(row) => setPhotos((prev) => [...prev, row])}
                onRemove={removePhoto}
                onReorder={setPhotos}
                folder={`sites/${slug.trim() || "baru"}`}
                addLabel="Tambah foto"
                max={MAX_PHOTOS}
              />
            </Card.Body>
          </Card>

          <div className="flex items-center justify-end gap-2 pb-2">
            <Button
              variant="ghost"
              onClick={() => void navigate({ to: "/sites" })}
              disabled={save.isPending}
            >
              Batal
            </Button>
            <Button
              onClick={() => save.mutate()}
              disabled={save.isPending || !name.trim() || !slug.trim()}
            >
              {save.isPending ? "Menyimpan…" : isEdit ? "Simpan perubahan" : "Simpan cabang"}
            </Button>
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <Card.Header title="Ringkasan" />
            <Card.Body className="flex flex-col gap-3">
              <div className="rounded-[var(--control-radius)] border border-hairline bg-control px-3.5 py-3">
                <p className="meta-label">Nama</p>
                <p className="mt-1 text-[13px] font-medium text-fg">
                  {name.trim() || "Belum diisi"}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 text-[12px] text-muted">
                <span>Slug</span>
                <span className="truncate font-mono text-xs text-fg">
                  {slug.trim() ? `/${slug.trim()}` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[12px] text-muted">
                <span>Status</span>
                {status === "disabled" ? (
                  <Badge tone="danger">Nonaktif</Badge>
                ) : (
                  <Badge tone="ok">Aktif</Badge>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-hairline-soft pt-2.5 text-[12px] text-muted">
                <span>Foto</span>
                <span className="font-tabular text-fg">
                  {photoCount}/{MAX_PHOTOS}
                </span>
              </div>
            </Card.Body>
          </Card>

          <Card>
            <Card.Header title="Tips" />
            <Card.Body>
              <ul className="flex flex-col gap-2.5 text-[12px] text-muted">
                {[
                  "Slug menjadi alamat publik. Ubah hanya bila perlu—tautan lama ikut berubah.",
                  "Foto pertama dipakai sebagai sampul di halaman publik.",
                  "Isi kota dan alamat agar peta lokasi muncul dan tamu mudah menemukan cabang.",
                  "Cabang Utama tampil lebih dulu di halaman publik.",
                ].map((tip) => (
                  <li key={tip} className="flex gap-2">
                    <IconCheck size={12} className="mt-0.5 shrink-0 text-primary" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card.Body>
          </Card>
        </aside>
      </div>
    </div>
  );
}
