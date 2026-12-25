# DESIGN.md — facet-admin · Facet Crystal

Sumber kebenaran visual untuk dashboard operator (`facet-admin`).
Turunan dari `facet-ui/DESIGN.md` (keluarga kristal **Facet**), dengan
penyesuaian **densitas operasional**: lebih rapat, angka tabular, chrome tipis.

Agent & developer **wajib** merujuk file ini sebelum menambah warna, font,
komponen, atau token baru.

---

## 1. Hubungan dengan main-site

| Aspek | Main-site (`facet-ui`) | Dashboard (`facet-admin`) |
| --- | --- | --- |
| Palette | Facet terkunci | Facet terkunci (identitas sama) |
| Tema merchant | Mengubah landing tenant | **Tidak berlaku** — dashboard selalu Facet |
| Densitas | Lapang, editorial | **Rapat**, operasional (kerja seharian) |
| Skala teks | body 16px | UI 12–14px (lantai 12px), KPI 26–28px |
| Radius kartu | 20px | **16px** (chrome lebih kecil) |
| Fungsi | Marketing & landing | Kerja: data, tabel, form, chart |

Tema merchant (`sporty`/`clinical`/`wellness`) hanya mengubah **situs tenant**.
Dashboard selalu Facet — jangan mewarnai chrome dashboard dengan warna tenant.

---

## 2. Narrative spine — Crystal Precision (dashboard)

| Prinsip | Wujud di dashboard |
| --- | --- |
| **Calibration** | Grid presisi, hairline 1px, **angka tabular**, label monospace |
| **Isolation** | Setiap kartu = satu entitas mandiri; double-bezel memisahkan lapisan |
| **Facet** | Hanya pada momen terstruktur (CTA, penanda sudut pandang) — **bukan** dekorasi tiap kartu |
| **Refraction** | Satu `prism-band` sebagai aksen, maksimal satu per viewport |

**Dilarang**: blob, orb glow, glassmorphism tanpa alasan, gradient pelangi/ungu-biru "AI",
shadow gelap keras, border abu tebal, ikon dalam lingkaran warna-warni, emoji.

---

## 3. Arah visual yang dipilih — A1 "Soft structural"

Kepadatan **A** (rapat, kerja cepat) dengan perlakuan permukaan premium:

- **Canvas** abu-biru sangat muda (`--bg`), bukan putih datar.
- **Kartu double-bezel**: shell gradasi tipis + core putih, hairline bertingkat.
- **Ambient shadow lembut**: satu arah, sangat menyebar, tidak terlihat sebagai "kotak".
- **Elevasi nyaris datar**: konten dipisahkan oleh hairline, bukan shadow tebal.

```
┌─ shell (gradasi + hairline + ambient shadow) ─┐
│  ┌─ core (bg-elevated, radius lebih kecil) ─┐  │
│  │  konten                                  │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

Implementasi: utilitas `.bezel` + `.bezel-core` (`src/styles/globals.css`).
Komponen `Card` membungkusnya.

---

## 4. Token architecture

Tiga lapis, satu file: **`src/styles/tokens.css`**. Komponen **tidak boleh** memakai hex.

### 4.1 Primitive

```css
--facet-100:#dbe6ff  --facet-200:#b9cdff  --facet-300:#8ab0ff  --facet-400:#4f7df0
--facet-500:#2f5fe0  --facet-600:#1d4ed8  --facet-700:#183fae  --facet-800:#12275c
--facet-900:#0a1533  --prism-100:#eaf1ff
--paper:#f7f9fc  --surface:#eef2f8  --hairline:#e4e9f2
```

### 4.2 Semantic

Runtime token memakai nama **tanpa** prefiks `color-`, lalu dipetakan ke namespace
Tailwind di `@theme inline` (mencegah pemetaan self-referential).

| Runtime | Light | Dark |
| --- | --- | --- |
| `--bg` | `#f7f9fc` | `#0b0e14` |
| `--elevated` | `#ffffff` | `#111620` |
| `--shell-from` / `--shell-to` | `#ffffff` / `#f0f4fa` | `rgb(255 255 255/.065)` / `rgb(255 255 255/.02)` |
| `--fg` | `#0a1533` | `#eef1f6` |
| `--muted-fg` | `#6b7a99` | `#8d97ab` |
| `--hairline-c` | `#e4e9f2` | `rgb(255 255 255/.085)` |
| `--hairline-soft` | `#eef2f8` | `rgb(255 255 255/.055)` |
| `--primary` | `#1d4ed8` | `#4f7df0` |
| `--primary-hover` | `#183fae` | `#6d95f6` |
| `--accent` | `#4f7df0` | `#8ab0ff` |
| `--control-bg` | `#ffffff` | `#151b27` |

