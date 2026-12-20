# Panduan Penulisan Modul & Alur Aplikasi — SIMSchool

Dokumen ini adalah acuan wajib saat **menambah modul baru** atau **menambah/mengubah fitur** di repo ini agar struktur kode, keamanan multi-tenant, alur data, UI, pengujian, dan dokumentasi tetap konsisten.

---

## 1. Gambaran Arsitektur & Alur Aplikasi

Aplikasi ini adalah **modular monolith multi-sekolah** dalam pnpm monorepo (satu instalasi bisa melayani satu atau banyak sekolah):

- **Backend (`apps/api`)**: NestJS 12 (full ESM — semua import relatif wajib berakhiran `.js`) + Prisma 7.10 + PostgreSQL.
- **Frontend (`apps/web`)**: React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + shadcn/ui + TanStack Query + React Hook Form + Zod + React Router.
- **Satu codebase, modul per sekolah**: Setiap sekolah (`schools`) mengaktifkan modul tertentu di tabel `school_modules`. Fitur di luar modul aktif **harus ditolak di backend (403)** dan disembunyikan di sidebar frontend.

### 1.1 Alur Request End-to-End

```text
[Browser / React UI]
   │  TanStack Query (hooks.ts) -> fetch wrapper (api.ts) + cookie HttpOnly
   ▼
[Middleware Express]
   sameOriginGuard      → Tolak request mutasi lintas situs (Sec-Fetch-Site / Origin ≠ Host)
   jsonOnlyGuard        → Body mutasi wajib JSON (kecuali upload multipart)
   ▼
[NestJS Global Guards — berurutan]
   1. SessionGuard      → Validasi cookie sesi, muat user + schoolId aktif ke req.authSession
                          (lewati hanya jika @Public(); portal siswa memakai StudentSessionGuard)
   2. RateLimitGuard    → Batas request per rute (@RateLimit: per IP, per akun, per pengguna)
   3. ModuleGuard       → Cek @RequireModule('<key>') aktif untuk sekolah
   4. PermissionGuard   → Cek @RequirePermission('<modul.resource.aksi>') di role user
                          (kecuali @SessionOnly() untuk endpoint profil/switch-school)
   ▼
[ValidationPipe Global]
   → Validasi DTO (class-validator + class-transformer, whitelist: true)
   ▼
[Controller]            → Thin layer: terima DTO + @CurrentAccess(), panggil Service
   ▼
[Service]               → Aturan bisnis, filter schoolId & scope, transaksi DB,
                          row-locking (FOR UPDATE bila mutasi saldo/kuota),
                          dan pencatatan audit (AuditService.logAccess(tx, access, ...))
   ▼
[PrismaService / PostgreSQL]
   ▼
[Response JSON]         → Di-cache & di-invalidate oleh TanStack Query di frontend
```

---

## 2. Struktur Folder Modul (Wajib Konsisten)

### 2.1 Backend (`apps/api/src/modules/<module-name>/`)

Standar berlaku **100% seragam tanpa pengecualian** untuk seluruh modul (Resource-Sliced): **satu service per resource**, controller hanya HTTP, DTO di dalam `dto/`, dan root modul **hanya** berisi `<module>.module.ts`. Batas ukuran: **maks. 500 baris per file** (tanpa baris kosong & komentar), dijaga lint `max-lines` (error).

```text
apps/api/src/modules/<module>/
├── <module>.module.ts                 # Induk modul: hanya imports & exports sub-modul
├── shared/                            # (opsional) helper, tipe, guard, atau dto bersama
└── <resource>/                        # 1 folder per resource (kebab-case, jamak)
    ├── <resource>.module.ts           # controllers + providers (+ exports bila dipakai modul lain)
    ├── <resource>.controller.ts       # HTTP saja: routing, guard, decorator, DTO
    ├── <resource>.service.ts          # Aturan bisnis + Prisma (selalu filter schoolId & scope)
    ├── <resource>.service.spec.ts     # Unit test logika murni
    ├── <operasi-kompleks>.service.ts  # (opsional) hanya operasi besar berdiri sendiri
    └── dto/
        └── <resource>.dto.ts          # class-validator
```

**Standar Penamaan Backend (Wajib):**

