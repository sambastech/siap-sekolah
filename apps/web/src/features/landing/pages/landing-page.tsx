import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';

import { api } from '@/lib/api';
import { applySchoolFavicon, usePageSeo } from '@/lib/seo';
import { BRAND, DEMO_SCHOOL_SLUG, PRIMARY_ORIGIN, schoolSubdomainUrl } from '@/lib/site-host';

import { FaqSection } from '../components/faq-section';
import { LandingFooter } from '../components/landing-footer';
import { LandingHeader } from '../components/landing-header';
import { ModulesBentoSection } from '../components/modules-bento-section';
import { PricingSection } from '../components/pricing-section';
import { SignupFormSection } from '../components/signup-form-section';
import {
  FALLBACK_SAAS_PLANS,
  SEO_DESCRIPTION,
  SEO_TITLE,
  type BillingCycle,
  type PublicSaasPlan,
} from '../landing-content';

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

  const demoHref = schoolSubdomainUrl(DEMO_SCHOOL_SLUG, '/');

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
    themeColor: '#1e3a8a',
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
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1e3a8a]">
                SIAP SEKOLAH OLEH SAMBASTECH
              </p>
              <h1 className="mt-4 text-4xl leading-[1.1] font-bold tracking-tight text-slate-900 lg:text-5xl">
                Satu Portal Akademik untuk Seluruh Operasional Sekolah
              </h1>
              <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-slate-600 sm:text-lg">
                Kelola data siswa Dapodik, SPP, absensi, rapor, CBT, SPMB, dan website sekolah dalam
                ruang data terisolasi.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="#daftar"
                  onClick={(e) => handleAnchorClick(e, 'daftar')}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#1e3a8a] px-6 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-all hover:bg-[#1d4ed8] active:translate-y-px"
                >
                  <span>Daftar Trial Gratis</span>
                  <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </a>
                <a
                  href={demoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold whitespace-nowrap text-slate-900 transition-all hover:border-[#1e3a8a] hover:text-[#1e3a8a] active:translate-y-px"
                >
                  <span>Coba Demo</span>
                  <ExternalLink className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <img
                src="https://picsum.photos/seed/indonesian-highschool-campus-digital/1200/900"
                alt="Suasana kegiatan akademik digital di lingkungan sekolah menengah Indonesia"
                width={1200}
                height={900}
                fetchPriority="high"
                className="aspect-[4/3] w-full rounded-xl bg-slate-200 object-cover shadow-md"
              />
            </div>
          </div>
        </section>

        <ModulesBentoSection />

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
