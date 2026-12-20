import { Palette } from 'lucide-react';

import type { DocArticle } from './guide-types';

const HTML_TEMPLATE_EXAMPLE = `<section id="beranda" class="hero">
  <div class="wadah">
    <span class="label">{{website.tagline}}</span>
    <h1>{{heroTitle}}</h1>
    <p>{{website.heroSubtitle}}</p>
    <div class="aksi">
      {{#ppdbOpen}}<a href="{{ppdbUrl}}" class="btn-utama">Daftar Sekarang</a>{{/ppdbOpen}}
      <a href="{{blogUrl}}" class="btn-garis">Berita {{terms.unit}}</a>
    </div>
  </div>
</section>

<section id="program" class="wadah seksi">
  <h2>{{terms.program}}</h2>
  <div class="grid">
    {{#majors}}
    <article class="kartu">
      <strong>{{code}}</strong>
      <h3>{{name}}</h3>
      <p>{{summary}}</p>
    </article>
    {{/majors}}
  </div>
</section>

<section id="berita" class="wadah seksi">
  <h2>Berita Terbaru</h2>
  <div class="grid">
    {{#latestPosts}}
    <article class="kartu">
      <small>{{publishedDate}} · {{categoryName}}</small>
      <h3><a href="{{url}}">{{title}}</a></h3>
      <p>{{excerpt}}</p>
    </article>
    {{/latestPosts}}
  </div>
</section>`;

const CSS_TEMPLATE_EXAMPLE = `.wadah { max-width: 1120px; margin: 0 auto; padding: 0 1rem; }
.seksi { padding: 3.5rem 1rem; }
.hero { background: {{school.primaryColor}}; color: #fff; padding: 5rem 0; }
.label { color: {{school.accentColor}}; font-weight: 700; font-size: 0.85rem; }
.aksi { display: flex; gap: 0.75rem; margin-top: 1.5rem; flex-wrap: wrap; }
.btn-utama { background: {{school.accentColor}}; color: #0f172a; padding: 0.75rem 1.25rem; border-radius: 8px; font-weight: 700; text-decoration: none; }
.btn-garis { border: 1px solid rgba(255,255,255,0.4); color: #fff; padding: 0.75rem 1.25rem; border-radius: 8px; text-decoration: none; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; margin-top: 1.25rem; }
.kartu { border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.25rem; background: #fff; }`;

const COMPLETE_JSON_EXAMPLE = `{
  "format": "simschool-theme-v1",
  "name": "Sekolah Modern Biru",
  "description": "Tata letak kustom dengan kartu program dan berita terbaru.",
  "authorName": "Tim IT SMA Contoh",
  "category": "sma-smk",
  "baseLayout": "classic",
  "primaryColor": "#172554",
  "accentColor": "#d97706",
  "customHtml": "<section id=\\"beranda\\" class=\\"hero\\"><h1>{{heroTitle}}</h1><p>{{website.heroSubtitle}}</p>{{#ppdbOpen}}<a href=\\"{{ppdbUrl}}\\" class=\\"btn\\">Daftar SPMB</a>{{/ppdbOpen}}</section><section id=\\"program\\"><h2>{{terms.program}}</h2><div class=\\"grid\\">{{#majors}}<div class=\\"card\\"><h3>{{name}}</h3><p>{{summary}}</p></div>{{/majors}}</div></section>",
  "customCss": ".hero{background:{{school.primaryColor}};color:#fff;padding:4rem 1.5rem}.btn{background:{{school.accentColor}};color:#000;padding:.6rem 1rem;display:inline-block;margin-top:1rem}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem;padding:2rem 1.5rem}.card{border:1px solid #e2e8f0;padding:1rem;border-radius:8px}"
}`;

