# Panduan Memahami Versioning & Alur Rilis SIMSchool

Dokumen ini adalah catatan ringkas untuk memahami cara kerja *versioning* (penomoran versi) dan alur rilis di proyek **SIMSchool**.

---

## 1. Konsep Dasar: Apa Itu Versi `X.Y.Z`?

Proyek ini menggunakan **Semantic Versioning (SemVer)** dengan format **`X.Y.Z`**. Bayangkan nomor versi seperti edisi sebuah buku:

- **`X` (MAJOR)** — **Edisi Baru Total** (contoh: `1.0.0`, `2.0.0`)
  - Dipakai saat aplikasi resmi stabil pertama kali (`1.0.0`), atau ketika ada perubahan besar yang tidak kompatibel dengan versi sebelumnya (*breaking changes*).
- **`Y` (MINOR)** — **Bab Baru** (contoh: `0.2.0`, `1.1.0`)
  - Dipakai saat menambah fitur/modul baru atau ada perubahan/migrasi tabel database baru.
- **`Z` (PATCH)** — **Revisi Typo** (contoh: `0.1.1`, `1.0.1`)
  - Dipakai saat hanya memperbaiki bug atau celah keamanan tanpa menambah fitur baru.
- **Tambahan `-beta.N` / `-rc.N`** — **Versi Uji Coba** (contoh: `0.1.0-beta.1`)
  - Dipakai sebelum rilis utama dianggap matang.

> **Catatan `0.x.y`:** Selama angka depan masih `0`, artinya aplikasi berada pada tahap pengembangan awal / *Public Beta* sebelum rilis stabil `1.0.0`.

---

## 2. Bedakan "Kerja Harian" vs "Hari Rilis"

Agar tidak merepotkan, pisahkan dua aktivitas ini:

- **Saat Kerja Harian (Ngoding & Commit Biasa)**
  - **Jangan ubah nomor versi.**
  - Cukup tulis pesan commit dengan format **Conventional Commits** (`feat(...)`, `fix(...)`, `docs:`, `chore:`, dll.) lalu push seperti biasa.
- **Saat Hari Rilis (Sudah Siap Dipakai User)**
  - Barulah Anda menaikkan nomor versi, mencatat perubahan di `CHANGELOG.md`, dan membuat **Git Tag** (`vX.Y.Z`) sebagai penanda titik rilis.

---

## 3. Alur Rilis dari Awal Sampai Selesai

1. **Tentukan angka versi baru** — apakah naik **`X`**, **`Y`**, atau **`Z`**.
2. **Buka dan ikuti checklist** di [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).
3. **Jalankan pemeriksaan teknis otomatis:**
   ```bash
   pnpm release:preflight
   ```
   *(Menjalankan `version:check`, `lint`, `typecheck`, `test`, `api build`, dan `web build` sekaligus.)*
4. **Naikkan versi di semua file secara serentak:**
   ```bash
   pnpm release 0.1.0-beta.2
   ```
   *(Otomatis menyinkronkan versi di `package.json`, `apps/web/package.json`, `apps/api/package.json`, dan `INSTALLER_VERSION` di [install.sh](../install.sh).)*
5. **Tulis catatan perubahan** di [CHANGELOG.md](../CHANGELOG.md) di bawah heading `## [0.1.0-beta.2] - YYYY-MM-DD`.
6. **Cek ulang sinkronisasi versi:**
   ```bash
   pnpm version:check
   ```
7. **Simpan commit rilis dan buat Git Tag:**
   ```bash
   git add package.json apps/web/package.json apps/api/package.json install.sh CHANGELOG.md
   git commit -m "chore(release): v0.1.0-beta.2"
   git tag -a v0.1.0-beta.2 -m "Release v0.1.0-beta.2"
   git push origin main --follow-tags
   ```
8. **Otomatisasi CI berjalan:** Begitu tag `v...` masuk ke GitHub, workflow [.github/workflows/docker.yml](../.github/workflows/docker.yml) otomatis memvalidasi kesesuaian tag dan mem-build Docker image untuk versi tersebut.

---

## 4. Bagaimana User Menginstal Versi Tertentu?

Secara bawaan, installer menginstal versi rilis sesuai `INSTALLER_VERSION` (tanpa perlu parameter tambahan):

```bash
curl -fsSL https://get.simschool.web.id | sudo bash
```

Jika ingin menginstal versi tertentu (atau branch tertentu seperti `main`), user dapat langsung menyebutkan versinya:

```bash
# Versi tertentu (otomatis diarahkan ke tag v0.1.0-beta.2)
curl -fsSL https://get.simschool.web.id | sudo bash -s 0.1.0-beta.2

# Atau jika menjalankan install.sh secara langsung:
sudo bash install.sh 0.1.0-beta.2
sudo bash install.sh --version 0.1.0-beta.2
```

---

## 5. Kapan Perlu Branch Terpisah untuk LTS?

- **Sekarang (menuju `1.0.0`):** Cukup bekerja di `main` (tidak perlu branch rilis jangka panjang).
- **Nanti (saat `v1` sudah LTS dan Anda mulai membangun `v2`):** Buat branch *maintenance* khusus (misalnya `release/v1`) dari tag terakhir `v1.x` untuk merilis perbaikan bug/keamanan `v1`, sementara `main` dipakai untuk pengembangan `v2`.

---

## 6. Ringkasan Perintah Penting

| Perintah | Fungsi |
| :--- | :--- |
| `pnpm version:check` | Mengecek apakah versi di semua file sudah sama |
| `pnpm release:preflight` | Menjalankan seluruh cek teknis (`lint`, `typecheck`, `test`, `build`) sebelum rilis |
| `pnpm release <versi> --dry-run` | Simulasi pembaruan versi tanpa mengubah file |
| `pnpm release <versi>` | Memperbarui versi di semua file target sekaligus |

