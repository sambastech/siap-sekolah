import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';

import { applySchoolFavicon } from '@/lib/seo';
import { customDomainRedirectUrl, siteBase, siteHome } from '@/lib/site-host';
import { applySchoolTheme } from '@/lib/theme';

import { getPublicWebsiteHome } from '../api';
import {
  renderSanitizedCustomBlock,
  sanitizeAndScopeSiteCss,
} from '../home-layouts/custom-template-utils';
import {
  GradientFooter,
  GradientHeader,
  MinimalFooter,
  MinimalHeader,
  NatureFooter,
  NatureHeader,
  PlayfulFooter,
  PlayfulHeader,
  PrestigeFooter,
  PrestigeHeader,
} from './site-shell-themes';
import { getInstitutionTerms, leaderTitle, resolvePrograms } from '../site-terms';
import type { WebsiteConfig, WebsiteLayoutPreset } from '../types';
import { ClassicHeader, ClassicFooter } from '../site/classic-shell';
import { MadrasahHeader, MadrasahFooter } from '../site/madrasah-shell';
import { ModernHeader, ModernFooter } from '../site/modern-shell';
import { PortalHeader, PortalFooter } from '../site/portal-shell';
import type { ShellContext } from '../site/shell-types';
import { VocationalHeader, VocationalFooter } from '../site/vocational-shell';

type PublicSiteShellProps = {
  schoolSlug: string;
  schoolName?: string;
  logoUrl?: string | null;
  primaryColor?: string | null;
  accentColor?: string | null;
  activeNav: 'home' | 'blog' | 'ppdb' | 'gallery';
  website?: WebsiteConfig;
  majors?: { code: string; name: string }[];
  activeAcademicYear?: string | null;
  ppdbOpen?: boolean;
  children: ReactNode;
};

const SHELL_VARIANTS: Record<
  WebsiteLayoutPreset,
  {
    Header: (p: { ctx: ShellContext }) => ReactNode;
    Footer: (p: { ctx: ShellContext }) => ReactNode;
    page: string;
  }
> = {
  classic: { Header: ClassicHeader, Footer: ClassicFooter, page: 'bg-background' },
  'modern-split': { Header: ModernHeader, Footer: ModernFooter, page: 'bg-background' },
  portal: { Header: PortalHeader, Footer: PortalFooter, page: 'bg-background' },
  vocational: { Header: VocationalHeader, Footer: VocationalFooter, page: 'bg-zinc-50' },
  madrasah: { Header: MadrasahHeader, Footer: MadrasahFooter, page: 'bg-[#fbfaf6]' },
  minimal: { Header: MinimalHeader, Footer: MinimalFooter, page: 'bg-white' },
  playful: { Header: PlayfulHeader, Footer: PlayfulFooter, page: 'bg-[#fffaf0]' },
  prestige: { Header: PrestigeHeader, Footer: PrestigeFooter, page: 'bg-[#faf8f3]' },
  nature: { Header: NatureHeader, Footer: NatureFooter, page: 'bg-[#f6f4ec]' },
  gradient: { Header: GradientHeader, Footer: GradientFooter, page: 'bg-slate-50' },
  nusantara: { Header: ClassicHeader, Footer: ClassicFooter, page: 'bg-[#faf7f2]' },
  bento: { Header: ModernHeader, Footer: ModernFooter, page: 'bg-slate-50/70' },
};

