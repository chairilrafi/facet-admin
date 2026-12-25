# Modul — Audit log

Jejak mutasi sensitif lintas tenant. Service: `src/features/audit/service.ts`.

## Route

| Route | Berkas | Role |
| --- | --- | --- |
| `/console/audit` | `src/app/ConsoleAuditPage.tsx` | superadmin |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/audit-logs` | list (`?action=&tenant_id=&actor_id=&q=&from=&to=`) |

## Kolom tabel

`created_at`, `action` (label Indonesia), `actor_email`/`actor_role`,
`tenant_id`, `entity:entity_id`, ringkasan `metadata`.

## Aksi yang tampil

`tenant.create|update|approve|suspend|delete`, `tenant.payment.update`,
`payout.create|paid|request`, `payment.settings.update`, `domain.verify`,
`user.create|delete|reset_password`.

## Changelog

- 2026-12-17: tabel pakai `Tr`; search + filter aksi pindah ke `ListToolbar` + `SearchInput`.
- 2026-09-19: modul baru.
