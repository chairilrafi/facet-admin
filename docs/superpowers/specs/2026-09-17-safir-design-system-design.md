# Safir Design System & Role Guard — safir-cms

- **Tanggal**: 2026-09-17
- **Status**: disetujui, siap direncanakan
- **Cakupan**: fondasi design system + hardening role guard + 4 halaman contoh

---

## 1. Latar & masalah

`safir-cms` saat ini memakai styling ad-hoc: warna indigo/slate hardcoded di
setiap komponen (`bg-indigo-600`, `text-slate-500`), radius tidak konsisten, shadow
`shadow-sm` di semua kartu, tanpa lapisan token, dan tanpa mode gelap. Ini
menyimpang dari `safir-web/DESIGN.md` yang menetapkan identitas **Safir** (biru
safir, "Crystal Precision") sebagai sumber kebenaran visual keluarga produk.

Selain itu ditemukan masalah keamanan/UX: `appLayoutRoute` hanya memanggil
`requireAuth()` (cek keberadaan token), bukan cek role. Akibatnya user `owner`
dapat membuka `/console/*` lewat URL langsung, dan `staff` dapat membuka `/app/*`.

Masalah ketiga: tidak ada komponen chart sama sekali, padahal halaman overview
membutuhkan visualisasi (tren booking, okupansi, omset).

### Tujuan

1. Menegakkan design system Safir 3 lapis (primitive → semantic → component) yang
   dipakai bersama light & dark mode.
2. Menutup celah otorisasi di lapisan routing.
3. Menyediakan komponen chart/stats SVG kustom untuk halaman overview.
4. Memberikan contoh implementasi pada 4 halaman sebagai referensi pola.

### Di luar cakupan

- Fitur baru / endpoint baru (API menyesuaikan frontend).
- Redesign seluruh 17 halaman (hanya 4 contoh; sisanya menyusul mengikuti pola).
- Membership/paket, promo/voucher, reminder WhatsApp, laporan omset detail.
- Perubahan pada repo `safir-api` dan `safir-web`.

---

## 2. Keputusan yang diambil

| # | Pertanyaan | Keputusan |
| --- | --- | --- |
| 1 | Scope kerja | **Redesign + hardening dulu** (bukan feature-complete dulu) |
| 2 | Arah visual | **A1 — Soft structural**: kepadatan A (rapat, kerja cepat) dengan kartu double-bezel, ambient shadow lembut, hairline bertingkat |
| 3 | Light/dark | **System sebagai default + toggle 3 pilihan** (Light/Dark/System), disimpan di localStorage |
| 4 | Dark palette | Diserahkan ke agent: **Safir-tinted** (bukan abu netral), aksen terang untuk grafik |
| 5 | Chart | **SVG kustom**, nol dependensi |
| 6 | Arsitektur token | **CSS vars 3 lapis + Tailwind 4 `@theme inline`** |
| 7 | Cakupan halaman | **Fondasi + 4 halaman contoh** (Login, Console Overview, Owner Overview, Bookings) |
| 8 | Font | Self-host via `@fontsource`: Plus Jakarta Sans + Inter + JetBrains Mono |

### Halaman contoh (4)

1. **Login** (`/login`)
2. **Console Overview** (`/console/overview`) — superadmin
3. **Owner Overview** (`/app/overview`) — owner
4. **Bookings** (`/app/bookings` + varian console) — owner/superadmin

Keempatnya mewakili spektrum: auth tanpa sidebar, console lintas-tenant, overview
dengan chart, dan tabel data dengan aksi/dialog.

---

## 3. Arsitektur token

Tiga lapis, satu file `src/styles/tokens.css`. Komponen **tidak boleh** memakai hex
mentah (aturan DESIGN.md §2).

### 3.1 Primitive

Diambil dari DESIGN.md §2.1, tanpa nilai baru:

```css
--safir-100: #dbe6ff;  --safir-200: #b9cdff;  --safir-300: #8ab0ff;
--safir-400: #4f7df0;  --safir-500: #2f5fe0;  --safir-600: #1d4ed8;
--safir-700: #183fae;  --safir-800: #12275c;  --safir-900: #0a1533;
--prism-100: #eaf1ff;
--paper: #f7f9fc;  --surface: #eef2f8;  --hairline: #e4e9f2;
```

