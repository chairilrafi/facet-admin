# Modul — Membership (paket)

Katalog paket kredit dan member pemegangnya. Service:
`src/features/membership/service.ts`.

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/packages` | `src/app/PackagesPage.tsx` | tab Katalog + Member |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET/POST | `/api/tenant/v1/packages` | katalog |
| GET/PUT/DELETE | `/api/tenant/v1/packages/{id}` | detail/ubah/hapus |
| GET | `/api/tenant/v1/customer-packages` | member |
| POST | `/api/tenant/v1/customer-packages` | jual paket (WA wajib) |
| GET | `/api/tenant/v1/customer-packages/{id}` | detail member |
| POST | `/api/tenant/v1/customer-packages/{id}/adjust` | sesuaikan kredit |

## Payload

- Package: `{name, type, description?, credit_total, price, valid_days, is_active}`.
- Sell: `{package_id, buyer_name, buyer_wa, note?}`.
- Adjust: `{delta, note?}` (kredit bertambah/berkurang).

Saat booking, kredit member otomatis dikonsumsi (hold) bila WA cocok.

## Changelog

- 2026-12-17: tabel pakai `Tr`, aksi ikon `HoverActions` (Ubah/Hapus, Sesuaikan); filter status member pindah ke `ListToolbar`; Select paket memakai `Select` shared.
- 2026-09-19: dokumentasi modul.
