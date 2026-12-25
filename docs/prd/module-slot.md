# PRD — Modul Slot & Jadwal

Blok waktu per resource. Slot adalah unit yang di-hold saat booking. Dashboard
melakukan generate massal harian, lalu buka/tutup slot.

---

## Endpoint

### SUDAH ADA `GET /api/tenant/v1/slots`

Query: `?site_id=&resource_id=&from=&to=&status=&limit=&offset=`

`from`/`to` adalah waktu ISO. Dashboard memakainya untuk kalender (satu bulan)
dan daftar slot.

```json
{
  "items": [
    {
      "id": "uuid",
      "tenant_id": "uuid",
      "site_id": "uuid",
      "resource_id": "uuid",
      "resource_name": "Lapangan 1",
      "start_at": "2026-09-17T08:00:00+07:00",
      "end_at": "2026-09-17T09:00:00+07:00",
      "cap_total": 4,
      "cap_booked": 2,
      "status": "open"
    }
  ],
  "total": 624
}
```

Catatan penting:

- `resource_name` dipakai kalender untuk label. Bisa di-join, boleh juga
  di-resolve frontend dari `GET /resources`. **Disarankan ikut di-join**.
- `from`/`to` memfilter berdasarkan `start_at` (inklusif).
- Urutkan `start_at` menaik.

### SUDAH ADA `POST /api/tenant/v1/slots/generate`

```json
{
  "resource_id": "uuid",
  "date": "2026-09-20",
  "start_hour": 8,
  "end_hour": 22
}
```

Aturan:

- Membuat slot dari `start_hour` sampai `end_hour` dalam langkah
  `resource.duration_min`.
- `cap_total` = `resource.capacity`; `cap_booked` = 0; `status` = `open`.
- `start_hour` 0-23, `end_hour` 1-24, `end_hour > start_hour` (kalau tidak `400`).
- Slot yang sudah ada (resource + start_at sama) **dilewati**, tidak error.
- Semua dalam satu transaksi.

Response disarankan:

```json
{ "created": 14, "skipped": 0 }
```

Dashboard menampilkan toast dengan jumlah slot yang dibuat.

### PERLU DITAMBAH `PUT /api/tenant/v1/slots/{id}`

Untuk buka/tutup dan ubah kapasitas.

```json
{ "status": "closed" }
```

```json
{ "cap_total": 6 }
```

Aturan:

- `status` hanya `open` | `closed`.
- Tolak `400` bila `cap_total < cap_booked`.
- Response: objek slot terbaru.

Dashboard memakai ini untuk tombol Buka/Tutup. Tombol dinonaktifkan bila
`cap_booked > 0` dari sisi UI, tetapi backend tetap harus memvalidasi.

### PERLU DITAMBAH `DELETE /api/tenant/v1/slots/{id}`

Soft/hard delete. Response: `{ "deleted": true }`.

Tolak `409` bila `cap_booked > 0`:

```json
{ "success": false, "code": 409, "message": "Slot sudah memiliki booking." }
```

### SUDAH ADA (publik) `GET /api/public/v1/{tenant}/{site}/slots`

Tidak berubah. Dashboard tidak memakainya.

---

## Tampilan dashboard

### `/slots` — Generator & daftar

- Form: Resource (dropdown), Tanggal, Jam mulai, Jam selesai
- Di bawah form: keterangan durasi/kapasitas/harga resource terpilih
- Filter daftar: tanggal (input date), reset
- Kolom: Tanggal, Jam, Resource, Terisi (`cap_booked/cap_total`), Status, Aksi
- Badge: Ditutup (netral), Penuh (kuning), Terbuka (hijau)
- Aksi: Tutup/Buka, Hapus (keduanya nonaktif bila `cap_booked > 0`)

### `/calendar` dan `/staff/calendar` — Kalender bulanan

- Grid 7 kolom dengan header hari (Sen-Min), sel menampilkan tanggal + bar
  okupansi + jumlah slot
- Filter resource
- Panel samping: total okupansi bulan, lalu daftar slot hari terpilih
  (jam, resource, terisi, status)

---

## Acceptance criteria

- [ ] `GET /slots` mendukung `from`, `to`, `site_id`, `resource_id`, `status`
- [ ] `GET /slots` menyertakan `resource_name` (atau frontend resolve sendiri)
- [ ] `generate` idempoten: slot yang sudah ada dilewati, bukan error
- [ ] `generate` menolak `end_hour <= start_hour` dengan `400`
- [ ] `PUT /slots/{id}` menerima `status` dan `cap_total`
- [ ] `PUT` menolak `cap_total < cap_booked`
- [ ] `DELETE /slots/{id}` menolak bila `cap_booked > 0`
- [ ] Semua endpoint tenant-scoped

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | `PUT /api/tenant/v1/slots/{id}` (status, cap_total) | perlu ditambah |
| 2 | `DELETE /api/tenant/v1/slots/{id}` | perlu ditambah |
| 3 | `resource_name` di respons list | perlu ditambah |
| 4 | Filter `status` pada list | verifikasi |
| 5 | Respons `generate` berisi jumlah `created` | perlu ditambah |

---

## Changelog

- 2026-09-17: dokumen awal.
