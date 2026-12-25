# Modul — Domain

Custom domain tenant + moderasi lintas tenant. Owner & superadmin.

## Route

| Route | Berkas | Role |
| --- | --- | --- |
| `/domains` | `src/app/DomainsPage.tsx` | owner |
| `/console/domains` | `src/app/ConsoleDomainsPage.tsx` | superadmin |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/domains` | list domain tenant |
| POST | `/api/tenant/v1/domains` | tambah domain |
| POST | `/api/tenant/v1/domains/{domain}/verify` | verifikasi DNS |
| DELETE | `/api/tenant/v1/domains/{domain}` | hapus |
| GET | `/api/console/v1/domains` | list lintas tenant (`?tenant_id=&status=`) |
| POST | `/api/console/v1/domains/{domain}/verify` | verifikasi (moderasi) |

## Catatan

- CNAME target: `cname.chairil.net`; fallback `slug.safir.id`.
- Status `pending` → `active` setelah DNS terverifikasi.
- Mutasi verify menulis `audit_logs` di backend.

## Changelog

- 2026-12-17: tabel pakai `Tr`; aksi baris ikon (Verifikasi/Hapus) di console.
- 2026-09-19: dokumentasi modul.
