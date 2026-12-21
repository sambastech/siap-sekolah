import { ArrowRight, Check, ExternalLink, Palette, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { ThemeMiniPreview } from '@/features/blog/components/theme-mini-preview';
import type { WebsiteLayoutPreset } from '@/features/blog/types';

import { PILOT_SCHOOL_URL } from '../landing-content';

interface ThemeShowcaseItem {
  id: WebsiteLayoutPreset;
  name: string;
  jenjang: string;
  summary: string;
  primaryColor: string;
  accentColor: string;
  paletteName: string;
  highlights: readonly string[];
}

const SHOWCASE_ITEMS: readonly ThemeShowcaseItem[] = [
  {
    id: 'bento',
    name: 'Bento Modern Slideshow',
    jenjang: 'SD, SMP & Sekolah Modern',
    summary:
      'Tata letak grid bento asimetris dengan kartu slideshow foto utama, galeri kategori, dan akses cepat portal siswa serta SPMB.',
    primaryColor: '#14377a',
    accentColor: '#f59e0b',
    paletteName: 'Kobalt & Emas',
    highlights: [
      'Kartu slideshow foto interaktif',
      'Galeri Lightbox berkategori',
      'Tombol WhatsApp 1-tap',
    ],
  },
  {
    id: 'nusantara',
    name: 'Nusantara Hangat',
    jenjang: 'SD, SMP & Sekolah Berbudaya',
    summary:
      'Nuansa editorial hangat dengan aksen budaya Nusantara yang ramah orang tua untuk menonjolkan karakter, prestasi, dan kegiatan lapangan.',
    primaryColor: '#7c2d12',
    accentColor: '#d97706',
    paletteName: 'Terakota & Amber',
    highlights: ['Tipografi ramah baca', 'Sorotan program unggulan', 'Peta lokasi & jam layanan'],
  },
  {
    id: 'madrasah',
    name: 'Madrasah & Kemenag',
    jenjang: 'MI, MTs, MA & Pesantren',
    summary:
      'Dirancang khusus untuk madrasah dan lembaga pendidikan Islam dengan identitas zamrud emas, program tahfidz, dan info PPDB Kemenag.',
    primaryColor: '#064e3b',
    accentColor: '#d97706',
    paletteName: 'Zamrud & Emas',
    highlights: [
      'Identitas resmi madrasah',
      'Daftar ekstrakurikuler & keagamaan',
      'Pengumuman berita cepat',
    ],
  },
  {
    id: 'vocational',
    name: 'Vokasi & Industri',
    jenjang: 'SMK & Pendidikan Vokasi',
    summary:
      'Tampilan tegas berorientasi kompetensi keahlian, daftar jurusan, jejaring mitra DUDI, dan profil lulusan siap kerja.',
    primaryColor: '#18181b',
    accentColor: '#ea580c',
    paletteName: 'Grafit & Oranye Vokasi',
    highlights: [
      'Katalog konsentrasi keahlian',
      'Jejaring PKL & mitra DUDI',
      'Galeri bengkel & praktik',
    ],
  },
  {
    id: 'nature',
    name: 'Hijau Asri',
    jenjang: 'Sekolah Adiwiyata & Alam',
    summary:
      'Komposisi bersih bernuansa alam untuk sekolah berwawasan lingkungan, dokumentasi kebun belajar, dan proyek siswa luar ruang.',
    primaryColor: '#14532d',
    accentColor: '#10b981',
    paletteName: 'Hutan & Daun Segar',
    highlights: [
      'Slideshow dokumentasi kegiatan',
      'Ruang publikasi karya siswa',
      'Responsif di semua ponsel',
    ],
  },
  {
    id: 'playful',
    name: 'Ceria Ramah Orang Tua',
    jenjang: 'PAUD, TK & SD Awal',
    summary:
      'Sudut lembut dan kontras ramah mata yang memudahkan orang tua membaca kalender kegiatan, galeri kelas, dan alur pendaftaran.',
    primaryColor: '#0369a1',
    accentColor: '#f59e0b',
    paletteName: 'Biru Langit & Kuning Cerah',
    highlights: [
      'Navigasi ringkas di ponsel',
      'Galeri foto ramah keluarga',
      'Informasi kontak langsung',
    ],
  },
];

export function AntiMonotonThemesSection() {
  const [activeId, setActiveId] = useState<WebsiteLayoutPreset>(SHOWCASE_ITEMS[0].id);
  const current = SHOWCASE_ITEMS.find((item) => item.id === activeId) ?? SHOWCASE_ITEMS[0];

  return (
    <section
      id="tema"
      className="scroll-mt-20 border-t border-slate-200 bg-[#f8fafc] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Setiap Sekolah Punya Identitas Sendiri, Tidak Pernah Monoton
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Pilih dari 12 tema bawaan, 8 palet warna 1-klik, dan 4 pasangan tipografi. Sekolah baru
            otomatis mendapatkan kombinasi tema unik sesuai jenjang sejak hari pertama aktif.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pratinjau variasi tema sekolah"
          className="mt-8 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]"
        >
          {SHOWCASE_ITEMS.map((item) => {
            const selected = item.id === current.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(item.id)}
                className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-4 text-sm font-medium whitespace-nowrap transition-colors ${
                  selected
                    ? 'border-[#14377a] bg-[#14377a] text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-[#14377a]/40 hover:text-slate-900'
                }`}
              >
                <span
                  className="size-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                  style={{ backgroundColor: selected ? '#ffffff' : item.primaryColor }}
                  aria-hidden="true"
                />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:grid-cols-12 lg:items-center lg:p-8">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-xs">
              <ThemeMiniPreview
                layout={current.id}
                primaryColor={current.primaryColor}
                accentColor={current.accentColor}
                className="h-56 sm:h-64"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                <Palette
                  className="size-3.5 text-[#14377a]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Palet: {current.paletteName}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="size-4 rounded-md border border-black/10"
                  style={{ backgroundColor: current.primaryColor }}
                  aria-hidden="true"
                />
                <span
                  className="size-4 rounded-md border border-black/10"
                  style={{ backgroundColor: current.accentColor }}
                  aria-hidden="true"
                />
                <span className="font-mono text-[11px] text-slate-500">
                  384 kombinasi siap pakai
                </span>
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between lg:col-span-6 lg:pl-4">
            <div>
              <p className="text-sm font-semibold text-[#14377a]">{current.jenjang}</p>
              <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                {current.name}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {current.summary}
              </p>

              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                {current.highlights.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-[#14377a]"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
              <Link
                to="/tema"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#14377a] px-5 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-all hover:bg-[#1d4ed8] active:translate-y-px"
              >
                <Sparkles className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Lihat 12 Tema</span>
                <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <a
                href={PILOT_SCHOOL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold whitespace-nowrap text-slate-900 transition-all hover:border-[#14377a] hover:text-[#14377a] active:translate-y-px"
              >
                <span>Contoh Live SD Pusaka Nusantara</span>
                <ExternalLink className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