| Elemen | Pola Penamaan | Contoh (Modul `pkl`, Resource `journals`) |
| :--- | :--- | :--- |
| Folder modul & resource | `kebab-case`, jamak (kecuali `shared/`, `settings/`, `public/`) | `modules/pkl/journals/` |
| File kode | `kebab-case` dengan suffix peran | `journals.module.ts`, `journals.controller.ts`, `journals.service.ts`, `journals.dto.ts` |
| Class NestJS | `PascalCase` + prefix modul pada sub-modul | `PklModule`, `PklJournalsModule`, `PklJournalsController`, `PklJournalsService` |
| Method CRUD Service | Kata kerja pendek tanpa mengulang resource | `list`, `get`, `create`, `update`, `remove` (bukan `delete`) |
| Aksi bisnis khusus | Kata kerja domain spesifik | `createBulk`, `review`, `bulkReview`, `grade`, `void`, `publish` |
| Kode permission | `<modul>.<resource>.<aksi>` | `pkl.journal.read`, `pkl.journal.review` |

Lihat peta lengkap seluruh 27 modul backend & 24 fitur frontend di [docs/ARCHITECTURE.md](ARCHITECTURE.md) dan daftar seluruh file di [docs/FILE_STRUCTURE.md](FILE_STRUCTURE.md).

Rute HTTP tidak bergantung pada folder: beberapa controller boleh memakai prefix yang sama (mis. `@Controller('pkl')` atau `@Controller('platform')`).

**Helper lintas modul** ada di `apps/api/src/common/`: `utils/` (`dates.ts`, `transforms.ts`, `slug.ts`), `scope/student-scope.ts` (`studentScopeWhere` untuk filter scope kelas), `pagination/`, `excel/`, `rate-limit/`. Jangan menyalin helper ini ke modul.

**Aturan batas antar modul:**
- Modul A **tidak boleh** langsung memodifikasi tabel milik Modul B.
- Jika Modul A membutuhkan data/aksi dari Modul B, **export Service** dari Modul B dan inject di Modul A (contoh: `AuditService`, `NumberSequenceService`).
- Semua import relatif di `apps/api` **wajib** memakai ekstensi `.js` (karena full ESM) dan gunakan `import.meta.dirname` (bukan `__dirname`).

### 2.2 Frontend (`apps/web/src/features/<module-name>/`)

Setiap fitur memakai pola **100% seragam tanpa pengecualian**: semua halaman rute wajib di `pages/`, semua komponen UI di `components/`, dan root fitur hanya berisi `module.tsx` + file data/helper `.ts`:

```text
apps/web/src/features/<module>/
├── module.tsx                  # Registrasi menu sidebar & lazy routes ke ./pages/*
├── types.ts                    # TypeScript types, label Bahasa Indonesia, helper badge/format
├── api.ts                      # Fungsi pemanggil API (pakai api.get / api.post / dll.)
├── hooks.ts                    # TanStack Query (useQuery & useMutation + queryKeys)
├── print-<nama>.ts             # (opsional) helper cetak dokumen
├── pages/
│   └── <resource>-page.tsx     # SEMUA halaman rute (tipis, susunan bagian saja)
└── components/
    ├── <nama>-dialog.tsx / -sheet.tsx   # form create/edit (state form ada di dalamnya)
    ├── <nama>-card.tsx / -tab.tsx       # bagian halaman
    ├── use-<page>-state.tsx             # (halaman kompleks) state + query + aksi halaman
    └── use-<nama>-columns.tsx           # definisi kolom DataTable
```

Pola memecah halaman besar (wajib bila file > 500 baris):
- **Dialog/sheet form** → komponen sendiri yang memegang state form-nya. Untuk reset saat dibuka, induk menaikkan `key` (`setFormKey((k) => k + 1)`) lalu render `<XDialog key={formKey} ... />`; nilai awal diambil dari props (`useState(editing?.name ?? '')`).
- **Halaman dengan state saling terkait** (wizard, detail dengan banyak dialog) → pindahkan state/query/aksi ke `use<Page>State()` yang mengembalikan objek; tiap bagian menerima satu prop (`<PromotionTargetCard promotion={promotion} />`) dan mengambil yang dibutuhkan (`const { a, b } = promotion;`). Tipe: `export type XState = ReturnType<typeof useXState>`.
- **Kolom DataTable** panjang → `use<Nama>Columns()` di `components/`.
- **Konten statis panjang** (panduan, landing, label audit) → file `.ts` terpisah (`guide/guide-articles.ts`, `landing-content.ts`, `audit-labels.ts`).
- Komponen yang memakai peta (`@/components/location-map`) tetap di-`lazy()` agar Leaflet tidak masuk bundle utama.

Helper lintas fitur: `src/lib/select-values.ts` (`ALL`, `NONE` untuk `<Select>`), `src/lib/error-text.ts` (`errorText(err, fallback)`), `src/lib/format.ts`. Catatan: `ppdb`, `platform`, `system` belum punya `api.ts`/`hooks.ts` (query masih di `use-*-state.tsx`/komponen) — dipindah bertahap saat fitur itu disentuh.

