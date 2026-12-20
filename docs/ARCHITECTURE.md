# Arsitektur & Standar Struktur Folder — SIMSchool

Dokumen ini adalah peta cepat arsitektur **SIMSchool** agar kontributor baru dapat memahami struktur repositori, konvensi penamaan, dan alur pengembangan dalam beberapa menit.

---

## 1. Gambaran Monorepo

SIMSchool menggunakan arsitektur **Modular Monolith Multi-Tenant** (satu instalasi dapat melayani satu maupun banyak sekolah yang terisolasi berdasarkan `school_id`):

```text
ERP-SEKOLAH/
├── apps/
│   ├── api/                   # Backend NestJS 12 (full ESM) + Prisma 7 + PostgreSQL
│   └── web/                   # Frontend React 19 + Vite 8 + Tailwind CSS v4 + shadcn/ui
├── docker/                    # Dockerfile (api, web) & nginx.conf
├── deploy/                    # CLI operasional VPS (`simschool`, Caddyfile, reset-demo.sh)
├── scripts/                   # Skrip rilis & validasi versi (`release.mjs`, `check-version.mjs`)
├── docs/                      # Dokumentasi arsitektur, modul, self-hosting, versioning
├── docker-compose.*.yml       # Profil deploy (dev, prod, selfhost, proxy, dokploy)
└── install.sh                 # Installer VPS 1 perintah
```

> **Catatan:** File `docker-compose.*.yml` dan `install.sh` sengaja tetap berada di root repositori demi kompatibilitas instalasi self-hosted dan Dokploy.

---

## 2. Alur Request & Keamanan Multi-Tenant

```text
Browser (React + TanStack Query, Cookie HttpOnly)
  │
  ▼
Express Middleware (sameOriginGuard + jsonOnlyGuard)
  ▼
NestJS Global Guards (berurutan):
  1. DemoModeGuard    → Batasi aksi destruktif pada mode demo
  2. SessionGuard     → Validasi sesi & muat `schoolId` aktif
  3. RateLimitGuard   → Pembatasan frekuensi request
  4. ModuleGuard      → Cek `@RequireModule('<key>')` aktif di sekolah
  5. PermissionGuard  → Cek `@RequirePermission('<modul.resource.aksi>')`
  ▼
Controller (tipis, validasi DTO)
  ▼
Service (wajib filter `schoolId` & scope + transaksi DB + `AuditService.logAccess`)
  ▼
Prisma ORM → PostgreSQL
```

---

## 3. Standar Struktur Folder Backend (`apps/api/src/modules/`)

Penamaan modul di `apps/api/src/modules/<modul>` **selalu 1-to-1** dengan `apps/web/src/features/<modul>`.

### Pola Baku Tunggal: Resource-Sliced (100% Seragam)
**Seluruh modul backend tanpa pengecualian** mengikuti pola yang sama:

```text
apps/api/src/modules/<modul>/
├── <modul>.module.ts          # Induk modul: satu-satunya file kode di root modul
├── shared/                    # (opsional) helper, tipe, guard, atau dto bersama modul ini
└── <resource>/                # 1 sub-folder per resource (jamak, mis. partners/, journals/)
    ├── <resource>.module.ts   # (atau terdaftar di <modul>.module.ts)
    ├── <resource>.controller.ts
    ├── <resource>.service.ts
    ├── <resource>.service.spec.ts
    └── dto/
        └── <resource>.dto.ts
```

### Konvensi Penamaan Backend
- **Nama file:** `kebab-case` (`*.module.ts`, `*.controller.ts`, `*.service.ts`, `*.dto.ts`, `*.spec.ts`).
- **Import ESM:** semua import relatif di `apps/api` wajib berakhiran `.js`.
- **Prefix class sub-modul:** gunakan prefix domain agar tidak ambigu saat *auto-import* (contoh: `PklPartnersModule`, `LettersIncomingModule`, `CbtExamsService`).
- **Nama method CRUD di Service:**
  - `list(access, q)` — daftar terpaginasi (gunakan helper `paginated()` di `common/pagination/pagination.js`)
  - `get(access, id)` — detail 1 data
  - `create(access, dto)` — tambah data
  - `update(access, id, dto)` — ubah data
  - `remove(access, id)` — hapus data (bukan `delete`)
  - Operasi khusus memakai kata kerja domain: `createBulk`, `review`, `bulkReview`, `grade`, `void`, `publish`.
- **Batas ukuran file:** maksimal **500 baris** (dijaga otomatis oleh ESLint `max-lines`).

---

## 4. Standar Struktur Folder Frontend (`apps/web/src/features/`)

**Seluruh 24 fitur frontend tanpa pengecualian** memakai struktur yang sama:

```text
apps/web/src/features/<fitur>/
├── module.tsx                 # Definisi menu sidebar & lazy routes ke ./pages/*
├── types.ts                   # Tipe TypeScript, label status, helper opsi
├── api.ts                     # Fungsi pemanggilan HTTP ke backend
├── hooks.ts                   # TanStack Query hooks & mutasi (invalidation spesifik)
├── print-*.ts                 # (opsional) helper cetak dokumen
├── pages/                     # SEMUA halaman rute (*-page.tsx) — 0 page di root fitur
└── components/                # SEMUA komponen UI internal (*.tsx selain page & module.tsx)
```

*(Sub-folder khusus domain seperti `blog/home-layouts/`, `blog/site/`, `finance/print/`, dan `system/guide/` tetap dipertahankan sebagai pelengkap.)*

