# Modul — Site (cabang)

Kelola cabang tenant. Owner. Satu tenant bisa punya banyak cabang; tiap
cabang punya jadwal, resource, dan halaman publik sendiri.

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/sites` | `src/app/SitesPage.tsx` | list cabang (grid/list) + tombol tambah |
| `/sites/new` | `src/app/SiteFormPage.tsx` | form tambah cabang |
| `/sites/$id/edit` | `src/app/SiteFormPage.tsx` | form ubah cabang (data dari cache `["sites"]`) |

## UI

- Toolbar `ListToolbar`: `SearchInput` (nama/slug/kota/alamat) +
  `SegmentedControl` filter status (`Semua n`/`Aktif n`/`Nonaktif n`/
  `Pending n`) + `ViewToggle` (grid default / list).
- Status tampil dihitung di CMS (tanpa kolom baru di API/DB):
  `status === "disabled"` → Nonaktif (menang atas pending); selain itu, bila
  onboarding belum lengkap (`fetchOnboardingStatus()`: checklist `resource &&
  slot && payment`) → Pending; selain itu → Aktif. Bila onboarding belum
  termuat/gagal, tidak dianggap pending (ikut `status` tersimpan).
- Grid: `MediaCard` + `Thumbnail`. Thumbnail = gradasi token Safir + inisial
  (deterministik dari nama); `src` yang gagal dimuat jatuh ke gradasi, tanpa
  sumber tampil ikon bangunan. Badge kartu: status (Aktif=ok, Nonaktif=danger,
  Pending=warn) + `Utama` bila primary dalam satu baris gap-1.
- List: `Table` (kolom Cabang/Slug/Kota/Alamat/Status/Aksi) dengan thumbnail
  `sm`. Kolom Status berisi `Badge` status + `Utama` bila primary.
- Aksi per baris/kartu muncul saat hover (`HoverActions`): **Ubah** dan
  **Pratinjau** (buka `/{tenant}/{site}` di tab baru; nonaktif bila slug tenant
  belum termuat). Hapus tidak diekspos di UI walau endpoint ada.
- Empty state dibedakan: belum ada cabang vs filter tidak menghasilkan.

## Form halaman

Form tambah/ubah bukan modal, melainkan halaman centered (`max-w-[1000px]`):
kolom form `max-w-[640px]` + kartu **Tips** di samping kanan (turun ke bawah di
layar kecil). Breadcrumb ditangani topbar: `Cabang › {nama} › Edit` (nama dari
cache list; sementara memuat pakai id pendek) dan `Cabang › Create`. `Cabang`
bisa diklik untuk kembali ke list. Halaman cukup `PageHeader`.
Kartu per bagian:

- **Identitas** — Nama, Slug (prefix `safir.id/`), Status (`SegmentedControl`
  Aktif/Nonaktif, ariaLabel "Status cabang"; default `active` saat tambah, ikut
  data saat edit, selalu dikirim di payload).
- **Lokasi** — Kota + Telepon (2 kolom di `sm`), Alamat, dan kotak peta Google
  (`?q=<alamat, kota>&output=embed`, tanpa API key). Bila alamat/kota kosong,
  tampil placeholder. Ada tautan "Buka di Maps".
- **Foto** — `ImageListField` dengan `max={10}`. Foto pertama = sampul. Hanya
  lewat unggahan (`uploadTenantImage`); baris tanpa URL dibuang saat simpan.
  Penghitung `n/10` di header kartu.

Kartu **Tips** (aside) berisi pengingat slug publik, sampul = foto pertama,
peta butuh kota/alamat, dan cabang Utama tampil lebih dulu.

Batal/Simpan di kanan bawah. Sukses → toast + invalidate `["sites"]` + kembali
ke `/sites`. Edit memakai cache list; tidak ada `GET /sites/{id}` di API, jadi
buka langsung `/sites/{id}/edit` akan memuat list dulu.

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/sites` | list cabang |
| POST | `/api/tenant/v1/sites` | buat cabang |
| PUT | `/api/tenant/v1/sites/{id}` | ubah |
| DELETE | `/api/tenant/v1/sites/{id}` | hapus lunak (tidak dipakai UI) |

## Payload

`{slug, name, city?, address?, phone?, status, photos?}`. `status` =
`"active" | "disabled"` (enum; `"pending"` tidak disimpan BE — default
`"active"` saat create, PUT memakai COALESCE sehingga kirim = ubah, tidak
kirim/null = tetap). `photos` = `[{src, alt}]`, maks 10 (validasi server),
selalu array di response; foto pertama = sampul.

## Pratinjau

`fetchTenantSlug()` (`features/content/service`) + `publicSiteUrl(tenantSlug,
siteSlug)` (`lib/public-site`). Dev butuh `VITE_PUBLIC_SITE_URL` (mis.
`http://localhost:3112`).

## Changelog

- 2026-12-17: list pakai `Tr`; kartu **Ringkasan** (nama, slug, status, jumlah foto) di aside form setara BookingFormPage.
- 2026-12-16: field `status` (`active`/`disabled`) di list, payload, dan form
  (SegmentedControl Aktif/Nonaktif di kartu Identitas); filter utama/cabang
  diganti tab status Semua/Aktif/Nonaktif/Pending (pending dihitung dari
  onboarding, nonaktif menang); badge status di kolom Status & kartu grid.

- 2026-12-16: form tambah/ubah jadi halaman (`/sites/new`, `/sites/$id/edit`)
  dengan section identitas/lokasi/foto, kotak peta, galeri maks 10 foto, dan
  kartu Tips di samping (breadcrumb dari topbar).
- 2026-12-16: redesign list — toolbar cari/filter, toggle grid/list, thumbnail,
  aksi hover Ubah/Pratinjau, empty state filter.
- 2026-09-19: dokumentasi modul.
