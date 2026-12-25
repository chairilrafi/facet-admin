import { clsx } from "clsx";
import * as React from "react";
import { twMerge } from "tailwind-merge";
import { uploadTenantImage } from "@/features/content/service";
import { Button } from "@/shared/Button";
import { Dialog } from "@/shared/Dialog";
import { Field, Input } from "@/shared/Input";
import { IconChevronRight, IconPlus, IconTrash, IconUpload } from "@/shared/icons";

/**
 * ImageDropzone — satu komponen untuk SEMUA unggahan gambar di CMS.
 *
 * Kenapa tidak ada input URL:
 *   Kolom "URL foto" memaksa pengguna menyiapkan CDN sebelum bisa mengunggah.
 *   Itu pekerjaan yang tidak ada hubungannya dengan mengelola konten, dan
 *   hasilnya sering URL rusak yang baru terlihat di halaman publik. Berkas
 *   diunggah ke storage tenant, URL-nya diurus komponen ini.
 *
 * Perilaku:
 *   - klik atau tarik-lepas berkas
 *   - validasi jenis + ukuran SEBELUM dikirim, pesan jelas
 *   - unggah satu per satu, progres per kartu, bisa dibatalkan saat antre
 *   - hapus mengosongkan entri; berkas di storage dibiarkan (tidak ada endpoint
 *     hapus objek, dan menghapusnya akan mematikan foto yang mungkin masih
 *     dipakai halaman lain)
 *
 * Semua kegagalan ditampilkan apa adanya. Tidak ada unggahan palsu.
 */

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export function isAcceptedImage(file: File): string | null {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return `Format ${file.type || "tidak dikenal"} tidak didukung. Pakai PNG, JPG, atau WebP.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `Ukuran ${(file.size / 1024 / 1024).toFixed(1)} MB melebihi batas 8 MB.`;
  }
  if (file.size === 0) {
    return "Berkas kosong.";
  }
  return null;
}

/* ------------------------------ drop area -------------------------------- */

export function DropArea({
  onFiles,
  disabled,
  hint,
  compact,
}: {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  hint?: string;
  compact?: boolean;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  // dragenter/dragleave menembak pada anak elemen, jadi hitung kedalaman
  // supaya sorotan tidak berkedip saat kursor melewati teks di dalam.
  const depth = React.useRef(0);

  function pick() {
    if (!disabled) {
      inputRef.current?.click();
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    depth.current = 0;
    setDragging(false);
    if (disabled) {
      return;
    }
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length) {
      onFiles(files);
    }
  }

  return (
    <div className="rounded-[var(--control-radius)]">
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) {
            onFiles(files);
          }
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={pick}
        disabled={disabled}
        onDragEnter={(e) => {
          e.preventDefault();
          depth.current += 1;
          if (!disabled) {
            setDragging(true);
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          e.preventDefault();
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) {
            setDragging(false);
          }
        }}
        onDrop={handleDrop}
        className={twMerge(
          clsx(
            "flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[var(--control-radius)] border border-dashed text-center transition-colors",
            compact ? "px-3 py-4" : "px-4 py-7",
            "border-hairline bg-control hover:border-accent hover:bg-hairline-soft",
            dragging && "border-accent bg-hairline-soft",
            "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-hairline disabled:hover:bg-control",
          ),
        )}
      >
        <IconUpload size={16} className="text-muted" />
        <span className="text-[12px] font-medium text-fg">
          {dragging ? "Lepas berkas di sini" : "Tarik foto ke sini, atau klik untuk pilih"}
        </span>
        <span className="meta-label">{hint ?? "PNG · JPG · WebP, maks 8 MB"}</span>
      </button>
    </div>
  );
}

/* ------------------------------- preview --------------------------------- */

function Preview({ url, alt }: { url: string; alt: string }) {
  // Simpan URL yang gagal, bukan boolean: ganti URL = otomatis coba lagi.
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  const trimmed = url.trim();
  const failed = failedUrl !== null && failedUrl === trimmed;
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-[8px] bg-hairline-soft">
      {trimmed && !failed ? (
        <img
          src={trimmed}
          alt={alt || "Pratinjau gambar"}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setFailedUrl(trimmed)}
        />
      ) : (
        <span className="px-1 text-center text-[9px] leading-tight text-muted">
          {failed ? "Gagal dimuat" : "Belum ada"}
        </span>
      )}
    </div>
  );
}

/* --------------------------- single image field --------------------------- */

/** Satu gambar: logo, atau gambar utama mana pun. */
export function ImageField({
  value,
  alt,
  onChange,
  folder,
  label,
  hint,
  tenantName,
}: {
  value: string;
  alt?: string;
  onChange: (url: string) => void;
  folder: string;
  label: string;
  hint?: string;
  tenantName?: string;
}) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleFiles(files: File[]) {
    const file = files[0];
    if (!file) {
      return;
    }
    const bad = isAcceptedImage(file);
    if (bad) {
      setError(bad);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const result = await uploadTenantImage(file, folder);
      onChange(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unggahan gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-fg">{label}</span>
        <span className="meta-label">{hint ?? "PNG · JPG · WebP"}</span>
      </div>

      {value.trim() ? (
        <div className="flex items-center gap-2.5 rounded-[var(--control-radius)] border border-hairline bg-control p-2.5">
          <div className="h-14 w-14 shrink-0">
            <Preview url={value} alt={alt ?? label} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="truncate text-[12px] text-muted">
              {alt || tenantName || "Gambar terunggah"}
            </span>
            <div className="flex flex-wrap gap-2">
              <DropAreaInline onFiles={handleFiles} disabled={busy} />
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  setError(null);
                  onChange("");
                }}
                leadingIcon={<IconTrash size={12} />}
              >
                Hapus
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <DropArea onFiles={handleFiles} disabled={busy} hint={hint} />
      )}

      {busy ? <span className="meta-label">Mengunggah…</span> : null}
      {error ? (
        <p role="alert" className="text-[12px] text-[var(--status-danger-fg)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Tombol kecil "Ganti" yang ikut aturan drop area. */
function DropAreaInline({
  onFiles,
  disabled,
}: {
  onFiles: (f: File[]) => void;
  disabled?: boolean;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) {
            onFiles(files);
          }
          e.target.value = "";
        }}
      />
      <Button
        size="sm"
        variant="secondary"
        disabled={disabled}
        onClick={() => ref.current?.click()}
        leadingIcon={<IconUpload size={12} />}
      >
        Ganti
      </Button>
    </>
  );
}

/* ---------------------------- gallery manager ---------------------------- */

export interface GalleryRow {
  id: string;
  url: string;
  alt: string;
}

/**
 * ImageListField — galeri ala Airbnb / Apple Photos:
 *   - empty state dropzone besar; saat terisi berubah jadi tile `+ Tambah foto` di grid
 *   - tanpa input alt di bawah kartu; klik foto untuk lightbox preview + edit caption
 *   - drag-and-drop & tombol panah untuk atur urutan (bila `onReorder` diberikan)
 *   - tanpa kartu kosong tanpa URL
 */
export function ImageListField({
  items,
  onChange,
  folder,
  addLabel,
  onAdd,
  onRemove,
  onReorder,
  max,
}: {
  items: GalleryRow[];
  onChange: (id: string, patch: Partial<GalleryRow>) => void;
  folder: string;
  addLabel: string;
  onAdd: (row: GalleryRow) => void;
  onRemove: (id: string) => void;
  /** Dipanggil dengan urutan baru saat foto digeser / dipindah. */
  onReorder?: (next: GalleryRow[]) => void;
  /** Batas jumlah foto ber-URL; kosong = tanpa batas. */
  max?: number;
}) {
  const [pending, setPending] = React.useState<{ id: string; name: string }[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [notice, setNotice] = React.useState<string | null>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [overId, setOverId] = React.useState<string | null>(null);
  const [tileOver, setTileOver] = React.useState(false);
  const [replacing, setReplacing] = React.useState(false);
  const addInputRef = React.useRef<HTMLInputElement>(null);
  const replaceInputRef = React.useRef<HTMLInputElement>(null);

  const filled = items.filter((item) => item.url.trim()).length;
  const atMax = max !== undefined && filled >= max;
  const selectedIndex = selectedId ? items.findIndex((it) => it.id === selectedId) : -1;
  const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null;

  function moveItem(fromIndex: number, toIndex: number) {
    if (!onReorder || fromIndex === toIndex) return;
    if (toIndex < 0 || toIndex >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onReorder(next);
  }

  async function handleFiles(files: File[]) {
    setNotice(null);
    const slots = max === undefined ? files.length : Math.max(0, max - filled - pending.length);
    const accepted = files.slice(0, slots);
    if (files.length > accepted.length) {
      setNotice(`Maksimal ${max} foto. ${files.length - accepted.length} berkas dilewati.`);
    }
    let rejected = 0;
    for (const file of accepted) {
      const bad = isAcceptedImage(file);
      if (bad) {
        rejected += 1;
        setErrors((prev) => ({ ...prev, [file.name]: bad }));
        continue;
      }
      const rowId = `foto-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setPending((prev) => [...prev, { id: rowId, name: file.name }]);
      try {
        const result = await uploadTenantImage(file, folder);
        onAdd({
          id: rowId,
          url: result.url,
          alt: file.name
            .replace(/\.[^.]+$/, "")
            .replace(/[-_]+/g, " ")
            .trim(),
        });
      } catch (err) {
        setErrors((prev) => ({
          ...prev,
          [file.name]: err instanceof Error ? err.message : "Unggahan gagal.",
        }));
      } finally {
        setPending((prev) => prev.filter((p) => p.id !== rowId));
      }
    }
    if (rejected > 0) {
      const skipped = `${rejected} berkas dilewati karena format atau ukuran tidak sesuai.`;
      setNotice((prev) => (prev ? `${prev} ${skipped}` : skipped));
    }
  }

  async function handleReplaceFile(file: File | undefined) {
    if (!file || !selectedItem) return;
    const bad = isAcceptedImage(file);
    if (bad) {
      setErrors((prev) => ({ ...prev, [file.name]: bad }));
      return;
    }
    setReplacing(true);
    try {
      const result = await uploadTenantImage(file, folder);
      onChange(selectedItem.id, { url: result.url });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [file.name]: err instanceof Error ? err.message : "Unggahan gagal.",
      }));
    } finally {
      setReplacing(false);
    }
  }

  const failed = Object.entries(errors);
  const showEmptyDropzone = items.length === 0 && pending.length === 0;

  return (
    <div className="flex flex-col gap-3">
      {failed.length > 0 ? (
        <div
          role="alert"
          className="rounded-[var(--control-radius)] border border-[var(--status-danger-bg)] bg-[var(--status-danger-bg)]/40 px-3 py-2 text-[12px] text-[var(--status-danger-fg)]"
        >
          {failed.map(([name, msg]) => (
            <p key={name}>
              <strong>{name}</strong>: {msg}
            </p>
          ))}
        </div>
      ) : null}

      {notice ? <p className="meta-label">{notice}</p> : null}

      {showEmptyDropzone ? (
        <DropArea
          onFiles={handleFiles}
          disabled={atMax}
          hint="Tarik beberapa foto sekaligus · PNG, JPG, atau WebP maks 8 MB"
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {items.map((item, index) => {
            const isDragging = dragId === item.id;
            const isOver = overId === item.id && dragId !== null && dragId !== item.id;
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: HTML5 drag-and-drop reorder tile
              <div
                key={item.id}
                draggable={Boolean(onReorder)}
                onDragStart={(e) => {
                  setDragId(item.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", item.id);
                }}
                onDragOver={(e) => {
                  if (!onReorder || !dragId) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (overId !== item.id) setOverId(item.id);
                }}
                onDragLeave={() => {
                  if (overId === item.id) setOverId(null);
                }}
                onDrop={(e) => {
                  if (!onReorder || !dragId) return;
                  e.preventDefault();
                  const fromIdx = items.findIndex((it) => it.id === dragId);
                  moveItem(fromIdx, index);
                  setDragId(null);
                  setOverId(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setOverId(null);
                }}
                className={clsx(
                  "group relative aspect-[4/3] w-full overflow-hidden rounded-[12px] border bg-hairline-soft transition-[transform,opacity,box-shadow,border-color] duration-[var(--dur-fast)] ease-soft",
                  isDragging && "scale-[0.98] opacity-45",
                  isOver
                    ? "border-primary ring-2 ring-primary/35"
                    : "border-hairline-soft hover:border-hairline hover:shadow-[var(--shadow-ambient)]",
                )}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  aria-label={`Lihat & atur foto ${index + 1}`}
                  className="block h-full w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  <Preview url={item.url} alt={item.alt} />
                </button>

                {/* Badge urutan / Utama */}
                <span
                  className={clsx(
                    "pointer-events-none absolute left-2 top-2 rounded-[var(--pill-radius)] px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm",
                    index === 0
                      ? "bg-black/70 text-white"
                      : "bg-black/45 font-tabular text-white/95",
                  )}
                >
                  {index === 0 ? "Utama" : `#${index + 1}`}
                </span>

                {/* Tombol hapus cepat saat hover */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(item.id);
                    if (selectedId === item.id) setSelectedId(null);
                  }}
                  aria-label={`Hapus foto ${index + 1}`}
                  title="Hapus foto"
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-sm transition-[opacity,background-color] duration-[var(--dur-fast)] ease-soft hover:bg-[var(--status-danger-fg)] focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <IconTrash size={12} />
                </button>

                {/* Caption peek di bawah saat hover */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent px-2.5 pb-2 pt-5 opacity-0 transition-opacity duration-[var(--dur-fast)] ease-soft group-hover:opacity-100">
                  <p className="truncate text-[10.5px] font-medium text-white">
                    {item.alt.trim() || "Klik untuk tambah caption"}
                  </p>
                </div>
              </div>
            );
          })}

          {/* Skeleton tile saat upload */}
          {pending.map((p) => (
            <div
              key={p.id}
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 rounded-[12px] border border-hairline-soft bg-hairline-soft/70 px-3 text-center"
            >
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
              <span className="truncate text-[10.5px] font-medium text-muted">Mengunggah…</span>
            </div>
          ))}

          {/* Tile upload inline di dalam grid */}
          {!atMax ? (
            <>
              <input
                ref={addInputRef}
                type="file"
                multiple
                accept={IMAGE_TYPES.join(",")}
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (files.length) void handleFiles(files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => addInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setTileOver(true);
                }}
                onDragLeave={() => setTileOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setTileOver(false);
                  const files = Array.from(e.dataTransfer.files ?? []);
                  if (files.length) void handleFiles(files);
                }}
                className={clsx(
                  "flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 rounded-[12px] border border-dashed px-3 text-center transition-[border-color,background-color,color] duration-[var(--dur-fast)] ease-soft",
                  tileOver
                    ? "border-primary bg-[var(--status-info-bg)]/50 text-primary"
                    : "border-hairline bg-control/60 text-muted hover:border-primary/60 hover:bg-control hover:text-fg",
                )}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-hairline-soft">
                  <IconPlus size={15} />
                </span>
                <span className="text-[12px] font-medium">{addLabel}</span>
                <span className="text-[10px] opacity-75">Klik atau tarik foto</span>
              </button>
            </>
          ) : null}
        </div>
      )}

      {/* Lightbox preview & edit caption */}
      <Dialog
        open={selectedItem !== null}
        onClose={() => setSelectedId(null)}
        size="lg"
        title={
          selectedIndex >= 0
            ? selectedIndex === 0
              ? "Foto utama"
              : `Foto #${selectedIndex + 1} dari ${items.length}`
            : "Pratinjau foto"
        }
      >
        {selectedItem ? (
          <div className="flex flex-col gap-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px] border border-hairline-soft bg-hairline-soft">
              <Preview url={selectedItem.url} alt={selectedItem.alt} />
              {onReorder && items.length > 1 ? (
                <>
                  <button
                    type="button"
                    disabled={selectedIndex === 0}
                    onClick={() => moveItem(selectedIndex, selectedIndex - 1)}
                    aria-label="Geser ke kiri"
                    className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75 disabled:opacity-25"
                  >
                    <IconChevronRight size={16} className="rotate-180" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex === items.length - 1}
                    onClick={() => moveItem(selectedIndex, selectedIndex + 1)}
                    aria-label="Geser ke kanan"
                    className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75 disabled:opacity-25"
                  >
                    <IconChevronRight size={16} />
                  </button>
                </>
              ) : null}
            </div>

            <Field
              label="Caption / teks alternatif"
              tooltip="Deskripsi singkat isi foto untuk membantu pencarian Google dan pembaca layar."
            >
              <Input
                value={selectedItem.alt}
                onChange={(e) => onChange(selectedItem.id, { alt: e.target.value })}
                placeholder="Contoh: Lapangan indoor Padel A saat sore hari"
              />
            </Field>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline-soft pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={replaceInputRef}
                  type="file"
                  accept={IMAGE_TYPES.join(",")}
                  className="sr-only"
                  onChange={(e) => {
                    void handleReplaceFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={replacing}
                  leadingIcon={<IconUpload size={12} />}
                  onClick={() => replaceInputRef.current?.click()}
                >
                  {replacing ? "Mengunggah…" : "Ganti foto"}
                </Button>
                {onReorder && selectedIndex > 0 ? (
                  <Button size="sm" variant="secondary" onClick={() => moveItem(selectedIndex, 0)}>
                    Jadikan utama
                  </Button>
                ) : null}
              </div>

              <Button
                size="sm"
                variant="danger"
                leadingIcon={<IconTrash size={12} />}
                onClick={() => {
                  onRemove(selectedItem.id);
                  setSelectedId(null);
                }}
              >
                Hapus
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
