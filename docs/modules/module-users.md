# Modul — Users & tim

Manajemen user tenant (owner) + daftar lintas tenant (superadmin).

## Route

| Route | Berkas | Role |
| --- | --- | --- |
| `/users` | `src/app/UsersPage.tsx` | owner |
| `/console/users` | `src/app/ConsoleUsersPage.tsx` | superadmin (read-only) |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/users` | list user tenant |
| POST | `/api/tenant/v1/users` | buat user |
| PUT | `/api/tenant/v1/users/{id}` | ubah |
| POST | `/api/tenant/v1/users/{id}/reset-password` | reset password |
| DELETE | `/api/tenant/v1/users/{id}` | hapus |
| GET | `/api/console/v1/users` | list lintas tenant (`tenant_id`, `role`, `q`) |
| GET | `/api/tenant/v1/sites` | pilihan site |

## Payload

`{email, password (min 8), name, role}` role `staff`|`owner`, plus `is_active`.
Console hanya baca (filter tenant/role/email).

## Changelog

- 2026-12-17: tabel pakai `Tr`, aksi baris ikon `HoverActions` (Ubah/Reset password/Hapus); console: search + filter role/tenant pindah ke `ListToolbar`.
- 2026-09-19: dokumentasi modul.
