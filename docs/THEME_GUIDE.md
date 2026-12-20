# Panduan Kontribusi Tema Website Sekolah SIMSchool

Dokumen ini menjelaskan cara membuat, menguji, dan membagikan tema website sekolah untuk **SIMSchool**—baik menggunakan **Template HTML & CSS Kustom** (bisa dipasang 1-klik tanpa rebuild) maupun **Komponen React (`.tsx`) penuh**.

---

## 1. Dua Jalur Kontribusi Tema

### Jalur A — Template HTML & CSS Kustom (Instan, Tanpa Rebuild)
Cocok untuk desainer web atau operator sekolah yang ingin mengatur tata letak dan komponen sendiri agar langsung bisa dipasang 1-klik oleh sekolah lain lewat `/tema` dan `/blog/settings`:

1. Buat struktur **HTML + CSS** menggunakan placeholder data sekolah (`{{...}}`, `{{#section}}...{{/section}}`, `{{^section}}...{{/section}}`).
2. Unggah langsung melalui tombol **Bagikan Tema** di `/tema` (buka bagian *"Punya tata letak kustom (HTML & CSS) sendiri?"*) atau simpan di berkas `.simschool-theme.json`.
   - **`customCss`** otomatis diterapkan ke **seluruh halaman website sekolah** (`/`, `/blog`, `/blog/:postSlug`, dan `/ppdb`) melalui pembungkus `.simschool-custom-site` (`.simschool-site-header`, `.simschool-site-main`, `.simschool-site-footer`).
   - Tersedia juga bidang opsional **`customHeaderHtml`** (maks. `15.000` karakter) dan **`customFooterHtml`** (maks. `15.000` karakter) bila Anda ingin mengganti header dan footer di seluruh halaman website sekolah.
3. **Keamanan & Isolasi**:
   - Seluruh tag `<script>`, `<iframe>`, `<form>`, `<style>`, atribut `on*`, dan tautan `javascript:` otomatis disanitasi oleh browser sebelum dirender.
   - CSS otomatis di-scope ke `.simschool-custom-site` sehingga tidak merusak dashboard admin maupun halaman lainnya.
   - Batas ukuran: HTML maksimal `40.000` karakter, CSS maksimal `20.000` karakter, dan maksimal `5` gambar pratinjau.

### Jalur B — Komponen React (`.tsx`) Penuh (Developer Open Source)
Cocok untuk developer yang ingin kekuatan penuh React 19, Tailwind CSS, dan Lucide Icons:

- **Untuk penggunaan lokal di VPS sendiri (aman saat `git pull`)**:
  Simpan berkas tema Anda di `apps/web/src/features/blog/home-layouts/community/nama-tema.tsx` (folder ini otomatis diabaikan oleh `.gitignore` dan otomatis dimuat oleh `HOME_LAYOUTS` via `import.meta.glob`).
  ```tsx
  import type { HomeLayoutProps } from '../utils';

  export const themeMeta = {
    id: 'community-pesantren',
    name: 'Pesantren Modern',
    description: 'Tema khusus pondok pesantren dan sekolah berasrama.',
    author: 'Nama Anda',
  };

  export default function PesantrenLayout({ data, heroTitle, terms }: HomeLayoutProps) {
    return (
      <main>
        <section id="beranda">
          <h1>{heroTitle}</h1>
        </section>
      </main>
    );
  }
  ```
- **Untuk masuk sebagai tema bawaan resmi via Pull Request**:
  1. Buat komponen di `apps/web/src/features/blog/home-layouts/<nama>.tsx`.
  2. Daftarkan di `apps/web/src/features/blog/home-layouts/index.ts`, `apps/web/src/features/blog/types.ts`, `apps/web/src/features/blog/website-layout-presets.ts`, dan `apps/api/src/modules/blog/website/website-config.ts`.
  3. Tambahkan entri showcase di `apps/web/src/features/blog/community-themes.api.ts` (`BUILTIN_THEME_SHOWCASE`).

---

## 2. Aturan Wajib Tema

1. **Anchor Navigasi Wajib**:
   Header & footer sekolah menautkan ke ID berikut—gunakan `scroll-mt-24` agar tidak tertutup sticky header:
   - `#beranda` (seksi hero paling atas)
   - `#sambutan` (sambutan kepala sekolah / madrasah)
   - `#visi-misi` (visi dan misi)
   - `#program` (jurusan / program unggulan)
   - `#berita` (daftar berita & pengumuman)
