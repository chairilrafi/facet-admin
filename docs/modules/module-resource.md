# Modul — Resource

Sumber daya yang dibooking (lapangan/dokter/ruang/kelas). Owner.

## Route

| Route | Berkas | Fungsi |
| --- | --- | --- |
| `/resources` | `src/app/ResourcesPage.tsx` | list + CRUD resource |

## Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| GET | `/api/tenant/v1/resources` | list (dropdown site dari `GET sites`) |
| POST | `/api/tenant/v1/resources` | buat |
| PUT | `/api/tenant/v1/resources/{id}` | ubah |
| DELETE | `/api/tenant/v1/resources/{id}` | hapus lunak |

## Payload

`{site_id, type, name, capacity, duration_min, price, is_active?}`.
Tipe: `court` | `doctor` | `room` | `class`.

## Changelog

- 2026-12-17: tabel pakai `Tr`, aksi baris ikon `HoverActions` (Ubah/Hapus).
- 2026-09-19: dokumentasi modul.
