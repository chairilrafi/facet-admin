# Modul — Auth & sesi

Login/registrasi publik dan pemulihan sesi. Tidak memakai AppLayout.

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/login` | `src/app/LoginPage.tsx` | email/password + Google |
| `/register` | `src/app/RegisterPage.tsx` | daftar tenant trial (Google/email) |
| `/forgot-password` | `src/app/ForgotPasswordPage.tsx` | minta tautan reset password lewat email |
| `/reset-password?token=` | `src/app/ResetPasswordPage.tsx` | buat password baru dari tautan email |
| `/` | `src/app/router.tsx` | redirect ke home per role |

Guard: `src/app/router.tsx` (`requireAuth`, `requireRole`), sesi:
`src/lib/auth.tsx` + `src/lib/auth-snapshot.ts`.

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| POST | `/api/public/v1/auth/login` | login → `{tokens:{access_token,refresh_token}, user}` |
| POST | `/api/public/v1/auth/register` | daftar trial → tenant + owner + token (`201`) |
| POST | `/api/public/v1/auth/google` | login Google (email belum terdaftar → `404`) |
| POST | `/api/public/v1/auth/refresh` | rotasi token |
| POST | `/api/public/v1/auth/forgot-password` | kirim link reset (selalu 200 untuk email valid) |
| POST | `/api/public/v1/auth/reset-password` | tukar token → password baru |
| GET | `/api/console/v1/auth/me` | sesi aktif (semua role) |

## Catatan

- Register menerima `business_name, vertical, email, phone?, name?, password`
  atau `google_credential`; email terpakai → `409`.
- Google login email tak dikenal → `404 GOOGLE_ACCOUNT_NOT_REGISTERED` →
  halaman mengarahkan ke `/register`.
- `VITE_GOOGLE_CLIENT_ID` kosong → tombol Google mock via `VITE_MOCK_GOOGLE_EMAIL`.

## Changelog

- 2026-12-15: halaman `/forgot-password` + `/reset-password`; link "Lupa
  password?" di `/login`; error 503 ditampilkan bila email belum dikonfigurasi.

- 2026-12-15: register sukses (email/Google) mengarah ke `/onboarding` untuk
  owner baru; owner yang sudah login tetap ke home rolenya.

- 2026-09-19: dokumentasi modul.
