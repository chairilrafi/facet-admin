# PRD — Modul Booking

Inti sistem: hold, checkout, bayar, check-in, batal. Dashboard adalah konsumen
read + aksi operasional (check-in, batal) — alur publik (hold/checkout) dipakai
`safir-web`.

---

## Endpoint

### SUDAH ADA `GET /api/tenant/v1/bookings`

Query: `?status=&site_id=&from=&to=&q=&limit=&offset=`

```json
{
  "items": [
    {
      "id": "uuid",
      "tenant_id": "uuid",
      "site_id": "uuid",
      "slot_id": "uuid",
      "resource_id": "uuid",
      "resource_name": "Lapangan 1",
      "customer_name": "Rizky Pratama",
      "customer_phone": "0812-9001-0001",
      "status": "paid",
      "qr_token": "QR-000123",
      "total": 250000,
      "start_at": "2026-09-17T08:00:00+07:00",
      "end_at": "2026-09-17T09:00:00+07:00",
      "hold_expires_at": null,
      "created_at": "2026-09-16T20:00:00+07:00"
    }
  ],
  "total": 128
}
```

Field wajib untuk dashboard:

| Field | Dipakai untuk |
| --- | --- |
| `id` | kolom ID (dipotong 8 karakter) |
| `status` | badge status + filter |
| `total` | kolom Total |
| `start_at` | kolom Jadwal, filter hari ini, tren omset |
| `resource_name` | kolom Resource |
| `customer_name` | kolom Pelanggan |
| `qr_token` | prefilled saat dialog check-in |
| `tenant_id` | kolom Tenant (console) |

Catatan:

- `customer_name`/`customer_phone` sudah di-dekripsi di sisi API (PII
  terenkripsi di DB). **Jangan** kirim ciphertext ke dashboard.
- Urutkan default: `start_at` menurun (terbaru dulu).

### SUDAH ADA `GET /api/console/v1/bookings`

Sama seperti tenant, tetapi lintas tenant. Query: `?tenant_id=&status=&limit=&offset=`.

### SUDAH ADA `POST /api/tenant/v1/bookings/checkin`

Body `{ "qr": "QR-000123" }`.

Aturan:

- Token di-trim dulu.
- Cari booking dengan `qr_token` cocok.
- Hanya booking berstatus `paid` boleh check-in.
- Sukses: status menjadi `checked_in`.
- Gagal: `404` (token tidak dikenal) / `409` (belum lunas atau sudah check-in).

Response disarankan memuat info untuk toast:

```json
{
  "data": {
    "id": "uuid",
    "status": "checked_in",
    "customer_name": "Rizky Pratama",
    "resource_name": "Lapangan 1"
  }
}
```

Dashboard menampilkan `customer_name` dan `resource_name` pada notifikasi sukses.

### SUDAH ADA `POST /api/tenant/v1/bookings/{id}/checkin`

Check-in berdasarkan ID (dipakai dari tabel booking).

### SUDAH ADA `POST /api/tenant/v1/bookings/{id}/cancel`

Batalkan booking berstatus `held` atau `pending`. Kembalikan kapasitas slot
(`cap_booked -= 1`).

Tolak `409` bila status lain:

```json
{ "success": false, "code": 409, "message": "Booking tidak bisa dibatalkan." }
```

**Catatan**: tombol Batal belum ada di UI dashboard pada iterasi ini — endpoint
sudah siap dan mock mendukungnya. Akan dipakai di iterasi berikutnya.

### SUDAH ADA (publik) `POST /api/public/v1/slots/{id}/hold`

Dipakai `safir-web`, tidak berubah. Dashboard tidak memanggilnya.

### SUDAH ADA (internal) `POST /api/internal/v1/bookings/release-expired`

Cron. Tidak berubah.

---

## Yang perlu ditambahkan

### PERLU DITAMBAH `GET /api/tenant/v1/bookings/{id}`

Detail satu booking (drawer/detail view di iterasi berikutnya).

### VERIFIKASI Pagination menyeluruh

Dashboard overview saat ini menarik `?limit=200` lalu menghitung di klien.
Bila data per tenant sering melebihi 200, dibutuhkan endpoint agregat
(lihat `module-stats.md`).

---

## Tampilan dashboard

### `/bookings` (owner) dan `/console/bookings` (superadmin)

- Filter segmented: Semua / Hold / Menunggu / Lunas / Check-in
- Kolom owner: ID, Pelanggan, Jadwal, Status, Total, Aksi
- Kolom console: ID, Tenant, Pelanggan, Jadwal, Status, Total, Aksi
- Badge status: `paid`/`checked_in` hijau, `pending`/`held` kuning,
  `cancelled`/`no_show` netral/merah
- Aksi: Check-in (membuka dialog dengan token QR terisi otomatis)
- Total diformat `Rp250.000`

### `/staff/today`

Daftar booking hari ini (difilter klien dari `start_at`), diurutkan jam.
KPI: total booking, belum check-in, sudah check-in.

### `/staff/checkin`

Input token QR manual, submit ke `POST /bookings/checkin`, toast hasil.

---

## Acceptance criteria

- [ ] List menyertakan `resource_name`, `customer_name`, `start_at`, `qr_token`
- [ ] `customer_name`/`customer_phone` sudah didekripsi, bukan ciphertext
- [ ] List mendukung `status`, `site_id`, `tenant_id` (console), `limit`, `offset`
- [ ] `checkin` hanya menerima booking `paid`, selain itu `409`
- [ ] `checkin` mengembalikan `customer_name` + `resource_name` untuk toast
- [ ] `checkin` tidak mengenal token -> `404` dengan `message` Indonesia
- [ ] `cancel` mengembalikan `cap_booked` slot
- [ ] Console list lintas tenant menyertakan `tenant_id` yang benar

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | `resource_name` di respons list | verifikasi |
| 2 | Respons `checkin` memuat `customer_name`, `resource_name` | perlu ditambah |
| 3 | `GET /bookings/{id}` detail | perlu ditambah |
| 4 | Filter `status`, `site_id`, `q` di list | verifikasi |
| 5 | Pagination `limit`/`offset` dengan `total` | verifikasi |

---

## Changelog

- 2026-09-17: dokumen awal.