---

## 5. Peta Lengkap Seluruh Modul & Fitur

### A. Backend (`apps/api/src/modules/` — 27 Modul)

```text
apps/api/src/modules/
├── # Fondasi & Keamanan
├── access/          [access.module.ts]           guards/, permissions/
├── auth/            [auth.module.ts]             login/, session/
├── audit/           [audit.module.ts]            logs/, shared/
├── core/            [core.module.ts]             academic/, dashboard/, students/, teachers/
├── domains/         [domains.module.ts]          school-domains/, shared/
├── notifications/   [notifications.module.ts]    notifications/
├── platform/        [platform.module.ts]         billing/, insights/, schools/, shared/
├── portal/          [portal.module.ts]           account/, auth/, finance/, modules/
├── system/          [system.module.ts]           branding/, letterhead/, roles/, school-modules/, users/, shared/
│
└── # Modul Operasional Sekolah (18 Modul)
    ├── academic/    [academic-records.module.ts] extracurriculars/, grades/, report-cards/, subjects/, shared/
    ├── alumni/      [alumni.module.ts]           graduates/, requests/, shared/
    ├── attendance/  [attendance.module.ts]       holidays/, records/, reports/, settings/, shared/
    ├── blog/        [blog.module.ts]             categories/, posts/, public/, themes/, website/, shared/
    ├── cbt/         [cbt.module.ts]              exams/, grading/, media/, questions/, shared/
    ├── discipline/  [discipline.module.ts]       records/, reports/, rules/, shared/
    ├── evoting/     [evoting.module.ts]          elections/, portal/, shared/
    ├── finance/     [finance.module.ts]          fees/, invoices/, payments/, reports/, sequences/, settings/, statements/, shared/
    ├── guestbook/   [guestbook.module.ts]        public/, visits/, shared/
    ├── habits/      [habits.module.ts]           journals/, shared/
    ├── hris/        [hris.module.ts]             assignments/, attendance/, employees/, shared/
    ├── inventory/   [inventory.module.ts]        import/, items/, locations/, reports/, shared/
    ├── letters/     [letters.module.ts]          incoming/, outgoing/, settings/, templates/, shared/
    ├── library/     [library.module.ts]          books/, loans/, reports/, shared/
    ├── pkl/         [pkl.module.ts]              journals/, partners/, placements/
    ├── ppdb/        [ppdb.module.ts]             applicants/, periods/, public/, shared/
    ├── safety/      [safety.module.ts]           reports/, shared/
    └── savings/     [savings.module.ts]          accounts/, reports/, settings/, statement/
```

### B. Frontend (`apps/web/src/features/` — 24 Fitur)

Seluruh 24 fitur berikut memakai pola seragam **`pages/`** + **`components/`** + file data/helper di root fitur:
- `academic`, `alumni`, `attendance`, `auth`, `blog` *(+ `home-layouts/`, `site/`)*, `cbt`, `core`, `discipline`, `evoting`, `finance` *(+ `print/`)*, `guestbook`, `habits`, `hris`, `inventory`, `landing`, `letters`, `library`, `pkl`, `platform`, `portal`, `ppdb`, `safety`, `savings`, `system` *(+ `guide/`)*.

> **Aturan Wajib:** Setiap penambahan modul, fitur, atau sub-folder baru **wajib memperbarui peta di atas** agar dokumentasi arsitektur selalu akurat bagi kontributor. Untuk daftar **lengkap sampai seluruh nama file** (dibuat otomatis setiap `push` ke `main` atau lewat `pnpm docs:structure`), lihat [docs/FILE_STRUCTURE.md](FILE_STRUCTURE.md).

---

## 6. Arsitektur API Mobile & Integrasi Eksternal (Rencana Ekspansi)

Jangan menduplikasi *business logic* — semua service domain tetap di `apps/api/src/modules/<modul>/`. Yang dipisahkan hanya lapisan transport & autentikasi:

1. **Mobile App Resmi (`apps/api/src/modules/mobile/`, prefix `/api/v1/mobile/*`):**
   - `SessionGuard` & `StudentSessionGuard` mendukung dual-mode: **Cookie HttpOnly** (web) atau **`Authorization: Bearer <token>`** (mobile).
   - `sameOriginGuard` dilewati khusus untuk request dengan `Authorization: Bearer ...`.
   - Sub-folder `mobile/`: `auth/` (login/refresh/logout token), `devices/` (registrasi token FCM/APNs), `bootstrap/` (endpoint ringkas startup mobile).
2. **API Eksternal Pihak Ketiga (`apps/api/src/modules/external-api/`, prefix `/api/v1/external/*`):**
   - Autentikasi memakai `X-API-Key` per sekolah (ter-hash di DB, terikat `schoolId` + scope izin terbatas).
   - DTO response dipisahkan di `v1/` agar perubahan UI internal tidak merusak integrasi pihak ketiga.

---

## 7. Referensi Lanjutan
- Aturan detail pembuatan modul & pengujian: [docs/MODULE_GUIDE.md](MODULE_GUIDE.md)
- Panduan tema website sekolah: [docs/THEME_GUIDE.md](THEME_GUIDE.md)
- Panduan versioning & rilis: [docs/VERSIONING_GUIDE.md](VERSIONING_GUIDE.md) & [docs/RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md)
- Panduan instalasi VPS self-hosted: [docs/SELF_HOSTING.md](SELF_HOSTING.md)

