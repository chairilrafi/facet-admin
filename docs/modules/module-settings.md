# Modul — Settings

Profil tenant (owner) dan pemetaan pembayaran platform (superadmin). Service:
`src/features/settings/service.ts`, `src/features/console/service.ts`.

## Route

| Route | Berkas | Role |
| --- | --- | --- |
| `/settings` | `src/app/SettingsPage.tsx` | owner |
| `/console/settings` | `src/app/ConsoleSettingsPage.tsx` | superadmin |

## Endpoint tenant

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/settings` | profil tenant |
| PUT | `/api/tenant/v1/settings` | ubah profil (partial) |

Field: `name`, `phone`, `address`, `description`, `logo_url`, `timezone`,
`opening_hours` (object `{mon:{open,close}, …}`).

## Endpoint console

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/console/v1/tenants/{id}/payment` | mode/merchant_ref/fee tenant |
| PUT | `/api/console/v1/tenants/{id}/payment` | set mode/merchant_ref/fee |

Field: `payment_mode` (`direct`|`managed`|`manual`), `merchant_ref` (UUID
payment-api, wajib untuk direct), `platform_fee_percent` (0–100).

## Catatan

- Hanya superadmin yang boleh mengaktifkan `direct` + mengisi merchant mapping
  (mapping di payment-api bersifat manual).
- Perubahan mode disnapshot ke booking baru; booking lama tidak berubah.
- Timezone hanya untuk tampilan jam operasional — agregasi KPI tetap WIB.

## Changelog

- 2026-09-19: modul baru — profil tenant + mapping pembayaran console.