Konfigurasi global frontend:
- `apps/web/src/config/modules.tsx` → Modul inti (Data Sekolah, Keuangan, Website, Absensi) beserta menu sidebar dan `permission`-nya.
- `apps/web/src/features/<modul>/module.tsx` + `apps/web/src/config/extra-modules.tsx` → Registrasi modul lain (menu, halaman, route).
- `apps/web/src/config/module-info.ts` → Ringkasan, deskripsi, dan warna ikon modul (dipakai halaman Semua modul dan landing).
- `apps/web/src/features/system/audit-labels.ts` → Label aksi audit; `apps/web/src/features/portal/portal-nav.ts` → menu portal siswa.
- `apps/web/src/router.tsx` → Registrasi route (dilindungi `RequireAuth` / `RequireModule` / `RequirePermission`, atau route publik di luar layout app).

---

## 3. Aturan Wajib Keamanan, Multi-Tenant & Akses

1. **Isolasi Tenant (`school_id`)**:
   - Semua tabel bisnis **wajib** memiliki kolom `school_id` (`@map("school_id") @db.Uuid`) dan relasi ke `School`.
   - Constraint unik bisnis **wajib** menyertakan `schoolId` (contoh: `@@unique([schoolId, code])`, `@@unique([schoolId, slug])`).
   - **DILARANG** mengambil `schoolId` dari body, query, atau params frontend. Selalu ambil dari `@CurrentAccess() access: Access` (`access.schoolId`); di portal siswa dari `@CurrentStudent()`.
   - Setiap query `findFirst`, `findMany`, `update`, `delete` di Service **wajib** memfilter `schoolId: access.schoolId`, plus scope kelas bila izinnya bisa dibatasi per kelas (`studentScopeWhere(access, '<izin>')`, `access.canAccessClassroom(...)`). Jangan gunakan `findUnique({ where: { id } })` tanpa memastikan kepemilikan `schoolId` (gunakan `findFirst({ where: { id, schoolId } })`).
   - Setiap relasi FK dari input user (misal `studentId`, `classroomId`, `categoryId`) **wajib** divalidasi keberadaannya **di dalam `schoolId` yang sama** sebelum disimpan; kembalikan `404 NotFoundException` jika tidak cocok (jangan bocorkan data tenant lain).

2. **Route Guard (Default Deny)**:
   - Setiap endpoint controller **wajib** memiliki salah satu dari:
     - `@RequireModule('<moduleKey>')` + `@RequirePermission('<module.resource.action>')` (standar untuk endpoint bisnis),
     - `@SessionOnly()` (hanya untuk endpoint sesi/profil tanpa modul), atau
     - `@Public()` (hanya untuk login/health/portal publik yang disengaja).
   - Repo memiliki tes otomatis `apps/api/test/route-guards.e2e-spec.ts` yang akan **gagal** jika ada 1 saja endpoint yang lupa diberi decorator guard.
   - Cek **permission** di kode, **bukan** nama role.

3. **Konvensi Penamaan Permission & Modul**:
   - Format permission: `<modul>.<resource>.<aksi>` (contoh: `finance.invoice.create`, `blog.post.publish`).
   - Daftarkan semua modul baru di `MODULES` dan semua permission baru di `PERMISSIONS` pada `apps/api/src/modules/access/permissions.ts`.
   - Atur izin bawaan tiap role sistem di `apps/api/src/modules/access/default-roles.ts`, lalu jalankan `pnpm db:sync-catalog` agar katalog modul/izin dan role semua sekolah ikut diperbarui.

4. **Audit Log**:
   - Semua aksi sensitif (create/update/delete master penting, void, approval, perubahan role/user/modul, perubahan konfigurasi) **wajib** dicatat via `AuditService.logAccess(tx, access, { action, entity, entityId, before, after })` di dalam transaksi yang sama.

5. **Validasi URL & Input**:
   - Field URL eksternal (gambar/cover/foto) hanya boleh menerima protokol `http://` atau `https://` (tolak `javascript:`, `data:`, dll.).
   - Validasi input di backend via `class-validator` DTO dan di frontend via `Zod`.

---

## 4. Aturan Database, Prisma 7 & Integritas Transaksi

1. **Persetujuan Skema**:
   - Setiap perubahan pada `apps/api/prisma/schema.prisma` atau pembuatan migrasi SQL **wajib** dipaparkan dan disetujui terlebih dahulu sebelum dieksekusi.

