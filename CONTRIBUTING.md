# Panduan Kontribusi SIMSchool

Terima kasih telah tertarik berkontribusi di **SIMSchool**! Kontribusi dalam bentuk laporan bug, perbaikan kode, peningkatan dokumentasi, maupun usulan fitur sangat kami hargai.

Dengan berkontribusi ke repositori ini, Anda setuju bahwa kontribusi Anda dirilis di bawah lisensi [AGPL-3.0](LICENSE) yang sama dengan proyek ini. Harap patuhi juga [Kode Etik](CODE_OF_CONDUCT.md) kami.

---

## Cara Berkontribusi

### 1. Melaporkan Bug atau Mengusulkan Fitur

- Periksa dulu daftar [Issues](https://github.com/bozid95/simschool-id/issues) yang sudah ada agar tidak duplikat.
- Gunakan formulir **Laporan Bug** atau **Usulan Fitur** yang tersedia saat membuat Issue baru.
- **Untuk fitur baru, modul baru, atau perubahan skema database (`schema.prisma` / migrasi):** wajib diskusikan dulu di Issue dan tunggu persetujuan pengelola sebelum menulis kode, agar pekerjaan Anda tidak sia-sia.
- **Untuk celah keamanan:** **jangan** buat Issue publik. Ikuti prosedur di [SECURITY.md](SECURITY.md).

### 2. Mengirim Perubahan Kode (Pull Request)

1. **Fork** repositori ini ke akun GitHub Anda, lalu clone ke komputer lokal.
2. Buat branch baru dari `main` dengan nama yang deskriptif, misalnya `fix/attendance-holiday-date` atau `feat/library-csv-export`.
3. Kerjakan perubahan yang **kecil dan terfokus** (satu PR untuk satu perbaikan/fitur).
4. Pastikan seluruh pemeriksaan lulus (lihat bagian _Verifikasi Sebelum Mengirim PR_).
5. Commit memakai format **Conventional Commits** (`feat(<modul>): ...`, `fix(<modul>): ...`, `docs: ...`, `test(<modul>): ...`).
6. Buka **Pull Request** ke branch `main` dan isi checklist pada template PR dengan jujur.

---

## Setup Pengembangan Lokal

Prasyarat: **Node.js 24 LTS**, **pnpm 10**, dan **PostgreSQL**.

```bash
cp .env.example .env    # sesuaikan koneksi PostgreSQL dan akun admin awal
pnpm i
pnpm db:generate
pnpm db:migrate
pnpm db:seed:demo       # data contoh fiktif (opsional, idempoten)
pnpm dev                # API http://localhost:3000/api, web http://localhost:5173
```

> **Catatan penting Prisma:** Jangan menjalankan `npx prisma ...` dari root (dapat mengunduh versi berbeda). Selalu gunakan script `pnpm db:*` dari root atau `pnpm --filter api exec prisma ...`.

---

## Aturan Teknis Wajib

Sebelum mengubah atau menambah kode, baca [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) untuk peta struktur folder dan [docs/MODULE_GUIDE.md](docs/MODULE_GUIDE.md) untuk aturan teknis lengkap. Jika Anda ingin berkontribusi membuat atau memodifikasi tema website sekolah, baca juga [docs/THEME_GUIDE.md](docs/THEME_GUIDE.md) untuk aturan desain dan referensi _data mapping_ lengkap. Ringkasan aturan yang selalu diperiksa saat review PR:

### Keamanan & Multi-Tenant

- Semua tabel bisnis wajib memiliki `school_id` dan constraint unik per sekolah (contoh: `@@unique([schoolId, nis])`).
- **Jangan pernah** mengambil `schoolId` dari body, query, atau params request. Selalu ambil dari sesi (`@CurrentAccess()` atau `@CurrentStudent()`).
- Setiap endpoint non-publik wajib memiliki `@RequireModule('<modul>')` dan `@RequirePermission('<modul.resource.aksi>')` (default tolak, diverifikasi otomatis oleh `route-guards.e2e-spec.ts`).
- Service wajib memfilter `schoolId` **dan scope** (misal scope kelas untuk wali kelas), serta memvalidasi relasi FK milik sekolah yang sama.
- Cek **permission** di kode, bukan nama role.
- Catat mutasi sensitif ke `audit_logs` lewat `AuditService.logAccess(...)` dalam transaksi yang sama.

### Data Keuangan

- Nominal uang wajib memakai `Prisma.Decimal` (`@db.Decimal(14, 2)`), bukan `number`/float.
- Tagihan menyimpan snapshot nominal saat diterbitkan.
- Pembayaran dan alokasi dilakukan dalam satu transaksi DB dengan _row-level lock_ (`FOR UPDATE`).
- Data keuangan tidak boleh dihapus; koreksi dilakukan lewat status `VOID` + alasan + audit.

### Konvensi Kode & UI

- **Backend (`apps/api`)**: NestJS full ESM — semua import relatif wajib berakhiran `.js`, gunakan `import.meta.dirname` (bukan `__dirname`).
- **Ukuran file**: Maksimal **500 baris** per file (dijaga aturan ESLint `max-lines`).
- **Bahasa**: Semua teks UI, label, toast, dan pesan error berbahasa **Indonesia**; nama kode, tabel, endpoint, dan variabel berbahasa **Inggris**.
- **Test wajib**: Sertakan unit test untuk logika murni dan E2E test untuk endpoint baru, termasuk skenario akses ditolak (lintas sekolah, modul non-aktif, tanpa izin).
- Jangan menambah library atau abstraksi besar tanpa diskusi terlebih dahulu di Issue.

---

## Verifikasi Sebelum Mengirim PR

Jalankan perintah berikut dari root repo dan pastikan semuanya lulus tanpa error:

```bash
pnpm lint
pnpm typecheck
pnpm --filter api test
pnpm --filter web build
```

Bila perubahan Anda menyentuh endpoint API, jalankan juga tes E2E yang relevan:

```bash
pnpm --filter api test:e2e
```

---

## Proses Review

- Semua PR akan dijalankan oleh CI GitHub Actions secara otomatis. Pastikan status CI hijau sebelum meminta review.
- Pengelola meninjau setiap PR satu per satu. Mohon bersabar jika ada masukan revisi (_Request changes_) — tujuannya menjaga keamanan data sekolah dan kemudahan perawatan jangka panjang.
- PR yang disetujui akan digabungkan menggunakan **Squash and merge** agar riwayat commit tetap rapi.

---

## Versioning & Rilis (Untuk Pengelola)

- Commit harian **tidak** perlu menaikkan versi; cukup ikuti format **Conventional Commits**.
- Saat akan merilis versi baru (SemVer), jalankan:
  1. `pnpm release <versi>` (misalnya `pnpm release 0.1.0-beta.2`) untuk menyinkronkan versi di `package.json`, `apps/web/package.json`, `apps/api/package.json`, dan `install.sh`.
  2. Tambahkan catatan rilis `## [<versi>]` di [CHANGELOG.md](CHANGELOG.md).
  3. Jalankan `pnpm version:check` untuk memastikan semua versi sinkron.
  4. Buat commit rilis (`chore(release): v<versi>`) dan tag Git `v<versi>`. Tag `v*` akan otomatis memicu build Docker image ber-tag SemVer di CI.
