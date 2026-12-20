# Kebijakan Keamanan (Security Policy)

Keamanan data sekolah, siswa, orang tua, dan keuangan adalah prioritas utama di **SIMSchool**. Terima kasih telah membantu menjaga keamanan proyek ini secara bertanggung jawab.

---

## Versi yang Didukung

Saat ini perbaikan keamanan diterapkan pada branch `main` (rilis terbaru). Pastikan instalasi Anda selalu diperbarui menggunakan perintah `simschool update` atau menarik pembaruan terbaru dari `main`.

---

## Cara Melaporkan Celah Keamanan

**Mohon JANGAN melaporkan celah keamanan melalui GitHub Issues, Discussions, atau Pull Request publik.**

Gunakan salah satu jalur privat berikut:

1. **GitHub Private Vulnerability Reporting (disarankan):**
   Buka tab **Security → Advisories → Report a vulnerability** di repositori [bozid95/simschool-id](https://github.com/bozid95/simschool-id/security/advisories/new).
2. **Email langsung ke pengelola:**
   Kirim laporan ke **widodo.labs@gmail.com** dengan subjek `[SECURITY] SIMSchool - <ringkasan singkat>`.

---

## Informasi yang Sebaiknya Disertakan

Agar celah dapat direproduksi dan ditangani dengan cepat, mohon sertakan:

- Deskripsi celah keamanan dan dampaknya.
- Langkah reproduksi (_steps to reproduce_) atau _proof of concept_ (PoC) yang jelas.
- Endpoint, file, atau modul yang terdampak (bila diketahui).
- Versi / commit yang diuji dan lingkungan instalasi (self-host / lokal).

---

## Cakupan Prioritas Tinggi

Kami sangat memperhatikan laporan terkait:

- Kebocoran data lintas sekolah (_cross-tenant isolation bypass_).
- Bypass autentikasi, sesi, guard modul, permission, atau scope kelas/wali murid.
- Manipulasi data keuangan (nominal, saldo, alokasi, atau bypass void/approval).
- Kerentanan injeksi (SQLi, XSS, SSRF, path traversal, upload berbahaya).
- Kebocoran data rahasia pada modul **Sekolah Aman** atau data pribadi siswa.

---

## Proses Penanganan

- **Konfirmasi penerimaan:** maksimal **3 hari kerja** setelah laporan diterima.
- **Evaluasi & perbaikan:** kami akan memverifikasi temuan, menyiapkan patch, dan mengabari Anda perkembangannya.
- **Pengungkapan terkoordinasi:** mohon berikan waktu yang wajar bagi kami untuk merilis perbaikan sebelum memublikasikan detail kerentanan.

Kami sangat menghargai kontribusi peneliti keamanan yang melaporkan temuan secara etis.