Status (pill/badge) diekspos sebagai pasangan `--status-{n}-bg` / `-fg`:
`ok`, `warn`, `info`, `danger`, `neutral`.

Rail sidebar punya set token sendiri (`--rail-*`): `--rail-from`, `--rail-to`,
`--rail-fg`, `--rail-muted`, `--rail-hover-bg`, `--rail-active-bg`,
`--rail-active-fg`, `--rail-active-ring`, `--rail-panel-bg`, `--rail-panel-ring`,
`--rail-hairline`, `--rail-icon-active-bg`, `--rail-sheen`. Di light rail
**putih bersih** (dipisah hairline dari kanvas); di dark ia permukaan navy
terangkat.

**Item aktif**: pill bertint facet + **chip ikon bertint** (ikon 28×28 dengan
latar lebih pekat), teks facet pekat `--facet-700`, `font-weight: 500`.
**Tanpa** bar/notch di kiri — penanda cukup dari tint + bobot teks + chip ikon.
Bukan `--primary` solid, agar tidak berebut dengan aksi primer halaman (§7).

Kontras terverifikasi: teks aktif **7.86:1**, teks non-aktif **4.73:1** (AA).

Penting:

- Warna tautan rail **jangan** ditulis sebagai `style` inline — inline
  mengalahkan kelas `.active` sehingga teks aktif tetap kelabu. Pakai
  `text-[color:var(--rail-muted)]` dan biarkan `.app-rail-link.active` menang.
- Jangan pakai `color-mix()` untuk token rail transparan: Lightning CSS
  menyintesis fallback ke warna pertama (jadi solid), dan teks menjadi tak
  terbaca. Pakai `rgb(<r> <g> <b> / <alpha>)` eksplisit.

Chart: `--chart-1..4`, `--chart-grid`, `--chart-axis`.

### 4.3 Component

```css
--card-radius:16px  --control-radius:12px  --pill-radius:9999px
--bezel-pad:3px     --bezel-radius:calc(var(--card-radius) - var(--bezel-pad))
--shadow-ambient: 0 10px 26px -20px rgb(10 21 51/.34)
--shadow-ambient-strong: 0 24px 60px -30px rgb(10 21 51/.45)
--shadow-inset-hi: inset 0 1px 0 rgb(255 255 255/.9)
--focus-ring: 0 0 0 3px rgb(79 125 240/.28)
--ease-out-soft: cubic-bezier(.32,.72,0,1)
--ease-in-out-soft: cubic-bezier(.4,0,.2,1)
--dur-fast:140ms  --dur-base:220ms  --dur-slow:420ms
```

### 4.4 Utility Tailwind yang tersedia

`bg-bg` `bg-elevated` `bg-control` `text-fg` `text-muted` `border-hairline`
`border-hairline-soft` `bg-primary` `text-primary` `text-accent` `bg-inverse`
`text-on-inverse` `text-on-primary` `rounded-card` `rounded-control` `rounded-bezel`
`font-display` `font-body` `font-mono` `ease-soft`
plus kustom: `.bezel` `.bezel-core` `.prism-band` `.font-tabular` `.meta-label`
`.app-rail-link`

Bahasa facet (mengikuti `facet-ui/app/globals.css`):
`.rhythm-lines` (garis kalibrasi 1px) · `.facet-mesh` (jaring segitiga samar) ·
`.facet-band` (satu pita refraksi ter-clip). Dipakai di permukaan auth.

Permukaan auth memakai token sendiri: `--auth-panel-*` (panel brand gelap,
konstan di light & dark), `--grain-opacity`, `--rhythm-line`, `--mesh-line`,
`--crystal-line`, `--crystal-fill`, `--refraction`.

Status & chart diakses lewat var langsung karena berpasangan bg+fg:
`className="bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]"`.

---

## 5. Tipografi

Self-host via `@fontsource` (tanpa request runtime ke Google Fonts).

| Peran | Font | Ukuran | Tracking |
| --- | --- | --- | --- |
| Judul halaman (`PageHeader`) | Plus Jakarta Sans 600 | 16px | `-0.022em` |
| Angka KPI | Plus Jakarta Sans 600 | 24px | `-0.03em` |
| Judul kartu | Plus Jakarta Sans 600 | 12px | `-0.01em` |
| Body/UI | Inter 400–500 | 12–14px (lantai 12px) | normal |
| Label UI (`.meta-label`) | Inter 500 | 12px | normal, sentence case |
| Nilai mesin (`font-mono`) | JetBrains Mono 400–500 | 10–12px | kode/token/ID saja |
| Angka data | Inter + `.font-tabular` | — | `tabular-nums` |

