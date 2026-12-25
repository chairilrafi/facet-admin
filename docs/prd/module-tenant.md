# PRD — Modul Tenant (Console)

Superadmin mengelola pelanggan platform: daftar, detail, buat, setujui,
suspend, dan hapus. Tenant baru otomatis di-seed (site utama + tema + konten).

---

## Endpoint

### SUDAH ADA `GET /api/console/v1/tenants`

Query: `?status=&q=&limit=&offset=`

Response:

```json
{
  "items": [
    {
      "id": "uuid",
      "slug": "padel-kuningan",
      "name": "Padel Kuningan",
      "vertical": "padel",
      "status": "active",
      "template_id": "sporty",
      "site_count": 3,
      "resource_count": 8,
      "created_at": "2026-02-19T09:00:00+07:00"
    }
  ],
  "total": 6
}
```

Field tambahan yang **dipakai dashboard** (belum ada di API saat ini):

| Field | Dipakai untuk |
| --- | --- |
| `site_count` | kolom "Cabang" di tabel console |
| `resource_count` | kolom "Resources" di tabel console |

Bila mahal dihitung, boleh `null` — dashboard menampilkan `-`.

### SUDAH ADA `GET /api/console/v1/tenants/{id}`

Detail satu tenant. Response: objek tenant (bentuk sama seperti item di atas).

### SUDAH ADA `POST /api/console/v1/tenants/{id}/approve`

Setujui trial. Body opsional `{ "status": "active" }` (default `active`).
Response: objek tenant terbaru.

Status yang diterima: `trial`, `active`, `suspended`.

**Perhatian**: dashboard saat ini memakai endpoint ini untuk approve. Untuk
suspend dibutuhkan endpoint terpisah (lihat delta).

### SUDAH ADA `POST /api/console/v1/tenants`

Buat tenant baru + auto-seed.

```json
{
  "name": "Padel Bandung",
  "slug": "padel-bandung",
  "vertical": "padel",
  "template_id": "sporty",
  "owner_email": "owner@padelbandung.id"
}
```

Validasi: `name` dan `slug` wajib, `vertical` salah satu dari
`padel|clinic|pilates|other`, `slug` unik (konflik `409`).

### SUDAH ADA `DELETE /api/console/v1/tenants/{id}`

Soft delete. Response: `{ "deleted": true }` atau objek tenant.

---

## Yang perlu ditambahkan

### PERLU DITAMBAH `PUT /api/console/v1/tenants/{id}`

Untuk mengubah `name`, `vertical`, `template_id`, dan (idealnya) `status`.

```json
{ "name": "Padel Kuningan", "vertical": "padel", "template_id": "sporty" }
```

Response: objek tenant terbaru.

### PERLU DITAMBAH `POST /api/console/v1/tenants/{id}/suspend`

Set status `suspended`. Alternatif: perluas endpoint `approve` agar menerima
`{ "status": "trial" | "active" | "suspended" }` — dashboard hanya perlu satu
endpoint untuk semua transisi status.

Response: objek tenant terbaru.

---

## Tampilan dashboard

Halaman `/console/tenants`:

- Filter segmented: Semua / Trial (jumlah) / Aktif (jumlah) / Suspended
- Kolom: Nama, Slug, Vertikal, Cabang, Resources, Status, Aksi
- Badge status: `active` hijau, `trial` kuning, `suspended` merah
- Aksi per baris: Approve (bila bukan `active`), Hapus (konfirmasi dialog)

Halaman `/console/overview` memakai `GET /tenants` untuk KPI
(total tenant, trial menunggu, aktif).

---

## Acceptance criteria

- [ ] `GET /tenants` mendukung `status`, `q`, `limit`, `offset`
- [ ] List menyertakan `site_count` dan `resource_count` (atau `null`)
- [ ] `POST /tenants` menolak slug duplikat dengan `409` + `message` Indonesia
- [ ] `approve` dapat menetapkan `active` maupun `suspended`
- [ ] `DELETE` soft delete dan tidak menghapus data terkait secara permanen
- [ ] Semua mutasi mengembalikan objek tenant terbaru

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | `site_count`, `resource_count` di respons list | perlu ditambah |
| 2 | `PUT /tenants/{id}` untuk ubah name/vertical/template | perlu ditambah |
| 3 | Suspend tenant (endpoint atau perluas approve) | perlu ditambah |
| 4 | Filter `status`, `q`, `limit`, `offset` | verifikasi |

---

## Changelog

- 2026-09-17: dokumen awal.
