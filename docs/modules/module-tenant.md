# Modul — Tenant (console)

Kelola tenant lintas platform. Superadmin saja.

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/console/tenants` | `src/app/ConsoleTenantsPage.tsx` | list + approve/suspend + edit inline |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/tenants` | list (filter `status`, `q`) |
| POST | `/api/console/v1/tenants` | buat tenant (auto-seed) |
| PUT | `/api/console/v1/tenants/{id}` | ubah nama/vertical/status |
| POST | `/api/console/v1/tenants/{id}/approve` | trial → active |
| POST | `/api/console/v1/tenants/{id}/suspend` | suspend |
| DELETE | `/api/console/v1/tenants/{id}` | soft delete |

Pemetaan pembayaran tenant ada di modul **settings** (`/console/settings`).

## Kolom list

`name`, `slug`, `vertical`, `status`, `site_count`, `resource_count`,
`created_at`.

## Changelog

- 2026-12-17: standarisasi: tabel pakai `Tr`, aksi baris `HoverActions` (Setujui/Suspend/Ubah/Hapus), filter status pindah ke `ListToolbar`.
- 2026-09-19: dokumentasi modul.