const DATA_MAPPING_LIST = `1. IDENTITAS & HERO
   {{heroTitle}}                Judul utama beranda sekolah
   {{school.name}}              Nama resmi sekolah
   {{school.logoUrl}}           Alamat logo sekolah
   {{school.primaryColor}}      Warna utama sekolah (#rrggbb)
   {{school.accentColor}}       Warna aksen sekolah (#rrggbb)
   {{website.tagline}}          Slogan singkat sekolah
   {{website.heroSubtitle}}     Kalimat pengantar di bawah judul
   {{website.heroImageUrl}}     Alamat foto gedung / hero

2. ANGKA STATISTIK
   {{stats.activeStudents}}     Jumlah siswa aktif
   {{stats.classrooms}}         Jumlah kelas / rombel
   {{stats.majors}}             Jumlah jurusan / program
   {{stats.publishedPosts}}     Jumlah berita terbit
   {{stats.activeAcademicYear}} Tahun ajaran aktif (contoh: 2026/2027)

3. SAMBUTAN, VISI-MISI & KONTAK
   {{#hasPrincipal}}...{{/hasPrincipal}}
   {{website.principalName}}    Nama kepala sekolah / madrasah
   {{website.principalTitle}}   Jabatan pimpinan
   {{website.principalPhotoUrl}} Foto pimpinan
   {{website.principalMessage}} Isi teks sambutan
   {{#hasVisionMission}}...{{/hasVisionMission}}
   {{website.vision}}           Teks visi sekolah
   {{#missions}} {{index}} {{text}} {{/missions}}
   {{website.address}} | {{website.phone}} | {{website.email}}

4. DAFTAR PROGRAM, KEUNGGULAN, BERITA & PENDAFTARAN
   {{#majors}} {{code}} {{name}} {{summary}} {{imageUrl}} {{/majors}}
   {{#highlights}} {{title}} {{description}} {{/highlights}}
   {{#latestPosts}} {{title}} {{excerpt}} {{coverImageUrl}} {{url}} {{publishedDate}} {{categoryName}} {{/latestPosts}}
   {{#categories}} {{name}} {{slug}} {{url}} {{/categories}}
   {{#ppdbOpen}} <a href="{{ppdbUrl}}">Daftar</a> {{/ppdbOpen}}
   {{terms.unit}} / {{terms.program}}  Istilah otomatis sesuai jenjang`;

