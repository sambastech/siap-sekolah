# Rencana Pengembangan SIMSchool

Daftar ini menunjukkan arah pengembangan, bukan janji tanggal. Usulan dan diskusi dipersilakan lewat Issue.

## Rilis & distribusi

- [ ] Versi rilis bernomor (SemVer), `CHANGELOG.md`, dan tag rilis; versi tampil di aplikasi.
- [x] Image Docker siap pakai di GitHub Container Registry, sehingga instalasi tidak perlu build di server.
- [x] Installer VPS satu baris dengan HTTPS otomatis, backup harian, dan perintah `simschool`.
- [ ] Opsi installer untuk VPS yang sudah memakai web server lain (nginx, Apache, Caddy) dan panduan Dokploy/Coolify.
- [ ] Admin sekolah dapat mengaktifkan atau mematikan modul sendiri pada instalasi mandiri.
- [ ] Tombol "Perbarui" di panel admin instalasi mandiri.
- [ ] Cek pembaruan dan pendaftaran sekolah pengguna yang bersifat sukarela (opt-in).

## Kesesuaian regulasi

- [ ] Mode rapor Kurikulum Merdeka (nilai akhir + deskripsi capaian kompetensi), K13 tetap tersedia sebagai pilihan per sekolah.
- [ ] Kepatuhan UU Pelindungan Data Pribadi: kebijakan privasi, persetujuan orang tua, masa simpan data, permintaan akses/hapus data.
- [ ] Cetak buku induk siswa.

## Komunitas

- [x] `CONTRIBUTING.md`, `SECURITY.md`, dan kode etik.
- [x] Template issue dan pull request.
