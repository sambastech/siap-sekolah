# Master Plan — SIAP (Sistem Informasi Akademik Portal) Sekolah

> **Status:** Shared understanding tercapai (12/12 keputusan `/grill-me` terkunci) — Siap review & approval sebelum Fase 0 dimulai.
> **Tanggal:** 2026-12-20
> **Pilot Klien Pertama:** `https://pusakanusantara.sch.id/`
> **Target Repo:** `github.com/sambastech/siap-sekolah` (Hard fork independen dari `bozid95/simschool-id` v0.1.0-beta.6, patuh **GNU AGPL-3.0**)

---

## 1. Keputusan Terkunci (`/grill-me`)

| # | Area | Keputusan Terkunci |
| :- | :--- | :--- |
| **A1** | Base Code & Lisensi | Fork `bozid95/simschool-id` (NestJS 12 + Prisma 7 + PostgreSQL 17 + React 19/Vite 8/Tailwind v4), rebranding total, **patuh AGPL-3.0** (kode repo publik, monetisasi managed SaaS/hosting/support/domain). |
| **A2** | Strategi Repo | **Hard fork independen** di GitHub org **`sambastech`**, bebas refactor modul `platform/`, skema DB, dan desain UI total tanpa terikat upstream. |
| **A3** | Model Paket & Harga | **Paket Tier** (Starter / Pro / Enterprise: bundling modul + kuota siswa, siklus Bulanan & Tahunan) + **override modul per sekolah** oleh Super Admin. |
| **A4** | Onboarding & Trial | **Self-service Signup** di landing page → antrean **Approval Super Admin** → 1-klik auto-provision sekolah + akun admin + Trial (14/30 hari) + kirim kredensial; SA tetap bisa tambah sekolah manual. |
| **A5** | Hierarki Yayasan | **Siapkan skema DB Yayasan (`organizations`) sejak awal** (nullable `organization_id` di `schools` + tabel anggota), UI Dashboard Yayasan masuk **Fase 2**. |
| **A6** | Routing Domain | **Wildcard Subdomain** per sekolah (`slug.siapsekolah.sambastech.web.id`) + **Custom Domain `.sch.id` white-label** (dikelola/didaftarkan oleh SA, termasuk tracking masa aktif domain). Pilot pertama: **`pusakanusantara.sch.id`**. |
| **A7** | Isolasi Data DB | **PostgreSQL Row-Level Security (RLS) penuh** di seluruh 85 tabel tenant (role DB non-superuser `siap_app` + `SET LOCAL app.school_id` via Prisma 7 extension) sejak **Fase 0**. |
| **A8** | Keamanan Super Admin | **Hardening penuh ala SIAP-ABSEN**: tabel & cookie sesi `super_admins` terpisah (hanya hidup di central host, 404 di subdomain sekolah), **Secret URL path** + `noindex`, **wajib 2FA TOTP (RFC6238)**, **Impersonation 60 menit** ber-banner & audit, IP Allowlist opsional via env / Cloudflare Access. |
| **A9** | Scope SA & Payment | **Fase 1:** Core SA lengkap + Invoice PDF/PPN + Transfer Manual (Mark Paid) + **WA Gateway Fonnte & Editor Template Pesan Global**. **Fase 2:** Payment Gateway **`usezeny.com`** (`@usezeny/node` — BUKAN Midtrans) + CRM + Landing Editor. |
| **A10** | Modul Sekolah | **Bawa 18 modul operasional bawaan apa adanya** (diatur lewat Paket Tier & toggle SA); fitur tambahan sekolah (Rapor Kurikulum Merdeka, bayar SPP siswa online via Zeny, WA absensi/tagihan ke orang tua) masuk **Fase 2**. |
| **A11** | Infra, Queue & Demo | Deploy di **`manggisvps`** (Dokploy + Traefik wildcard DNS-01 Cloudflare) + PostgreSQL 17 + **DB-backed WA Outbox Queue** (tanpa Redis) + Backup harian ke **`manggavps /srv/backup`** (bukan R2) + **1 Tenant Demo publik auto-reset** (`demo.<domain>`). |
| **A12** | Brand & Desain | Brand **`SIAP Sekolah`** (*Sistem Informasi Akademik Portal Sekolah*), repo `sambastech/siap-sekolah`, domain awal `siapsekolah.sambastech.web.id` (1-env `PUBLIC_APP_DOMAIN` untuk ganti domain nanti), desain modern-bersih selaras ekosistem `siapabsen.com`. |

---

## 2. Kepatuhan Lisensi AGPL-3.0 & Checklist Rebranding Total

> [!IMPORTANT]
> Pelanggaran merek dagang atau klausul AGPL-3.0 Section 13 (*Remote Network Interaction*) wajib dicegah sejak commit pertama.

### 2.1 Kepatuhan AGPL-3.0
1. Pertahankan file `LICENSE` (teks lengkap GNU AGPL-3.0) di root repo.
2. Tambahkan `NOTICE` / header atribusi: menyatakan derivasi dari `bozid95/simschool-id` (AGPL-3.0) dengan modifikasi oleh Sambastech.
3. Sediakan tautan publik **"Lisensi AGPL-3.0 · Source Code"** yang mengarah ke `https://github.com/sambastech/siap-sekolah` pada footer landing page, footer login, dan halaman Tentang di aplikasi (memenuhi kewajiban Section 13 bagi pengguna layanan jaringan).
4. Jadikan repo `github.com/sambastech/siap-sekolah` **public** sebelum meluncurkan ke sekolah eksternal (tanpa pernah meng-commit `.env`, secret key, atau kredensial apa pun).