export const COMMUNITY_THEMES_ARTICLE: DocArticle = {
  key: 'tema-komunitas',
  group: 'getting-started',
  title: 'Cara Membuat & Membagikan Tema Komunitas',
  summary:
    'Panduan lengkap langkah demi langkah: mulai dari membuat tema (tanpa kode atau dengan HTML & CSS kustom), membentuk berkas .simschool-theme.json, mengunggahnya di /tema, hingga dipasang 1 klik oleh sekolah lain.',
  icon: Palette,
  badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  fullWidthSteps: true,
  openPath: '/tema',
  openLabel: 'Buka Galeri Tema',
  concepts: [
    'Berkas tema komunitas berbentuk 1 file ringan berakhiran .simschool-theme.json (bukan .zip dan tidak menjalankan JavaScript demi keamanan sekolah).',
    'Ada 2 cara membuat tema: (A) Tanpa Menulis Kode — atur tampilan di Website Sekolah → Pengaturan lalu klik Ekspor Tema Ini, atau (B) Tata Letak Bebas — tulis kode HTML & CSS sendiri lalu tempel langsung saat mengunggah di /tema (atau simpan jadi file .simschool-theme.json).',
    'Aturan wajib agar tema rapi di semua sekolah: beri ID #beranda, #sambutan, #visi-misi, #program, dan #berita pada bagian utama supaya menu navigasi bekerja; serta pastikan nyaman dibuka di HP maupun komputer.',
    'Sekolah lain tidak perlu bongkar pasang server untuk memakai tema Anda—cukup buka Website Sekolah → Pengaturan → Tema Komunitas → klik Pasang Tema, dan hasilnya langsung aktif permanen.',
  ],
  steps: [
    {
      title: '1. Cara Paling Mudah (Tanpa Menulis Kode)',
      detail:
        'Jika Anda hanya ingin membagikan kombinasi tata letak dasar dan warna sekolah: buka Website Sekolah → Pengaturan → tab Tema, pilih gaya dan warna yang diinginkan, lalu klik "Ekspor Tema Ini". Browser akan otomatis mengunduh 1 file .simschool-theme.json yang langsung siap diunggah ke /tema.',
    },
    {
      title: '2. Cara Tata Letak Bebas: Siapkan Kode HTML & CSS',
      detail:
        'Jika ingin membuat susunan komponen dan tampilan sendiri yang berbeda dari 10 tema bawaan, salin dan sesuaikan contoh HTML serta CSS berikut. Penanda {{...}} akan otomatis terisi data asli sekolah pemakai.',
      codeLabel: 'Contoh Kode HTML Tata Letak',
      code: HTML_TEMPLATE_EXAMPLE,
    },
    {
      title: '3. Tambahkan Gaya Tampilan (CSS) & Daftar Penanda Data',
      detail:
        'Tulis CSS untuk mengatur warna, jarak, font, dan tampilan responsif. Gaya CSS otomatis berlaku di seluruh halaman website sekolah (Beranda, Berita, Detail Berita, dan SPMB), dan Anda juga bisa menambahkan customHeaderHtml serta customFooterHtml (opsional) di file JSON untuk mengganti header & footer seluruh halaman. Di bawah ini juga tersedia daftar lengkap penanda data sekolah.',
      codeLabel: 'Contoh CSS & Daftar Data Sekolah',
      code: `${CSS_TEMPLATE_EXAMPLE}\n\n/* === DAFTAR PENANDA DATA YANG TERSEDIA === */\n${DATA_MAPPING_LIST}`,
    },
    {
      title: '4. Bentuk File .simschool-theme.json (Opsional jika Pakai File)',
      detail:
        'Jika Anda ingin menyimpan tema sebagai file di komputer untuk dibagikan atau dimuat otomatis, simpan isi berikut menjadi file bernama tema-saya.simschool-theme.json. Anda juga bisa melewati langkah ini dan langsung menempelkan HTML & CSS pada form di /tema.',
      codeLabel: 'Contoh File tema-saya.simschool-theme.json',
      code: COMPLETE_JSON_EXAMPLE,
    },
    {
      title: '5. Unggah di /tema & Dipasang Sekolah Lain dalam 1 Klik',
      detail:
        'Buka halaman /tema → klik "Bagikan Tema". Jika sudah punya file .json, klik "Muat Berkas" di pojok kanan atas agar seluruh kolom terisi otomatis (atau isi manual lalu tempel HTML & CSS di bagian "Opsi Lanjutan"). Unggah hingga 5 gambar pratinjau agar bisa digeser, lalu klik "Terbitkan Tema". Sekolah lain cukup masuk ke Website Sekolah → Pengaturan → klik "Pasang Tema".',
    },
  ],
  faqs: [
    {
      question: 'Apakah tema yang sudah dipasang akan hilang saat aplikasi diperbarui?',
      cause: 'Khawatir pembaruan versi menimpa tema komunitas.',
      solution:
        'Tidak. Semua tema komunitas yang dipasang dari dashboard tersimpan permanen di basis data sekolah, sehingga 100% aman saat aplikasi diperbarui.',
    },
    {
      question: 'Kenapa tidak memakai file .zip atau JavaScript (.js)?',
      cause: 'Ingin tahu alasan tema menggunakan format .json dengan HTML & CSS saja.',
      solution:
        'Demi keamanan seluruh sekolah, file .json dengan HTML & CSS yang disanitasi otomatis mencegah skrip berbahaya (XSS) dan memungkinkan pemasangan instan 1 detik tanpa perlu ekstrak arsip di server.',
    },
    {
      question: 'Bisakah tema dibagikan langsung ke sekolah lain tanpa lewat halaman /tema?',
      cause: 'Ingin mengirim tema secara internal di grup yayasan atau MGMP.',
      solution:
        'Bisa. Kirimkan file .simschool-theme.json lewat WhatsApp/Telegram, lalu sekolah penerima cukup klik "Impor .json" di menu Website Sekolah → Pengaturan.',
    },
  ],
};
