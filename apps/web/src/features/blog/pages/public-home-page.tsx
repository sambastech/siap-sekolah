import { useQuery } from '@tanstack/react-query';

import { ErrorView } from '@/components/error-view';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api';
import { usePageSeo } from '@/lib/seo';

import { getDefaultPublicWebsiteHome, getPublicWebsiteHome } from '../api';
import {
  AnnouncementTicker,
  COMMUNITY_REACT_LAYOUTS,
  CustomTemplateHomeLayout,
  HOME_LAYOUTS,
} from '../home-layouts';
import { PublicSiteShell } from '../components/public-site-shell';
import {
  SchoolContactBar,
  SchoolExtracurricularsSection,
} from '../components/school-extras-section';
import { SchoolGallerySection } from '../components/school-gallery-section';
import { useSiteSlug } from '../use-site-slug';
import { SchoolLocationSection } from '../components/school-location-section';
import { getInstitutionTerms, resolvePrograms } from '../site-terms';
import { normalizeImageUrl } from '../types';

export function Component() {
  const schoolSlug = useSiteSlug() || undefined;
  const { data, isLoading, error } = useQuery({
    queryKey: ['public-website-home', schoolSlug ?? '__default__'],
    queryFn: () => (schoolSlug ? getPublicWebsiteHome(schoolSlug) : getDefaultPublicWebsiteHome()),
  });

  usePageSeo({
    title: data
      ? data.website.tagline
        ? `${data.school.name} — ${data.website.tagline}`
        : data.school.name
      : 'Website Sekolah',
    description: data
      ? data.website.heroSubtitle ||
        data.website.vision ||
        `Website resmi ${data.school.name}. Informasi profil sekolah, program keahlian, dan berita terbaru.`
      : undefined,
    imageUrl: data
      ? data.website.heroSlides?.[0]?.imageUrl
        ? normalizeImageUrl(data.website.heroSlides[0].imageUrl)
        : data.website.heroImageUrl
          ? normalizeImageUrl(data.website.heroImageUrl)
          : data.school.logoUrl
      : undefined,
    siteName: data?.school.name,
    themeColor: data?.school.primaryColor,
    jsonLd: data
      ? {
          '@context': 'https://schema.org',
          '@type': 'School',
          name: data.school.name,
          ...(data.website.phone ? { telephone: data.website.phone } : {}),
          ...(data.website.email ? { email: data.website.email } : {}),
          ...(data.website.address
            ? {
                address: {
                  '@type': 'PostalAddress',
                  streetAddress: data.website.address,
                },
              }
            : {}),
          ...(data.website.latitude != null && data.website.longitude != null
            ? {
                geo: {
                  '@type': 'GeoCoordinates',
                  latitude: data.website.latitude,
                  longitude: data.website.longitude,
                },
              }
            : {}),
        }
      : null,
  });

  if (isLoading) {
    return (
      <div className="min-h-svh bg-background">
        <div className="h-16 border-b bg-background" />
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12">
          <Skeleton className="h-72 w-full rounded-xl" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorView code={error instanceof ApiError ? String(error.status) : '404'} fullScreen />;
  }

  const { school, website, stats, majors } = data;
  const heroTitle = website.heroTitle || school.name;
  const presetKey = website.layoutPreset ?? 'classic';
  const hasCustomTemplate = !!website.customHtml?.trim();
  const Layout = hasCustomTemplate
    ? CustomTemplateHomeLayout
    : (COMMUNITY_REACT_LAYOUTS[presetKey] ?? HOME_LAYOUTS[presetKey] ?? HOME_LAYOUTS.classic);
  const programs = resolvePrograms(website, majors, getInstitutionTerms(website.institutionType));
  const terms = programs.terms;

  return (
    <PublicSiteShell
      schoolSlug={school.slug}
      schoolName={school.name}
      logoUrl={school.logoUrl}
      primaryColor={school.primaryColor}
      accentColor={school.accentColor}
      activeNav="home"
      website={website}
      majors={majors}
      activeAcademicYear={stats.activeAcademicYear}
      ppdbOpen={data.ppdbOpen}
    >
      <AnnouncementTicker
        posts={data.pinnedPosts}
        schoolSlug={school.slug}
        variant={website.layoutPreset}
      />
      <Layout data={{ ...data, majors: programs.items }} heroTitle={heroTitle} terms={terms} />
      <SchoolExtracurricularsSection schoolName={school.name} website={website} />
      <SchoolGallerySection
        schoolSlug={school.slug}
        schoolName={school.name}
        items={website.gallery ?? []}
        mode="preview"
      />
      <SchoolContactBar schoolName={school.name} website={website} />
      <SchoolLocationSection
        schoolName={school.name}
        address={website.address}
        latitude={website.latitude}
        longitude={website.longitude}
      />
    </PublicSiteShell>
  );
}
