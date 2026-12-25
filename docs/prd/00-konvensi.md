# PRD 00 — Konvensi API

Semua modul mengikuti aturan di dokumen ini. Bila ada modul yang menyimpang,
itu bug — laporkan.

---

## 1. Base URL & grup

| Grup | Prefix | Auth |
| --- | --- | --- |
| Public | `/api/public/v1` | rate limit 60/menit/IP |
| Tenant | `/api/tenant/v1` | JWT + `RequireTenant` (owner/staff) |
| Console | `/api/console/v1` | JWT + `RequireSuperAdmin` |
| Internal | `/api/internal/v1` | HMAC / cron |

Dashboard hanya memakai **public**, **tenant**, dan **console**.

---

## 2. Envelope respons

Setiap respons (sukses maupun gagal) dibungkus:

```json
{ "success": true, "code": 200, "data": { } }
```

- Sukses: `data` berisi payload (objek, array, atau `{ items: [...] }`).
- Gagal: `success: false`, ada `message` yang bisa ditampilkan ke user.

Frontend membuka envelope **sekali** di interceptor (`src/lib/api.ts`), jadi
kode halaman menerima `data` mentah. **Jangan** membungkus dua kali.

### Bentuk list

Dua bentuk diterima (frontend menangani keduanya):

```json
[ { }, { } ]                       // array langsung
{ "items": [ { }, { } ] }          // objek ber-items
```

Yang **disarankan**: `{ "items": [...], "total": 128 }` supaya pagination
mungkin. Ini yang dipakai mock.

---

## 3. Auth

- Login: `POST /api/public/v1/auth/login` → `{ tokens: { access_token, refresh_token }, user }`
- Refresh: `POST /api/public/v1/auth/refresh` body `{ refresh_token }` → pasangan token baru
- Header: `Authorization: Bearer <access_token>`
- JWT claims minimal: `user_id`, `role`, `tenant_id`, `site_id`
- Role: `superadmin` | `owner` | `staff` | `customer`
- `customer` **tidak** memakai dashboard

Interceptor frontend melakukan refresh otomatis sekali saat menerima `401`,
lalu mengulang request. Bila refresh gagal → token dibersihkan → ke `/login`.

---

## 4. Error

| Status | Kapan | Frontend |
| --- | --- | --- |
| 400 | Validasi gagal | Tampilkan `message` |
| 401 | Token absen/kedaluwarsa | Coba refresh sekali, lalu ke `/login` |
| 403 | Role tidak berwenang | Tampilkan "Akses ditolak" |
| 404 | Resource tidak ada | Pesan halus |
| 409 | Konflik (email/domain/slug duplikat, status booking salah) | Tampilkan `message` |
| 429 | Rate limit | Tampilkan saran tunggu |
| 500 | Kesalahan server | `ErrorState` + tombol coba lagi |

Semua error harus menyertakan `message` berbahasa Indonesia yang layak tampil.

---

## 5. Tipe data

| Nilai | Format | Contoh |
| --- | --- | --- |
| ID | string (UUID atau prefiks pendek) | `"tnt_padel"`, `"b3f1…"` |
| Uang | **integer rupiah** tanpa desimal | `250000` |
| Waktu | **RFC3339 / ISO8601 dengan timezone** | `"2026-09-17T08:00:00+07:00"` |
| Tanggal | `YYYY-MM-DD` | `"2026-09-17"` |
| Slug | lowercase, `[a-z0-9-]` | `"padel-kuningan"` |
| Status booking | enum | `held`·`pending`·`paid`·`checked_in`·`cancelled`·`no_show` |
| Status tenant | enum | `trial`·`active`·`suspended` |
| Status slot | enum | `open`·`closed` |
| Status domain | enum | `pending`·`active` |
| Template | enum | `sporty`·`clinical`·`wellness` |
| Resource type | enum | `court`·`doctor`·`room`·`class` |
| Vertical | enum | `padel`·`clinic`·`pilates`·`other` |

**Penting**: waktu harus menyertakan timezone. Frontend menampilkan langsung
memakai `Intl` (`id-ID`), jadi waktu tanpa zona akan salah tampil.

---

## 6. Scope tenant

- `owner`/`staff`: `tenant_id` diambil **dari JWT**, bukan dari body.
  Request yang menyertakan `tenant_id` milik tenant lain → `403`.
- `superadmin`: boleh menyertakan `?tenant_id=` untuk memfilter.
- `site_id` di JWT membatasi staff ke satu cabang. Bila `site_id` null,
  user melihat semua cabang tenant.

---

## 7. Pagination & filter

- Query: `?limit=&offset=` (default `limit=50`, maksimum `200`).
- Response disarankan: `{ items, total, limit, offset }`.
- Filter umum: `?status=`, `?site_id=`, `?resource_id=`, `?tenant_id=`,
  `?from=`, `?to=` (ISO, untuk slot).
- Search (bila ada): `?q=`.

Frontend saat ini mengirim `limit=200` untuk halaman overview. Bila data besar,
backend boleh menambahkan endpoint agregat (lihat `module-stats.md`) supaya
frontend tidak perlu menarik 200 baris.

---

## 8. Idempotency

- `POST /api/public/v1/bookings/{id}/checkout` menerima header `Idempotency-Key`.
- `POST /api/internal/v1/pay-callback` idempoten per `checkout_id`.
- Endpoint mutasi lain boleh idempoten namun tidak diwajibkan.

---

## 9. CORS & dev

- Dashboard dev: `http://localhost:3111` (Vite, `strictPort`).
- `safir-api` dev: `http://localhost:3110`.
- `safir-web` dev: `http://localhost:3112`.
- Backend harus mengizinkan origin dashboard (atau `*` di dev).

---

## 10. Checklist kontrak

- [ ] Semua respons memakai envelope `{success, code, data}`
- [ ] Uang integer rupiah, waktu ISO dengan timezone
- [ ] List mendukung `{items, total}` dan `limit`/`offset`
- [ ] Error menyertakan `message` Indonesia yang layak tampil
- [ ] Scope tenant diambil dari JWT, bukan body
- [ ] Mutasi mengembalikan objek terbaru (bukan hanya `{ok:true}`)

---

## Changelog

- 2026-09-17: dokumen awal.
