# Modul — Booking

Daftar + detail booking untuk owner, superadmin, dan staff. Service bersama di
`src/features/bookings/service.ts`.

## Tabel booking (`BookingsTable`)

- Kolom tenant: ID (8 char), **Venue** (`site_name`, fallback `—`), Pelanggan,
  Jadwal, Status, Total; tanpa kolom No/index. Console menambah kolom Tenant dan
  memakai `site_name` untuk Venue.
- Aksi baris: ikon ghost 28×28 (edit tenant `IconEdit`, check-in `IconScan`)
  dengan `aria-label` + `title`, muncul saat hover/focus-within (selalu tampak di
  layar sempit). Check-in disabled bila `!(qr_token || status === 'paid')`; klik
  membuka `CheckinDialog`. Klik baris tetap menuju detail.
- **Tenant** memakai tombol `Filter (n)` → `SidePanel` (`BookingFilterSheet`):
  Venue (satu cabang dari `GET /api/tenant/v1/sites` + "Semua cabang"), Status
  (single select 6 enum), Tanggal (rentang `DateCalendar` mode range + preset
  Hari ini / 7 hari / Bulan ini). Draft diterapkan lewat "Terapkan"; "Reset"
  mengosongkan draft + diterapkan. Filter aktif berupa chip yang bisa dihapus
  per item + "Reset semua".
- Filter server-driven: perubahan filter reset `page=1`, masuk `queryKey`, dan
  dikirim ke `GET /api/tenant/v1/bookings?site_id&from&to&status&q`
  (`from` = awal hari lokal, `to` = awal hari setelah tanggal akhir, RFC3339).
- **Console** mempertahankan `SegmentedControl` status + search (endpoint console
  hanya mendukung `status`/`tenant_id`; `fetchBookings` tidak mengirim
  `site_id`/`from`/`to` untuk console).

## Route

| Route | Berkas | Role |
| --- | --- | --- |
| `/bookings` | `src/app/BookingsPage.tsx` | owner |
| `/bookings/new` | `src/app/BookingFormPage.tsx` | owner |
| `/bookings/{id}` | `src/app/BookingDetailPage.tsx` | owner |
| `/bookings/{id}/edit` | `src/app/BookingFormPage.tsx` | owner |
| `/console/bookings` | `src/app/ConsoleBookingsPage.tsx` | superadmin |
| `/console/bookings/{id}` | `src/app/BookingDetailPage.tsx` | superadmin |
| `/staff/today` | `src/app/StaffTodayPage.tsx` | staff |
| `/staff/checkin` | `src/app/CheckinPage.tsx` | staff |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/bookings` | list (filter `status`, `q`, `site_id`, `from/to`) |
| GET | `/api/tenant/v1/bookings/{id}` | detail |
| POST | `/api/tenant/v1/bookings` | booking manual (body `slot_id, customer_name, customer_wa, customer_email, notes`) |
| PUT | `/api/tenant/v1/bookings/{id}` | ubah booking (body sama seperti POST, semua field dikirim) |
| POST | `/api/tenant/v1/bookings/{id}/checkin` | check-in |
| POST | `/api/tenant/v1/bookings/checkin` | check-in via QR |
| POST | `/api/tenant/v1/bookings/{id}/cancel` | batal |
| GET | `/api/console/v1/bookings` | list lintas tenant |
| GET | `/api/console/v1/bookings/{id}` | detail + `tenant_name` |
| GET | `/api/tenant/v1/resources` | peta resource (staff) + grid pilih resource |
| GET | `/api/tenant/v1/slots?resource_id=&from=&to=&status=open` | slot per resource (RFC3339) untuk kalender & chip jam |

## Status

`held` | `pending` | `paid` | `cancelled` | `checked_in` | `no_show`.
Detail menampilkan token QR (tersedia saat `paid`).

## Booking manual (create/edit)

- **Halaman**: `/bookings/new` dan `/bookings/$id/edit` memakai satu komponen
  `BookingFormPage` (layout form `max-w-[1000px]`, kartu kanan Ringkasan + Tips).
  Tombol "+ Booking" di list dan tombol "Ubah" di detail/baris list (tenant)
  menuju halaman ini. Modal `WalkInDialog` sudah dihapus.
- **Resource**: grid kartu radio (`fetchResources()`), menampilkan nama, tipe,
  durasi, harga (`formatIDR`), status terpilih. Resource menentukan site & slot.
- **Jadwal**: `DateCalendar` shared (`src/shared/DateCalendar.tsx`) — kalender
  bulanan Senin–Minggu dengan penanda ketersediaan (titik bila ada slot
  available). Slot dimuat dari `GET /slots?resource_id&from&to` (status open
  disaring di FE: slot baru harus `open`, `start_at > now`, `remain > 0`).
  Tanggal terpilih menampilkan grid chip jam (mulai, harga, sisa kapasitas);
  pilih satu → `slot_id`.
- **Pelanggan**: nama (wajib), nomor WA (wajib), email (wajib, validasi format),
  catatan opsional (textarea, maks 500). Prefill edit dari `fetchBooking("tenant", id)`.
- **Aturan edit**: PUT mengirim semua field. `cancelled` → submit diblok + banner.
  `checked_in`/`no_show` → data pelanggan tetap bisa diubah, resource/slot
  dikunci + banner info. Slot saat ini tetap tampil terpilih walau sudah
  lewat/penuh; pindah slot harus slot valid (`open`, belum mulai, tersedia).
- **Sukses**: create → toast + navigate `/bookings/$id` (id dari response);
  edit → invalidate `["booking","tenant",id]`, `[bookingsKey("tenant")]`,
  stats, toast, navigate detail.
- **Breadcrumb**: `/bookings/new` → `Booking › Create`; `/bookings/$id/edit` →
  `Booking › {nama pelanggan | 8 char id} › Edit` (Topbar prefetch booking).

## Changelog

- 2026-12-17: toolbar booking pindah ke `ListToolbar` + `SearchInput` (filter sheet/segmented di slot filters, tombol + Booking di `PageHeader` BookingsPage); detail booking satu shell `max-w-[1000px]`.
- 2026-12-17: kolom Venue (`site_name`) di tenant & console; filter sheet tenant
  (venue/status/rentang tanggal + chip aktif, server-driven `site_id`/`from`/`to`);
  aksi baris ikon ghost hover-only; `DateCalendar` mendukung rentang tanggal;
  `fetchBookings` terima `siteId`/`from`/`to` (tenant saja).
- 2026-12-16: form booking manual pindah dari modal ke halaman `/bookings/new`
  & `/bookings/$id/edit`; komponen shared `DateCalendar`; grid resource; field
  pelanggan `customer_email` + `notes`; endpoint PUT booking + GET slots terfilter.
- 2026-09-19: dokumentasi modul.