### 2.2 Pembersihan Total Merek & Telemetry `simschool-id`
- **Hapus `TelemetryService`** (`apps/api/src/common/telemetry/telemetry.service.ts` + env `SIMSCHOOL_TELEMETRY_*`) — mencegah aplikasi mengirim heartbeat ke `simschool.web.id`.
- **Hapus installer & aset merek lama:** `install.sh`, referensi `ghcr.io/bozid95/simschool-*`, logo/favicon SIMSchool, `landing-content.ts` lama.
- **Audit & ganti semua string `"SIMSchool"` / `"simschool"`** di backend (termasuk pesan error di `domains.service.ts` baris 130 & 196, kop default, email/notif) dan frontend melalui **1 sumber kebenaran terpusat**:
  - `apps/api/src/config/brand.ts`
  - `apps/web/src/config/brand.ts`
  - Env override: `APP_BRAND_NAME="SIAP Sekolah"`, `APP_BRAND_TAGLINE="Sistem Informasi Akademik Portal Sekolah"`, `PUBLIC_APP_DOMAIN="siapsekolah.sambastech.web.id"`, `SUPPORT_WA_NUMBER`, `SOURCE_REPO_URL`.

---

## 3. Arsitektur Sistem, Routing Multi-Tenant & PostgreSQL RLS

### 3.1 Alur Request & Isolasi Host

```mermaid
flowchart TD
    Req["HTTP Request (HTTPS via Traefik manggisvps)"] --> Host["TenantHostMiddleware (Host Resolution)"]

    Host -->|"Host == PUBLIC_APP_DOMAIN<br/>(siapsekolah.sambastech.web.id)"| Central["Central Mode"]
    Host -->|"Host == <slug>.PUBLIC_APP_DOMAIN<br/>(demo / sman1.siakad...)"| Sub["Resolve schools.slug = <slug>"]
    Host -->|"Host == custom_domain<br/>(pusakanusantara.sch.id)"| Custom["Resolve schools.custom_domain<br/>(verified_at IS NOT NULL)"]

    Central -->|"GET / & POST /api/public/signups"| PubLand["Landing SaaS & Self-Service Signup"]
    Central -->|"GET /<SUPERADMIN_PATH>/* & /api/sa/*"| SAGate["SuperAdminGate (IP Allowlist + noindex)"]
    Central -->|"POST /api/webhooks/zeny (Fase 2)"| Webhook["Zeny Webhook Handler (whsec_ verify)"]
    SAGate --> SAAuth["SuperAdminAuthGuard (Cookie sa_session + TOTP verified)"]
    SAAuth --> SAPanel["Panel Super Admin SaaS"]

    Sub -->|"Not found / Suspended"| Err404["404 / Halaman Ditangguhkan"]
    Custom -->|"Not found / Unverified / Suspended"| Err404
    Sub -->|"Found & Active"| TenantCtx["AsyncLocalStorage: schoolId"]
    Custom -->|"Found & Active"| TenantCtx

    TenantCtx -->|"Route /<SUPERADMIN_PATH>/*"| Block404["404 (SA dilarang di host sekolah)"]
    TenantCtx -->|"Website Publik / SPMB / Buku Tamu"| SchoolPub["Public School Routes (RLS scoped)"]
    TenantCtx -->|"Staff /login & /api/*"| StaffGuard["SessionGuard (verify session.schoolId == host.schoolId)<br/>+ Impersonation Check + ModuleGuard + PermissionGuard"]
    TenantCtx -->|"Siswa/Ortu /portal/login & /api/portal/*"| PortalGuard["StudentSessionGuard (verify schoolId == host.schoolId)"]

    StaffGuard --> PrismaRLS["Prisma 7 RLS Extension (SET LOCAL app.school_id)"]
    PortalGuard --> PrismaRLS
    SchoolPub --> PrismaRLS
    PrismaRLS --> PG["PostgreSQL 17 (Role: siap_app, FORCE RLS di 85 tabel)"]
```

### 3.2 Desain PostgreSQL RLS pada Prisma 7 (`@prisma/adapter-pg`)

