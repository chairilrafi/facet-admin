# Tenant owner (root level)

Kelola 1 tenant: cabang, resource, jadwal, booking, konten, domain, penjualan
(promo/paket/pembayaran), staff.
Prefix API: `/api/tenant/v1/*`. Rute owner ada di **root level** (tanpa
prefix): `/overview`, `/calendar`, `/bookings`, `/sites`, `/slots`,
`/resources`, `/content`, `/domains`, `/promos`, `/packages`, `/payment`,
`/users`, `/settings`.

## Home + Kalender + Booking

| Route | Sumber | Catatan |
| --- | --- | --- |
| `/overview` | `GET stats`, `GET sites`, `GET bookings`, `GET slots` | omset/tren/KPI dari `stats` (server-agregat); heatmap & okupansi resource dari `slots` |
| `/calendar` (+ `/staff/calendar` reuse) | `GET slots?from=&to=` (sebulan) | grid tanggal → klik → list slot jam + `cap_booked/cap_total` + status |
| `/bookings` | `GET bookings?site_id&from&to&status&q`, `GET sites` | kolom ID/Venue (`site_name`)/Pelanggan/Jadwal/Status/Total; tombol `Filter (n)` → `SidePanel` (Venue, Status, rentang Tanggal + preset) dengan chip aktif; aksi ikon ghost (Ubah, Check-in → `CheckinDialog` → `POST bookings/checkin {qr}`); "+ Booking" → `/bookings/new` |
| `/bookings/new`, `/bookings/$id/edit` | `GET resources`, `GET slots?resource_id&from&to&status=open`, `POST/PUT bookings`, `GET bookings/{id}` | form halaman penuh: grid resource, kalender tanggal shared (`DateCalendar`) + chip jam slot, data pelanggan (nama, WA, email, catatan); edit kirim semua field, `cancelled` tidak bisa disubmit, `checked_in`/`no_show` kunci jadwal |
| `/bookings/$id` | `GET bookings/{id}` | detail + tombol Ubah → `/bookings/$id/edit` |

## Cabang + Jadwal + Resources

| Route | Endpoint | Payload / kolom |
| --- | --- | --- |
| `/sites` | `GET/POST/PUT sites` | `{slug, name, city?, address?, phone?, status?, photos?}` (`status` `active`/`disabled`, `photos` `[{src,alt}]` maks 10); badge Status = Aktif/Nonaktif/Pending (pending dihitung dari onboarding, nonaktif menang); toggle grid/list, cari + filter Semua/Aktif/Nonaktif/Pending, aksi hover Ubah & Pratinjau |
| `/sites/new`, `/sites/$id/edit` | `GET/POST/PUT sites` | form halaman satu kolom: identitas, lokasi + peta, foto (maks 10) |
| `/slots` | `GET slots`, `GET resources`, `POST slots/generate` | `{resource_id, date, start_hour, end_hour int}` (jam 0–23/1–24); kolom Mulai/Selesai/Terisi/Status |
| `/resources` | `GET/POST resources` (+ `GET sites` utk dropdown) | `{site_id, type, name, capacity, duration_min, price}`; tipe `court`/`doctor`/`room`/`class` |

## Konten & Theme (`/content`)

```
GET theme + GET content → form {template_id, primary, font, logo_url,
  hero_title, hero_subtitle, price_note}
PUT theme {template_id, primary_color, font, logo_url}
PUT content {section:"hero", data:{title, subtitle}}
PUT content {section:"harga", data:{note}}
```

Template `sporty`/`clinical`/`wellness`; panel preview hero + warna + font.

## Penjualan: Promo, Paket, Pembayaran

| Route | Endpoint | Catatan |
| --- | --- | --- |
| `/promos` | `GET/POST promos`, `PUT/DELETE promos/{id}`, `GET promos/redemptions` | Tab Promo + Penebusan. Voucher ber-kode / promo otomatis; diskon percent/amount + kuota. |
| `/packages` | `GET/POST packages`, `PUT/DELETE packages/{id}`, `GET/POST customer-packages`, `POST customer-packages/{id}/adjust` | Tab Katalog + Member. Jual paket (WA wajib), sesuaikan kredit. |
| `/payment` | `GET/PUT payment/settings`, `GET/POST/PUT/DELETE payment/instructions`, `GET payment/proofs`, `POST proofs/{id}/approve\|reject`, `GET payment/ledger`, `GET/POST payment/payouts` | Tab Mode & Pengaturan, Instruksi Bayar, Bukti Bayar (approve/reject), Ledger, Penarikan. Mode `manual` **diselesaikan** di sini; owner bisa mengajukan penarikan (managed). |

## Domains + Users

| Route | Endpoint | Catatan |
| --- | --- | --- |
| `/domains` | `GET/POST domains`, `POST domains/{d}/verify`, `DELETE domains/{d}` | 1 domain/tenant (MVP); CNAME ke `cname.chairil.net`; fallback `slug.safir.id`; kolom Domain/Status/Aksi |
| `/users` | `GET/POST users`, `PUT/DELETE users/{id}`, `POST users/{id}/reset-password` | `{email, password, name, role}` (role `staff`/`owner`, password min 8); kolom Email/Nama/Role/Aksi |
| `/settings` | `GET/PUT settings` | Profil tenant: nama, telepon, alamat, deskripsi, logo, timezone, jam operasional. |

Catatan kontrak: respons list instruksi & semua entitas penjualan memakai
**snake_case**. Uang selalu integer rupiah; waktu ISO-8601/RFC3339.

## Changelog

- 2026-12-17: tabel booking — kolom Venue, filter sheet (venue/status/tanggal), aksi ikon hover
- 2026-12-16: halaman create/edit booking manual (`/bookings/new`, `/bookings/$id/edit`)
  dengan kalender shared, grid resource, field email + catatan.
- 2026-09-19: modul penjualan (promo/paket/pembayaran), stats server-agregat di
  `/overview`, profil tenant `/settings`.
- 2026-09-17: dokumentasi awal.
