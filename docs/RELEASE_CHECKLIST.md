# Checklist Rilis SIMSchool (`X.Y.Z`)

Gunakan checklist ini setiap kali Anda memutuskan untuk merilis versi baru—baik **`X` (MAJOR)**, **`Y` (MINOR)**, maupun **`Z` (PATCH)**.

---

## 1. Penentuan Nomor Versi (`X.Y.Z`)

- [ ] **PATCH (`Z`)** — Naikkan jika hanya berisi perbaikan bug atau *security patch* tanpa fitur baru.
- [ ] **MINOR (`Y`)** — Naikkan jika ada fitur baru yang siap pakai atau ada migrasi database baru.
- [ ] **MAJOR (`X`)** — Naikkan jika siap ke rilis stabil `1.0.0` atau ada *breaking changes* besar.
- [ ] **Pre-release (`-beta.N` / `-rc.N`)** — Gunakan jika masih tahap uji coba sebelum rilis penuh.

---

## 2. Checklist Teknis Sebelum Rilis (Pre-Release)

- [ ] Tidak ada fitur setengah jadi atau kode eksperimental di branch `main`.
- [ ] Jalankan preflight otomatis dari root repo dan pastikan semua lulus:
  ```bash
  pnpm release:preflight
  ```
  *(Mencakup `version:check`, `lint`, `typecheck`, `test`, `api build`, dan `web build`.)*
- [ ] Jika ada perubahan pada `install.sh` atau `deploy/simschool`, cek sintaks bash:
  ```bash
  bash -n install.sh deploy/simschool
  ```
- [ ] Jika ada perubahan skema database (`schema.prisma`):
  - [ ] File migrasi Prisma sudah dibuat dan teruji pada database bersih (`prisma migrate deploy`).
  - [ ] Tidak ada perubahan destruktif (hapus kolom/tabel) tanpa catatan migrasi yang jelas.
- [ ] Jika ada variabel baru di `.env.example`, pastikan `docker-compose*.yml` dan `install.sh` sudah menanganinya dengan aman untuk server yang melakukan update.

---

## 3. Eksekusi Rilis

- [ ] Naikkan dan sinkronkan versi di semua file:
  ```bash
  pnpm release <versi>
  ```
- [ ] Tambahkan catatan rilis `## [<versi>] - YYYY-MM-DD` di [CHANGELOG.md](../CHANGELOG.md).
- [ ] Verifikasi ulang sinkronisasi versi:
  ```bash
  pnpm version:check
  ```
- [ ] Buat commit rilis dan tag Git:
  ```bash
  git add package.json apps/web/package.json apps/api/package.json install.sh CHANGELOG.md
  git commit -m "chore(release): v<versi>"
  git tag -a v<versi> -m "Release v<versi>"
  ```
- [ ] Push commit dan tag ke GitHub:
  ```bash
  git push origin main --follow-tags
  ```

---

## 4. Verifikasi Setelah Rilis (Post-Release)

- [ ] Workflow **CI** dan **Docker Images** di GitHub Actions selesai dengan status hijau.
- [ ] *(Opsional)* Buat **GitHub Release** dari tag `v<versi>` dan salin catatan dari [CHANGELOG.md](../CHANGELOG.md).
- [ ] *(Jika ada perubahan besar di migrasi/installer)* Uji coba instalasi atau update pada server/container uji coba.