2. **Konvensi Prisma 7**:
   - **DILARANG** menjalankan `npx prisma` (akan mengunduh Prisma 8 RC). Selalu gunakan script pnpm dari root (`pnpm db:generate`, `pnpm db:deploy`, `pnpm db:status`) atau `pnpm --filter api exec prisma ...`.
   - Jika membuat migrasi non-interaktif dengan `prisma migrate diff`, **WAJIB periksa file `migration.sql` hasil generate** dan hapus baris `DROP INDEX` yang tidak disengaja untuk custom PostgreSQL index:
     - `fee_rules_unique_combo`
     - `student_discounts_unique_combo`
     - `invoice_items_one_active_per_student_fee_period`
     - `academic_years_one_active_per_school`
     - `enrollments_one_active_per_student_year`

3. **Aturan Data Finansial & Concurrency**:
   - Nominal uang **wajib** memakai `Prisma.Decimal` (`@db.Decimal(14, 2)`), **jangan** `number`/float.
   - Dokumen transaksi (seperti `Invoice`) menyimpan **snapshot** nominal saat diterbitkan.
   - Mutasi yang melibatkan saldo/alokasi/kuota **wajib** berada di dalam `prisma.$transaction(...)` dengan row-level lock (`SELECT ... FOR UPDATE`) secara deterministik (`ORDER BY id`) untuk mencegah race condition / deadlock.
   - Data keuangan **tidak boleh dihapus**; pembatalan dilakukan via status `VOID` + alasan + audit log.
   - Penomoran dokumen (invoice, kwitansi, dsb.) **wajib** melalui `NumberSequenceService.next(...)`.

4. **Konfigurasi Modul Tanpa Tabel Baru**:
   - Jika modul hanya butuh pengaturan tingkat sekolah (misal profil website sekolah, preferensi penomoran/approval), simpan di kolom JSONB `school_modules.config` dan validasi dengan skema `Zod` khusus di modul terkait — tidak perlu membuat tabel baru.

---

## 5. Aturan Frontend & UI

1. **Bahasa & Format**:
   - Semua teks UI, label, toast, pesan validasi, dan empty state menggunakan **Bahasa Indonesia**.
   - Nama kode, komponen, tipe, endpoint, dan variabel menggunakan **Bahasa Inggris**.
   - Format rupiah pakai `formatRupiah()` dari `@/lib/format`. Format tanggal pakai `formatDateId()` dari `@/features/core/types`.

2. **Data Fetching & Permission Gating**:
   - Semua pemanggilan API melalui `hooks.ts` berbasis TanStack Query dengan `queryKey` yang konsisten (`['<module>', '<resource>', params]`).
   - Setiap hook query yang sifatnya opsional/lintas modul **wajib** menerima parameter `enabled = true`.
   - Jika sebuah halaman/komponen di Modul A menampilkan data dari Modul B (contoh: tab Keuangan di Detail Siswa), **wajib** cek `me.modules.some(m => m.key === '<module>')` **dan** `me.permissions.includes('<perm>')` pada parameter `enabled` agar tidak memicu request `403` ke API.

3. **Form & State**:
   - Gunakan `React Hook Form` + `zodResolver` + komponen `shadcn/ui`.
   - Hindari `watch()` dari React Hook Form pada React 19 (memicu warning ESLint `react-hooks/incompatible-library`); gunakan `useWatch({ control, name })`.
   - Hindari `setState` sinkron di dalam `useEffect`; turunkan nilai langsung dari state/query atau reset state di event handler (`onOpenChange`, `onClick`).
   - Semua daftar data **wajib** memakai komponen standar `DataTable` (`@/components/data-table`) dan `PaginationBar` (`@/components/pagination-bar`) agar konsisten memiliki sorting kolom, pengatur jumlah baris/halaman, visibilitas kolom, density toggle, ekspor CSV, skeleton loading, error retry, dan empty state.

4. **Registrasi Modul di Frontend**:
   - Buat `apps/web/src/features/<modul>/module.tsx` (menu & halaman) lalu daftarkan di `apps/web/src/config/extra-modules.tsx`.
   - Tambahkan ringkasan & deskripsi modul di `apps/web/src/config/module-info.ts` dan label aksi audit di `apps/web/src/features/system/audit-labels.ts`.
   - Menu portal siswa (bila ada) di `apps/web/src/features/portal/portal-nav.ts`.

---

## 6. Aturan Dummy Seed, Pengujian & Dokumentasi

1. **Dummy Data (`apps/api/prisma/seed-demo.ts`)**:
   - Setiap modul atau fitur baru **wajib** menambahkan dummy data realistis berbahasa Indonesia di `apps/api/prisma/seed-demo.ts`.
   - Script seed **wajib idempoten** (aman dijalankan berulang kali dengan `pnpm db:seed:demo` tanpa duplikasi atau error).