### 3.2 Semantic (light di `:root`, dark di `[data-theme="dark"]`)

Runtime token memakai nama **tanpa** prefiks `color-` agar pemetaan `@theme` tidak
self-referential (mengikuti pola repo saat ini: `--primary` → `--color-primary`).

| Token runtime | Light | Dark |
| --- | --- | --- |
| `--bg` (canvas) | `#f7f9fc` | `#0a1533` |
| `--elevated` (kartu/core) | `#ffffff` | `#0d1a3c` |
| `--shell` (gradasi shell bezel) | `#ffffff → #f0f4fa` | `rgba(255,255,255,.075) → rgba(255,255,255,.022)` |
| `--fg` | `#0a1533` | `#eef3ff` |
| `--muted-fg` | `#6b7a99` | `#93a3c4` |
| `--hairline` | `#e4e9f2` | `rgba(255,255,255,.085)` |
| `--hairline-soft` | `#eef2f8` | `rgba(255,255,255,.055)` |
| `--primary` | `#1d4ed8` | `#4f7df0` |
| `--primary-hover` | `#183fae` | `#6d95f6` |
| `--accent` | `#4f7df0` | `#8ab0ff` |
| `--inverse-bg` | `#0a1533` | `#081128` |
| `--on-inverse` | `#ffffff` | `#eef3ff` |

Status (pill/badge), light → dark. Setiap pasangan diekspos sebagai dua var:
`--status-{n}-bg` dan `--status-{n}-fg`:

| Nama | Light bg / fg | Dark bg / fg |
| --- | --- | --- |
| `ok` | `#e7f6ec` / `#166534` | `rgba(52,199,89,.15)` / `#7fe0a2` |
| `warn` | `#fff5e6` / `#9a5b06` | `rgba(255,159,10,.15)` / `#ffc46b` |
| `info` | `#dbe6ff` / `#12275c` | `rgba(79,125,240,.22)` / `#adc6ff` |
| `danger` | `#fee2e2` / `#991b1b` | `rgba(255,69,58,.16)` / `#ff9d94` |

Chart series (kontras terjamin di dua mode):

```css
--chart-1: var(--primary);   /* seri utama */
--chart-2: var(--accent);    /* seri pembanding */
--chart-3: var(--safir-300); /* garis bantu */
--chart-4: var(--safir-200);
```

### 3.3 Component

```css
/* Radius — dashboard-density (lebih rapat dari main-site 20px; lihat §5) */
--card-radius: 16px;  --control-radius: 12px;  --pill-radius: 9999px;
/* Bezel */
--bezel-pad: 3px;  --bezel-radius: calc(var(--card-radius) - var(--bezel-pad));
/* Elevasi: nyaris datar (DESIGN.md §4) */
--shadow-ambient: 0 10px 26px -20px rgb(10 21 51 / .34);
--shadow-ambient-strong: 0 24px 60px -30px rgb(10 21 51 / .45);
--shadow-inset-hi: inset 0 1px 0 rgb(255 255 255 / .9);   /* dark: rgba(255,255,255,.10) */
/* Kontrol */
--control-border: var(--hairline);
--focus-ring: 0 0 0 3px rgb(79 125 240 / .28);
```

### 3.4 Integrasi Tailwind 4

`globals.css` memetakan token runtime ke namespace `--color-*` Tailwind via
`@theme inline` (nama kiri = nama utility, nama kanan = token runtime):

```css
@theme inline {
  --color-bg: var(--bg);
  --color-elevated: var(--elevated);
  --color-fg: var(--fg);
  --color-muted: var(--muted-fg);
  --color-hairline: var(--hairline);
  --color-primary: var(--primary);
  --color-accent: var(--accent);
  --color-inverse: var(--inverse-bg);
  --radius-card: var(--card-radius);
  --radius-control: var(--control-radius);
  --font-display: "Plus Jakarta Sans", sans-serif;
  --font-body: "Inter", sans-serif;
  --font-mono: "JetBrains Mono", monospace;
}
```

Utility yang diharapkan tersedia: `bg-bg`, `bg-elevated`, `text-fg`, `text-muted`,
`border-hairline`, `bg-primary`, `text-accent`, `rounded-card`, `rounded-control`,
`font-display`, `font-mono`. Status & chart diakses lewat var langsung
(`bg-[var(--status-ok-bg)]`, `stroke="var(--chart-1)"`) karena nilainya berpasangan
(bg+fg) dan tidak dipetakan ke utility.