Aturan:

- Semua angka yang berderet (tabel, KPI, chart) **wajib** `font-tabular`.
- **Monospace tidak untuk label antarmuka.** Mono uppercase ber-tracking lebar
  berkonotasi struk/invoice, bukan dashboard. Label navigasi, header kolom,
  KPI, dan sumbu chart memakai `.meta-label` (Inter, sentence case).
- `font-mono` hanya untuk nilai mesin: token QR, `tenant_id`, hex warna,
  JSON, URL. Bukan untuk angka atau teks biasa.
- Tidak ada gradient text. Tidak ada body 16px di dashboard.

---

## 6. Radius, spacing, elevasi

**Radius**: kontrol 12px · kartu 16px · pill full · facet = potongan sudut.

**Spacing** (basis 4px): `1=4 2=8 3=12 3.5=14 4=16 6=24`. Padding kartu `14px`
(`p-3.5`), gap antar-kartu `12px` (`gap-3`), padding halaman `16–24px`.

**Elevasi**: satu ambient shadow per kartu. Tidak ada `shadow-md`/`shadow-lg`.
Konten di dalam kartu dipisahkan **hairline**, bukan shadow.

**Rangka aplikasi** (`layout/AppLayout.tsx`):

- **Rail sidebar**: lebar **248px** (mengembang) / **68px** (menciut), prefers
  `booking.rail.collapsed` di `localStorage`. Transisi `width` memakai
  `--ease-out-soft`. Saat menciut: label disembunyikan, ikon terpusat,
  `title` jadi tooltip, label grup diganti hairline pendek.
- **Topbar**: sticky + `backdrop-blur` (satu-satunya blur di area konten).
  Isi: tombol rail (desktop) / drawer (mobile), breadcrumb dari `layout/nav.tsx`,
  menu tema, menu akun. Breadcrumb **tidak** lagi ditulis per halaman — `PageHeader`
  hanya judul + deskripsi + aksi.
- Navigasi punya satu sumber: `NAV` di `layout/nav.tsx` dipakai sidebar sekaligus
  breadcrumb, agar label tidak pernah menyimpang.

**Max width konten**: `1640px`, terpusat. Lebar ini dipilih agar margin
kiri-kanan tidak terlalu jauh setelah rail 248px; halaman bisa memakai ruang
layar lebar untuk tabel & heatmap. Gutter `px-3` (mobile) / `px-5` (≥md).

---

## 7. Warna — aturan pakai

| Peran | Token | Frekuensi |
| --- | --- | --- |
| Aksi primer | `--primary` | **satu per viewport** |
| Aksen | `--accent` | highlight & label; bukan tombol dominan |
| Rail (navigasi) | `--rail-*` | permukaan putih bersih (light) / terangkat navy (dark) |
| Status | `--status-*` | badge/pill, bukan warna latar besar |
| Data | `--chart-1..4` | grafik |

Kontras minimum 4.5:1 untuk body.
Terverifikasi: dark mode `--fg` ≈ 14:1, `--muted-fg` ≈ 6.4:1.

---

## 8. Mode terang & gelap

- Atribut `data-theme="light|dark"` di `<html>`, default mengikuti
  `prefers-color-scheme`.
- Disimpan di `localStorage` dengan key `facet.theme` (`light`·`dark`·`system`).
- Skrip inline pra-bundle di `index.html` mencegah flash-of-wrong-theme.
- Hook `useTheme()` → `{ mode, resolved, setMode }`; `ThemeToggle` (3 pilihan)
  tersedia di footer rail dan pojok halaman login.
- **Mode gelap hanya menimpa lapisan semantic** (+ bezel & control). Dilarang
  menulis varian `dark:` per elemen.

Dark palette memakai **soft charcoal** dengan undertone biru sangat tipis: canvas `#0b0e14`, kartu `#111620`, control `#151b27`, teks utama `#eef1f6`. Identitas Facet tetap dijaga lewat `--primary`, `--accent`, rail aktif, dan panel auth gelap.

---

## 9. Bahasa facet

| Utility | Bentuk | Kapan dipakai |
| --- | --- | --- |
| `.prism-band` | pita gradasi facet 3px | satu momen refraction (mis. StatCard tone primary) |
| `.facet` / potongan `clip-path` | sudut terpotong 45° | penanda kartu bersudut; **wajib** punya alasan |
| Rotasi 45° | kotak kecil (`h-[5px] w-[5px] rotate-45`) | penanda label KPI |

