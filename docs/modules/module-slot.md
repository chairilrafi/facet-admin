# Modul — Slot & jadwal

Jadwal per resource. Owner (kelola) + staff (lihat).

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/calendar` | `src/app/CalendarPage.tsx` | timeline okupansi + SidePanel kelola slot (generate, buka/tutup per jam & massal, hapus) |
| `/calendar` | `src/app/CalendarPage.tsx` | grid tanggal → jam |
| `/staff/calendar` | `src/app/CalendarPage.tsx` | reuse |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/slots` | list (filter `from/to`, `resource_id`) |
| POST | `/api/tenant/v1/slots/generate` | generate harian |
| PUT | `/api/tenant/v1/slots/{id}` | ubah status |
| DELETE | `/api/tenant/v1/slots/{id}` | hapus |

## Payload generate

`{resource_id, date, start_hour, end_hour}` (jam 0–23 / 1–24). Respons memuat
`created`. List menyertakan `resource_name`, `cap_booked`, `cap_total`.

## Changelog

- 2026-12-17: tabel slot pakai `Tr`, aksi ikon `HoverActions` (buka/tutup + hapus), filter tanggal di `ListToolbar`; kalender: filter resource pindah ke `ListToolbar`.
- 2026-09-19: dokumentasi modul.
