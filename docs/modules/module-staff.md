# Modul — Staff operasional

Layar harian staf: hari ini, check-in QR, kalender.

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/staff/today` | `src/app/StaffTodayPage.tsx` | booking hari ini |
| `/staff/checkin` | `src/app/CheckinPage.tsx` | scan/tempel QR → check-in |
| `/staff/calendar` | `src/app/CalendarPage.tsx` | kalender slot |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/bookings?limit=200` | booking hari ini |
| POST | `/api/tenant/v1/bookings/checkin` | check-in `{qr}` |
| GET | `/api/tenant/v1/slots?from=&to=` | kalender |
| GET | `/api/tenant/v1/resources` | konteks resource |

Staff memakai JWT tenant yang sama; `tenant_id` dari klaim, bukan input.

## Changelog

- 2026-12-17: tabel hari ini pakai `Tr`.
- 2026-09-19: dokumentasi modul.
