# Panduan Deploy Produksi — SIAP Sekolah (Dokploy `manggisvps`)

Dokumen ini adalah runbook operasional untuk menjalankan **SIAP (Sistem Informasi Akademik Portal) Sekolah** di server produksi **`manggisvps`** (Dokploy + Traefik) dengan backup harian ke **`manggavps`**.

---

## 1. Arsitektur Produksi

| Komponen | Lokasi | Keterangan |
|---|---|---|
| Aplikasi Web & API (Docker Compose) | `manggisvps` (`100.102.216.122` / `43.156.69.246`) | Dokploy stack: `web`, `api`, `db` (PostgreSQL 17) |
| Reverse Proxy & Wildcard TLS | Traefik bawaan Dokploy (`dokploy-network`) | ACME DNS-01 Cloudflare untuk `siapsekolah.sambastech.web.id` & `*.siapsekolah.sambastech.web.id` |
| Persistent Upload Storage | Docker volume `api_storage` -> `/app/apps/api/storage` | Wajib ada agar foto/dokumen sekolah tidak hilang saat rebuild |
| Backup Harian (Latest Only) | `manggavps` (`100.97.73.46`) `/srv/backup/siap-sekolah/` | SFTP user `bkmanggis` via `scripts/backup-to-manggavps.sh` (**bukan R2**) |
| WhatsApp Gateway | Fonnte API (`FONNTE_TOKEN`) | Outbox DB-backed (`wa_outbox`), tanpa Redis |
| Payment Gateway (Phase 2) | `usezeny.com` (`ZENY_SECRET_KEY`, `ZENY_WEBHOOK_SECRET`) | Webhook siap di `POST /api/webhooks/zeny` |

---

## 2. DNS Cloudflare (Domain Utama & Wildcard)

Di zone Cloudflare `sambastech.web.id`, tambahkan 2 record (DNS only / abu-abu agar Traefik menerbitkan sertifikat ACME):

| Type | Name | Target | Proxy |
|---|---|---|---|
| `A` | `siakad` | `43.156.69.246` | DNS only |
| `A` | `*.siakad` | `43.156.69.246` | DNS only |

---

## 3. Setup Stack di Dokploy (`manggisvps`)

1. Buat project **SIAP Sekolah** di Dokploy -> pilih **Docker Compose** -> arahkan ke repo GitHub `https://github.com/sambastech/siap-sekolah` branch `main`.
2. Gunakan compose command gabungan:
   ```bash
   docker compose -f docker-compose.prod.yml -f docker-compose.dokploy.yml up -d --build
   ```
3. Isi Environment Variables di Dokploy (generate seluruh secret dengan `openssl rand -hex 32`):
   ```env
   NODE_ENV=production
   APP_DOMAIN=siapsekolah.sambastech.web.id
   PUBLIC_APP_DOMAIN=siapsekolah.sambastech.web.id
   PUBLIC_APP_ORIGIN=https://siapsekolah.sambastech.web.id
   SELF_HOSTED=false

   POSTGRES_DB=siap_sekolah
   POSTGRES_USER=siap_migrate
   POSTGRES_PASSWORD=<STRONG_MIGRATE_PASSWORD>
   APP_DB_USER=siap_app
   APP_DB_PASSWORD=<STRONG_APP_PASSWORD>

   # Runtime app memakai role non-superuser siap_app (NOBYPASSRLS)
   DATABASE_URL=postgresql://siap_app:<STRONG_APP_PASSWORD>@db:5432/siap_sekolah
   # Migrasi & CLI bootstrap memakai role siap_migrate (BYPASSRLS)
   MIGRATION_DATABASE_URL=postgresql://siap_migrate:<STRONG_MIGRATE_PASSWORD>@db:5432/siap_sekolah

   SESSION_SECRET=<openssl rand -hex 32>
   SESSION_COOKIE_SECURE=true
   SUPERADMIN_PATH=sa-sambastech-<random-suffix>
   SUPERADMIN_ENCRYPTION_KEY=<openssl rand -hex 32>
   # Opsional: batasi akses panel Super Admin hanya ke Tailscale/IP kantor
   # SUPERADMIN_IP_ALLOWLIST=100.64.0.0/10

   BRAND_NAME=SIAP Sekolah
   BRAND_FULL_NAME=SIAP (Sistem Informasi Akademik Portal) Sekolah
   COMPANY_NAME=Sambastech
   SUPPORT_WA=6285156547056
   SOURCE_REPO_URL=https://github.com/sambastech/siap-sekolah

   FONNTE_TOKEN=<TOKEN_FONNTE_PRODUKSI>
   DEMO_SCHOOL_SLUG=demo

   # Phase 2: aktifkan setelah akun merchant usezeny.com siap
   ZENY_SECRET_KEY=
   ZENY_WEBHOOK_SECRET=
   ```

4. Pasang route Traefik dinamis di `/etc/dokploy/traefik/dynamic/siap-sekolah.yml` pada `manggisvps`:
   ```yaml
   http:
     routers:
       siap-sekolah-main:
         rule: Host(`siapsekolah.sambastech.web.id`) || HostRegexp(`^[a-z0-9-]+\.siakad\.sambastech\.web\.id$`)
         entryPoints:
           - websecure
         service: siap-sekolah-web
         tls:
           certResolver: cloudflare
           domains:
             - main: siapsekolah.sambastech.web.id
               sans:
                 - "*.siapsekolah.sambastech.web.id"

     services:
       siap-sekolah-web:
         loadBalancer:
           servers:
             - url: "http://siap-sekolah-web:80"
   ```
   > Pastikan `certResolver: cloudflare` (DNS-01) sudah terkonfigurasi di Traefik Dokploy. Jika nama resolver berbeda (mis. `letsencrypt-cf`), sesuaikan field `certResolver`.

