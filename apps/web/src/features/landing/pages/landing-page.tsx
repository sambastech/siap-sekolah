import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ExternalLink, Layers, Lock, Wallet } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router';

import { api } from '@/lib/api';
import { applySchoolFavicon, usePageSeo } from '@/lib/seo';
import { BRAND, PRIMARY_ORIGIN } from '@/lib/site-host';

import { AntiMonotonThemesSection } from '../components/anti-monoton-themes-section';
import { FaqSection } from '../components/faq-section';
import { LandingFooter } from '../components/landing-footer';
import { LandingHeader } from '../components/landing-header';
import { ModulesBentoSection } from '../components/modules-bento-section';
import { PricingSection } from '../components/pricing-section';
import { SignupFormSection } from '../components/signup-form-section';
import {
  FALLBACK_SAAS_PLANS,
  PILOT_SCHOOL_URL,
  SEO_DESCRIPTION,
  SEO_TITLE,
  type BillingCycle,
  type PublicSaasPlan,
} from '../landing-content';

const ONBOARDING_STEPS = [
  {
    step: '01',
    title: 'Daftar Profil Sekolah',
    body: 'Pilih jenjang pendidikan, paket layanan, dan alamat subdomain atau domain resmi .sch.id dalam waktu dua menit.',
  },
  {
    step: '02',
    title: 'Portal & Tema Unik Aktif',
    body: 'Tim Sambastech mengaktifkan ruang database terisolasi lengkap dengan tema website berbeda dari sekolah lain.',
  },
  {
    step: '03',
    title: 'Impor Dapodik & Siap Jalan',
    body: 'Unggah data siswa Excel, pasang foto galeri sekolah, dan kelola tagihan langganan otomatis melalui Zeny.',
  },
] as const;

function scrollToSection(id: string, behavior: ScrollBehavior = 'smooth') {
  const el = document.getElementById(id);
  if (!el) return;
  const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 68;
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerHeight);
  window.scrollTo({ top, behavior });
}

