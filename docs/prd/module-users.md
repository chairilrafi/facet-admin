# PRD — Modul Users & Tim

Owner mengelola owner/staff tenant. Superadmin melihat semua user (read-only).
`customer` tidak dikelola dari dashboard.

---

## Endpoint

### SUDAH ADA `GET /api/tenant/v1/users`

Hanya role **owner** yang boleh (staff mendapat `403 "Hanya owner"`).

```json
{
  "items": [
    {
      "id": "uuid",
      "tenant_id": "uuid",
      "site_id": "uuid",
      "email": "staff@padelkuningan.id",
      "name": "Dewi Lestari",
      "role": "staff",
      "is_active": true,
      "created_at": "2026-03-01T09:00:00+07:00"
    }
  ],
  "total": 4
}
```

- `name` berasal dari `name_enc` yang di-dekripsi (PII). Kirim plaintext.
- `is_active` belum ada di API; dashboard memakainya untuk kolom status.
  Bila tidak tersedia, tampilkan "Aktif".
- **Jangan** sertakan `password_hash`.

### SUDAH ADA `POST /api/tenant/v1/users`

```json
{
  "email": "staff@padelkuningan.id",
  "password": "rahasia123",
  "name": "Dewi Lestari",
  "role": "staff",
  "site_id": "uuid"
}
```

Validasi: `email` valid + unik (konflik `409`), `password >= 8`,
`role` hanya `staff` | `owner`, `site_id` opsional (null = semua cabang),
`site_id` harus milik tenant yang sama.

Password di-hash bcrypt cost 12.

Response: objek user (tanpa `password_hash`).

### SUDAH ADA `PUT /api/tenant/v1/users/{id}`

Dashboard mengirim partial:

```json
{ "name": "Dewi Lestari", "role": "owner", "site_id": "uuid" }
```

Email **tidak** diubah lewat endpoint ini (dashboard menonaktifkan inputnya).

Response: objek user terbaru.

### SUDAH ADA `POST /api/tenant/v1/users/{id}/reset-password`

```json
{ "new_password": "rahasia456" }
```

Frontend mengirim `new_password`. Bila kontrak backend memakai nama lain,
harap selaraskan (mock menerima `new_password` dan fallback `password`).

Validasi: minimal 8 karakter (`400` bila kurang).

### SUDAH ADA `DELETE /api/tenant/v1/users/{id}`

Soft delete. Tolak bila user menghapus dirinya sendiri (`400`/`409`).

### SUDAH ADA `GET /api/console/v1/users`

Read-only lintas tenant. Query: `?tenant_id=&role=&q=&limit=&offset=`.

Field: `id`, `tenant_id`, `site_id`, `email`, `name`, `role`, `is_active`.

---

## Yang perlu ditambahkan

### PERLU DITAMBAH Field `is_active`

Kolom status di tabel user dashboard. Belum ada di API.

- `GET` harus menyertakan `is_active`.
- `PUT` harus bisa mengubahnya (untuk menonaktifkan staff tanpa menghapus).

### PERLU DITAMBAH Filter di console users

Dashboard punya input filter `tenant_id`; filter `role` dan `q` akan berguna.

### VERIFIKASI Nama field reset password

Pastikan backend dan frontend sepakat: `new_password`.

---

## Bentuk user di dashboard

| Field | Dipakai untuk |
| --- | --- |
| `id` | key baris + target aksi |
| `email` | kolom Email |
| `name` | kolom Nama |
| `role` | badge role (owner/staff) |
| `site_id` | kolom Cabang (resolve ke nama site) |
| `is_active` | kolom Status |

---

## Tampilan dashboard

Halaman `/users`:

- Tombol "Tambah user" → dialog: Email, Password (hanya saat create), Nama,
  Role (staff/owner), Cabang (opsional)
- Kolom: Email, Nama, Role, Cabang, Status, Aksi
- Aksi: Ubah (dialog, email disabled), Reset PW (dialog password baru),
  Hapus (konfirmasi)
- Empty state: "Belum ada user"

Halaman `/console/users`:

- Filter `tenant_id`
- Kolom: Email, Nama, Role, Tenant, Status
- Read-only

---

## Acceptance criteria

- [ ] `GET /tenant/users` hanya owner, staff mendapat `403`
- [ ] `name` dikembalikan plaintext (hasil dekripsi), bukan ciphertext
- [ ] Respons tidak pernah memuat `password_hash`
- [ ] `POST` menolak email duplikat (`409`) dan password `< 8` (`400`)
- [ ] `POST` menolak `role` selain `staff`/`owner`
- [ ] `PUT` partial update; email tidak berubah
- [ ] `POST /reset-password` menerima `new_password`, minimal 8 karakter
- [ ] `DELETE` menolak user menghapus dirinya sendiri
- [ ] `is_active` ada di list dan bisa diubah via `PUT`
- [ ] Console list mendukung `tenant_id` (sudah) + `role`, `q` (baru)

---

## Delta

| # | Kebutuhan | Status |
| --- | --- | --- |
| 1 | Field `is_active` (list + update) | perlu ditambah |
| 2 | Filter `role`, `q` di console list | perlu ditambah |
| 3 | Nama field `new_password` | konfirmasi |
| 4 | `name` plaintext hasil dekripsi | verifikasi |

---

## Changelog

- 2026-09-17: dokumen awal.