Aturan: facet **bukan** default. Card biasa tidak bersudut terpotong.
Jangan tabur facet sebagai dekorasi.

---

## 10. Komponen

Lokasi `src/shared/`.

| Komponen | Ringkas |
| --- | --- |
| `Card` + `Card.Header` / `Card.Body` | double-bezel; header hairline + meta mono |
| `Button` | `primary`·`secondary`·`ghost`·`danger`·`accent`, size `xs`–`lg`, `block`, `leadingIcon`, `trailingIcon` |
| `Input` `Textarea` `Select` `Field` | kontrol form; `Field` punya label/error/required, `hint` tampil di bawah kontrol agar baris kontrol sejajar |
| `DateCalendar` | pemilih tanggal bulanan (Senin–Minggu) — value `YYYY-MM-DD`, `minDate`, `availability` map, navigasi keyboard + panah, aria-label; mode rentang via `rangeEnd` + `onRangeChange(from, to)` (klik pertama mulai, kedua akhir, tanggal di antara disorot `status-info-bg`) |
| `Badge` | pill bertitik, tone `ok`·`warn`·`info`·`danger`·`neutral` |
| `Table` + `Tr` + `Td` + `TableEmpty` | SSOT tabel manual. Header `meta-label px-3 py-2.5 font-normal` + `border-b border-hairline-soft` per baris header; body `divide-y divide-hairline-soft`; `Td` `px-3 py-2 text-fg`; `Tr` membawa class baris `group transition-colors ease-soft hover:bg-hairline-soft/60` — semua baris tabel manual wajib pakai `Tr`. `DataTable` memakai markup sendiri dengan class identik.
| `Dialog` / `ConfirmDialog` | modal aksesibel (focus-trap, Esc, scroll lock), size `sm`–`xl`, body scroll saat tinggi viewport terbatas |
| `Toast` + `useToast` | feedback aksi, portal, auto-dismiss |
| `SegmentedControl` | filter kecil (periode, status) |
| `SidePanel` + filter sheet | filter multi-kriteria (draft → Terapkan/Reset) lewat tombol `Filter (n)`; chip filter aktif yang bisa dihapus per item |
| `HoverActions` / `ActionIconButton` | aksi baris ikon ghost 28×28, `aria-label` + `title`, muncul saat hover/focus-within (selalu tampak di layar sempit); parent baris wajib `group` |
| `Tabs` | section di dalam halaman |
| `StatCard` | KPI: label mono, nilai tabular, delta pill, sparkline |
| `PageHeader` | crumbs mono + judul + deskripsi + slot aksi |
| `EmptyState` `LoadingState` `ErrorState` `StatSkeleton` | state konsisten |
| `CrystalMark` | glif facet faceted (SVG) |
| `FacetLattice` | jaring garis facet untuk kanvas auth |
| `Topbar` | breadcrumb + tema + avatar/akun; menempel atas, `backdrop-blur` |
| `ThemeFab` | FAB tema di halaman auth (satu klik, tanpa menu) |
| `GoogleButton` | Google Identity Services; fallback mock saat tanpa client ID |

Chart di `src/shared/chart/`: `LineChart`, `BarChart` (vertikal & horizontal),
`Sparkline`, `DonutChart`, `BarMeter`. Semua SVG tulis-sendiri, tanpa dependensi,
menerima data via prop (tanpa fetch), `prefers-reduced-motion` mematikan animasi.

Ikon di `src/shared/icons.tsx`: garis 1.5px, `stroke="currentColor"`, `aria-hidden`,
ukuran 16/20. Tanpa dependensi ikon eksternal.

State interaktif: `default → hover → focus-visible (ring facet) → disabled (opacity 40%)`.
Transisi memakai `--ease-out-soft`, hanya menganimasikan `transform`, `opacity`,
`background-color`, `color`, `box-shadow`.

---

## 10.1 Standar SSOT halaman

**Tabel (manual & `DataTable`)** — tampilan identik:
- Header: `meta-label whitespace-nowrap px-3 py-2.5 font-normal` + `border-b border-hairline-soft` pada baris `<tr>` thead.
- Body: `divide-y divide-hairline-soft`; sel `px-3 py-2 text-fg`; sel kanan `text-right font-tabular`.
- Baris manual wajib `<Tr>` dari `src/shared/Table.tsx` (class `group transition-colors ease-soft hover:bg-hairline-soft/60`). `DataTable` memakai markup sendiri dengan class yang sama persis.
- Card area tabel: `<Card.Body className="p-0">`; state `ErrorState`/`LoadingState`/`EmptyState` di dalamnya memakai `m-3.5` / `p-3.5` seperti sekarang.