export function Component() {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('MONTHLY');
  const [selectedPlanCode, setSelectedPlanCode] = useState<string>('pro');
  const [needDomainAssistance, setNeedDomainAssistance] = useState<boolean>(false);

  const plansQuery = useQuery({
    queryKey: ['public-saas-plans'],
    queryFn: ({ signal }) => api.get<PublicSaasPlan[]>('/public/saas/plans', signal),
    retry: 1,
    staleTime: 5 * 60 * 1000,
  });

  const livePlans = plansQuery.data && plansQuery.data.length > 0 ? plansQuery.data : null;
  const plans = livePlans ?? FALLBACK_SAAS_PLANS;
  const isFallback = !plansQuery.isLoading && livePlans === null;

  const activePlanCode = plans.some((p) => p.code === selectedPlanCode)
    ? selectedPlanCode
    : (plans[0]?.code ?? 'starter');

  useEffect(() => {
    applySchoolFavicon(null);
    const hash = window.location.hash.replace(/^#/, '');
    if (hash) {
      window.requestAnimationFrame(() => scrollToSection(hash, 'smooth'));
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  usePageSeo({
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    canonicalPath: '/',
    siteName: BRAND.name,
    themeColor: '#14377a',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: BRAND.fullName,
      description: SEO_DESCRIPTION,
      url: PRIMARY_ORIGIN,
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      inLanguage: 'id-ID',
      license: BRAND.licenseUrl,
      codeRepository: BRAND.sourceRepoUrl,
      publisher: {
        '@type': 'Organization',
        name: BRAND.company,
      },
    },
  });

  const handleAnchorClick = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    scrollToSection(id, 'smooth');
    window.history.replaceState(null, '', `#${id}`);
  };

  const handleBrandClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectPlan = (plan: PublicSaasPlan) => {
    setSelectedPlanCode(plan.code);
    scrollToSection('daftar', 'smooth');
    window.history.replaceState(null, '', '#daftar');
  };

  const handleRequestDomainHelp = () => {
    setNeedDomainAssistance(true);
    scrollToSection('daftar', 'smooth');
    window.history.replaceState(null, '', '#daftar');
  };

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[#f8fafc] text-[#0f172a] antialiased">
      <LandingHeader
        active="home"
        onAnchorClick={handleAnchorClick}
        onBrandClick={handleBrandClick}
      />

      <main>
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#14377a]">
                SIAP SEKOLAH OLEH SAMBASTECH
              </p>
              <h1 className="mt-4 text-4xl leading-[1.08] font-bold tracking-tight text-slate-900 lg:text-5xl">
                Satu Portal Akademik dan Website Resmi untuk Sekolah Indonesia
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-slate-600 sm:text-lg">
                Kelola data siswa Dapodik, SPP, absensi, rapor, CBT, SPMB, dan 12 tema website
                sekolah dalam ruang data terisolasi.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="#daftar"
                  onClick={(e) => handleAnchorClick(e, 'daftar')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#14377a] px-6 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-all hover:bg-[#1d4ed8] active:translate-y-px"
                >
                  <span>Daftar Trial Gratis</span>
                  <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </a>
                <Link
                  to="/tema"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold whitespace-nowrap text-slate-900 transition-all hover:border-[#14377a] hover:text-[#14377a] active:translate-y-px"
                >
                  <span>Lihat 12 Tema</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <img
                src="/images/landing-hero.jpg"
                alt="Meja kerja administrasi sekolah Indonesia dengan portal SIAP Sekolah terbuka di laptop"
                width={1280}
                height={960}
                fetchPriority="high"
                className="aspect-[4/3] w-full rounded-2xl bg-slate-200 object-cover shadow-md"
              />
            </div>
          </div>
        </section>

        <section
          aria-label="Implementasi aktif dan fondasi sistem"
          className="border-t border-slate-200 bg-white py-8"
        >
          <div className="mx-auto max-w-6xl px-4">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-slate-200">
              <div className="lg:pr-6">
                <p className="text-xs font-semibold text-slate-500">Sekolah Pilot Aktif</p>
                <a
                  href={PILOT_SCHOOL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#14377a] hover:underline"
                >
                  <span>SD Pusaka Nusantara, Sambas</span>
                  <ExternalLink
                    className="size-3.5 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </a>
                <p className="mt-0.5 text-xs text-slate-600">
                  Website apex, galeri foto, dan portal aktif di pusakanusantara.sch.id.
                </p>
              </div>

              <div className="flex items-start gap-3 lg:px-6">
                <Layers
                  className="mt-0.5 size-4 shrink-0 text-[#14377a]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">18 Modul Operasional</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Dari Dapodik, absensi, SPP, CBT, hingga website 12 tema dan SPMB.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 lg:px-6">
                <Lock
                  className="mt-0.5 size-4 shrink-0 text-[#14377a]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">Isolasi Data RLS</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    PostgreSQL Row-Level Security per sekolah dan cookie sesi host-only.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 lg:pl-6">
                <Wallet
                  className="mt-0.5 size-4 shrink-0 text-[#14377a]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">Tagihan Zeny &amp; .sch.id</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Pembayaran langganan otomatis dengan pendampingan domain resmi sekolah.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <ModulesBentoSection />

        <AntiMonotonThemesSection />

        <section className="border-t border-slate-200 bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Mulai Aktif dalam Tiga Langkah Terukur
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Tanpa instalasi server mandiri. Seluruh pembaruan, keamanan SSL, dan pencadangan
                harian dikelola oleh tim Sambastech.
              </p>
            </div>

            <ol className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {ONBOARDING_STEPS.map((item) => (
                <li key={item.step} className="border-t-2 border-[#14377a]/25 pt-5">
                  <span className="font-mono text-sm font-bold text-[#14377a]">{item.step}</span>
                  <h3 className="mt-2.5 text-lg font-bold tracking-tight text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <PricingSection
          plans={plans}
          isLoading={plansQuery.isLoading}
          isFallback={isFallback}
          billingCycle={billingCycle}
          onBillingCycleChange={setBillingCycle}
          selectedPlanCode={activePlanCode}
          onSelectPlan={handleSelectPlan}
          onRequestDomainHelp={handleRequestDomainHelp}
        />

        <SignupFormSection
          plans={plans}
          selectedPlanCode={activePlanCode}
          onPlanCodeChange={setSelectedPlanCode}
          billingCycle={billingCycle}
          onBillingCycleChange={setBillingCycle}
          needDomainAssistance={needDomainAssistance}
          onNeedDomainAssistanceChange={setNeedDomainAssistance}
        />

        <FaqSection />
      </main>

      <LandingFooter />
    </div>
  );
}
