# Auth + menu

Login role-based. **Customer tidak pakai dashboard**; JWT memuat
`role` + `tenant_id` + `site_id`.

> Kontrak lengkap: `docs/prd/module-auth.md`.
> Desain komponen: `DESIGN.md`.

## Endpoint yang dipakai

| Method | Path | Dipakai di | Fungsi |
| --- | --- | --- | --- |
| POST | `/api/public/v1/auth/login` | `login()` via `publicApi` | email+password → `tokens.access_token` / `refresh_token` |
| POST | `/api/public/v1/auth/refresh` | interceptor 401 via `publicApi` | `{refresh_token}` → token baru, retry request 1x |
| GET | `/api/console/v1/auth/me` | `refreshMe()` via `api` | info user → `AuthUser` |

`api` pasang `Authorization: Bearer` otomatis; `publicApi` tanpa auth.
`login()` lempar `Token kosong dari server` bila `access_token` absen.

## AuthProvider (`src/lib/auth.tsx`)

```
login → setTokens(access, refresh) → refreshMe()
refreshMe: GET .../auth/me → setUser({id,email,role,tenant_id,site_id})
  └ gagal → decodePayload(JWT) fallback (base64 payload, tanpa verify)
logout → clearTokens() + setUser(null) + resetAuthSnapshot()
```

`homeForRole()` dipakai bersama oleh `LoginPage`, `HomeRedirect`,
dan guard role — satu sumber kebenaran tujuan per role:
superadmin → `/console/overview`, owner → `/overview`,
selain itu → `/staff/today`.

## Guard rute (`src/app/router.tsx`)

```
rootRoute
├── /login
└── protected (requireAuth)
    ├── console requireRole(["superadmin"]) → /console/*
    ├── tenant  requireRole(["owner"])      → /overview, /calendar, /bookings, …
    └── staff   requireRole(["staff"])      → /staff/today, /staff/calendar, /staff/checkin
```

Area owner berada di **root level tanpa prefix** (`/overview`, `/sites`, dst).

Role tidak cocok → redirect ke home role yang bersangkutan (bukan halaman
kosong). `RequireRole` tetap ada sebagai lapisan kedua.

**Anti-race**: `AuthProvider` menyelesaikan `loading` sebelum router dirender.
`main.tsx` menampilkan splash `CrystalMark` selama loading, lalu merender
`RouterProvider`. Sesi dibagikan ke `beforeLoad` lewat snapshot sinkron
(`src/lib/auth-snapshot.ts`) sehingga guard selalu membaca user final.

## RequireRole

`RequireRole({roles, children})`: loading → `Memuat sesi…`; tanpa user atau
role tidak cocok → `Akses ditolak.`

## Menu (`src/layout/AppLayout.tsx`)

| Role | Menu |
| --- | --- |
| superadmin | Home `/console/overview`, Tenants `/console/tenants`, Booking `/console/bookings`, Users `/console/users` |
| owner | Home `/overview`, Kalender `/calendar`, Booking `/bookings`, Cabang `/sites`, — Katalog: Jadwal `/slots`, Resources `/resources`, Konten & Theme `/content`, Domains `/domains`, — Tim: Users `/users` |
| staff | Home `/staff/today`, Kalender `/staff/calendar`, Check-in `/staff/checkin` |

Rail menampilkan `email · role` + site aktif (atau `Semua site`), toggle tema,
dan tombol Keluar.

## Changelog

- 2026-09-17: dokumentasi awal.
- 2026-09-17: role guard per area, gate loading anti-race, `homeForRole()`.

