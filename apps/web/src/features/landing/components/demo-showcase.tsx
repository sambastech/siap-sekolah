import { Check, Copy, ExternalLink, Globe, LayoutDashboard, Smartphone } from 'lucide-react';
import { useState } from 'react';

import { MODULES } from '@/config/modules';

import { DEMO_URL } from '../landing-content';
import { SectionHeading } from './section-heading';

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback below
    }
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

interface DemoCard {
  id: string;
  icon: typeof Globe;
  badge: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
  credentials?: { label: string; value: string }[];
}

const DEMO_CARDS: readonly DemoCard[] = [
  {
    id: 'website',
    icon: Globe,
    badge: 'Publik',
    title: 'Website Sekolah Demo',
    description:
      'Lihat tampilan beranda sekolah, profil jurusan, berita, peta lokasi, hingga formulir SPMB online.',
    href: DEMO_URL,
    ctaLabel: 'Buka Website Demo',
  },
  {
    id: 'admin',
    icon: LayoutDashboard,
    badge: `${MODULES.length} Modul`,
    title: 'Dashboard Admin & Staf',
    description:
      'Coba langsung seluruh modul operasional: data siswa, SPP, tabungan, absensi, rapor, CBT, PKL, surat, hingga alumni.',
    href: `${DEMO_URL}/login`,
    ctaLabel: 'Buka Login Admin',
    credentials: [
      { label: 'Email', value: 'admin@sekolahdemo.sch.id' },
      { label: 'Sandi', value: 'Demo12345!' },
    ],
  },
  {
    id: 'portal',
    icon: Smartphone,
    badge: 'Mobile-first',
    title: 'Portal Siswa & Orang Tua',
    description:
      'Masuk sebagai siswa untuk melihat tagihan SPP, kehadiran, tabungan, ujian CBT, e-voting OSIS, dan jurnal harian.',
    href: `${DEMO_URL}/portal/login`,
    ctaLabel: 'Buka Portal Siswa',
    credentials: [
      { label: 'NIS', value: '260001' },
      { label: 'Sandi', value: 'Demo12345!' },
    ],
  },
];

export function DemoShowcase() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, value: string) => {
    void copyText(value).then((ok) => {
      if (!ok) return;
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1600);
    });
  };

  return (
    <section
      id="demo"
      className="scroll-mt-16 border-b border-slate-200/70 bg-white py-12 sm:scroll-mt-20 sm:py-16 md:py-20"
    >
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading
          eyebrow="Demo Langsung"
          title="Coba langsung tanpa daftar"
          text="Jelajahi tampilan website sekolah, dashboard admin lengkap, hingga portal siswa di portal demo SIAP Sekolah."
        />

        <div className="mt-8 grid gap-5 sm:mt-12 md:grid-cols-3 md:gap-6">
          {DEMO_CARDS.map((card) => (
            <div
              key={card.id}
              className="flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 shadow-xs transition-all duration-200 hover:border-[#1e3a8a]/30 hover:bg-white hover:shadow-md sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#172554] text-[#fbbf24]">
                  <card.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[#172554]/8 px-2.5 py-0.5 text-xs font-semibold text-[#1e3a8a]">
                  {card.badge}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-bold text-slate-900">{card.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{card.description}</p>

              {card.credentials && (
                <div className="mt-4 space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs">
                  {card.credentials.map((cred) => {
                    const key = `${card.id}-${cred.label}`;
                    const isCopied = copiedKey === key;
                    return (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <div className="min-w-0 truncate text-slate-700">
                          <span className="text-slate-400">{cred.label}:</span>{' '}
                          <span className="font-semibold text-slate-900">{cred.value}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(key, cred.value)}
                          aria-label={`Salin ${cred.label} ${card.title}`}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-sans font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          {isCopied ? (
                            <>
                              <Check className="size-3 text-emerald-600" aria-hidden="true" />
                              <span className="text-emerald-700">Tersalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="size-3" aria-hidden="true" />
                              <span>Salin</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-auto pt-5">
                <a
                  href={card.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#172554] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1e3a8a]"
                >
                  {card.ctaLabel}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-slate-500 sm:text-sm">
          Tersedia tombol <strong>Isi Otomatis</strong> di halaman login demo · Data dummy di-reset
          otomatis setiap 4 jam.
        </p>
      </div>
    </section>
  );
}
