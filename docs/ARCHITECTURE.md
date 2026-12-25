# Arsitektur safir-cms

> Doc ini mengikat **konvensi URL/trailing slash** di sisi CMS. Kontrak API
> (envelope, auth, error, tipe) tetap di `docs/prd/00-konvensi.md` §1.

## Konvensi URL API

- **Tanpa trailing slash.** Resource root ditulis `/api/tenant/v1/sites`,
  bukan `/api/tenant/v1/sites/`; path detail juga tanpa slash penutup
  (`/api/tenant/v1/sites/{id}`).
- Path selalu **lengkap dan berawalan** `/api/{public|tenant|console}/v1/...`
  — tidak pakai path relatif terhadap `baseURL`.
- **Tanpa trailing slash adalah satu-satunya pola aman.** `safir-api` hanya
  menerima dua bentuk (dengan & tanpa slash) untuk root yang di-mount lewat
  `r.Route(...)` + `Get("/")` (chi mendaftarkan `pattern` dan `pattern+"/"`).
  Root yang didaftarkan flat — `stats`, `content`, `theme`, dan `slots` publik
  (`/api/public/v1/slots`, `/api/public/v1/{tenant}/slots`) — **hanya** satu
  bentuk: versi ber-slash (`/api/tenant/v1/stats/`, `/api/tenant/v1/content/`)
  membalas 404. Detail path ber-slash juga 404. Jadi CMS tidak pernah menulis
  slash penutup.
- Dua instance axios di `@/lib/api` dengan peran berbeda (`src/lib/api.ts`):
  - **`api`** — request ber-auth. `attachAuth(api)` memasang header
    `Authorization: Bearer ...`, interceptor response meng-unwrap `{data}`
    sekali, dan interceptor 401 melakukan refresh token otomatis. Pakai ini
    untuk semua endpoint tenant/console.
  - **`publicApi`** — request publik tanpa auth. **Tanpa** interceptor auth
    maupun unwrap; pemanggil membuka envelope `res.data.data` sendiri
    (contoh: login/register/google di `src/lib/auth.tsx`, refresh di
    `src/lib/api.ts`). Hanya untuk auth publik.
- Jangan pakai `fetch` mentah — selalu `api` atau `publicApi`.
