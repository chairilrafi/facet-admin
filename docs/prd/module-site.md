# PRD — Modul Site (Cabang)

Multi-cabang per tenant. Setiap cabang punya jadwal, harga, resource, dan
halaman publik sendiri. Slug unik per tenant. `tenant_id` diambil dari JWT.

---

## Endpoint

### SUDAH ADA `GET /api/tenant/v1/sites`

```json
{
  "items": [
    {
      "id": "uuid",
      "tenant_id": "uuid",
      "slug": "kuningan",
      "name": "Padel Kuningan",
      "address": "Jl. Kuningan Barat No. 21",
      "city": "Jakarta Selatan",
      "phone": "0812-1111-2222",
      "is_primary": true,
      "created_at": "2026-02-19T09:00:00+07:00"
    }
  ],
  "total": 3
}
```

`resource_count` opsional; dashboard belum menampilkannya.

### SUDAH ADA `POST /api/tenant/v1/sites`

```json
{
  "slug": "senopati",
  "name": "Padel Senopati",
  "city": "Jakarta Selatan",
  "address": "Jl. Senopati Raya No. 8",
  "phone": "0812-3333-4444",
  "is_primary": false
}
```

Validasi: `slug` dan `name` wajib; `slug` unik per tenant (konflik `409`);
`slug` hanya `[a-z0-9-]`.

### PERLU DITAMBAH `PUT /api/tenant/v1/sites/{id}`

Semua field opsional (partial update). Response: objek site terbaru.

```json
{
  "slug": "senopati-2",
  "name": "Padel Senopati",
  "city": "Jakarta Selatan",
  "address": "Jl. Senopati Raya No. 10",
  "phone": "0812-3333-4444",
  "is_primary": false
}
```

Aturan `is_primary`: bila diset `true`, site lain milik tenant yang sama
otomatis menjadi `false` (hanya satu site utama per tenant).

### PERLU DITAMBAH `DELETE /api/tenant/v1/sites/{id}`

Soft delete. Response: `{ "deleted": true }`.

Tolak dengan `409` bila site masih punya resource/slot/booking aktif:

```json
{ "success": false, "code": 409, "message": "Cabang masih memiliki resource aktif." }
```

Bila site yang dihapus adalah `is_primary`, backend memilih site utama
pengganti (mis. yang tertua) atau mengosongkan `is_primary`.

---

## Endpoint console

`GET /api/console/v1/sites?tenant_id=` sudah ada. Tidak ada perubahan.

---

## Tampilan dashboard

Halaman `/sites`:

- Tombol "Tambah cabang" membuka dialog: Slug, Nama, Kota, Telepon, Alamat
- Kolom: Nama, Slug (mono), Kota, Alamat, Status (Utama/Cabang), Aksi
- Aksi: Ubah (dialog sama, mode edit), Hapus (konfirmasi)
- Empty state: "Belum ada cabang"

Dialog form dipakai ulang untuk create dan edit.

---

## Acceptance criteria

- [ ] `GET` mengembalikan semua site tenant (termasuk non-primary)
- [ ] `POST` menolak slug duplikat per tenant dengan `409`
- [ ] `PUT` melakukan partial update dan mengembalikan objek terbaru
- [ ] `PUT` menjaga invariant "satu site utama per tenant"
- [ ] `DELETE` menolak bila masih ada resource/slot/booking aktif (`409`)
- [ ] `DELETE` memindahkan/mengosongkan `is_primary` bila perlu
- [ ] Semua endpoint tenant-scoped: site milik tenant lain tidak bisa diubah

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | `PUT /api/tenant/v1/sites/{id}` | perlu ditambah |
| 2 | `DELETE /api/tenant/v1/sites/{id}` | perlu ditambah |
| 3 | Invariant `is_primary` saat update | perlu ditambah |
| 4 | Tolak hapus bila masih ada resource aktif | perlu ditambah |

---

## Changelog

- 2026-09-17: dokumen awal.