---

## 4. Inisialisasi Database & Akun Super Admin Pertama

Setelah container `db` dan `api` berjalan sehat (`docker compose ps`):

```bash
# 1. Jalankan migrasi & aktifkan PostgreSQL FORCE RLS (86 tabel)
docker compose -f docker-compose.prod.yml -f docker-compose.dokploy.yml exec api \
  pnpm exec prisma migrate deploy

# 2. Sinkronkan katalog modul, izin RBAC, paket SaaS, dan 7 template WA
docker compose -f docker-compose.prod.yml -f docker-compose.dokploy.yml exec api \
  node dist/cli/sync-catalog.js

# 3. Buat akun Super Admin pertama (menghasilkan secret & URI 2FA TOTP satu kali tampil)
docker compose -f docker-compose.prod.yml -f docker-compose.dokploy.yml exec api \
  node dist/cli/create-superadmin.js \
  --email fai@sambastech.web.id \
  --name "Fai Owner" \
  --password "<PASSWORD_KUAT_MIN_12_KARAKTER>"
```

**Wajib:**
- Simpan email, password, URL rahasia (`https://siapsekolah.sambastech.web.id/<SUPERADMIN_PATH>`), dan TOTP secret/URI **hanya di Vaultwarden** (`warden`).
- Scan TOTP URI di aplikasi authenticator, lalu uji login 1 langkah (email + password + 6 digit TOTP) dari browser.

---

## 5. Onboarding Pilot Pertama: `pusakanusantara.sch.id`

1. Sekolah mendaftar lewat formulir di `https://siapsekolah.sambastech.web.id/#daftar` (atau dibuat langsung dari menu **Sekolah** di panel Super Admin):
   - Nama: `SMA Pusaka Nusantara`
   - Slug subdomain: `pusaka-nusantara` -> aktif di `https://pusaka-nusantara.siapsekolah.sambastech.web.id`
   - Domain kustom: `pusakanusantara.sch.id` (centang *Butuh bantuan pendaftaran .sch.id*)
2. Klik **Approve** di menu **Pendaftaran** -> sistem otomatis membuat sekolah, akun admin awal, paket langganan trial, serta mengantrekan pesan WA kredensial.
3. Setelah domain `pusakanusantara.sch.id` aktif di PANDI/registrar:
   - Arahkan DNS `A @ -> 43.156.69.246` dan `CNAME www -> siapsekolah.sambastech.web.id`.
   - Buka **Sekolah -> SMA Pusaka Nusantara -> tab Domain**, catat registrar, tanggal kedaluwarsa, status dikelola SA, lalu klik **Verifikasi DNS**.
   - Tambahkan router Traefik untuk domain kustom (HTTP-01 `letsencrypt`):
     ```yaml
     http:
       routers:
         siap-pusakanusantara:
           rule: Host(`pusakanusantara.sch.id`) || Host(`www.pusakanusantara.sch.id`)
           entryPoints:
             - websecure
           service: siap-sekolah-web
           tls:
             certResolver: letsencrypt
     ```

---

## 6. Backup Harian ke `manggavps` (Overwrite Latest)

Sesuai kebijakan backup Sambastech, backup disimpan **terbaru saja** di `manggavps:/srv/backup/siap-sekolah/` (SFTP `bkmanggis`, bukan R2).

1. Pastikan folder target tersedia di `manggavps` (sebagai root di `manggavps`):
   ```bash
   mkdir -p /srv/backup/siap-sekolah
   chown bkmanggis:bkmanggis /srv/backup/siap-sekolah
   chmod 750 /srv/backup/siap-sekolah
   ```
2. Uji backup secara dry-run di `manggisvps`:
   ```bash
   /opt/siap-sekolah/scripts/backup-to-manggavps.sh --dry-run
   ```
3. Pasang cron harian pukul `02:30 WIB` (`19:30 UTC`) di `/etc/cron.d/siap-sekolah-backup`:
   ```cron
   30 19 * * * root /opt/siap-sekolah/scripts/backup-to-manggavps.sh >> /var/log/siap-sekolah-backup.log 2>&1
   ```

---

## 7. Verifikasi Pasca-Deploy

```bash
# Cek health API
curl -fsS https://siapsekolah.sambastech.web.id/api/health

# Cek publik paket SaaS
curl -fsS https://siapsekolah.sambastech.web.id/api/public/saas/plans

# Pastikan jalur Super Admin salah mengembalikan 404 + X-Robots-Tag: noindex, nofollow
curl -i https://siapsekolah.sambastech.web.id/api/bukan-sa/sa/auth/probe

# Pastikan jalur Super Admin di subdomain sekolah mengembalikan 404
curl -i https://pusaka-nusantara.siapsekolah.sambastech.web.id/api/<SUPERADMIN_PATH>/sa/auth/probe

# Verifikasi RLS aktif di PostgreSQL (harus >= 86 tabel)
docker compose -f docker-compose.prod.yml -f docker-compose.dokploy.yml exec db \
  psql -U siap_migrate -d siap_sekolah \
  -c "SELECT count(*) FROM pg_class WHERE relrowsecurity AND relforcerowsecurity;"
```