2. **Responsif & Tanpa Overflow**:
   Wajib rapi dari layar HP (`360px`) hingga desktop (`1280px+`) tanpa scroll horizontal.
3. **Aksesibilitas & SEO**:
   - Gunakan tepat satu `<h1>` di hero (`heroTitle`).
   - Setiap gambar informatif wajib memiliki atribut `alt` (atau `alt=""` untuk dekorasi).
   - Jaga kontras teks minimal `4.5:1` (beri *scrim/gradient overlay* gelap jika menaruh teks putih di atas foto hero).
4. **Penanganan Data Kosong (*Graceful Fallback*)**:
   Sekolah baru mungkin belum mengisi foto hero, foto kepala sekolah, jurusan, atau berita. Pastikan seksi terkait tetap rapi atau disembunyikan jika datanya kosong.
5. **Istilah Jenjang Dinamis**:
   Gunakan variabel `terms` (`terms.unit`, `terms.program`, `terms.student`, `terms.classGroup`) alih-alih menulis kata "SMK" atau "Jurusan" secara kaku.
6. **Standar Kode PR (Jalur React)**:
   - Maksimal **500 baris** per berkas (`eslint max-lines`).
   - Wajib lulus `pnpm --filter web lint`, `pnpm --filter web typecheck`, dan `pnpm --filter web build`.

---

## 3. Data Mapping Website Sekolah (`PublicWebsiteHome`)

Seluruh data berikut otomatis tersedia baik sebagai **placeholder template HTML (`{{...}}`)** maupun sebagai **`props.data` & `props.terms`** di komponen React:

### A. Identitas Sekolah, Hero & Statistik
| Variabel HTML (`{{...}}`) | Prop React (`HomeLayoutProps`) | Keterangan |
|---|---|---|
| `{{heroTitle}}` | `heroTitle` | Judul utama beranda (fallback otomatis ke `school.name`) |
| `{{school.name}}` | `data.school.name` | Nama resmi sekolah / madrasah |
| `{{school.slug}}` | `data.school.slug` | Slug unik sekolah |
| `{{school.logoUrl}}` | `data.school.logoUrl` | URL logo sekolah (bisa kosong) |
| `{{school.primaryColor}}` | `data.school.primaryColor` | Warna utama sekolah (`#rrggbb`) |
| `{{school.accentColor}}` | `data.school.accentColor` | Warna aksen sekolah (`#rrggbb`) |
| `{{website.tagline}}` | `data.website.tagline` | Slogan singkat sekolah |
| `{{website.heroSubtitle}}` | `data.website.heroSubtitle` | Deskripsi pengantar di hero |
| `{{website.heroImageUrl}}` | `data.website.heroImageUrl` | URL foto gedung / hero (bisa kosong) |
| `{{stats.activeStudents}}` | `data.stats.activeStudents` | Jumlah siswa aktif (terformat di HTML) |
| `{{stats.classrooms}}` | `data.stats.classrooms` | Jumlah kelas / rombel |
| `{{stats.majors}}` | `data.stats.majors` | Jumlah jurusan / program |
| `{{stats.publishedPosts}}` | `data.stats.publishedPosts` | Jumlah berita terbit |
| `{{stats.activeAcademicYear}}` | `data.stats.activeAcademicYear` | Tahun ajaran aktif (mis. `2026/2027`) |

### B. Profil, Sambutan, Visi-Misi & Kontak
| Variabel HTML (`{{...}}`) | Prop React | Keterangan |
|---|---|---|
| `{{#hasPrincipal}}...{{/hasPrincipal}}` | `hasPrincipal(data)` | Blok kondisional jika nama/pesan pimpinan ada |
| `{{website.principalName}}` | `data.website.principalName` | Nama kepala sekolah / madrasah |
| `{{website.principalTitle}}` | `data.website.principalTitle` | Jabatan pimpinan |
| `{{website.principalPhotoUrl}}` | `data.website.principalPhotoUrl` | URL foto pimpinan (bisa kosong) |
| `{{website.principalMessage}}` | `data.website.principalMessage` | Teks sambutan pimpinan |
| `{{#hasVisionMission}}...{{/hasVisionMission}}` | `hasVisionMission(data)` | Blok kondisional visi & misi |
| `{{website.vision}}` | `data.website.vision` | Teks visi sekolah |
| `{{#missions}}{{index}}. {{text}}{{/missions}}` | `data.website.missions` (`string[]`) | Daftar poin misi sekolah |
| `{{website.address}}` | `data.website.address` | Alamat lengkap sekolah |
| `{{website.phone}}` | `data.website.phone` | Nomor telepon sekolah |
| `{{website.email}}` | `data.website.email` | Email resmi sekolah |

