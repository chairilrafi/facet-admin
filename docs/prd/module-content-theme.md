# PRD — Modul Konten & Tema

Konten landing per section (JSONB) dan tema per tenant/site. Dashboard
mengedit naskah landing dan tema, dengan pratinjau langsung.

---

## Endpoint

### SUDAH ADA `GET /api/tenant/v1/content`

Query: `?site_id=` (opsional).

```json
{
  "items": [
    { "section": "hero", "data": { "title": "Main padel tanpa ribet", "subtitle": "..." }, "enabled": true },
    { "section": "jadwal", "data": { "note": "Slot dibuka H-7 mulai 06.00." }, "enabled": true },
    { "section": "harga", "data": { "note": "Mulai Rp200.000 per jam." }, "enabled": true },
    { "section": "galeri", "data": { "items": ["foto-1.jpg", "foto-2.jpg"] }, "enabled": false },
    { "section": "faq", "data": { "items": [{ "q": "Bisa reschedule?", "a": "Bisa, H-1." }] }, "enabled": true },
    { "section": "seo", "data": { "title": "...", "description": "..." }, "enabled": true }
  ]
}
```

Section yang valid: `hero`, `jadwal`, `harga`, `galeri`, `faq`, `seo`.

Catatan pewarisan: bila `site_id` diberikan dan site tersebut tidak punya
section tertentu, backend mengembalikan konten level tenant
(`site_id IS NULL`) sebagai fallback. Ini sudah berjalan dan **harus
dipertahankan**.

### SUDAH ADA `PUT /api/tenant/v1/content`

Query: `?site_id=` (opsional).

```json
{ "section": "hero", "data": { "title": "...", "subtitle": "..." }, "enabled": true }
```

Response: objek section terbaru.

Dashboard mengirim seluruh 6 section secara berurutan saat menyimpan.

### SUDAH ADA `GET /api/tenant/v1/theme`

```json
{ "template_id": "sporty", "primary_color": "#16a34a", "font": "Plus Jakarta Sans", "logo_url": null }
```

### SUDAH ADA `PUT /api/tenant/v1/theme`

```json
{ "template_id": "sporty", "primary_color": "#16a34a", "font": "Plus Jakarta Sans", "logo_url": null }
```

Validasi: `template_id` enum `sporty|clinical|wellness`,
`primary_color` format `#rrggbb`.

---

## Bentuk `data` per section

Kontrak ini yang diharapkan `safir-web` untuk render. Backend menyimpan
sebagai JSONB (fleksibel), tetapi frontend kedua sisi harus menyepakati bentuk:

| Section | Bentuk `data` |
| --- | --- |
| `hero` | `{ "title": string, "subtitle": string }` |
| `jadwal` | `{ "note": string }` |
| `harga` | `{ "note": string }` |
| `galeri` | `{ "items": string[] }` (URL gambar) |
| `faq` | `{ "items": [{ "q": string, "a": string }] }` atau `string[]` |
| `seo` | `{ "title": string, "description": string }` |

Dashboard menyimpan galeri sebagai array URL (dipisah baris di UI) dan FAQ
sebagai JSON array.

---

## Yang perlu ditambahkan

### PERLU DITAMBAH Dukungan `site_id` pada semua section

Sudah didukung secara pewarisan, tetapi pastikan **penulisan** ke section
mana pun dengan `?site_id=` bekerja (bukan hanya `hero`/`harga`).

### VERIFIKASI Invalidate cache

Setiap `PUT` harus meng-invalidate cache `content:{tenant}:{site}` dan
`theme:{tenant}` (sudah ada). Pastikan juga invalidate varian tanpa `site_id`.

---

## Tampilan dashboard

Halaman `/content`:

- Selector cabang di header (default: level tenant)
- Tiga tab:
  1. **Umum** — hero title/subtitle, catatan harga, catatan jadwal + pratinjau hero
  2. **Section lain** — galeri (satu URL per baris), FAQ (JSON array), SEO
  3. **Theme** — pilihan template (segmented), warna primer (color picker +
     input hex), font (dropdown), logo URL
- Satu tombol "Simpan perubahan" di kanan bawah yang menyimpan tema + semua section
- Pratinjau hero memakai warna & font terpilih secara langsung

Pratinjau memakai warna/font dari form, bukan dari CSS dashboard (dashboard
tetap Safir — lihat `safir-cms/DESIGN.md`).

---

## Acceptance criteria

- [ ] `GET /content` mengembalikan 6 section dengan bentuk `data` di atas
- [ ] `GET /content?site_id=` mewarisi konten tenant bila site belum punya
- [ ] `PUT /content` menerima section apa pun dengan `?site_id=`
- [ ] `PUT /theme` memvalidasi `template_id` dan `primary_color`
- [ ] Setelah `PUT`, `GET` mengembalikan nilai terbaru (cache ter-invalidate)
- [ ] `GET` publik `/{tenant}/{site}/content` memakai pewarisan yang sama

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | Bentuk `data` per section disepakati dengan `safir-web` | perlu konfirmasi |
| 2 | Penulisan semua section dengan `?site_id=` | verifikasi |
| 3 | Invalidate cache varian `site_id` | verifikasi |

---

## Changelog

- 2026-09-17: dokumen awal.
