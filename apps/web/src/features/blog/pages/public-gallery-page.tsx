import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';

import { ErrorView } from '@/components/error-view';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api';
import { usePageSeo } from '@/lib/seo';
import { siteHome } from '@/lib/site-host';

import { getDefaultPublicWebsiteHome, getPublicWebsiteHome } from '../api';
import { PublicSiteShell } from '../components/public-site-shell';
import { SchoolGallerySection } from '../components/school-gallery-section';
import { useSiteSlug } from '../use-site-slug';

export function Component() {
  const schoolSlug = useSiteSlug() || undefined;
  const { data, isLoading, error } = useQuery({
    queryKey: ['public-website-home', schoolSlug ?? '__default__'],
    queryFn: () => (schoolSlug ? getPublicWebsiteHome(schoolSlug) : getDefaultPublicWebsiteHome()),
  });

  usePageSeo({
    title: data ? `Galeri Foto — ${data.school.name}` : 'Galeri Foto Sekolah',
    description: data
      ? `Galeri dokumentasi kegiatan, prestasi, dan fasilitas ${data.school.name}.`
      : undefined,
    siteName: data?.school.name,
    themeColor: data?.school.primaryColor,
  });

  if (isLoading) {
    return (
      <div className="min-h-svh bg-background">
        <div className="h-16 border-b bg-background" />
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-4 py-12 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-4/3 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorView code={error instanceof ApiError ? String(error.status) : '404'} fullScreen />;
  }

  const { school, website, stats, majors } = data;

  return (
    <PublicSiteShell
      schoolSlug={school.slug}
      schoolName={school.name}
      logoUrl={school.logoUrl}
      primaryColor={school.primaryColor}
      accentColor={school.accentColor}
      activeNav="gallery"
      website={website}
      majors={majors}
      activeAcademicYear={stats.activeAcademicYear}
      ppdbOpen={data.ppdbOpen}
    >
      <div className="mx-auto w-full max-w-6xl px-4 pt-8">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to={siteHome(school.slug)}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke Beranda
          </Link>
        </Button>
      </div>
      <SchoolGallerySection
        schoolSlug={school.slug}
        schoolName={school.name}
        items={website.gallery ?? []}
        mode="full"
      />
    </PublicSiteShell>
  );
}
