# Modul — Promo & voucher

Diskon kode/otomatis yang diterapkan saat hold. Service:
`src/features/promo/service.ts`.

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/promos` | `src/app/PromosPage.tsx` | tab Promo + Penebusan |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/promos` | list promo |
| POST | `/api/tenant/v1/promos` | buat |
| GET | `/api/tenant/v1/promos/{id}` | detail |
| PUT | `/api/tenant/v1/promos/{id}` | ubah |
| DELETE | `/api/tenant/v1/promos/{id}` | hapus |
| GET | `/api/tenant/v1/promos/redemptions` | riwayat penebusan |

## Payload

`{kind: voucher|promo, code?, name, discount_type: percent|amount,
discount_value, max_discount, min_spend, applies_to, applies_ref?, max_uses,
max_uses_per_customer, valid_from?, valid_until?}`.

## Changelog

- 2026-12-17: tabel pakai `Tr`, aksi baris ikon `HoverActions` (Ubah/Hapus).
- 2026-12-17: form "Promo baru" tetap modal, dilebarkan ke `size="xl"`; hint field pindah ke bawah kontrol (global `Field`).
- 2026-09-19: dokumentasi modul.