2. **Pengujian Wajib**:
   - **Unit Test (`*.spec.ts`)**: Untuk setiap kalkulasi/aturan bisnis murni (pricing, diskon, aging, parser/validator).
   - **E2E Test (`apps/api/test/<module>.e2e-spec.ts`)**: Wajib menguji:
     - Alur sukses (CRUD + bisnis utama).
     - Penolakan akses lintas sekolah (`404`/`403` untuk ID milik sekolah lain).
     - Penolakan saat modul non-aktif (`403`).
     - Penolakan saat permission tidak dimiliki (`403`).
     - Validasi input tidak valid (`400`) & konflik duplikat (`409`).
   - **Route Guard Audit**: Pastikan `route-guards.e2e-spec.ts` tetap hijau.
   - **Verifikasi sebelum commit**:
     ```powershell
     pnpm lint
     pnpm typecheck
     pnpm --filter api test
     pnpm --filter web build
     ```
     *(Catatan: jangan jalankan `pnpm --filter api build` saat dev server aktif; gunakan `typecheck`.)*

3. **Dokumentasi & Git Commit**:
   - Jelaskan perubahan di deskripsi pull request: apa yang berubah, alasannya, dan hasil verifikasi. Perbarui panduan di dalam aplikasi bila alur pengguna berubah.
   - **Satu commit per fitur** dengan format Conventional Commits (`feat(<modul>): ...`, `fix(<modul>): ...`, `docs: ...`).
   - Perubahan skema database atau fitur besar dibahas dulu di Issue sebelum dikerjakan.

---

## 7. Checklist Cepat

### A. Checklist Menambah Modul Baru
1. [ ] Rancang skema DB (kolom `school_id`, unique constraint per sekolah, index) & minta persetujuan skema.
2. [ ] Daftarkan key modul di `MODULES` dan permission di `PERMISSIONS` (`apps/api/src/modules/access/permissions/permissions.ts`).
3. [ ] Atur role bawaan di `access/permissions/default-roles.ts`, jalankan `pnpm db:sync-catalog`, dan tambah dummy data idempoten di `apps/api/prisma/seed-demo.ts`.
4. [ ] Buat modul NestJS di `apps/api/src/modules/<module>/` dengan pola Resource-Sliced (`<module>.module.ts` di root + `<resource>/` berisi module, controller, service, `dto/`, spec) dan daftarkan di `AppModule`.
5. [ ] Pastikan semua endpoint memakai `@RequireModule` + `@RequirePermission` (atau `@Public` / `@SessionOnly`).
6. [ ] Tambahkan `AuditService.logAccess` untuk mutasi penting.
7. [ ] Buat unit test & E2E test (`apps/api/test/<module>.e2e-spec.ts`) termasuk isolasi tenant & akses ditolak.
8. [ ] Buat fitur frontend di `apps/web/src/features/<module>/` (`module.tsx`, `types.ts`, `api.ts`, `hooks.ts`, `pages/*-page.tsx`, `components/*.tsx`).
9. [ ] Daftarkan modul di `config/extra-modules.tsx`, deskripsi di `config/module-info.ts`, label audit di `audit-labels.ts`, dan panduan di `features/system/guide/`.
10. [ ] Perbarui peta modul di `docs/ARCHITECTURE.md` dan jalankan `pnpm docs:structure` untuk memperbarui `docs/FILE_STRUCTURE.md`.
11. [ ] Jalankan `pnpm lint`, `pnpm typecheck`, `pnpm --filter api test`, `pnpm --filter web build`.
12. [ ] Commit dengan pesan Conventional Commits dan jelaskan perubahan di pull request.

### B. Checklist Menambah Fitur di Modul Existing
1. [ ] Cek apakah butuh perubahan skema DB (jika ya, minta persetujuan dulu) atau cukup memanfaatkan `school_modules.config` / kolom existing.
2. [ ] Update DTO, Service (jaga filter `schoolId` & validasi FK lintas tenant), dan Controller (jaga decorator guard).
3. [ ] Update dummy data di `apps/api/prisma/seed-demo.ts` bila relevan.
4. [ ] Update/tambah unit test & E2E test (termasuk negative case & tenant isolation).
5. [ ] Update `types.ts`, `api.ts`, `hooks.ts`, dan UI di `apps/web/src/features/<module>/` (jaga permission gating).
6. [ ] Jalankan verifikasi (`lint`, `typecheck`, `test`, `web build`), update `docs/`, dan commit lokal.

