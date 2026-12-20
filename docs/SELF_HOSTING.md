# Memasang SIMSchool di VPS sendiri

Panduan ini untuk sekolah atau yayasan yang ingin menjalankan SIMSchool di server (VPS) milik sendiri. Satu instalasi = satu sekolah. Saat awal terpasang, modul inti (`Data Sekolah`, `Website Sekolah`, `SPMB`) langsung aktif, dan modul lainnya dapat Anda aktifkan kapan saja melalui **Pengaturan → Modul**.

## 1. Yang perlu disiapkan

| Kebutuhan | Minimal |
|---|---|
| VPS | Ubuntu 22.04 / 24.04 atau Debian 12, 2 vCPU, RAM 2 GB (disarankan 4 GB), disk 20 GB |
| Domain | Opsional. Domain atau subdomain sendiri, mis. `sim.smkn1contoh.sch.id`, dengan record **A** mengarah ke IP VPS. Belum punya? Tekan Enter saat ditanya, installer memakai alamat gratis `<IP-VPS>.sslip.io` |
| Akses | Login SSH sebagai root atau pengguna dengan `sudo` |

Installer mengenali kondisi server secara otomatis:

| Kondisi server | Yang dilakukan installer |
|---|---|
| VPS baru (port 80/443 kosong) | Memasang semuanya termasuk HTTPS |
| Sudah ada **Dokploy** | Memakai Traefik milik Dokploy secara otomatis, tanpa membuka port baru dan tanpa mengubah aplikasi lain. Bila ada yang gagal, semua perubahan dibatalkan otomatis |
| Sudah ada program lain di port 80/443 | Berhenti tanpa mengubah apa pun agar layanan lain tidak terganggu. Gunakan VPS baru atau jalankan [mode reverse proxy](#8-server-yang-sudah-memakai-reverse-proxy) |

Perintahnya sama untuk semua kondisi. Pada server Dokploy, pakai subdomain yang belum dipakai aplikasi lain.

## 2. Instalasi

Login ke VPS, lalu jalankan:

```bash
curl -fsSL https://get.simschool.web.id | sudo bash
```

Perintah di atas otomatis memasang versi rilis stabil sesuai `INSTALLER_VERSION`. Jika ingin memasang versi atau branch tertentu:

```bash
curl -fsSL https://get.simschool.web.id | sudo bash -s 0.1.0-beta.1
# atau jika dijalankan langsung dari file:
sudo bash install.sh --version 0.1.0-beta.1
```

Installer akan menanyakan domain, nama sekolah, NPSN, jenjang, zona waktu, nama dan email admin, lalu otomatis:

1. memeriksa server (OS, RAM, ruang disk, port);
2. memasang Docker;
3. mengambil aplikasi ke `/opt/simschool`;
4. membuat konfigurasi `.env` dengan kata sandi database acak;
5. mengunduh image Docker siap pakai dari GitHub Container Registry dan menjalankan aplikasi (±1–2 menit; otomatis fallback build lokal bila image belum tersedia);
6. memasang sertifikat HTTPS Let's Encrypt (diperpanjang otomatis);
7. membuat sekolah dan akun admin dengan modul inti (`core`, `blog`, `ppdb`), dan menghubungkan domain ke website sekolah (modul lain dapat diaktifkan kapan saja di **Pengaturan → Modul**);
8. memasang perintah `simschool` (dan backup database harian otomatis bila diaktifkan).

Hasilnya, dalam satu domain:

| Alamat | Isi |
|---|---|
| `https://<domain>/` | Website sekolah (beranda, berita, SPMB, buku tamu) |
| `https://<domain>/login` | Login staf (admin, guru, TU, bendahara) |
| `https://<domain>/portal/login` | Portal siswa dan orang tua |

Di akhir, installer menampilkan alamat login dan **kata sandi sementara** admin. Catat, karena hanya ditampilkan sekali; sandi wajib diganti saat login pertama.

### Instalasi tanpa pertanyaan

Semua jawaban bisa diberikan lewat variabel lingkungan:

```bash
curl -fsSL https://get.simschool.web.id | sudo \
  APP_DOMAIN=sim.smkn1contoh.sch.id SCHOOL_NAME="SMK Negeri 1 Contoh" SCHOOL_NPSN=12345678 \
  SCHOOL_LEVEL=smk SCHOOL_TZ=Asia/Jakarta ADMIN_NAME="Operator" ADMIN_EMAIL=operator@contoh.sch.id \
  bash
```

Variabel lain: `SIMSCHOOL_REF` (opsional, versi/branch; bawaan mengikuti versi rilis installer), `SIMSCHOOL_MODULES` (modul awal; bawaan `core,blog,ppdb`, atau isi `all` untuk semua modul), `SIMSCHOOL_DIR` (bawaan `/opt/simschool`), `SIMSCHOOL_IGNORE_DNS=y` (lanjut walau DNS belum benar).

## 3. Perintah sehari-hari

| Perintah | Fungsi |
|---|---|
| `simschool status` | Status layanan, kesehatan aplikasi, versi terpasang |
| `simschool logs api` | Log aplikasi (juga `web`, `db`, `caddy`) |
| `simschool backup` | Backup database sekarang |
| `simschool restore <file>` | Pulihkan database dari backup (meminta konfirmasi) |
| `simschool update` | Backup → ambil versi terbaru → bangun ulang → cek kesehatan; bila gagal, kembali ke versi sebelumnya dan memulihkan data |
| `simschool domain <domain>` | Ganti alamat aplikasi (mis. dari alamat sslip.io ke domain sekolah). Data tetap, sertifikat HTTPS dibuat ulang otomatis |
| `simschool restart` | Jalankan ulang semua layanan |
| `simschool uninstall` | Hapus SIMSchool dari server beserta datanya; cadangan data terakhir disimpan di `/root` |

## 4. Belum punya domain

Saat ditanya domain, cukup tekan Enter. Installer memakai alamat gratis `<IP-VPS>.sslip.io` (contoh: `203-0-113-10.sslip.io`) yang otomatis mengarah ke IP VPS sekolah sendiri, lengkap dengan HTTPS.

Setelah sekolah punya domain (mis. `.sch.id` atau `.my.id`):

1. Di pengelola domain, buat record **A** → IP VPS (bila memakai Cloudflare, pilih *DNS only*).
2. Tunggu beberapa menit, lalu jalankan `simschool domain sim.namasekolah.sch.id`.

Data tidak berubah; pengguna cukup login ulang di alamat baru.

## 5. Backup

- Opsional saat instalasi (`ENABLE_AUTO_BACKUP=y`): otomatis tiap hari pukul 01.30 ke `/opt/simschool/backups`, disimpan 7 hari (ubah dengan `SIMSCHOOL_BACKUP_DAYS`), dan otomatis dilewati bila sisa disk `< 500 MB`.
- Backup manual kapan saja lewat `simschool backup` (dan otomatis 1× sebelum `simschool update`).
- **Salin backup ke luar VPS secara berkala** (komputer sekolah, Google Drive, dsb.). Backup yang hanya ada di VPS ikut hilang bila VPS rusak.

## 6. Masalah umum

| Gejala | Penyebab & solusi |
|---|---|
| Situs tidak bisa dibuka / sertifikat gagal | DNS belum mengarah ke IP VPS. Periksa dengan `dig +short <domain>`, tunggu propagasi, lalu `simschool restart` |
| Build berhenti / kehabisan memori | RAM terlalu kecil. Gunakan VPS 4 GB atau pastikan swap aktif (`swapon --show`) |
| Lupa sandi admin | Admin lain dapat mengatur ulang dari menu **Pengaturan → Pengguna**. Disarankan memiliki minimal dua akun admin atau menyimpan cadangan kredensial secara aman |

## 7. Data pribadi

Pada instalasi mandiri, sekolah adalah pengendali data pribadi siswa, orang tua, dan pegawai (UU 27/2022 tentang Pelindungan Data Pribadi). Sekolah bertanggung jawab atas keamanan VPS, pembaruan sistem operasi, pembatasan akses, dan backup.

## 8. Server yang sudah memakai reverse proxy

Bagian ini untuk pengguna yang sudah mengelola server sendiri. Server dengan Dokploy sudah ditangani otomatis. Bila port 80/443 dipegang reverse proxy lain (nginx, Apache, Caddy, Traefik, Coolify, Nginx Proxy Manager, dan lainnya), jalankan installer dalam **mode reverse proxy**:

```bash
curl -fsSL https://get.simschool.web.id | sudo SIMSCHOOL_PROXY_PORT=8080 bash
```

Dalam mode ini installer tidak memasang Caddy dan tidak menyentuh port 80/443. Aplikasi hanya dibuka di `127.0.0.1:8080`. Database, akun admin, backup harian, dan perintah `simschool` tetap dipasang seperti biasa.

Setelah itu, tambahkan satu aturan di reverse proxy Anda, apa pun jenisnya:

| Syarat | Keterangan |
|---|---|
| Domain → `http://127.0.0.1:8080` | Domain yang diisi saat instalasi |
| **HTTPS aktif** | Wajib. Tanpa HTTPS, browser tidak menyimpan cookie login sehingga login gagal |
| Header `Host` dan `X-Forwarded-Proto` diteruskan | Kebanyakan proxy melakukannya secara bawaan |
| Batas unggahan minimal 10 MB | Untuk lampiran surat, foto, dan impor Excel |

Contoh nginx (sertifikat dengan `certbot --nginx -d sim.sekolah.sch.id`):

```nginx
server {
  server_name sim.sekolah.sch.id;
  client_max_body_size 10m;
  location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Contoh Caddy:

```caddy
sim.sekolah.sch.id {
  reverse_proxy 127.0.0.1:8080
}
```

**Proxy yang berjalan di dalam Docker** (Dokploy, Coolify, Nginx Proxy Manager, Traefik) tidak bisa menjangkau `127.0.0.1` milik server. Pasang dengan `SIMSCHOOL_PROXY_BIND=172.17.0.1` (alamat jaringan Docker di server, tidak terbuka ke internet), lalu arahkan proxy ke `http://172.17.0.1:8080`.

Variabel mode ini: `SIMSCHOOL_PROXY_PORT` (port aplikasi, mis. `8080`) dan `SIMSCHOOL_PROXY_BIND` (bawaan `127.0.0.1`). Saat ganti domain dengan `simschool domain`, ubah juga aturan di reverse proxy ke domain baru.
