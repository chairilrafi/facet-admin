# PRD — Modul Statistik & Overview

Dashboard menghitung metrik di klien dari data mentah. Untuk data besar,
dibutuhkan endpoint agregat.

---

## Masalah

| Halaman | Cara sekarang | Masalah |
| --- | --- | --- |
| `/overview` | bookings limit 200, sites, slots | hanya 200 booking terakhir; omset/tren meleset |
| `/console/overview` | tenants, bookings limit 200 | sama; tidak bisa lihat semua tenant |
| `/calendar` | slots dengan from/to (sebulan) | sudah benar |
| `/staff/today` | bookings limit 200, filter hari ini | tidak masalah bila harian di bawah 200 |

---

## Endpoint yang diusulkan

### PERLU DITAMBAH `GET /api/tenant/v1/stats`

Query: `?from=&to=&site_id=&granularity=day|hour`
(default: 7 hari terakhir, `granularity=day`).

```json
{
  "data": {
    "range": {
      "from": "2026-09-11T00:00:00+07:00",
      "to": "2026-09-17T23:59:59+07:00"
    },
    "sites": 3,
    "resources": 8,
    "bookings": {
      "total": 412,
      "paid": 301,
      "pending": 24,
      "held": 8,
      "cancelled": 61,
      "checked_in": 18
    },
    "revenue": { "total": 75250000, "today": 3645000 },
    "occupancy": { "percent": 78, "booked": 1240, "capacity": 1590 },
    "trend": [
      { "label": "2026-09-11", "revenue": 4200000, "bookings": 24 },
      { "label": "2026-09-12", "revenue": 5100000, "bookings": 31 }
    ]
  }
}
```

Semua uang integer rupiah. `trend` mengikuti `granularity`:

- `day`: satu titik per hari dalam rentang.
- `hour`: satu titik per jam untuk satu hari.

### PERLU DITAMBAH `GET /api/console/v1/stats`

Lintas tenant.

```json
{
  "data": {
    "tenants": { "total": 6, "trial": 2, "active": 3, "suspended": 1 },
    "bookings": { "total": 1284, "paid_today": 42 },
    "revenue": { "today": 12500000, "range": 348000000 },
    "trend": [
      { "label": "2026-09-11", "revenue": 9200000, "bookings": 48 }
    ],
    "top_tenants": [
      {
        "tenant_id": "uuid",
        "name": "Padel Kuningan",
        "bookings": 412,
        "revenue": 75250000
      }
    ]
  }
}
```

`top_tenants`: 5 teratas berdasarkan booking dalam rentang.

---

## Definisi metrik

Definisi ini harus konsisten antara backend dan label di dashboard.

| Metrik | Definisi |
| --- | --- |
| `bookings.paid` | jumlah booking status `paid` atau `checked_in` |
| `revenue` | jumlah `bookings.total` untuk booking `paid`/`checked_in` |
| `revenue.today` | jumlah `total` untuk booking `paid`/`checked_in` dengan `start_at` hari ini |
| `occupancy.percent` | `booked / capacity * 100` dibulatkan; `0` bila kapasitas `0` |
| `occupancy.booked` | jumlah `slots.cap_booked` dalam rentang |
| `occupancy.capacity` | jumlah `slots.cap_total` dalam rentang |

**Penting**: "hari ini" dihitung pada zona **Asia/Jakarta (WIB)**, bukan UTC.
Ini kesalahan paling mudah terjadi dan membuat angka omset harian meleset.

---

## Yang dibutuhkan dashboard

### `/console/overview`

- KPI: total tenant, trial menunggu, booking lunas hari ini, omset platform hari ini
- Line chart: tren omset (7/30/90 hari)
- Donut: sebaran status booking
- Bar horizontal: tenant tersibuk
- List: 6 booking terbaru

### `/overview`

- KPI: jumlah cabang, booking hari ini, okupansi lunas persen, omset hari ini
- Line chart: tren omset (7/30 hari)
- Bar meter: okupansi slot bulan ini (`cap_booked / cap_total`)
- Bar horizontal: booking per resource
- List: jadwal hari ini

Semua ini dapat dipenuhi `GET /stats` plus `GET /bookings?limit=6`.

---

## Fallback bila endpoint agregat belum siap

Dashboard tetap berfungsi dengan data mentah (limit 200). Cukup:

- `GET /bookings` mendukung filter `from`, `to`, dan `status`.
- `GET /slots` mendukung filter `from` dan `to` (sudah).

Tidak ada blocker untuk rilis dummy.

---

## Acceptance criteria

- [ ] `GET /tenant/v1/stats` tenant-scoped dari JWT, mendukung `from`, `to`, `site_id`
- [ ] `GET /console/v1/stats` superadmin saja
- [ ] `trend` konsisten dengan rentang yang diminta (titik kosong bernilai `0`)
- [ ] Uang integer rupiah; persentase integer 0-100
- [ ] "Hari ini" dihitung pada zona Asia/Jakarta
- [ ] `trend` tidak pernah lebih dari 400 titik

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | `GET /api/tenant/v1/stats` | perlu ditambah |
| 2 | `GET /api/console/v1/stats` | perlu ditambah |
| 3 | Filter `from`/`to` di `GET /bookings` | verifikasi |
| 4 | Zona waktu WIB untuk "hari ini" | perlu keputusan |

---

## Changelog

- 2026-09-17: dokumen awal.
