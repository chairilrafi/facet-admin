# PROJECT — satu file ini saja. Copy ke repo sebagai `PROJECT.md`, agent baca + kerjakan.

> Agent: file ini perintah lengkap. Isi `{{VAR}}`, buat file-file di bawah verbatim,
> verifikasi checklist, laporkan hasilnya. Jangan improvisasi struktur.

## 1. Isi variabel (tanya owner bila kosong, PORT cek registry HOMELAB.md homelab: 3100–3199, no dobel)

```
{{APP}}    mis. portfolio      (lowercase, tanpa spasi)
{{PORT}}   mis. 3100           (wajib 3100–3199 & belum dipakai)
{{OWNER}}  mis. chairilraffi   (owner GitHub, untuk IMAGE)
{{PUB}}    mis. YA / TIDAK     (butuh https://{{APP}}.chairil.net publik?)
```

Turunan otomatis: `LAN=http://{{APP}}.homelab.lan`, `IMAGE=ghcr.io/{{OWNER}}/{{APP}}:latest`.

## 2. Buat file-file ini di repo (verbatim, ganti {{VAR}} saja)

### `docker-compose.yml`

```yaml
services:
  web:
    image: ghcr.io/{{OWNER}}/{{APP}}:latest
    container_name: {{APP}}
    restart: unless-stopped
    env_file: [.env]
    ports: ["127.0.0.1:{{PORT}}:80"]
    labels:
      com.centurylinklabs.watchtower.enable: "true"
      com.centurylinklabs.watchtower.scope: "homelab-apps"
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:80/"]
      interval: 30s
      retries: 3
```

### `.env` (dari contoh ini; JANGAN commit bila ada rahasia)

```
APP={{APP}}
PORT={{PORT}}
IMAGE=ghcr.io/{{OWNER}}/{{APP}}
```

### `Dockerfile` (static dist → nginx; bila bukan Vite/SPA, sesuaikan stage build saja)

```dockerfile
FROM node:20-alpine AS build
WORKDIR /src
COPY package.json bun.lock* package-lock.json* ./
RUN npm ci || npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /src/dist /usr/share/nginx/html
```

### `.github/workflows/docker.yml` (CI: tiap push main → build + push GHCR)

```yaml
name: docker-build-push
on:
  push:
    branches: [main]
permissions:
  contents: read
  packages: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v6
        with:
          context: .
          file: ./Dockerfile
          push: true
          tags: ghcr.io/${{ github.repository }}:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

## 3. Verifikasi (wajib sebelum lapor selesai)

- [ ] `docker compose config` lolos tanpa error
- [ ] `docker build .` sukses lokal (atau biarkan CI yang build)
- [ ] `{{PORT}}` belum dipakai project lain (tanya registry homelab)
- [ ] Tidak ada secret di compose/workflow/log (secret hanya di `.env`, tidak di-commit)
- [ ] Publish HANYA `127.0.0.1:{{PORT}}:80` — tidak ada `0.0.0.0`

## 4. Lapor balik ke owner (agar homelab didaftarkan)

```
APP={{APP}} PORT={{PORT}} LAN=http://{{APP}}.homelab.lan PUB={{PUB}} IMAGE=ghcr.io/{{OWNER}}/{{APP}}:latest
```

Admin homelab lalu: `git clone` → compose ke `/srv/compose/{{APP}}/` → `docker compose up -d`
→ Caddy `{{APP}}.homelab.lan` → (bila PUB=YA) CNAME + ingress tunnel → catat registry HOMELAB.md.
Watchtower auto-update tiap ada push baru (≤3 menit). Rollback: pin tag lama di compose → `up -d`.