### 3.5 Tipografi

Dashboard lebih padat dari main-site: skala disesuaikan turun satu tingkat, dan
**konvensi yang mengikat** adalah `DESIGN.md` dashboard yang akan ditulis
(turunan dari `safir-web/DESIGN.md`, bukan salinan mentah).

| Peran | Font | Token ukuran | Catatan |
| --- | --- | --- | --- |
| Display halaman | Plus Jakarta Sans 600, tracking `-0.022em` | `--text-title 1rem` | `PageHeader` |
| Angka KPI | Plus Jakarta Sans 600, tracking `-0.03em` | `--text-stat 1.5rem` | tabular-nums |
| Heading kartu | Plus Jakarta Sans 600 | `--text-card 0.6875rem` | `font-display`, `text-xs` |
| Body/UI | Inter 400–500 | `--text-ui 0.6875rem` | kepadatan A |
| Meta/label | JetBrains Mono 500 | `--text-micro 0.625rem`, tracking `.11em`, uppercase | label tabel, crumbs |

Body main-site (16px) **tidak** dipakai di dashboard — densitas operasional A
menuntut 11–12px sebagai basis UI, dengan KPI 24px sebagai jangkar visual.
Angka data selalu `font-variant-numeric: tabular-nums`; tidak ada gradient text.

**Catatan konflik skill**: skill `high-end-visual-design` melarang font Inter.
Larangan itu **tidak berlaku** di repo ini karena `safir-web/DESIGN.md` (sumber
kebenaran bersama) menetapkan Inter sebagai body font keluarga produk. Prinsip
high-end yang tetap diterapkan: double-bezel, easing custom, macro-rhythm,
pelarangan shadow keras, dan pelarangan motion generik.

---

## 4. Tema & mode

- Atribut `data-theme="light|dark"` pada `<html>`. Bila tidak diset, ikut
  `prefers-color-scheme`.
- `localStorage` key: `safir.theme` = `"light" | "dark" | "system"` (default `"system"`).
- Skrip inline kecil di `index.html` (sebelum bundle) menetapkan atribut agar tidak
  ada flash-of-wrong-theme.
- Hook `useTheme()` mengembalikan `{ mode, resolved, setMode }`; `ThemeToggle`
  (SegmentedControl ikon) di footer sidebar & pojok halaman login.
- Mode gelap **hanya** menimpa lapisan semantic + beberapa nilai component (bezel,
  inset highlight), bukan utilitas Tailwind per elemen.

---

## 5. Komponen shared (`src/shared/`)

Setiap komponen: satu file, satu tanggung jawab, bisa dipahami tanpa membaca
internalnya. Semua mengonsumsi token, tanpa hex, tanpa dependensi ikon eksternal.

| Komponen | Peran kunci | Catatan |
| --- | --- | --- |
| `Card` (+ `Card.Header/Body`) | double-bezel (shell + core) | pengganti `Card` lama |
| `Button` | `primary/secondary/ghost/danger`, `sm/md` | pill, `active:scale-[.98]`, focus ring |
| `Input`, `Select`, `Textarea`, `Checkbox`, `Radio`, `Switch` | kontrol form | `Select` custom (listbox aksesibel) |
| `Field` | label + hint + error | `aria-describedby`, `aria-invalid` |
| `Badge` | pill status bertitik | dasar `BookingBadge` |
| `Table` | header mono, hairline, state loading/empty | |
| `Dialog`, `ConfirmDialog`, `Toast` | modal & feedback | pengganti `window.confirm/prompt` |
| `SegmentedControl` | filter periode/status | |
| `Tabs` | section konten | |
| `StatCard` | KPI: label mono, nilai tabular, delta, sparkline | |
| `PageHeader` | crumbs mono + judul + slot aksi | |
| `EmptyState`, `LoadingState`, `ErrorState` | state konsisten | |
| `CrystalMark` | glif safir faceted (SVG) | nav, login, favicon |
| `ThemeToggle` | Light/Dark/System | footer sidebar |

Ikon: garis 1.5px, `stroke="currentColor"`, ukuran 16/20, ditulis sendiri sebagai
set fungsi SVG (tanpa emoji, tanpa ikon dalam lingkaran berwarna).

