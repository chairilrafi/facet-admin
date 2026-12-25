# PRD — Modul Resource

Unit yang bisa dipesan: lapangan, dokter, ruangan, atau kelas. Kapasitas dan
durasi menjadi acuan generate slot; harga menjadi total booking.

---

## Endpoint

### SUDAH ADA `GET /api/tenant/v1/resources`

```json
{
  "items": [
    {
      "id": "uuid",
      "tenant_id": "uuid",
      "site_id": "uuid",
      "type": "court",
      "name": "Lapangan 1",
      "capacity": 4,
      "duration_min": 60,
      "price": 250000,
      "is_active": true,
      "created_at": "2026-02-19T09:00:00+07:00"
    }
  ],
  "total": 8
}
```

Filter yang dibutuhkan dashboard: `?site_id=`, `?type=`, `?is_active=`.

`is_active` belum ada di API saat ini; dashboard memakainya untuk kolom status.
Bila belum tersedia, dashboard menampilkan "Aktif".

### SUDAH ADA `POST /api/tenant/v1/resources`

```json
{
  "site_id": "uuid",
  "type": "court",
  "name": "Lapangan 4",
  "capacity": 4,
  "duration_min": 60,
  "price": 250000
}
```

Validasi: `site_id` wajib dan milik tenant yang sama (`403` bila bukan),
`type` enum, `name` wajib, `capacity >= 1`, `duration_min >= 1`, `price >= 0`.
Konflik nama dalam site yang sama: `409`.

### PERLU DITAMBAH `PUT /api/tenant/v1/resources/{id}`

Partial update. Field: `site_id`, `type`, `name`, `capacity`, `duration_min`,
`price`, `is_active`. Response: objek terbaru.

Catatan: mengubah `capacity` tidak mengubah slot yang sudah digenerate.
Sediakan opsi `?regenerate_slots=true` atau dokumentasikan bahwa perubahan
hanya berlaku untuk generate berikutnya.

### PERLU DITAMBAH `DELETE /api/tenant/v1/resources/{id}`

Soft delete. Response: `{ "deleted": true }`.

Tolak `409` bila masih ada slot/booking aktif:

```json
{ "success": false, "code": 409, "message": "Resource masih memiliki jadwal aktif." }
```

---

## Tampilan dashboard

Halaman `/resources`:

- Tombol "Tambah resource" membuka dialog: Cabang, Tipe, Nama, Kapasitas,
  Durasi (menit), Harga
- Kolom: Nama, Cabang, Tipe, Kapasitas, Durasi, Harga, Status, Aksi
- Label tipe: court=Lapangan, doctor=Dokter, room=Ruangan, class=Kelas
- Harga diformat `Rp250.000`
- Aksi: Ubah, Hapus (konfirmasi)
- Empty state: "Belum ada resource"

Halaman `/slots` memakai `GET /resources` untuk dropdown generator, dan
menampilkan `duration_min`, `capacity`, `price` resource terpilih sebagai
keterangan di bawah form.

---

## Acceptance criteria

- [ ] `GET` mendukung filter `site_id`, `type`, `is_active`
- [ ] `POST` menolak `site_id` milik tenant lain (`403`)
- [ ] `POST` menolak `capacity < 1` / `duration_min < 1` / `price < 0` (`400`)
- [ ] `POST` menolak nama duplikat dalam satu site (`409`)
- [ ] `PUT` partial update dan mengembalikan objek terbaru
- [ ] `DELETE` menolak bila masih ada slot/booking aktif (`409`)

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | Field `is_active` pada resource | perlu ditambah |
| 2 | `PUT /api/tenant/v1/resources/{id}` | perlu ditambah |
| 3 | `DELETE /api/tenant/v1/resources/{id}` | perlu ditambah |
| 4 | Filter `site_id`, `type`, `is_active` | verifikasi |
| 5 | Perilaku perubahan `capacity` terhadap slot lama | perlu keputusan |

---

## Changelog

- 2026-09-17: dokumen awal.
