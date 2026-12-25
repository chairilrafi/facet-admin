# PRD — Modul Auth & Sesi

Login, refresh token, dan info sesi. Role menentukan area dashboard yang bisa
diakses. Frontend **wajib** menyelesaikan pemuatan sesi sebelum router dirender,
supaya guard role di `beforeLoad` tidak pernah race.

---

## Endpoint

### SUDAH ADA `POST /api/public/v1/auth/login`

Request:

```json
{ "email": "owner@padelkuningan.id", "password": "rahasia123" }
```

Response `200`:

```json
{
  "success": true,
  "code": 200,
  "data": {
    "tokens": { "access_token": "eyJ...", "refresh_token": "eyJ..." },
    "user": {
      "id": "uuid",
      "email": "owner@padelkuningan.id",
      "role": "owner",
      "tenant_id": "uuid",
      "site_id": null,
      "tenant_name": "Padel Kuningan",
      "site_name": null
    }
  }
}
```

- `password` minimum 6 karakter (frontend tidak memvalidasi panjang minimum).
- Gagal: `401` dengan `message` seperti `"Email atau password salah."`

**Perhatian kontrak**: frontend membaca `data.tokens.access_token`. Pastikan
bentuk ini, bukan `data.access_token`.

### SUDAH ADA `POST /api/public/v1/auth/refresh`

Request `{ "refresh_token": "..." }`, response berisi pasangan token baru:

```json
{ "data": { "access_token": "...", "refresh_token": "..." } }
```

Frontend menyimpan `refresh_token` baru bila ada; bila tidak, memakai yang lama.
Refresh gagal, frontend membersihkan token dan mengarahkan ke `/login`.

### BELUM ADA `POST /api/public/v1/auth/google`

Halaman login punya tombol **Lanjutkan dengan Google**. Endpoint ini belum ada
di safir-api.

Alur:

1. Frontend memakai Google Identity Services (client ID dari
   `VITE_GOOGLE_CLIENT_ID`), lalu menerima **ID token** (`credential`) dari Google.
2. Frontend mengirim ID token itu apa adanya ke backend — tidak ada parsing di
   klien:

```json
{ "credential": "eyJhbGciOiJSUzI1NiIs..." }
```

3. Backend **wajib memverifikasi** ID token: tanda tangan terhadap JWKS Google,
   klaim `aud` = client ID, `iss` = `accounts.google.com`, dan `exp` belum lewat.
4. Cari/daftarkan user dari `email` terverifikasi, tentukan role, lalu terbitkan
   pasangan token internal **dengan bentuk respons identik** `auth/login`:

```json
{
  "data": {
    "tokens": { "access_token": "eyJ...", "refresh_token": "eyJ..." },
    "user": { "id": "uuid", "email": "owner@padelkuningan.id", "role": "owner" }
  }
}
```

Keputusan yang perlu diambil backend:

| Pertanyaan | Usulan |
| --- | --- |
| Email Google tidak terdaftar | Tolak `403` (dashboard operator bukan pendaftaran publik) |
| `email_verified` = false | Tolak `401` |
| Role ditentukan bagaimana | Dari record user; jangan dari pola email |
| Perlu simpan `google_sub`? | Ya, untuk mengikat akun tanpa bergantung email |

Kontrak mock sudah memakai bentuk di atas (membaca klaim `email` dari JWT),
sehingga frontend tidak perlu berubah saat endpoint asli tersedia.

### PERLU VERIFIKASI `GET /api/console/v1/auth/me`

Endpoint ini sudah ada tetapi dipakai untuk **semua role** (nama path-nya
menyesatkan). Respons harus lengkap untuk owner/staff:

```json
{
  "data": {
    "id": "uuid",
    "email": "owner@padelkuningan.id",
    "role": "owner",
    "tenant_id": "uuid",
    "site_id": null,
    "tenant_name": "Padel Kuningan",
    "site_name": null
  }
}
```

Field yang wajib ada (dipakai dashboard):

| Field | Dipakai untuk |
| --- | --- |
| `id` | identitas |
| `email` | tampil di rail |
| `role` | guard rute + menu |
| `tenant_id` | scope request |
| `site_id` | tampil "site aktif" di rail |
| `tenant_name` | label konteks (opsional, nice-to-have) |
| `site_name` | label konteks (opsional, nice-to-have) |

Dua opsi:

1. **Pertahankan** path `/api/console/v1/auth/me` dan pastikan terbuka untuk
   semua role yang login. Paling murah, frontend tidak berubah.
2. **Tambah** `GET /api/tenant/v1/auth/me` untuk non-superadmin, dan batasi
   console hanya untuk superadmin. Frontend perlu penyesuaian kecil.

**Rekomendasi: opsi 1.**

---

## Permission matrix

| Role | Area yang boleh |
| --- | --- |
| `superadmin` | `/console/*` |
| `owner` | root level (`/overview`, `/sites`, …) |
| `staff` | `/staff/*` |
| `customer` | **tidak ada** akses dashboard |

Pelanggaran di frontend: diarahkan ke home role-nya sendiri. Backend tetap
memvalidasi per-endpoint; guard frontend hanya UX.

---

## Perilaku frontend (acuan)

```
AuthProvider mount
  ada token di localStorage?
    tidak -> user=null, loading=false
    ya    -> GET /auth/me
               sukses -> set user, loading=false
               gagal  -> decode payload JWT sebagai fallback
                          ada role -> set user (tanpa tenant_name)
                          tidak    -> user=null
  RouterProvider baru dirender (splash kristal selama loading)
```

Fallback decode JWT memakai `role`, `tenant_id`, `site_id` dari claims.
Karena itu claims ini **wajib ada di access token**.

---

## Acceptance criteria

- [ ] Login sukses mengembalikan `data.tokens.access_token` dan `refresh_token`
- [ ] `401` saat password salah menyertakan `message` Indonesia
- [ ] `/auth/me` mengembalikan `id, email, role, tenant_id, site_id`
- [ ] Access token memuat claims `role`, `tenant_id`, `site_id`
- [ ] Refresh memutar token dan endpoint lama tetap jalan dengan token baru
- [ ] Owner tidak bisa memanggil endpoint console (`403`)

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | `/auth/me` lengkap untuk owner/staff | verifikasi |
| 2 | Claims `tenant_id`/`site_id` ada di access token | verifikasi |
| 3 | `/auth/me` boleh diakses semua role login | verifikasi |

---

## Changelog

- 2026-09-17: dokumen awal.
