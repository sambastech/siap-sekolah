# CLAUDE.md — SIAP Sekolah

Aturan kerja wajib untuk pengembangan **SIAP (Sistem Informasi Akademik Portal) Sekolah** oleh Sambastech (`github.com/sambastech/siap-sekolah`, lisensi GNU AGPL-3.0).

## Arsitektur & Stack
- **Backend:** NestJS 12 (TypeScript ESM, import relatif `.js`) + Prisma 7 (`@prisma/adapter-pg`) + PostgreSQL 17+.
- **Frontend:** React 19 + Vite 8 + Tailwind CSS v4 + shadcn/ui + TanStack Query.
- **Tanpa Redis:** Sesi dan antrean notifikasi WA (`wa_outbox`) disimpan persisten di PostgreSQL.
- **Deploy Produksi:** Dokploy di `manggisvps` + Traefik wildcard `*.siapsekolah.sambastech.web.id` (DNS-01 Cloudflare) + custom domain `.sch.id` per sekolah. Backup harian (`pg_dump` + volume `api_storage`) ke `manggavps /srv/backup/siap-sekolah/` (BUKAN R2).

## Aturan Multi-Tenant & Keamanan (WAJIB)
1. **PostgreSQL RLS Wajib Aktif:** Role runtime `siap_app` (`NOSUPERUSER NOBYPASSRLS`) wajib dipakai `DATABASE_URL`; role `siap_migrate` hanya untuk migrasi & seed (`MIGRATION_DATABASE_URL`). Seluruh tabel ber-`school_id` wajib `FORCE ROW LEVEL SECURITY`.
2. **Jangan bypass RLS untuk analitik lintas-sekolah:** Baca metrik bisnis dari tabel global SaaS; untuk data operasional per sekolah gunakan `prisma.forSchool(schoolId, tx => ...)`.
3. **Isolasi Host:** Central host (`PUBLIC_APP_DOMAIN`) khusus Landing SaaS, Signup publik, dan Panel Super Admin rahasia (`SUPERADMIN_PATH`). Subdomain (`slug.<domain>`) dan custom domain (`.sch.id`) khusus sekolah; rute Super Admin wajib mengembalikan HTTP 404 di host sekolah.
4. **Super Admin Terpisah:** Tabel `super_admins` & `super_admin_sessions` terpisah dari `users`/`sessions`. Wajib 2FA TOTP (RFC6238), `X-Robots-Tag: noindex, nofollow`, IP allowlist opsional, rate-limit, dan impersonation maksimal 60 menit tercatat di `saas_audit_logs`.
5. **Kepatuhan AGPL-3.0:** Pertahankan `LICENSE`, `NOTICE`, dan tautan source code `github.com/sambastech/siap-sekolah`. Jangan pernah memakai merek/logo `SIMSchool` atau telemetry `simschool.web.id`.
6. **Penyimpanan Persisten:** Pastikan volume `api_storage:/app/apps/api/storage` selalu ter-mount di Docker Compose.

## Verifikasi Wajib Sebelum Commit
- `pnpm lint`
- `pnpm typecheck`
- `pnpm --filter api test` (termasuk tes isolasi RLS lintas-sekolah)
- `pnpm --filter api build && pnpm --filter web build`
