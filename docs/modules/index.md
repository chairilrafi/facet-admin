# Modul safir-cms

Satu file per modul fitur. Setiap file memetakan **route → berkas sumber →
endpoint → field**, agar perubahan kontrak `safir-api` bisa dilacak dampaknya
di dashboard. Pola halaman: `src/app/<Nama>Page.tsx`; service API dipisah di
`src/features/<modul>/service.ts` bila modul cukup besar, atau inline `api.get`
untuk halaman ramping.

| Modul | Route utama | Role | Doc |
| --- | --- | --- | --- |
| Auth & sesi | `/login`, `/register` | publik | [module-auth.md](./module-auth.md) |
| Onboarding mandiri | `/onboarding` | owner | [module-onboarding.md](./module-onboarding.md) |
| Tenant | `/console/tenants` | superadmin | [module-tenant.md](./module-tenant.md) |
| Site (cabang) | `/sites` | owner | [module-site.md](./module-site.md) |
| Resource | `/resources` | owner | [module-resource.md](./module-resource.md) |
| Slot & jadwal | `/calendar` | owner/staff | [module-slot.md](./module-slot.md) |
| Booking | `/bookings`, `/bookings/new`, `/bookings/$id/edit`, `/console/bookings`, `/staff/*` | semua | [module-booking.md](./module-booking.md) |
| Konten & tema | `/content` | owner | [module-content-theme.md](./module-content-theme.md) |
| Domain | `/domains`, `/console/domains` | owner/superadmin | [module-domain.md](./module-domain.md) |
| Users | `/users`, `/console/users` | owner/superadmin | [module-users.md](./module-users.md) |
| Payment | `/payment`, `/console/payouts` | owner/superadmin | [module-payment.md](./module-payment.md) |
| Promo | `/promos` | owner | [module-promo.md](./module-promo.md) |
| Membership | `/packages` | owner | [module-membership.md](./module-membership.md) |
| Stats | `/overview`, `/console/overview` | owner/superadmin | [module-stats.md](./module-stats.md) |
| Settings | `/settings`, `/console/settings` | owner/superadmin | [module-settings.md](./module-settings.md) |
| Audit | `/console/audit` | superadmin | [module-audit.md](./module-audit.md) |
| Staff operasional | `/staff/today`, `/staff/checkin`, `/staff/calendar` | staff | [module-staff.md](./module-staff.md) |

## Konvensi

- **Envelope**: `api` (axios) meng-unwrap `{data}` sekali; halaman menerima
  payload mentah. List menerima `{items}` atau array (`asItems`).
- **Uang**: integer rupiah. **Waktu**: ISO-8601/RFC3339.
- **Auth**: JWT di `localStorage`; guard `beforeLoad` per area role.
- **Mock**: `src/mock/{data,handlers,adapter}.ts` menjawab URL identik;
  opt-in (`VITE_USE_MOCK === "true"`); default mati → API asli.
- **URL API**: tanpa trailing slash (`/api/tenant/v1/sites`, bukan
  `/api/tenant/v1/sites/`); detail di `docs/ARCHITECTURE.md`.

## Changelog

- 2026-12-17: standarisasi visual semua halaman: SSOT tabel (`Tr`/`Table`/`DataTable`), aksi baris `HoverActions`, toolbar `ListToolbar`/`SearchInput`, shell form/detail `max-w-[1000px]` (lihat `DESIGN.md` §10.1).
- 2026-12-16: komponen shared `DateCalendar`; route booking create/edit.
- 2026-12-15: modul `onboarding` (wizard 4 langkah, banner overview, guard
  bundle mock via `npm run check:bundle`).

- 2026-12-14: tetapkan konvensi URL API tanpa trailing slash
  (`docs/ARCHITECTURE.md`); audit `src/` bersih, tidak ada kode yang diubah.
- 2026-09-19: dokumentasi modul lengkap (16 modul).
