# PRD — safir-cms

Dokumen ini adalah **permintaan frontend ke backend**. Dashboard sudah dibangun
dengan data mock yang meniru kontrak di bawah; backend tinggal menyediakan
endpoint yang sama persis, lalu frontend mematikan mock.

Rujukan lintas-repo: `safire/README.md` (sumber kebenaran tunggal).
Desain: `safir-cms/DESIGN.md`.

---

## Cara memakai dokumen ini

| Bagian | Isi |
| --- | --- |
| `docs/prd/00-konvensi.md` | Aturan umum: envelope, auth, error, pagination, tipe |
| `docs/prd/module-*.md` | Satu file per modul: endpoint, payload, validasi, acceptance |
| Kolom **Delta** | Di setiap modul: apa yang **belum ada** di API saat ini |

Setiap modul punya bagian **Delta** yang menandai:

- ✅ sudah ada di `safir-api`
- ➕ perlu endpoint baru
- 🔧 perlu perubahan pada endpoint yang ada

---

## Modul

| # | Modul | File | Status ringkas |
| --- | --- | --- | --- |
| 1 | Konvensi | `00-konvensi.md` | — |
| 2 | Auth & sesi | `module-auth.md` | ✅ + ➕ `me` untuk tenant |
| 3 | Tenant (console) | `module-tenant.md` | ✅ CRUD + ➕ suspend, update, list enriched |
| 4 | Site (cabang) | `module-site.md` | ✅ list/create + ➕ update/delete |
| 5 | Resource | `module-resource.md` | ✅ list/create + ➕ update/delete |
| 6 | Slot & jadwal | `module-slot.md` | ✅ list/generate + ➕ update status/delete, filter |
| 7 | Booking | `module-booking.md` | ✅ + ➕ detail, pagination |
| 8 | Konten & tema | `module-content-theme.md` | ✅ + ➕ site-level untuk semua section |
| 9 | Domain | `module-domain.md` | ✅ + 🔧 console tanpa tenant scope |
| 10 | Users & tim | `module-users.md` | ✅ + ➕ `is_active`, list per tenant |
| 11 | Statistik & overview | `module-stats.md` | ➕ endpoint agregat baru |
| 12 | Ringkasan delta | `12-delta.md` | Daftar lengkap pekerjaan backend |

---

## Peta layar → modul

| Layar (route) | Role | Modul yang dipakai |
| --- | --- | --- |
| `/login` | publik | auth |
| `/console/overview` | superadmin | stats, tenant, booking |
| `/console/tenants` | superadmin | tenant |
| `/console/bookings` | superadmin | booking, tenant, site |
| `/console/users` | superadmin | users |
| `/overview` | owner | stats, slot, booking, site |
| `/calendar` | owner, staff | slot, resource |
| `/bookings` | owner | booking |
| `/sites` | owner | site |
| `/slots` | owner | slot, resource |
| `/resources` | owner | resource, site |
| `/content` | owner | content-theme |
| `/domains` | owner | domain |
| `/users` | owner | users |
| `/staff/today` | staff | booking |
| `/staff/checkin` | staff | booking |

---

## Status implementasi frontend

Seluruh layar di atas **sudah jadi** dan berjalan terhadap mock in-memory
(`src/mock/`). Mock menjawab URL & bentuk respons yang identik dengan kontrak di
dokumen ini. Untuk beralih ke API asli: set `VITE_USE_MOCK=false` — tidak ada
perubahan kode halaman.

---

## Changelog

- 2026-09-17: dokumen awal + 12 PRD modul.
