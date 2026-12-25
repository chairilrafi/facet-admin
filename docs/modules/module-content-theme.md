# Modul — Konten & tema

Editor konten landing per section + tema tenant. Owner.

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/content` | `src/app/ContentThemePage.tsx` | Tab `Konten section`, `Section Lanjutan`, dan `Tema & SEO` (global/site) |
| — | `src/features/content/AdvancedSectionEditors.tsx` | Editor modular untuk 5 section opsional |
| — | `src/features/content/model.ts` | Tipe, parser, serializer, dan validasi longgar untuk 12 section |
| — | `src/features/content/service.ts` | Fetch/save tema & seluruh section beserta flag `enabled` |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/theme` | tema (`?site_id=`) |
| PUT | `/api/tenant/v1/theme` | ubah tema |
| GET | `/api/tenant/v1/content` | semua section (`?site_id=`) |
| PUT | `/api/tenant/v1/content` | ubah satu section (`{ section, data, enabled }`) |
| GET | `/api/tenant/v1/sites` | pilihan site |

## Tema & preset

- Theme: `{ template_id, primary_color, font, logo_url }`.
- Pilihan font (sinkron dengan `safir-web`): `Plus Jakarta Sans`, `Lora`, `Playfair Display`, `Manrope`, `Inter`.
- Preset template:
  - `sporty`: `#16A34A`, `Plus Jakarta Sans`
  - `wellness`: `#7D8F73`, `Lora`
  - `clinical`: `#0EA5E9`, `Manrope`

## Section konten (12 section)

Section inti (tab **Konten section** & **Tema & SEO**):

- `hero`: `{ eyebrow?, title, subtitle, cta_text?, wa_label?, hero_art? }`
- `harga`: `{ mata_uang?, per_jam?, unit_label?, split_capacity?, duration_min?, hold_minutes?, payment_note? }`
- `jadwal`: `{ days: { mon..sun: { open, close, closed } } }`
- `fasilitas`: `{ items: [{ judul, deskripsi?, ikon? }] }`
- `galeri`: `{ photos: [{ src, alt }] }`
- `faq`: `{ items: [{ q, a }] }`
- `seo`: `{ title, desc, description, vertical? }` (`padel` | `yoga` | `pilates` | `clinic` | `other`)

Section opsional (tab **Section Lanjutan**, masing-masing punya toggle `enabled` & mendukung daftar kosong `[]`):

- `instruktur`: `{ note?, items: [{ nama, peran, bio, foto_url?, urutan? }] }`
- `kelas`: `{ note?, items: [{ nama, durasi_menit, level, deskripsi, intensitas (1..5), harga (>=0), unggulan? }] }`
- `testimoni`: `{ rating_avg? (0..5), rating_count? (>=0), items: [{ kutipan, nama, inisial?, bergabung_sejak?, cabang?, jumlah_sesi?, rating? (1..5) }] }`
- `kebijakan`: `{ items: [{ nomor?, judul, isi }] }`
- `panduan_pemula`: `{ eyebrow?, judul?, langkah: [{ nomor?, judul, deskripsi }], keamanan?: string[] }`

Validasi bersifat longgar agar tenant minimal tidak diblokir saat menyimpan; hanya item malformed (mis. kehilangan `judul`/`nama`/`kutipan`/`src`/`q`/`a` atau angka di luar rentang) yang ditolak.

Section tanpa `site_id` berlaku sebagai default tenant; penulisan dengan `site_id` menimpa khusus site tersebut.

## Changelog

- 2026-12-22: sinkron font & preset template (`sporty`/`wellness`/`clinical`), tambah field opsional (`hero.eyebrow`/`cta_text`/`wa_label`, `harga.*`, `seo.vertical`), longgarkan validasi, tambah tab `Section Lanjutan` untuk `instruktur`, `kelas`, `testimoni`, `kebijakan`, `panduan_pemula` beserta toggle `enabled`.
- 2026-09-19: dokumentasi modul.