Berdasarkan verifikasi [prisma.service.ts](file:///home/fai/.gemini/antigravity/brain/b589fe42-7f79-402a-87ae-5a0df366a5e1/scratch/simschool-id/apps/api/src/prisma/prisma.service.ts) dan `schema.prisma`, codebase memiliki **85 model tenant** (memiliki `school_id`) dan **5 model global** (`School`, `User`, `Module`, `Permission`, `RolePermission`).

1. **Pemisahan Role Database PostgreSQL:**
   - `siap_migrate` (owner DDL): dipakai khusus oleh `prisma migrate deploy` & CLI seed.
   - `siap_app` (`NOSUPERUSER NOBYPASSRLS`): dipakai oleh `DATABASE_URL` runtime aplikasi NestJS.
2. **Helper Function & Kebijakan RLS Seragam:**
   ```sql
   CREATE OR REPLACE FUNCTION app_current_school_id() RETURNS uuid AS $$
     SELECT NULLIF(current_setting('app.school_id', true), '')::uuid;
   $$ LANGUAGE sql STABLE;
   ```
   - Untuk seluruh **85 tabel ber-`school_id`**:
     ```sql
     ALTER TABLE <tbl> ENABLE ROW LEVEL SECURITY;
     ALTER TABLE <tbl> FORCE ROW LEVEL SECURITY;
     CREATE POLICY tenant_isolation ON <tbl>
       FOR ALL TO siap_app
       USING (school_id = app_current_school_id())
       WITH CHECK (school_id = app_current_school_id());
     ```
   - Untuk `role_permissions` (join table tanpa `school_id` langsung):
     ```sql
     CREATE POLICY tenant_isolation ON role_permissions
       FOR ALL TO siap_app
       USING (EXISTS (SELECT 1 FROM roles r WHERE r.id = role_permissions.role_id AND r.school_id = app_current_school_id()))
       WITH CHECK (EXISTS (SELECT 1 FROM roles r WHERE r.id = role_permissions.role_id AND r.school_id = app_current_school_id()));
     ```
   - **Fail-closed default:** Jika `app.school_id` belum diset (kosong/NULL), `school_id = NULL` selalu `FALSE` → PostgreSQL mengembalikan 0 baris untuk `SELECT` dan menolak `INSERT/UPDATE/DELETE`.
3. **Prisma 7 Extension Anti-Leak & Anti-Nested-Transaction:**
   - Simpan state request di `AsyncLocalStorage<{ schoolId?: string; inRlsTx: boolean }>`.
   - Pada `PrismaService`:
     - Saat dipanggil di luar transaksi (`inRlsTx === false`) dengan `schoolId` aktif, extension membungkus operasi di dalam `this.$transaction(async (tx) => { await tx.$executeRaw\`SELECT set_config('app.school_id', ${schoolId}, true)\`; return query(tx); })`.
     - Saat service memanggil `prisma.withSchool(schoolId, async (tx) => ...)` atau `prisma.$transaction(cb)`, `SELECT set_config('app.school_id', ${schoolId}, true)` dijalankan sebagai statement pertama dan menandai `inRlsTx = true` di `AsyncLocalStorage`, sehingga seluruh query dan `$queryRaw` di dalamnya berjalan pada koneksi & transaksi yang sama **tanpa nested transaction** dan otomatis reset saat transaksi berakhir (aman 100% pada connection pool!).
   - **Pola Cross-Tenant Super Admin (TIDAK bypass RLS):**
     - Metrik SaaS (MRR, ARR, Churn, Funnel, Signups, Invoices, Plans) dibaca langsung dari **tabel global SaaS** (tanpa perlu iterasi RLS).
     - Metrik operasional per sekolah (jumlah siswa aktif, aktivitas terakhir, daftar user sekolah) diakses lewat helper `prisma.forSchool(schoolId, tx => ...)` yang menyetel `SET LOCAL app.school_id` secara eksplisit per sekolah — persis aturan CLAUDE.md #7 di `siap-absen`.
4. **Penanganan Cookie Lintas Host (Anti-Bentrok Sesi):**
   - Cookie staf (`siap_session`), portal siswa (`siap_portal_session`), dan Super Admin (`siap_sa_session`) memakai atribut **host-only** (TANPA `Domain=.siapsekolah.sambastech.web.id`), `HttpOnly`, `Secure`, `SameSite=Lax`.
   - Hasilnya: sesi di `pusakanusantara.sch.id`, `demo.siapsekolah.sambastech.web.id`, dan `siapsekolah.sambastech.web.id` (Super Admin) terisolasi sempurna di level browser sekaligus divalidasi ulang di server (`session.schoolId === req.hostContext.schoolId`).

---

## 4. Desain Skema Database Tambahan (Layer SaaS & Super Admin)

Seluruh tabel di bawah bersifat **GLOBAL (tanpa RLS)** karena dikelola di level platform oleh Super Admin (atau memiliki relasi FK ke `schools`).

### 4.1 Perubahan pada Tabel Existing `schools`
Tambahkan kolom operasional SaaS & domain pada tabel `schools`:
- `organization_id` (`uuid`, nullable, FK → `organizations.id`) — persiapan Yayasan Fase 2.
- `pic_name`, `pic_phone`, `pic_email` (`text`, nullable) — kontak kepala sekolah / bendahara / operator penanggung jawab langganan.
- `is_demo` (`boolean`, default `false`) — penanda tenant demo agar dikecualikan dari MRR/ARR dan di-reset berkala.
- `custom_domain_registrar` (`text`, nullable) & `custom_domain_expires_at` (`timestamptz`, nullable) & `custom_domain_managed_by_sa` (`boolean`, default `false`) — melacak pendaftaran & tanggal kadaluarsa domain `.sch.id` klien yang kamu bantu daftarkan!

### 4.2 Perubahan pada Tabel Existing `sessions`
- `impersonated_by_super_admin_id` (`uuid`, nullable, FK → `super_admins.id`)
- `impersonation_expires_at` (`timestamptz`, nullable) — hard cap maks 60 menit; `SessionGuard` otomatis memutus sesi setelah lewat batas.

### 4.3 Tabel Baru Global SaaS

| Tabel | Kolom Kunci | Kegunaan |
| :--- | :--- | :--- |
| **`super_admins`** | `id`, `email` (unique), `name`, `password_hash` (argon2id), `totp_secret_enc` (AES-256-GCM), `totp_enabled`, `status`, `last_login_at`, `created_at` | Akun Super Admin terpisah total dari tabel `users` sekolah. |
| **`super_admin_sessions`** | `id`, `super_admin_id`, `token_hash` (unique), `ip`, `user_agent`, `expires_at`, `last_seen_at`, `created_at` | Sesi khusus panel Super Admin (TTL 12 jam, idle timeout 2 jam). |
| **`organizations`** | `id`, `name`, `slug` (unique), `pic_name`, `pic_phone`, `pic_email`, `status`, `created_at` | Entitas **Yayasan** (Fase 1 skema siap; Fase 2 UI portal). |
| **`organization_members`** | `id`, `organization_id`, `user_id`, `role` (`OWNER` / `VIEWER`), `status` | Relasi akun pengelola Yayasan ke organisasi (Fase 2). |
| **`plans`** | `id`, `code` (unique: `starter`, `pro`, `enterprise`), `name`, `description`, `monthly_price`, `yearly_price`, `max_students` (int, nullable = unlimited), `included_modules` (`text[]`), `allow_custom_domain` (`boolean`), `trial_days` (default `14`), `is_public`, `sort_order`, `is_active` | Katalog Paket Tier SaaS yang tampil di halaman Pricing & dipilih saat signup/upgrade. |
| **`signups`** | `id`, `school_name`, `npsn`, `institution_type`, `desired_slug`, `desired_custom_domain`, `need_domain_assistance` (`boolean`), `city`, `address`, `pic_name`, `pic_email`, `pic_phone`, `plan_id`, `billing_cycle` (`MONTHLY`/`YEARLY`), `notes`, `status` (`PENDING`/`APPROVED`/`REJECTED`), `rejection_reason`, `approved_school_id`, `reviewed_by_sa_id`, `reviewed_at`, `created_at` | Antrean pendaftaran self-service dari landing page. |
| **`saas_subscriptions`** | `id`, `school_id` (unique active), `plan_id`, `status` (`TRIAL`/`ACTIVE`/`PAST_DUE`/`SUSPENDED`/`CANCELLED`), `billing_cycle` (`MONTHLY`/`YEARLY`), `price_amount` (snapshot harga saat aktif), `max_students_override` (nullable), `trial_ends_at`, `current_period_start`, `current_period_end`, `grace_days` (default `7`), `auto_suspend` (`boolean`, default `true`), `created_at`, `updated_at` | Status langganan utama tiap sekolah (sumber MRR/ARR/Churn). Saat berubah, otomatis sinkronkan modul ke `school_subscriptions` + `school_modules` (dengan tetap menghormati override modul SA!). |
| **`saas_invoices`** | `id`, `invoice_number` (unique, mis. `INV-202612-0001`), `school_id`, `subscription_id`, `period_start`, `period_end`, `subtotal`, `ppn_rate` (decimal, mis. `0` atau `11`), `ppn_amount`, `total_amount`, `status` (`DRAFT`/`UNPAID`/`PAID`/`VOID`/`EXPIRED`), `due_date`, `paid_at`, `payment_method` (`MANUAL_TRANSFER`/`ZENY_QRIS`/`ZENY_VA`/`ZENY_EWALLET`), `payment_proof_path`, `payment_notes`, `marked_paid_by_sa_id`, **`payment_provider`**, **`external_payment_id`**, **`payment_url`**, **`idempotency_key`**, `raw_webhook_payload` (`jsonb`), `created_at` | Tagihan SaaS lengkap + cetak PDF/PPN + **kolom Zeny siap pakai** untuk Fase 2 tanpa migrasi ulang. |
| **`wa_templates`** | `id`, `key` (unique: `signup_approved`, `invoice_created`, `billing_remind_h7`, `billing_remind_h3`, `billing_remind_h1`, `school_suspended`, `domain_expiring`), `name`, `body_template`, `variables` (`text[]`), `is_active`, `updated_at` | Editor template pesan WA global di panel Super Admin (placeholder `{{school_name}}`, `{{invoice_number}}`, `{{total}}`, `{{due_date}}`, `{{login_url}}`, `{{temp_password}}`). |
| **`wa_outbox`** | `id`, `school_id` (nullable), `phone`, `template_key`, `payload_text`, `status` (`PENDING`/`SENDING`/`SENT`/`FAILED`), `attempts`, `max_attempts` (default `5`), `next_retry_at`, `last_error`, `provider_message_id`, `sent_at`, `created_at` | **DB-backed WA Queue** (tanpa Redis) dengan exponential backoff & worker cron tiap 1 menit. |
| **`app_settings`** | `key` (PK), `value` (`jsonb`), `updated_by_sa_id`, `updated_at` | Pengaturan global: `billing` (bank transfer info, default PPN %, grace days, prefix invoice), `wa_gateway` (provider Fonnte, token terenkripsi / env ref, toggle aktif), `branding` (nama, kontak WA, sosmed), `security` (session TTL). |
| **`saas_audit_logs`** | `id`, `super_admin_id`, `school_id` (nullable), `action`, `entity`, `entity_id`, `before` (`jsonb`), `after` (`jsonb`), `ip`, `user_agent`, `created_at` | Jejak audit seluruh aksi Super Admin (approve signup, mark paid, suspend, ubah modul, impersonation, ubah setting) — mendukung filter & ekspor CSV. |

### 4.4 Sinkronisasi Paket Tier ↔ Modul Sekolah & Kuota Siswa
- **Sumber kebenaran akses modul:** Saat sekolah di-provision atau berganti paket, `SubscriptionSyncService` menyalakan semua `plan.included_modules` pada `school_subscriptions` & `school_modules`. Super Admin dapat menandai `override_mode: 'GRANT' | 'REVOKE'` pada `school_subscriptions` agar penyesuaian khusus per sekolah tidak tertimpa saat perpanjangan paket.
- **Enforcement Kuota Siswa:** Pada `StudentsService.create` dan impor Excel siswa, sistem mengecek `activeStudentsCount < effectiveMaxStudents` (`saas_subscriptions.max_students_override ?? plan.max_students`). Jika penuh, menolak dengan pesan ramah: *"Kuota siswa paket saat ini telah tercapai (X/Y). Hubungi pengelola untuk upgrade paket."* (tidak memblokir edit/kelulusan siswa lama).

---

## 5. Rancangan Panel Super Admin (Parity SIAP-ABSEN)

Panel diakses di `https://siapsekolah.sambastech.web.id/<SUPERADMIN_PATH>` (default env mis. `sa-portal-<acak>`, wajib diganti di prod, bukan `/platform` atau `/admin`).

### 5.1 Autentikasi & Gate Keamanan
1. **Middleware `SuperAdminGate`**:
   - Jika Host ≠ `PUBLIC_APP_DOMAIN` → **HTTP 404**.
   - Jika `SUPERADMIN_IP_ALLOWLIST` terisi & IP klien tidak cocok → **HTTP 404**.
   - Selalu menyisipkan header `X-Robots-Tag: noindex, nofollow`.
2. **Login 1-Langkah (`POST /api/sa/auth/login`)**:
   - Input: `email`, `password`, `totpCode` (6 digit RFC6238, window ±1 step = ±30 detik untuk toleransi jam HP).
   - Verifikasi dummy `argon2.verify` saat email tidak ditemukan (anti timing-attack) + pesan error generik *"Kredensial tidak valid"*.
   - Rate-limit ketat: maks 5 percobaan / menit per IP & email.
   - CLI bootstrap pertama: `pnpm sa:create --email ... --name ...` menghasilkan QR/URI `otpauth://` TOTP untuk langsung di-scan ke Authenticator app / Vaultwarden.

### 5.2 Daftar Halaman & Fitur Panel Super Admin (Fase 1)

| Menu | Route UI | Fitur Utama |
| :--- | :--- | :--- |
| **1. Dashboard Bisnis** | `/<SA>/dashboard` | Hero cards: **MRR**, **ARR**, **Total Sekolah** (Trial / Aktif / Past Due / Suspended), **Konversi Trial → Paid %**, **Churn Rate %**, **ARPA**. Grafik pertumbuhan 6 bulan, **Funnel** (Signup → Trial → Paid), komposisi paket, daftar **Perlu Perhatian** (jatuh tempo ≤ 7 hari, domain `.sch.id` expired ≤ 30 hari, sekolah tidak aktif ≥ 14 hari), dan **Peta Sebaran Sekolah** (re-use komponen peta `simschool-id`). |
| **2. Pendaftaran (Signups)** | `/<SA>/signups` | Antrean prospek `PENDING`/`APPROVED`/`REJECTED`, badge penanda **"Butuh bantuan daftar `.sch.id`"**, tombol **Hubungi WA** (`wa.me`), **1-Klik Setujui** (dialog pilih durasi trial + konfirmasi slug → auto-provision `School` + `Role` default + akun Admin `mustChangePassword` + `SaasSubscription` TRIAL + antre WA kredensial via Fonnte), **Tolak** (satuan & massal dengan alasan). |
| **3. Sekolah (Tenants)** | `/<SA>/schools` & `/<SA>/schools/:id` | Tabel terpaginasi + filter status/paket/jenjang + tombol **Tambah Sekolah Manual**. Halaman detail 6 tab: **Ringkasan & Kuota Siswa**, **Langganan & Override 18 Modul**, **Invoice & Pembayaran**, **Domain & `.sch.id`** (cek DNS live, aktivasi, catat registrar & tanggal kadaluarsa), **Akun Admin Sekolah** (reset sandi), **Riwayat Aktivitas**. Aksi header: **Masuk sebagai Admin (Impersonate 60 mnt)**, **Extend Masa Aktif**, **Kirim Pengingat WA**, **Tangguhkan / Aktifkan**. |
| **4. Paket & Langganan** | `/<SA>/subscriptions` | CRUD **Paket Tier** (nama, harga bulanan/tahunan, kuota siswa, ceklis 18 modul, izin custom domain, hari trial), daftar seluruh langganan aktif/trial/past-due, tombol jalankan **Billing Cycle / Auto-Suspend** manual & status cron harian terakhir. |
| **5. Invoice & Pembayaran** | `/<SA>/invoices` | Daftar invoice SaaS lintas sekolah, filter status (`UNPAID`/`PAID`/`VOID`), buat invoice manual/perpanjangan, **Cetak / Unduh PDF Invoice** (dengan kop Sambastech, rincian PPN configurable, rekening transfer), **Tandai Lunas (Mark Paid)** + unggah catatan/bukti transfer → otomatis perpanjang `current_period_end` + aktifkan kembali bila sebelumnya suspended + kirim kwitansi WA. |
| **6. Template Pesan & WA** | `/<SA>/whatsapp` | Konfigurasi **Fonnte Gateway** (cek koneksi + kirim pesan uji coba), **Editor Template Pesan Global** (live preview variabel untuk 7 event kunci), dan **Monitor Antrean Outbox WA** (status `PENDING`/`SENT`/`FAILED` + tombol retry). |
| **7. Audit Log Global** | `/<SA>/audit-logs` | Log semua aksi Super Admin dengan filter rentang tanggal, aktor SA, sekolah, dan aksi + **Ekspor CSV**. |
| **8. Pengaturan Sistem** | `/<SA>/settings` | Pengaturan Billing (PPN %, rekening bank di invoice, masa tenggang/grace days, auto-suspend toggle), kelola **Akun Super Admin internal** (tambah/nonaktif/reset TOTP), dan status **Tenant Demo** (tombol reset manual). |

### 5.3 Otomasi Cron Harian (`SaasBillingCronService`, jalan tiap 07:00 WIB)
1. **Generate Invoice Perpanjangan:** 7 hari sebelum `current_period_end` berakhir (untuk status `ACTIVE`), terbitkan `saas_invoices` `UNPAID` secara idempoten (tidak duplikat untuk periode sama) + antre WA `invoice_created`.
2. **Pengingat Jatuh Tempo:** Antre WA pada H-7, H-3, dan H-1 untuk sekolah `TRIAL` mendekati habis atau memiliki invoice `UNPAID`.
3. **Grace Period & Auto-Suspend:**
   - Lewat `current_period_end` → status jadi `PAST_DUE`.
   - Lewat `current_period_end + grace_days` (bila `auto_suspend = true`) → ubah `saas_subscriptions.status = SUSPENDED` + `schools.status = SUSPENDED` + antre WA `school_suspended`.
4. **Pengingat Domain `.sch.id`:** Notifikasi ke Super Admin bila `custom_domain_expires_at` tinggal ≤ 30 hari.
5. **WA Outbox Worker (tiap 1 menit):** Ambil maksimal 20 pesan `PENDING`/`FAILED` yang `next_retry_at <= now()` → kirim via Fonnte → update status / backoff (1m, 5m, 15m, 1j, 6j).

### 5.4 Arsitektur Kontrak Payment Gateway (Siap `usezeny.com` di Fase 2)
Buat abstraksi tunggal `PaymentGatewayPort`:
```ts
export interface PaymentGatewayPort {
  readonly provider: 'MANUAL' | 'ZENY';
  createCheckout(invoice: SaasInvoice): Promise<{ externalId: string; paymentUrl: string }>;
  verifyWebhook(rawBody: Buffer, headers: Record<string, string>): Promise<VerifiedPaymentEvent>;
}
```
- **Fase 1:** `ManualTransferGateway` (menampilkan instruksi transfer rekening + konfirmasi Mark Paid oleh SA).
- **Fase 2:** `ZenyPaymentGateway` menggunakan SDK resmi **`@usezeny/node`** (`ZENY_SECRET_KEY=sk_live_...`, `ZENY_WEBHOOK_SECRET=whsec_...`, header `Idempotency-Key` dari `saas_invoices.idempotency_key`), endpoint `POST /api/webhooks/zeny` yang memverifikasi signature HMAC, mencocokkan nominal `total_amount`, dan menandai lunas + perpanjang langganan secara idempoten.

---

## 6. Rebranding Visual & Landing Page Komersial (`SIAP Sekolah`)

- **Identitas & Estetika:** Selaras dengan bahasa desain **`siapabsen.com`** — bersih, modern, kontras tinggi, tipografi tajam (`Plus Jakarta Sans` + `Inter`), tanpa tampilan template generik.
  - **Central Landing & Panel Super Admin:** Palet **Indigo/Navy (`#1e3a8a` / `#4f46e5`) + Slate bersih + aksen Emerald/Amber** untuk status bisnis.
  - **Aplikasi Sekolah & 10 Tema Website Sekolah:** Tetap mengikuti warna branding dinamis masing-masing sekolah (`schools.primary_color` & `accent_color`).
- **Struktur Landing Page (`https://siapsekolah.sambastech.web.id/`):**
  1. Hero value proposition **SIAP Sekolah** (*Sistem Informasi Akademik Portal Sekolah*) + 2 CTA jelas: **"Daftar Trial Gratis"** (scroll ke form signup) & **"Coba Demo Langsung"** (buka `https://demo.siapsekolah.sambastech.web.id/`).
  2. Showcase 18 modul dikelompokkan rapi (Akademik & Rapor, Keuangan & Tabungan, Absensi & Kepegawaian, SPMB & Website Sekolah 10 Tema, Kesiswaan & Sekolah Aman, Portal Siswa/Orang Tua).
  3. **Tabel Paket & Harga (dinamis dari tabel `plans`)** dengan toggle **Bulanan / Tahunan** + highlight bantuan pendaftaran domain **`.sch.id`**.
  4. **Formulir Pendaftaran Sekolah Self-Service** (nama sekolah, jenjang, NPSN, pilihan slug subdomain, opsi centang *"Saya ingin dibantu daftarkan domain `.sch.id`"*, paket pilihan, nama & nomor WA PIC) → `POST /api/public/signups` (rate-limited + honeypot anti-bot).
  5. Footer resmi Sambastech + Kebijakan Privasi (UU PDP) + Syarat & Ketentuan + tautan wajib **Lisensi AGPL-3.0 & Source Code**.

---

## 7. Infrastruktur Produksi (`manggisvps`), Storage & Backup

> [!CAUTION]
> **Bug Kritis Ditemukan di Repo Asli:** `simschool-id` menyimpan upload file (`apps/api/storage/letters`, media CBT, logo/branding, geoip) di disk container, **namun `docker-compose.prod.yml` aslinya tidak mem-mount volume persisten** — redeploy akan menghapus semua lampiran sekolah! Kita perbaiki sejak Fase 0.

### 7.1 Topologi Deploy di `manggisvps` (Dokploy + Traefik)
- **Host:** `manggisvps` (Tencent Lighthouse SG, Tailscale `100.102.216.122`, publik `43.156.69.246`) — sesuai kebijakan infra: semua aplikasi produksi klien/SaaS di `manggisvps`.
- **Services (Docker Compose di Dokploy project `SIAP-SEKOLAH`):**
  1. `db`: `postgres:17-alpine` dengan volume `pg_data:/var/lib/postgresql/data` + init script pembuatan 2 role (`siap_migrate` & `siap_app`).
  2. `api`: NestJS 12 (`NODE_ENV=production`, `API_PORT=4000`, `DATABASE_URL` pakai role **`siap_app`**, `MIGRATION_DATABASE_URL` pakai role **`siap_migrate`**), **wajib mount volume persisten `api_storage:/app/apps/api/storage`**.
  3. `web`: React 19 + Nginx reverse proxy (`/api/*` → `api:4000`), terhubung ke `dokploy-network`.
- **Routing Traefik & SSL:**
  - Rule 1 (Central + Wildcard Subdomain): `Host('siapsekolah.sambastech.web.id') || HostRegexp('^.+\\.siakad\\.sambastech\\.web\\.id$')` dengan cert resolver **Let's Encrypt DNS-01 Cloudflare** (persis `*.siapabsen.com`).
  - Rule 2 (Custom Domain `.sch.id` klien, mis. `pusakanusantara.sch.id`): ditambahkan sebagai domain di Dokploy (TLS otomatis Let's Encrypt HTTP-01) setelah DNS `A`/`CNAME` diarahkan ke `43.156.69.246` / `siapsekolah.sambastech.web.id`, lalu diverifikasi 1-klik di tab Domain panel Super Admin.

### 7.2 Strategi Backup (Kebijakan Backup Fai)
- **Tujuan:** **`manggavps /srv/backup/siap-sekolah/`** via SFTP (BUKAN Cloudflare R2 — R2 dijaga khusus live HACCP).
- **Kebijakan Retensi:** Simpan **TERBARU saja** (overwrite atomic, jangan menumpuk).
- **Isi Backup Harian (cron di `manggisvps`, 02:30 WIB):**
  1. `pg_dump --format=custom` database `siap_sekolah`.
  2. `tar -czf` direktori volume `api_storage` (logo, surat, media CBT, bukti bayar).
  3. Upload atomic ke `manggavps` + verifikasi ukuran file > 0 & kirim notifikasi gagal via Gotify/WA bila error.

---

## 8. Roadmap Eksekusi Bertahap & Quality Gates

Setiap fase wajib lulus **Definition of Done (DoD)**: `pnpm lint` + `pnpm typecheck` + `pnpm test` (unit + RLS isolation) + build bersih + commit & push branch `develop` & `main`.

### Fase 0 — Fondasi Repo, Rebranding, PostgreSQL RLS & Routing Wildcard (~3–4 hari)
1. Inisialisasi repo `github.com/sambastech/siap-sekolah` di `/home/fai/Programs/ClaudeCode-Project/siakad-sekolah` dari codebase `simschool-id`.
2. Hapus `TelemetryService`, `install.sh`, aset merek lama; pasang `brand.config.ts`, pembersihan seluruh string `"SIMSchool"`, file `NOTICE` + `LICENSE` (AGPL-3.0), dan `CLAUDE.md` proyek.
3. Setup 2 role PostgreSQL (`siap_migrate` & `siap_app`) + migrasi SQL **FORCE RLS di seluruh 85 tabel tenant** + `role_permissions` + `PrismaService` RLS extension (`AsyncLocalStorage` + `SET LOCAL app.school_id` anti-nested-tx).
4. Update `TenantHostMiddleware` + `request-host.ts` untuk **Wildcard Subdomain** (`slug.<domain>`) + **Custom Domain** + blokir lintas-subdomain pada `SessionGuard` & `StudentSessionGuard`.
5. Fix `docker-compose.dokploy.yml` dengan volume persisten `api_storage`.
- **Gate Fase 0:** Seluruh test suite bawaan lulus dengan role `siap_app` + **test isolasi RLS baru** membuktikan query tanpa `app.school_id` mengembalikan 0 baris dan sesi sekolah A tidak bisa membaca/menulis data sekolah B bahkan via `$queryRaw`.

### Fase 1A — Backend SaaS Core, Hardened Super Admin & Billing Engine (~4–5 hari)
1. Migrasi Prisma tabel global SaaS (`super_admins`, `super_admin_sessions`, `organizations`, `organization_members`, `plans`, `signups`, `saas_subscriptions`, `saas_invoices`, `wa_templates`, `wa_outbox`, `app_settings`, `saas_audit_logs`, kolom baru `schools` & `sessions`).
2. Auth Super Admin terpisah: `SuperAdminGate` (central-only, `noindex`, optional IP allowlist), `SuperAdminAuthGuard`, RFC6238 TOTP murni + enkripsi secret AES-256-GCM, CLI `pnpm sa:create`, login 1-langkah + rate-limit + anti-timing.
3. Onboarding & Provisioning idempoten: `POST /api/public/signups` + `SaSignupsService` (Approve 1-klik → buat sekolah + role + admin + subscription TRIAL + sinkron modul + antre WA kredensial; Reject/Bulk Reject).
4. Paket Tier (`SaPlansService`), Sinkronisasi Modul + Override SA, Enforcement Kuota Siswa pada `StudentsService`.
5. Billing & Invoice (`SaBillingService`): generate invoice + PPN + PDF generator + Mark Paid + `PaymentGatewayPort` (`ManualTransferGateway`) + Cron harian (07:00 WIB: invoice H-7, reminder H-7/H-3/H-1, past-due, auto-suspend, alert domain `.sch.id` expired).
6. WA Gateway (`FonnteWaSender` + `LogWaSender` untuk dev/test) + `WaOutboxWorker` (DB-backed retry setiap 1 menit) + `SaTemplatesService`.
7. Analitik Bisnis (`SaAnalyticsService`: MRR/ARR/Churn/Konversi/Funnel/Attention List) + Impersonation berbatas waktu 60 menit + Audit Log Global (filter + ekspor CSV).
- **Gate Fase 1A:** Unit + E2E test lengkap untuk TOTP (vektor RFC6238), SuperAdminGate (404 di subdomain), Signup → Approve → Provision → Kuota Siswa → Invoice → Mark Paid → Auto-Suspend, WA outbox retry, dan Impersonation expiry.

### Fase 1B — Redesign Frontend: Landing Komersial & Panel Super Admin (~4–5 hari)
1. Redesign **Landing Page `SIAP Sekolah`** selaras ekosistem `siapabsen.com`: hero, 18 modul, tabel paket dinamis (bulanan/tahunan), form signup self-service (termasuk opsi bantuan `.sch.id`), tautan Demo, halaman Privasi/S&K, footer AGPL-3.0.
2. Bangun **Panel Super Admin React** (8 menu lengkap di `/<SUPERADMIN_PATH>/*`) menggantikan `/platform` lama: Login 2FA, Dashboard Bisnis + Peta, Antrean Signups, Daftar & Detail Sekolah (6 tab + tombol Impersonate + manajemen `.sch.id`), Paket & Langganan, Invoice & Cetak PDF, WA Fonnte & Template Editor, Audit Log + CSV, Pengaturan Sistem.
3. Tambahkan **Banner Impersonation** (merah/amber persisten di topbar sekolah dengan hitung mundur & tombol *"Akhiri Sesi Impersonation"*) serta **Halaman Sekolah Ditangguhkan** yang informatif.
4. Setup **Tenant Demo Auto-Reset** (`demo.siapsekolah.sambastech.web.id`, reset tiap 24 jam, `is_demo = true`).
- **Gate Fase 1B:** Build Vite bersih + verifikasi E2E Playwright di semua surface (Landing → Signup → SA Login 2FA → Approve → Impersonate sekolah → Login sekolah di subdomain → Portal siswa → Suspended 403).

### Fase 1C — Deploy Produksi `manggisvps` & Onboarding Pilot `pusakanusantara.sch.id` (~1–2 hari)
1. Provision Dokploy project di `manggisvps` + wildcard DNS Cloudflare `*.siapsekolah.sambastech.web.id` + `siapsekolah.sambastech.web.id`.
2. Setup akun Super Admin produksi via CLI (simpan kredensial & TOTP secret HANYA di **Vaultwarden**).
3. Pasang cron backup harian (`pg_dump` + `api_storage`) ke `manggavps /srv/backup/siap-sekolah/` + uji restore 1x.
4. **Onboarding Pilot #1 (`pusakanusantara.sch.id`):**
   - Buat/approve tenant Pusaka Nusantara, pilih paket & modul yang dibutuhkan.
   - Arahkan DNS `pusakanusantara.sch.id` ke `manggisvps` + aktifkan SSL Dokploy + verifikasi di tab Domain SA + catat tanggal expired `.sch.id`.
   - Smoke test menyeluruh: Website sekolah, Login Admin/Guru, Portal Siswa/Ortu, upload file (verifikasi selamat setelah restart container!).

### Fase 2 — Ekspansi Pasca Pilot Go-Live
1. **Integrasi Payment Gateway `usezeny.com`** (`@usezeny/node`, hosted checkout link QRIS/VA/E-Wallet di invoice SaaS + signed webhook `payment.paid`).
2. **Portal Dashboard Yayasan** (UI multi-sekolah menggunakan tabel `organizations` yang sudah disiapkan di Fase 1).
3. **CRM Prospek & Landing Page Editor** dinamis di panel Super Admin.
4. **Upgrade Modul Sekolah:** Rapor Kurikulum Merdeka, pembayaran SPP siswa online via `usezeny.com`, dan notifikasi WA absensi/tagihan ke orang tua siswa.

---

## 9. Matriks Risiko Kritis & Mitigasi

| Risiko | Dampak | Mitigasi Terkunci |
| :--- | :--- | :--- |
| **Hilangnya upload file saat redeploy Dokploy** | Logo, surat dinas, & media CBT terhapus | Mount wajib volume persisten `api_storage:/app/apps/api/storage` + ikut backup harian ke `manggavps`. |
| **Kebocoran data lintas sekolah via `$queryRaw` / pool leak** | Kebocoran data PII siswa/keuangan (UU PDP) | `FORCE ROW LEVEL SECURITY` dengan role `siap_app` (`NOBYPASSRLS`) + `SET LOCAL` per transaksi + automated cross-tenant test di CI. |
| **Bentrokan cookie antara central host & subdomain** | Sesi Super Admin terbaca/tertimpa sesi sekolah | Semua cookie bersifat **host-only** (tanpa `Domain` attribute) + nama cookie berbeda (`siap_sa_session` vs `siap_session` vs `siap_portal_session`). |
| **Ketidakpatuhan AGPL-3.0 / Merek SIMSchool** | Teguran/risiko hukum | Repo `sambastech/siap-sekolah` publik berlisensi AGPL-3.0 + link source code di footer + hapus 100% aset/string/telemetry SIMSchool. |
| **Double-credit pembayaran saat Zeny webhook retry (Fase 2)** | Masa aktif sekolah tergandakan | `Idempotency-Key` unik per invoice + transaksi DB atomic `WHERE status != 'PAID'` + simpan `saas_payment_events(external_event_id UNIQUE)`. |
| **WA Fonnte lambat/down memblokir approval signup** | Request Approve timeout / gagal | Pengiriman WA 100% asynchronous lewat `wa_outbox` di PostgreSQL + retry backoff tiap menit. |

---

> **Langkah Selanjutnya:** Jika seluruh rencana di atas sudah tepat tanpa koreksi, klik **Proceed** (atau balas *"lanjut Fase 0"*) dan kita langsung mulai **Fase 0**: inisialisasi repo lokal & GitHub `sambastech/siap-sekolah`, rebranding, migrasi PostgreSQL RLS 85 tabel, dan routing wildcard subdomain.
