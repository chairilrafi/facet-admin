# Modul — Payment & payout

Mode pembayaran, instruksi manual, verifikasi bukti, ledger, dan penarikan.
Service: `src/features/payment/service.ts`, console: `src/features/console/service.ts`.

## Route

| Route | Berkas | Role |
| --- | --- | --- |
| `/payment` | `src/app/PaymentPage.tsx` | owner |
| `/console/payouts` | `src/app/ConsolePayoutsPage.tsx` | superadmin |

Tab `/payment`: **Mode & Pengaturan**, **Instruksi Bayar**, **Bukti Bayar**,
**Ledger**, **Penarikan**.

## Endpoint tenant

| Method | Path | Fungsi |
| --- | --- | --- |
| GET/PUT | `/api/tenant/v1/payment/settings` | mode efektif, merchant_ref, fee |
| GET/POST | `/api/tenant/v1/payment/instructions` | list / buat |
| PUT/DELETE | `/api/tenant/v1/payment/instructions/{id}` | ubah / hapus |
| GET | `/api/tenant/v1/payment/proofs` | list bukti (`?status=`) |
| POST | `/api/tenant/v1/payment/proofs/{id}/approve` | setujui → booking paid + QR |
| POST | `/api/tenant/v1/payment/proofs/{id}/reject` | tolak (booking tetap held) |
| GET | `/api/tenant/v1/payment/ledger` | saldo + entri |
| GET | `/api/tenant/v1/payment/payouts` | riwayat penarikan |
| POST | `/api/tenant/v1/payment/payouts` | ajukan penarikan (managed, ≥ Rp10.000) |

## Endpoint console

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/payouts` | list payout lintas tenant |
| POST | `/api/console/v1/payouts` | buat payout (snapshot saldo) |
| POST | `/api/console/v1/payouts/{id}/paid` | tandai cair + `transfer_ref` |

## Mode

| Mode | Hold | Verifikasi | Ledger |
| --- | --- | --- | --- |
| `direct` | 12m | webhook | — |
| `managed` | 12m | webhook | ✅ |
| `manual` | 60m | owner (bukti) | — |

Mode/merchant_ref/fee diatur superadmin di **`/console/settings`** (lihat
`module-settings.md`). Payout: owner mengajukan, superadmin mencairkan;
`payout.requested_by/requested_at` menandai permintaan owner.

## Changelog

- 2026-12-17: tabel pakai `Tr`, aksi baris ikon `HoverActions` (Ubah/Hapus, Lihat/Setujui/Tolak, Tandai cair); filter bukti pindah ke `ListToolbar`.
- 2026-09-19: dokumentasi modul; tab Penarikan owner.