### Aturan visual (dari DESIGN.md, ditegakkan)

- Facet hanya bila punya alasan struktural; default A1 **tanpa** facet di kartu
  biasa — facet dipakai pada momen tertentu (mis. kartu CTA, showcase).
- Satu aksi primer dominan per viewport.
- Tidak ada blob, orb glow, glassmorphism tanpa alasan, gradient pelangi.
- Kontras teks ≥ 4.5:1 (dark: fg 14:1, muted 6.4:1 — sudah diverifikasi).

---

## 6. Chart (SVG kustom)

Lokasi `src/shared/chart/`. Semua menerima data via prop murni (tanpa fetch),
sehingga mudah diuji dan dipakai ulang.

| Komponen | Dipakai untuk |
| --- | --- |
| `LineChart` | tren booking/omset (multi-seri opsional + area) |
| `BarChart` | slot terisi per jam; perbandingan cabang |
| `Sparkline` | inline di `StatCard` |
| `DonutChart` | komposisi status booking |
| `BarMeter` | progres okupansi (`cap_booked/cap_total`) |

Aturan: grid hairline; tanpa chart junk; tooltip hover via `<g>` transparan per
titik; `preserveAspectRatio="none"` untuk responsif; sumbu & angka tabular;
`prefers-reduced-motion` mematikan animasi.

---

## 7. Role guard

**Masalah**: `appLayoutRoute.beforeLoad = requireAuth()` hanya cek token.

**Perbaikan struktur rute** (`src/app/router.tsx`):

```
rootRoute
├── loginRoute                         /login
└── protected (requireAuth)
    ├── console  (requireRole superadmin)   → /console/*
    ├── tenant   (requireRole owner)        → /app/*
    ├── staff    (requireRole staff)        → /staff/*
    └── indexRoute (HomeRedirect)
```

- `AuthProvider` menyelesaikan `loading` **sebelum** router dirender: `main.tsx`
  menampilkan splash `CrystalMark` selama `loading`, lalu merender `RouterProvider`.
  Dengan begitu `beforeLoad` dapat membaca user final tanpa race.
- Role tidak cocok → `redirect` ke home sesuai role (bukan halaman kosong).
- `RequireRole` dipertahankan sebagai lapisan kedua (pertahanan berlapis) dengan
  pesan halus bila terjadi.

---

## 8. Dampak & migrasi

- `src/styles/globals.css` ditulis ulang: import `tokens.css`, `@theme inline`,
  import font, base body.
- `index.html`: skrip anti-FOUC + `<title>` + meta `theme-color`.
- `main.tsx`: gate loading + `ThemeProvider` + `ToastProvider`.
- 4 halaman contoh ditulis ulang memakai komponen baru.
- Halaman lain (13 sisanya) tetap jalan tanpa perubahan — token baru bersifat
  **aditif**, kelas lama (indigo/slate) masih resolve sampai dimigrasikan.
- `package.json`: tambah `@fontsource/plus-jakarta-sans`, `@fontsource/inter`,
  `@fontsource/jetbrains-mono`.
- Dokumentasi: `DESIGN.md` baru untuk dashboard (bahasa Safir, spesifikasi
  komponen, tabel token) + `docs/index.md` diperbarui.

### Verifikasi

- `npm run typecheck` bersih.
- `npm run lint` (biome) untuk file yang disentuh bersih.
- Pemeriksaan manual: keempat halaman di light & dark, path `/console/*` sebagai
  owner → redirect, `/app/*` sebagai staff → redirect.

---

## 9. Risiko

| Risiko | Mitigasi |
| --- | --- |
| Migrasi besar menyentuh banyak file | Cakupan dibatasi fondasi + 4 halaman; token aditif |
| Flash tema salah saat load | Skrip inline pra-bundle di `index.html` |
| Race condition loading auth vs guard | Gate splash sebelum router dirender |
| Token terlewat dipakai langsung (hex) | Aturan review: tidak ada hex di `src/shared` & `src/app`; validator token bila perlu |
| Font menambah berat bundle | Hanya subset latin + weight yang dipakai; self-host |

---

## 10. Yang tidak diubah

- Kontrak API & endpoint (frontend menyesuaikan).
- Struktur `AuthProvider` selain penambahan gate.
- Nama route & path URL.
