# Console superadmin (`/console/*`)

Operasional platform lintas tenant. Semua read via `api` (sudah unwrap
`{data}`); list dukung bentuk `{items}` atau array.

## `/console/overview` — Home Superadmin

| Sumber | Isi |
| --- | --- |
| `GET /api/console/v1/stats` | KPI tenant (total/trial/aktif/suspended), booking lunas hari ini, omset hari ini + rentang, tren, tenant tersibuk |
| `GET /api/console/v1/tenants` | daftar tenant (counts) |
| `GET /api/console/v1/bookings?limit=200` | sebaran status + feed booking terbaru |

## `/console/tenants` — Kelola tenant

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/tenants` | list (`items ?? data`) |
| POST | `/api/console/v1/tenants/{id}/approve` | setujui trial → `active` |
| POST | `/api/console/v1/tenants/{id}/suspend` | suspend tenant aktif |
| PUT | `/api/console/v1/tenants/{id}` | ubah nama/vertikal/status |
| DELETE | `/api/console/v1/tenants/{id}` | hapus lunak |

## `/console/bookings` — Semua Booking

Reuse `ConsoleBookingsInner` → `BookingsTable kind="console"`.

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/bookings` | list lintas tenant |
| GET | `/api/console/v1/bookings/{id}` | detail + `tenant_name` |
| GET | `/api/console/v1/tenants` | peta `tenant_id` → nama |
| POST | `/api/tenant/v1/bookings/checkin` | check-in `{qr}` via `CheckinDialog` |

## `/console/domains` — Domain lintas tenant

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/domains` | list semua domain + `cname_target` |
| POST | `/api/console/v1/domains/{domain}/verify` | verifikasi DNS → `active` |

## `/console/payouts` — Pencairan (managed)

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/payouts` | list payout lintas tenant |
| POST | `/api/console/v1/payouts` | buat payout (snapshot saldo ledger) |
| POST | `/api/console/v1/payouts/{id}/paid` | tandai cair + `transfer_ref` |

## `/console/users` — Read-only + filter

`GET /api/console/v1/users?tenant_id=&role=&q=` (ketiganya opsional).
Kolom: Email, Nama, Role, Tenant, Status. Tanpa create/update/delete.

## `/console/audit` — Audit log

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/audit-logs` | list (`?action=&tenant_id=&actor_id=&q=&from=&to=`) |

Kolom: Waktu, Aksi, Aktor (email+role), Tenant, Entity, ringkasan Metadata.

## `/console/settings` — Pengaturan platform

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/tenants/{id}/payment` | mode/merchant_ref/fee tenant |
| PUT | `/api/console/v1/tenants/{id}/payment` | set mode/merchant_ref/fee |

Menutup celah aktivasi mode `direct` + mapping merchant payment-api (manual).

## Changelog

- 2026-09-19: tenants (suspend/ubah), domains, payouts, users berfilter,
  overview memakai `console/v1/stats`; audit + pengaturan platform.
- 2026-09-17: dokumentasi awal.
