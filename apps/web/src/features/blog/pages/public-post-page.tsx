import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Newspaper } from 'lucide-react';
import { Link, useParams } from 'react-router';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePageSeo } from '@/lib/seo';

import { getPublicBlogPost, getPublicWebsiteHome } from '../api';
import { blogHref, postHref } from '../home-layouts/utils';
import { PublicSiteShell } from '../components/public-site-shell';
import { useSiteSlug } from '../use-site-slug';
import { RichContent } from '../components/rich-content';
import { normalizeImageUrl } from '../types';

function formatDate(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function Component() {
  const schoolSlug = useSiteSlug();
  const { postSlug = '' } = useParams();

  const { data: home } = useQuery({
    queryKey: ['public-website-home', schoolSlug],
    queryFn: () => getPublicWebsiteHome(schoolSlug),
    enabled: !!schoolSlug,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['public-blog-post', schoolSlug, postSlug],
    queryFn: () => getPublicBlogPost(schoolSlug, postSlug),
    enabled: !!schoolSlug && !!postSlug,
  });

  const relatedPosts = data?.relatedPosts ?? [];
  const seoSchoolName = data?.school.name ?? home?.school.name;

  usePageSeo({
    title: data
      ? seoSchoolName
        ? `${data.post.title} — ${seoSchoolName}`
        : data.post.title
      : seoSchoolName
        ? `Berita — ${seoSchoolName}`
        : 'Detail Berita',
    description: data?.post.excerpt ?? undefined,
    imageUrl: data?.post.coverImageUrl
      ? normalizeImageUrl(data.post.coverImageUrl)
      : (data?.school.logoUrl ?? home?.school.logoUrl),
    type: 'article',
    siteName: seoSchoolName,
    themeColor: data?.school.primaryColor ?? home?.school.primaryColor,
    jsonLd: data
      ? {
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: data.post.title,
          ...(data.post.excerpt ? { description: data.post.excerpt } : {}),
          ...(data.post.publishedAt ? { datePublished: data.post.publishedAt } : {}),
          ...(data.post.author?.name
            ? { author: { '@type': 'Person', name: data.post.author.name } }
            : {}),
          ...(seoSchoolName ? { publisher: { '@type': 'Organization', name: seoSchoolName } } : {}),
        }
      : null,
  });

  return (
    <PublicSiteShell
      schoolSlug={schoolSlug}
      schoolName={data?.school.name ?? home?.school.name}
      logoUrl={data?.school.logoUrl ?? home?.school.logoUrl}
      primaryColor={data?.school.primaryColor ?? home?.school.primaryColor}
      accentColor={data?.school.accentColor ?? home?.school.accentColor}
      activeNav="blog"
      website={home?.website}
      majors={home?.majors}
      activeAcademicYear={home?.stats.activeAcademicYear}
    >
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 md:gap-6 md:py-10">
        <div className="flex items-center justify-between gap-2">
          <Button asChild variant="outline" size="sm" className="h-11 md:h-8">
            <Link to={blogHref(schoolSlug)}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              Kembali ke daftar berita
            </Link>
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Skeleton className="h-96 w-full lg:col-span-8" />
            <Skeleton className="h-72 w-full lg:col-span-4" />
          </div>
        ) : data ? (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <article className="lg:col-span-8">
              <Card>
                <CardContent className="flex flex-col gap-5 p-4 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2">
                    {data.post.category && (
                      <Badge variant="secondary">{data.post.category.name}</Badge>
                    )}
                    {data.post.publishedAt && (
                      <span className="text-sm text-muted-foreground">
                        Dipublikasikan {formatDate(data.post.publishedAt)} · oleh{' '}
                        {data.post.author.name}
                      </span>
                    )}
                  </div>

                  <h1 className="text-[clamp(1.5rem,6vw,1.875rem)] leading-tight font-bold tracking-tight text-balance wrap-break-word text-foreground sm:text-4xl">
                    {data.post.title}
                  </h1>

                  {data.post.excerpt && (
                    <p className="text-base leading-relaxed wrap-break-word text-muted-foreground">
                      {data.post.excerpt}
                    </p>
                  )}

                  {data.post.coverImageUrl && (
                    <div className="aspect-16/10 w-full overflow-hidden rounded-lg border bg-muted/40 sm:aspect-2/1">
                      <img
                        src={normalizeImageUrl(data.post.coverImageUrl)}
                        alt={data.post.title}
                        width={1200}
                        height={600}
                        loading="eager"
                        decoding="async"
                        className="size-full object-cover"
                      />
                    </div>
                  )}

                  <div className="mx-auto w-full max-w-[68ch] pt-1">
                    <RichContent content={data.post.content} />
                  </div>
                </CardContent>
              </Card>
            </article>

            <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
              <Card size="sm">
                <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                  <CardTitle className="text-sm font-semibold">Berita Terkait</CardTitle>
                  <Link
                    to={blogHref(schoolSlug)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Semua berita
                  </Link>
                </CardHeader>
                <CardContent className="flex flex-col divide-y">
                  {relatedPosts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      Belum ada berita terkait lainnya.
                    </p>
                  ) : (
                    relatedPosts.map((rel) => (
                      <Link
                        key={rel.id}
                        to={postHref(schoolSlug, rel.slug)}
                        className="group flex items-start gap-3 py-3 first:pt-1 last:pb-1"
                      >
                        <div className="aspect-16/10 w-24 shrink-0 overflow-hidden rounded-md border bg-muted/40">
                          {rel.coverImageUrl ? (
                            <img
                              src={normalizeImageUrl(rel.coverImageUrl)}
                              alt={rel.title}
                              width={192}
                              height={120}
                              loading="lazy"
                              decoding="async"
                              className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex size-full items-center justify-center text-muted-foreground/50">
                              <Newspaper className="size-4" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          {rel.category && (
                            <span className="text-2xs font-medium text-primary">
                              {rel.category.name}
                            </span>
                          )}
                          <h3 className="line-clamp-2 text-sm leading-snug font-medium text-foreground transition-colors group-hover:text-primary">
                            {rel.title}
                          </h3>
                          {rel.publishedAt && (
                            <p className="mt-1 text-2xs text-muted-foreground">
                              {formatDate(rel.publishedAt)}
                            </p>
                          )}
                        </div>
                      </Link>
                    ))
                  )}
                </CardContent>
              </Card>
            </aside>
          </div>
        ) : null}
      </main>
    </PublicSiteShell>
  );
}