### C. Program, Keunggulan, Berita & SPMB
| Variabel HTML (`{{...}}`) | Prop React | Keterangan |
|---|---|---|
| `{{#majors}}...{{/majors}}` | `data.majors` | Daftar jurusan/program (`code`, `name`, `summary`, `imageUrl`) |
| `{{#highlights}}...{{/highlights}}` | `data.website.highlights` | Daftar keunggulan (`title`, `description`) |
| `{{#pinnedPosts}}...{{/pinnedPosts}}` | `data.pinnedPosts` | Pengumuman/berita disematkan |
| `{{#latestPosts}}...{{/latestPosts}}` | `data.latestPosts` | Berita terbaru (`title`, `excerpt`, `coverImageUrl`, `url`, `publishedDate`, `categoryName`, `authorName`) |
| `{{#categories}}...{{/categories}}` | `data.categories` | Kategori berita (`name`, `slug`, `url`) |
| `{{#ppdbOpen}}...{{/ppdbOpen}}` | `data.ppdbOpen` | Status apakah SPMB/PPDB sedang dibuka |
| `{{ppdbUrl}}` / `{{blogUrl}}` | `ppdbHref(...)` / `blogHref(...)` | Tautan ke halaman SPMB & arsip berita |
| `{{terms.unit}}` / `{{terms.program}}` | `terms` (`InstitutionTerms`) | Istilah otomatis sesuai jenjang (TK/SD/SMP/SMA/SMK/Madrasah) |

---

## 4. Contoh Template HTML + CSS & File JSON Siap Pakai

Anda bisa langsung mengunduh dan menguji contoh file tema lengkap yang sudah jadi di [docs/examples/nusantara-biru-emas.simschool-theme.json](examples/nusantara-biru-emas.simschool-theme.json), atau menyalin struktur minimal berikut:

```html
<section id="beranda" class="hero">
  <div class="container">
    <span class="badge">{{website.tagline}}</span>
    <h1>{{heroTitle}}</h1>
    <p>{{website.heroSubtitle}}</p>
    <div class="actions">
      {{#ppdbOpen}}<a href="{{ppdbUrl}}" class="btn-primary">Daftar SPMB</a>{{/ppdbOpen}}
      <a href="{{blogUrl}}" class="btn-outline">Kabar {{terms.unit}}</a>
    </div>
  </div>
</section>

<section id="program" class="container section">
  <h2>{{terms.program}}</h2>
  <div class="grid">
    {{#majors}}
    <article class="card">
      <strong>{{code}}</strong>
      <h3>{{name}}</h3>
      <p>{{summary}}</p>
    </article>
    {{/majors}}
  </div>
</section>
```

---

## 5. Endpoint Public API (Untuk Website Terpisah / Headless)

Jika ingin membangun website sekolah terpisah (menggunakan Astro, Next.js, Nuxt, atau HTML/JS statis), gunakan endpoint publik berikut tanpa perlu login:

- `GET /api/public/blog/home` — Data beranda default (otomatis mendeteksi domain / `SELF_HOSTED`)
- `GET /api/public/blog/:schoolSlug/home` — Seluruh data `PublicWebsiteHome` untuk sekolah tertentu
- `GET /api/public/blog/:schoolSlug/posts` — Arsip berita (`page`, `pageSize`, `category`, `search`)
- `GET /api/public/blog/:schoolSlug/posts/:postSlug` — Detail artikel berita
- `GET /api/public/ppdb/:schoolSlug` — Info periode, jalur, dan jurusan SPMB aktif
- `GET /api/public/guestbook/:schoolSlug` — Info form & daftar tujuan buku tamu