**Aksi baris**:
- Semua aksi baris = `HoverActions` + `ActionIconButton` (`src/shared/HoverActions.tsx`), ikon 14, `label` jelas (dipakai `title` + `aria-label`), sel `Td align="right"` + `<HoverActions className="justify-end">`.
- Ikon tersedia: `IconEdit` (ubah), `IconTrash` (hapus, `tone="danger"`), `IconCheck` (setujui/verifikasi/buka), `IconClose` (tolak/tutup), `IconEye` (lihat), `IconScan` (check-in), `IconSettings`, `IconSliders`, `IconExternal`, `IconWallet`. Pertahankan disabled/busy state dan dialog konfirmasi.
- Baris tanpa aksi tetap `<Tr>`.

**Toolbar list**:
- Kontrol list (filter/search) memakai `ListToolbar` + `SearchInput` di atas tabel: **filter di kiri**, **search (dan aksi sekunder) di kanan**. Halaman list standar menempatkannya di antara `PageHeader` dan `Card`; komponen tabel mandiri (mis. `BookingsTable`) menempatkannya di dalam `Card` sebelum tabel. Tombol primary (Tambah …) tetap di `PageHeader actions`.
- Filter yang sudah ada (`Select`, `SegmentedControl`, popover tanggal) ditempatkan di slot `filters` `ListToolbar`; tombol aksi sekunder tambahan di slot `actions`. Halaman list tanpa search/filter tidak ditambah fitur baru.

**Form create/edit & detail**:
- Shell form: `mx-auto w-full max-w-[1000px] flex flex-col gap-4`, `PageHeader`, grid `lg:grid-cols-[minmax(0,640px)_minmax(0,1fr)]`, aside kartu Ringkasan/Tips, footer tombol kanan (Batal ghost + Simpan primary).
- Detail: shell sama (`mx-auto w-full max-w-[1000px]`) — KPI ringkasan + grid kartu.
- Dialog: semua field `Field` shared + footer Batal ghost / Simpan primary. Form 2 kolom memakai `size="xl"`; modal tetap dipilih untuk form pendek agar konteks list tidak hilang.

## 11. Do / Don't

**Do**

- Pakai token; jangan hex mentah di `src/app` & `src/shared`.
- Jaga kepadatan: kartu `p-3.5`, gap `gap-3`, hairline pemisah.
- Pakai `.font-tabular` untuk semua angka.
- Pakai `.meta-label` untuk label tabel, KPI, dan sumbu chart.
- Satu aksi primer dominan per viewport.
- Uji setiap halaman di light **dan** dark.

**Don't**

- `dark:` variant per elemen — cukup token.
- Shadow tebal, border abu tebal, kartu putih datar di atas putih.
- Tiga kolom statistik palsu, chart data karangan, ticker logo tak terbaca.
- Warna tema merchant di chrome dashboard.
- Emoji sebagai ikon.
- Ikon di dalam lingkaran berwarna-warni.

---

## 12. Changelog

- 2026-12-17: standar SSOT tabel (`Table`/`Tr`/`DataTable` identik), aksi baris `HoverActions` di semua tabel manual, `ListToolbar` + `SearchInput` untuk semua kontrol list, shell form/detail `max-w-[1000px]` (SiteForm dapat kartu Ringkasan, BookingDetail satu shell).
- 2026-12-17: `DateCalendar` mode rentang; pola filter sheet `SidePanel` + chip aktif; aksi baris `HoverActions` (baris `DataTable` ber-class `group`).
- 2026-09-17: dokumen awal — Facet dashboard, arah A1 soft structural, token
  tiga lapis + light/dark, density scale, komponen, chart, aturan rail.
- 2026-09-17: permukaan auth — panel brand Editorial Split, `FacetLattice`,
  `ThemeFab`, `GoogleButton`; token `--auth-panel-*` + bahasa facet
  (`rhythm-lines`, `facet-mesh`, `facet-band`) sesuai facet-ui DESIGN.md §5.
- 2026-09-17: rangka aplikasi — rail 248/68px dengan expand-collapse
  (persisted), rail putih bersih + item aktif pill tint & chip ikon (tanpa
  notch/bar), `Topbar` berisi breadcrumb/tema/akun, breadcrumb dipusatkan di
  `layout/nav.tsx`; toggle tema satu klik (tanpa menu); segmen area
  ("Dashboard"/"Console"/"Staff") dihapus dari breadcrumb; `ThemeToggle` dihapus.