export function PublicSiteShell({
  schoolSlug,
  schoolName = 'Website Sekolah',
  logoUrl,
  primaryColor,
  accentColor,
  activeNav,
  website: websiteProp,
  majors: majorsProp,
  activeAcademicYear: activeYearProp,
  ppdbOpen: ppdbOpenProp,
  children,
}: PublicSiteShellProps) {
  const base = siteBase(schoolSlug);
  const home = siteHome(schoolSlug);
  const isHome = activeNav === 'home';
  const [menuOpen, setMenuOpen] = useState(false);
  const { hash } = useLocation();

  const { data: shellHome } = useQuery({
    queryKey: ['public-website-home', schoolSlug],
    queryFn: () => getPublicWebsiteHome(schoolSlug),
    enabled: !!schoolSlug,
    staleTime: 60 * 1000,
  });

  const redirectTo = customDomainRedirectUrl(schoolSlug, shellHome?.school.customDomain);
  useEffect(() => {
    if (redirectTo) window.location.replace(redirectTo);
  }, [redirectTo]);

  const website = websiteProp ?? shellHome?.website;
  const rawMajors = (majorsProp ?? shellHome?.majors ?? []).map((m) => ({
    imageUrl: null,
    summary: '',
    ...m,
  }));
  const activeAcademicYear = activeYearProp ?? shellHome?.stats.activeAcademicYear;
  const ppdbOpen = ppdbOpenProp ?? shellHome?.ppdbOpen ?? false;
  const { items: majors, terms } = resolvePrograms(
    website,
    rawMajors,
    getInstitutionTerms(website?.institutionType),
  );
  const hasPrincipal = !!(website?.principalName || website?.principalMessage);
  const hasVisionMission = !!(website?.vision || website?.missions.length);
  const hasGallery = (website?.gallery?.length ?? 0) > 0;
  const hasEkskul = (website?.extracurriculars?.length ?? 0) > 0;
  const hasContact = !!(
    website?.address ||
    website?.phone ||
    website?.whatsapp ||
    website?.email ||
    website?.operationalHours
  );
  const profileAnchor = hasPrincipal ? `${home}#sambutan` : `${home}#visi-misi`;
  const variant = SHELL_VARIANTS[website?.layoutPreset ?? 'classic'] ?? SHELL_VARIANTS.classic;
  const fontClass =
    website?.fontPair === 'editorial' || website?.fontPair === 'formal'
      ? '[&_h1]:font-serif [&_h2]:font-serif'
      : '';

  useEffect(() => {
    applySchoolTheme(primaryColor, accentColor);
    applySchoolFavicon(logoUrl);
  }, [primaryColor, accentColor, logoUrl]);

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const raf = window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [hash]);

  const onNavigate = (to: string) => {
    setMenuOpen(false);
    const hashIdx = to.indexOf('#');
    if (hashIdx !== -1 && isHome) {
      const id = to.slice(hashIdx + 1);
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (to === home && isHome) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const ctx: ShellContext = {
    base,
    home,
    slug: schoolSlug,
    schoolName,
    logoUrl,
    tagline: website?.tagline || `Website Resmi ${terms.unit}`,
    website,
    majors,
    activeAcademicYear,
    ppdbOpen,
    terms,
    leader: website ? leaderTitle(website, terms) : terms.leader,
    hasPrincipal,
    hasVisionMission,
    navItems: [
      { to: home, label: 'Beranda', active: isHome },
      ...(hasPrincipal || hasVisionMission
        ? [{ to: profileAnchor, label: 'Profil', active: false }]
        : []),
      ...(majors.length > 0
        ? [{ to: `${home}#program`, label: terms.program, active: false }]
        : []),
      ...(hasEkskul ? [{ to: `${home}#ekstrakurikuler`, label: 'Ekskul', active: false }] : []),
      ...(hasGallery
        ? [{ to: `${base}/galeri`, label: 'Galeri', active: activeNav === 'gallery' }]
        : []),
      { to: `${base}/blog`, label: 'Berita', active: activeNav === 'blog' },
      ...(ppdbOpen ? [{ to: `${base}/ppdb`, label: 'SPMB', active: activeNav === 'ppdb' }] : []),
      ...(hasContact ? [{ to: `${home}#kontak`, label: 'Kontak', active: false }] : []),
    ],
    onNavigate,
    menuOpen,
    setMenuOpen,
  };

  const { Header, Footer } = variant;
  const scopedSiteCss = website?.customCss?.trim()
    ? sanitizeAndScopeSiteCss(website.customCss, { primaryColor, accentColor })
    : '';
  const shellCtxData = {
    school: {
      name: schoolName,
      slug: schoolSlug,
      logoUrl: logoUrl ?? '',
      primaryColor: primaryColor ?? '#172554',
      accentColor: accentColor ?? '#d97706',
    },
    website: {
      tagline: ctx.tagline,
      address: website?.address ?? '',
      phone: website?.phone ?? '',
      email: website?.email ?? '',
    },
    terms: {
      unit: terms.unit,
      program: terms.program,
    },
    homeUrl: home,
    blogUrl: `${base}/blog`,
    ppdbUrl: `${base}/ppdb`,
    ppdbOpen,
  };
  const customHeaderHtml = website?.customHeaderHtml?.trim()
    ? renderSanitizedCustomBlock(website.customHeaderHtml, shellCtxData)
    : '';
  const customFooterHtml = website?.customFooterHtml?.trim()
    ? renderSanitizedCustomBlock(website.customFooterHtml, shellCtxData)
    : '';

  return (
    <div
      className={`simschool-custom-site flex min-h-svh flex-col text-foreground antialiased ${variant.page} ${fontClass}`}
    >
      {scopedSiteCss && <style>{scopedSiteCss}</style>}
      <div className="simschool-site-header">
        {customHeaderHtml ? (
          <header dangerouslySetInnerHTML={{ __html: customHeaderHtml }} />
        ) : (
          <Header ctx={ctx} />
        )}
      </div>
      <div className="simschool-site-main flex flex-1 flex-col">{children}</div>
      <div className="simschool-site-footer">
        {customFooterHtml ? (
          <footer dangerouslySetInnerHTML={{ __html: customFooterHtml }} />
        ) : (
          <Footer ctx={ctx} />
        )}
      </div>
    </div>
  );
}
