# Modul — Onboarding mandiri

Wizard 4 langkah untuk owner baru setelah mendaftar. Spec:
`safir-api/docs/superpowers/specs/2026-12-08-selfserve-onboarding-design.md`.

## Route

| Route | Berkas | Role |
| --- | --- | --- |
| `/onboarding` | `src/app/OnboardingPage.tsx` | owner |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/onboarding` | `{step, checklist:{resource, slot, payment, published}}` |
| PUT | `/api/tenant/v1/onboarding` | simpan posisi langkah `{step: 0..4}` |
| POST | `/api/tenant/v1/resources` | langkah 1 (endpoint lama) |
| POST | `/api/tenant/v1/slots/generate` | langkah 2 (endpoint lama) |
| POST | `/api/tenant/v1/payment/instructions` | langkah 3 (endpoint lama) |

## Alur

1. **Resource** — `ResourceStep`: form cabang/tipe/nama/kapasitas/durasi/harga.
2. **Slot** — `SlotStep`: resource tujuan, tanggal, jam mulai–selesai.
3. **Instruksi bayar** — `PaymentStep`: metode (bank/QRIS/e-wallet), label, rekening, catatan.
4. **Pratinjau** — `PreviewStep`: ringkasan checklist + tombol buka halaman publik
   (`lib/public-site.ts`).

Langkah aktif = langkah pertama yang checklist-nya belum selesai; bisa ditinggal
(step disimpan di server) dan dilanjutkan kapan saja. Tombol **Lewati dulu** →
`/overview`. Selesai (langkah 4) → step 4 + kembali ke `/overview`.

- Register sukses (email/password maupun Google) → `/onboarding` (hanya
  pendaftaran baru; owner yang sudah login tetap ke halaman biasanya).
- `OwnerOverviewPage` menampilkan banner "Selesaikan setup venue Anda" selama
  resource/slot/instruksi belum lengkap.
- Mock (`src/mock/handlers.ts`) melayani `GET/PUT /api/tenant/v1/onboarding`.

## Guard bundle mock

- `src/mock/adapter.ts`: `USE_MOCK = VITE_USE_MOCK === "true"` (opt-in).
- `Dockerfile` + CI mengirim `VITE_USE_MOCK=false`.
- `scripts/check-bundle.mjs` (`npm run check:bundle`): gagal bila
  `mock.local`, `booking.mock.session`, atau `createMockGoogleCredential`
  muncul di `dist/assets/*.js`.

## Struktur file

`src/app/OnboardingPage.tsx`, `src/features/onboarding/service.ts`,
`src/features/onboarding/steps/{ResourceStep,SlotStep,PaymentStep,PreviewStep}.tsx`,
`scripts/check-bundle.mjs`.

## Changelog

- 2026-12-15: dokumentasi awal + implementasi wizard, banner overview,
  redirect register, guard bundle mock.
