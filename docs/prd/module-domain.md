# PRD — Modul Domain

Custom domain per tenant. Dibuat `pending`, menjadi `active` setelah pemilik
mengarahkan CNAME ke platform dan verifikasi dijalankan.

---

## Endpoint

### SUDAH ADA `GET /api/tenant/v1/domains`

```json
{
  "items": [
    {
      "id": "uuid",
      "tenant_id": "uuid",
      "domain": "padelkuningan.id",
      "status": "active",
      "verified_at": "2026-03-20T10:00:00+07:00",
      "created_at": "2026-03-19T10:00:00+07:00"
    }
  ],
  "total": 1
}
```

Filter: `?status=` (opsional).

### SUDAH ADA `POST /api/tenant/v1/domains`

```json
{ "domain": "padelkuningan.id" }
```

Validasi:

- `domain` wajib, FQDN valid, tanpa skema (`http://`) dan tanpa path.
- Unik global (konflik dengan tenant lain): `409`.
- Status awal `pending`.

Response: objek domain terbaru.

### SUDAH ADA `POST /api/tenant/v1/domains/{domain}/verify`

Menjalankan pemeriksaan DNS lalu set `status=active` + `verified_at=now()`.

Gagal verifikasi (CNAME belum benar): `422` atau `400` dengan
`message` seperti `"CNAME belum mengarah ke cname.chairil.net."`

Response: objek domain terbaru.

Catatan: path memakai domain sebagai segmen, jadi frontend melakukan
`encodeURIComponent`. Pastikan backend men-decode.

### SUDAH ADA `DELETE /api/tenant/v1/domains/{domain}`

Response: `{ "deleted": true }`.

### SUDAH ADA `GET /api/console/v1/domains`

Saat ini di-mount dengan middleware `RequireTenant`. Untuk console seharusnya
superadmin bisa melihat **semua** domain lintas tenant.

Query: `?tenant_id=&status=`.

### SUDAH ADA `POST /api/console/v1/domains/{domain}/verify`

Sama seperti versi tenant, untuk moderasi superadmin.

---

## Yang perlu ditambahkan

### PERUBAHAN Lepas `RequireTenant` dari console domains

`RequireTenant` didesain untuk owner/staff dan membutuhkan `tenant_id` di JWT.
Superadmin punya `tenant_id = null`, sehingga berpotensi ditolak.

Yang dibutuhkan: console domains dapat diakses superadmin lintas tenant
(seperti endpoint console lain yang memakai `RequireSuperAdmin` saja).

### PERLU DITAMBAH Pencatatan langkah DNS (nice-to-have)

Agar dashboard bisa menampilkan instruksi dinamis, sertakan target CNAME:

```json
{ "cname_target": "cname.chairil.net" }
```

Bisa level konfigurasi global, tidak harus per domain.

---

## Tampilan dashboard

Halaman `/domains`:

- Tombol "Tambah domain" membuka dialog input domain
- Kolom: Domain (mono), Status, Terverifikasi, Aksi
- Badge: `active` hijau, `pending` kuning
- Aksi: Verifikasi (hanya bila belum aktif), Hapus (konfirmasi)
- Keterangan di header: arahkan CNAME ke `cname.chairil.net`;
  `slug.safir.id` selalu aktif sebagai fallback
- Empty state: "Belum ada domain"

---

## Acceptance criteria

- [ ] `POST` menolak domain duplikat lintas tenant dengan `409`
- [ ] `POST` menormalisasi input (lowercase, buang skema/path) atau menolaknya dengan `400`
- [ ] `verify` benar-benar memeriksa DNS, bukan hanya mengubah status
- [ ] `verify` gagal mengembalikan `message` yang layak ditampilkan
- [ ] `DELETE` aman untuk domain yang sudah tidak ada (`404` atau idempoten)
- [ ] Console domains bisa diakses superadmin lintas tenant
- [ ] Path domain di-decode dengan benar (karena di-encode frontend)

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | Console domains tanpa `RequireTenant` | perlu diubah |
| 2 | Filter `tenant_id`, `status` di console list | verifikasi |
| 3 | `cname_target` di respons (nice-to-have) | perlu ditambah |
| 4 | Verifikasi DNS nyata (bukan stub) | verifikasi |

---

## Changelog

- 2026-09-17: dokumen awal.
