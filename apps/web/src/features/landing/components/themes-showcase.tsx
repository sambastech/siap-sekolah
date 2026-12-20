import { ArrowRight, Layers, Palette, Sparkles, Upload } from 'lucide-react';
import { Link } from 'react-router';

import { ThemeMiniPreview } from '@/features/blog/components/theme-mini-preview';
import type { WebsiteLayoutPreset } from '@/features/blog/types';

import { SectionHeading } from './section-heading';

const FEATURED_THEMES: {
  layout: WebsiteLayoutPreset;
  name: string;
  label: string;
  primaryColor: string;
  accentColor: string;
}[] = [
  {
    layout: 'gradient',
    name: 'Kampus Modern',
    label: 'SMA / SMK Unggulan',
    primaryColor: '#172554',
    accentColor: '#eab308',
  },
  {
    layout: 'madrasah',
    name: 'Madrasah & Kemenag',
    label: 'MIN / MTsN / MAN',
    primaryColor: '#064e3b',
    accentColor: '#d97706',
  },
  {
    layout: 'vocational',
    name: 'Vokasi & Industri',
    label: 'SMK / Politeknik',
    primaryColor: '#18181b',
    accentColor: '#f59e0b',
  },
  {
    layout: 'nature',
    name: 'Hijau Asri',
    label: 'Adiwiyata & Sekolah Alam',
    primaryColor: '#065f46',
    accentColor: '#10b981',
  },
];

const HIGHLIGHTS = [
  {
    icon: Palette,
    title: 'Puluhan tema siap pakai',
    text: 'Pilih tema bawaan atau karya komunitas untuk TK, SD, SMP, SMA, SMK, hingga Madrasah.',
  },
  {
    icon: Layers,
    title: 'Bebas ubah tampilan sendiri',
    text: 'Atur warna, tata letak, header, hingga footer yang langsung berlaku di semua halaman website sekolah.',
  },
  {
    icon: Upload,
    title: 'Bagikan karya tema Anda',
    text: 'Unggah tema buatan sekolah Anda ke galeri komunitas agar bisa langsung dipasang sekolah lain dalam 1 klik.',
  },
];

export function ThemesShowcase() {
  return (
    <section
      id="tema"
      className="scroll-mt-16 border-t border-slate-200/70 bg-white py-12 sm:scroll-mt-20 sm:py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading
          eyebrow="Website Sekolah & Komunitas"
          title="Puluhan tema gratis, bebas atur & berbagi"
          text="Setiap sekolah langsung mendapatkan website resmi yang tampilannya bisa diganti kapan saja, disesuaikan sendiri, atau dibagikan ke komunitas."
        />

        <div className="mt-8 grid gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_THEMES.map((item) => (
            <Link
              key={item.layout}
              to="/tema"
              className="group overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-[#1e3a8a]/30"
            >
              <ThemeMiniPreview
                layout={item.layout}
                primaryColor={item.primaryColor}
                accentColor={item.accentColor}
                className="h-32"
              />
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-[#1e3a8a]">
                    {item.name}
                  </span>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1e3a8a]"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{item.label}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map((h) => (
            <div
              key={h.title}
              className="flex items-start gap-3.5 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-200/60"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#172554]/8 text-[#172554]">
                <h.icon className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{h.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{h.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/tema"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#172554] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1e3a8a]"
          >
            <Sparkles className="size-4 text-[#fbbf24]" aria-hidden="true" />
            Jelajahi Galeri Tema
          </Link>
          <Link
            to="/panduan/tema-komunitas"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Buat &amp; Bagikan Tema Sendiri
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
