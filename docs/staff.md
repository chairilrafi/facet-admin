# Staff operasional (`/staff/*`)

Kerja harian di 1 site (lock site dari JWT `site_id`). Prefix API:
`/api/tenant/v1/*`.

## `/staff/today` — Jadwal Hari Ini

```
GET bookings?limit=200 → filter isToday(start_at) → sort start_at
```

Kolom: Jam (`formatTime(start_at)`), Resource (`resource_name`),
Pelanggan (`customer_name`), Status (`BookingBadge`). Kosong →
`Tidak ada jadwal`. Gagal → `Gagal memuat. Cek koneksi API.`

## `/staff/checkin` — Check-in by-QR

| Method | Path | Fungsi |
| --- | --- | --- |
| POST | `/api/tenant/v1/bookings/checkin` | body `{qr}` (token QR, trim dulu) |

Input manual token (`QR-XXXXXX`) + tombol Check-in; sukses →
`Check-in berhasil.`, gagal → `Check-in gagal. Cek token QR.`
Varian dialog (`CheckinDialog`) dipakai juga di tabel booking owner/console.

## Changelog

- 2026-09-17: dokumentasi awal.
