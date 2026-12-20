# Changelog SIAP Sekolah

Proyek ini mengikuti [Semantic Versioning (SemVer)](https://semver.org/) dan berlisensi **GNU AGPL-3.0** (turunan dari `bozid95/simschool-id`, lihat [NOTICE](NOTICE)).

## [1.0.0] - 2026-12-21

### Platform Multi-Tenant SaaS & Hardened Super Admin Control Plane

- **Total Rebrand ke SIAP (Sistem Informasi Akademik Portal) Sekolah** oleh Sambastech dengan kepatuhan GNU AGPL-3.0 penuh (`LICENSE`, `NOTICE`, tautan kode sumber publik di footer) dan penghapusan telemetri upstream.
- **Isolasi Tenant PostgreSQL `FORCE ROW LEVEL SECURITY`:** 86 tabel tenant diproteksi kebijakan RLS menggunakan role non-superuser `siap_app` (`NOBYPASSRLS`) dan `SET LOCAL app.school_id`.
- **Wildcard Subdomain & Domain `.sch.id`:** Dukungan routing `slug.siakad.sambastech.web.id`, domain white-label `.sch.id` dengan pencatatan registrar/kedaluwarsa/verifikasi DNS, dan cookie sesi host-only per sekolah.
- **Hardened Super Admin (8 Menu):** Jalur rahasia `SUPERADMIN_PATH`, host sentral saja (`404` di subdomain/domain sekolah), header `X-Robots-Tag: noindex, nofollow`, login 1-langkah wajib 2FA TOTP (RFC 6238, secret terenkripsi AES-256-GCM), impersonasi berbatas waktu 60 menit dengan banner hitung mundur & audit log ganda, serta dukungan `SUPERADMIN_IP_ALLOWLIST`.
- **Onboarding, Paket & Kuota Siswa:** Pendaftaran mandiri sekolah di landing page, antrean persetujuan 1-klik auto-provisioning + trial, paket berjenjang (`Starter`, `Profesional`, `Enterprise`) + override modul per sekolah (`AUTO`/`GRANT`/`REVOKE`), dan enforcement kuota siswa aktif (`403 STUDENT_QUOTA_EXCEEDED`).
- **Billing, Invoice PDF/PPN, WA Fonnte & Zeny Webhook:** Penomoran invoice otomatis + PPN + cetak HTML/PDF, pelunasan manual transfer, antrean WA Outbox DB-backed (`FOR UPDATE SKIP LOCKED`) + 7 template global + integrasi Fonnte, serta fondasi webhook `usezeny.com` (`POST /api/webhooks/zeny` dengan verifikasi HMAC-SHA256 & idempotensi).
- **Landing Page & Legal:** Redesign landing page modern + halaman Kebijakan Privasi (UU PDP) & Syarat Ketentuan (SaaS + AGPL-3.0).
- **Operasional Produksi:** Perbaikan persistent volume `api_storage` pada Docker/Dokploy, panduan deploy `docs/DEPLOY.md` (`manggisvps`), dan skrip backup atomik `scripts/backup-to-manggavps.sh`.

## [0.1.0-beta.1] - 2026-12-15 (Upstream Base)

### 19 Modul Siap Pakai

- **Akademik & Kesiswaan:** Data Siswa (format Dapodik), Absensi, Nilai & Rapor, Ujian Online (CBT), SPMB/PPDB, **PKL / Prakerin**, dan Alumni.
- **Keuangan & Layanan:** Tagihan/SPP, Tabungan Siswa, Kepegawaian, Surat Menyurat, Pelanggaran Siswa, Sekolah Aman, Jurnal 7 KAIH, Perpustakaan, Inventaris, Buku Tamu, dan E-Voting.
- **Aktifkan Sesuai Kebutuhan:** Saat pertama dipasang, hanya modul inti (_Data Sekolah_, _Website Sekolah_, _SPMB_) yang aktif agar tampilan tetap ringkas. Modul lainnya dapat dinyalakan kapan saja di **Pengaturan → Modul**.

### Website, Portal & Dokumen Cetak

- **Website Sekolah & 10 Tema Bawaan:** Langsung aktif di halaman depan, lengkap dengan galeri tema komunitas yang bisa diganti kapan saja.
- **Portal Siswa & Orang Tua:** Siswa dan orang tua dapat memantau tagihan, kehadiran, ujian, rapor, hingga jurnal PKL langsung dari HP (menu otomatis mengikuti modul yang aktif).
- **Hak Akses per Peran:** Pengaturan peran untuk Admin, Kepala Sekolah, Bendahara, Guru, Wali Kelas (dibatasi per kelas), dan Tata Usaha.
- **Cetak Dokumen Rapi:** Surat resmi memakai format & font standar surat dinas, terpisah dari format laporan keuangan.

### Pasang Sendiri di VPS

- **Cukup 1 Perintah:** Installer otomatis menyiapkan server, database, HTTPS, dan backup harian.
- **Fleksibel di Berbagai Server:** Mendukung VPS baru, server dengan Dokploy, maupun server yang sudah memakai reverse proxy.
- **Perawatan Mudah:** Tersedia perintah singkat `simschool status`, `simschool backup`, `simschool domain`, dan `simschool update`.
