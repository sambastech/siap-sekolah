# SIAP (Sistem Informasi Akademik Portal) Sekolah

Platform SaaS SIAKAD multi-sekolah terpadu oleh **Sambastech** untuk SD, SMP, SMA, SMK, dan Madrasah di Indonesia.

[![Lisensi: AGPL-3.0](https://img.shields.io/badge/lisensi-AGPL--3.0-blue.svg)](LICENSE)

## Fitur Utama

- **18 Modul Operasional Sekolah:** Data Sekolah (format Dapodik + impor/ekspor Excel), Keuangan & SPP, Tabungan Siswa, Absensi, Akademik & Rapor, Ujian Online (CBT), SPMB/PPDB, Website Sekolah (10 tema + custom domain `.sch.id`), Kepegawaian (HRIS), Surat Menyurat, Pelanggaran Siswa, Sekolah Aman, Jurnal 7 KAIH, Perpustakaan, Inventaris, Buku Tamu, E-Voting OSIS, PKL/Prakerin, Alumni, serta Portal Siswa & Orang Tua.
- **Arsitektur SaaS Multi-Tenant Hardened:**
  - **PostgreSQL Row-Level Security (FORCE RLS)** pada seluruh 85 tabel tenant dengan role non-superuser `siap_app` + `SET LOCAL app.school_id`.
  - **Wildcard Subdomain** (`slug.siapsekolah.sambastech.web.id`) + **Custom Domain white-label** (`.sch.id`).
  - **Panel Super Admin Terpisah:** Secret URL path, `noindex`, IP allowlist opsional, autentikasi terpisah wajib **2FA TOTP (RFC6238)**, impersonation 60 menit ber-audit, antrean Signup self-service + 1-klik auto-provision & trial, Paket Tier + kuota siswa + override modul, Invoice PDF/PPN + transfer manual (siap `usezeny.com`), WA Gateway Fonnte + DB-backed outbox queue, cron billing harian & auto-suspend, serta analitik MRR/ARR/Churn/Funnel.

## Pengembangan Lokal

Butuh Node.js >= 22.22, pnpm, dan PostgreSQL 17+.

```bash
cp .env.example .env
pnpm install
pnpm db:migrate
pnpm db:sync-catalog
pnpm sa:create --email admin@sambastech.web.id --name "Super Admin"
pnpm dev
```

Pemeriksaan kualitas wajib sebelum commit:

```bash
pnpm lint && pnpm typecheck && pnpm --filter api test && pnpm --filter api build && pnpm --filter web build
```

## Dokumentasi

- Arsitektur & Master Plan: [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md)
- Panduan Deploy `manggisvps` & Pilot `.sch.id`: [docs/DEPLOY.md](docs/DEPLOY.md)
- Struktur & Konvensi Kode: [CLAUDE.md](CLAUDE.md) & [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Lisensi & Atribusi

Dirilis di bawah lisensi [GNU Affero General Public License v3.0](LICENSE) (lihat juga [NOTICE](NOTICE)). Derivasi dari `bozid95/simschool-id` dengan rebranding penuh dan pengembangan platform SaaS Super Admin oleh **Sambastech**.
