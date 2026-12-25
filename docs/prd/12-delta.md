# PRD 12 — Ringkasan Delta Backend

Daftar lengkap pekerjaan backend agar dashboard bisa lepas dari mock.
Diurutkan berdasarkan prioritas.

Rujukan: `safire/README.md`, `safir-api/docs/module/*.md`,
`safir-cms/docs/prd/module-*.md`.

---

## Legenda

| Simbol | Arti |
| --- | --- |
| SUDAH | endpoint sudah ada; cukup verifikasi kontrak |
| BARU | endpoint baru |
| UBAH | perubahan pada endpoint yang ada |

---

## Ringkasan

| # | Modul | Kebutuhan | Jenis | Prioritas |
| --- | --- | --- | --- | --- |
| 1 | auth | `/auth/me` lengkap untuk owner/staff | verifikasi | P0 |
| 2 | auth | claims `tenant_id`/`site_id` di access token | verifikasi | P0 |
| 3 | tenant | `site_count`, `resource_count` di list | BARU | P1 |
| 4 | tenant | `PUT /tenants/{id}` | BARU | P1 |
| 5 | tenant | suspend tenant | BARU | P1 |
| 6 | site | `PUT /tenant/v1/sites/{id}` | BARU | P0 |
| 7 | site | `DELETE /tenant/v1/sites/{id}` | BARU | P1 |
| 8 | resource | field `is_active` | BARU | P1 |
| 9 | resource | `PUT /tenant/v1/resources/{id}` | BARU | P0 |
| 10 | resource | `DELETE /tenant/v1/resources/{id}` | BARU | P1 |
| 11 | slot | `PUT /tenant/v1/slots/{id}` | BARU | P0 |
| 12 | slot | `DELETE /tenant/v1/slots/{id}` | BARU | P1 |
| 13 | slot | `resource_name` di respons list | BARU | P0 |
| 14 | slot | respons `generate` memuat `created` | BARU | P2 |
| 15 | booking | respons `checkin` memuat `customer_name`, `resource_name` | BARU | P1 |
| 16 | booking | `GET /tenant/v1/bookings/{id}` | BARU | P2 |
| 17 | content | penulisan semua section dengan `site_id` | verifikasi | P1 |
| 18 | domain | console domains tanpa `RequireTenant` | UBAH | P1 |
| 19 | users | field `is_active` | BARU | P1 |
| 20 | users | filter `role`, `q` di console | BARU | P2 |
| 21 | stats | `GET /tenant/v1/stats` | BARU | P1 |
| 22 | stats | `GET /console/v1/stats` | BARU | P1 |

**P0** = dibutuhkan agar fitur yang sudah dibangun berfungsi penuh.
**P1** = melengkapi CRUD & operasional.
**P2** = penyempurnaan.

---

## P0 — verifikasi kontrak

Endpoint sudah ada; yang dibutuhkan hanya memastikan bentuk responsnya.

- [ ] `GET /api/console/v1/auth/me` dapat diakses **semua role** yang login
      dan mengembalikan `id, email, role, tenant_id, site_id`.
- [ ] Access token memuat claims `role`, `tenant_id`, `site_id` (dipakai
      sebagai fallback bila `/auth/me` gagal).
- [ ] `GET /api/tenant/v1/slots` menyertakan `resource_name`.
- [ ] `PUT`/`DELETE` untuk site dan resource tersedia (butuh routing baru).

---

## Yang sudah lengkap (tidak perlu diubah)

| Endpoint | Catatan |
| --- | --- |
| `POST /api/public/v1/auth/login` | pastikan `data.tokens.access_token` |
| `POST /api/public/v1/auth/refresh` | rotasi token |
| `GET/POST /api/console/v1/tenants` | + approve |
| `GET/POST /api/tenant/v1/sites` | + console sites |
| `GET/POST /api/tenant/v1/resources` | |
| `GET /api/tenant/v1/slots` | + generate |
| `GET /api/tenant/v1/bookings` | + checkin + cancel |
| `GET /api/console/v1/bookings` | |
| `GET/PUT /api/tenant/v1/content` | + theme |
| `GET/POST /api/tenant/v1/domains` | + verify + delete |
| `GET/POST/PUT/DELETE /api/tenant/v1/users` | + reset-password |
| `GET /api/console/v1/users` | |

---

## Urutan pengerjaan yang disarankan

1. **Verifikasi P0** — pastikan `/auth/me`, claims JWT, dan `resource_name`.
   Tanpa ini, login dan tabel bisa kosong.
2. **Tambah endpoint PUT/DELETE** untuk site, resource, slot. Ini membuka
   tombol Ubah/Hapus yang sudah ada di UI.
3. **Field `is_active`** pada resource dan user.
4. **Stats** tenant & console — menggantikan agregasi klien.
5. **Pelengkap**: `PUT /tenants/{id}`, suspend, detail booking, filter console.

---

## Kontrak yang paling sering jadi sumber bug

1. **Envelope dobel** — `data` dibungkus lagi di dalam `data`.
2. **Waktu tanpa timezone** — membuat semua jam bergeser 7 jam.
3. **Uang desimal** — kirim integer rupiah, bukan float atau string berformat.
4. **PII ciphertext** — `customer_name`, `name` user harus sudah didekripsi.
5. **Scope tenant dari body** — harus dari JWT; body diabaikan untuk owner/staff.
6. **List tanpa `items`** — pastikan minimal salah satu bentuk yang didukung
   terpenuhi; disarankan `{ items, total }`.

---

## Cara mengetes kesiapan

Setelah backend siap, matikan mock dan jalankan dashboard:

```bash
VITE_USE_MOCK=false npm run dev
```

Lalu periksa berurutan:

1. Login sebagai superadmin -> `/console/overview` tampil KPI.
2. Login sebagai owner -> `/overview` tampil KPI + chart.
3. Login sebagai staff -> `/staff/today` tampil jadwal.
4. Setiap halaman dengan tabel: data muncul, filter jalan.
5. Mutasi: tambah cabang, tambah resource, generate slot, check-in.

Bila ada yang gagal, cek Network tab: bandingkan bentuk respons dengan
`safir-cms/src/mock/handlers.ts` yang menjadi acuan kontrak.

---

## Changelog

- 2026-09-17: dokumen awal.
