import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, Newspaper, Pin, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { PaginationBar } from '@/components/pagination-bar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePageSeo } from '@/lib/seo';

import { getPublicWebsiteHome, listPublicBlogPosts } from '../api';
import { postHref } from '../home-layouts/utils';
import { PublicSiteShell } from '../components/public-site-shell';
import { useSiteSlug } from '../use-site-slug';
import { normalizeImageUrl } from '../types';

export function Component() {
  const schoolSlug = useSiteSlug();
  const [search, setSearch] = useState('');
  const [searchParams] = useSearchParams();
  const [categorySlug, setCategorySlug] = useState(() => searchParams.get('kategori') ?? '');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const { data: home } = useQuery({
    queryKey: ['public-website-home', schoolSlug],
    queryFn: () => getPublicWebsiteHome(schoolSlug),
    enabled: !!schoolSlug,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['public-blog', schoolSlug, { page, categorySlug, search: debouncedSearch }],
    queryFn: () =>
      listPublicBlogPosts(schoolSlug, {
        page,
        pageSize: 12,
        categorySlug: categorySlug || undefined,
        search: debouncedSearch || undefined,
      }),
    enabled: !!schoolSlug,
  });

  const seoSchoolName = data?.school.name ?? home?.school.name;
  usePageSeo({
    title: seoSchoolName ? `Berita & Pengumuman — ${seoSchoolName}` : 'Berita & Pengumuman',
    description: seoSchoolName
      ? `Arsip berita kegiatan, prestasi siswa, dan pengumuman resmi ${seoSchoolName}.`
      : undefined,
    imageUrl: data?.school.logoUrl ?? home?.school.logoUrl,
    siteName: seoSchoolName,
    themeColor: data?.school.primaryColor ?? home?.school.primaryColor,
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
      <section className="border-b bg-muted/30 py-8 md:py-10">
        <div className="mx-auto max-w-6xl px-4">
          <div className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Publikasi Resmi
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            Berita &amp; Pengumuman
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            Arsip berita kegiatan, prestasi siswa, dan pengumuman resmi{' '}
            {data?.school.name ?? home?.school.name ?? 'sekolah'}.
          </p>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:py-10">
        {error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari berita atau pengumuman..."
              aria-label="Cari berita atau pengumuman"
              type="search"
              enterKeyHint="search"
              className="h-11 pl-9 text-base md:h-9 md:text-sm"
            />
          </div>

          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
            <Button
              type="button"
              size="sm"
              className="h-11 shrink-0 md:h-8"
              variant={categorySlug === '' ? 'default' : 'outline'}
              onClick={() => {
                setCategorySlug('');
                setPage(1);
              }}
            >
              Semua
            </Button>
            {(data?.categories ?? []).map((c) => (
              <Button
                key={c.slug}
                type="button"
                size="sm"
                className="h-11 shrink-0 md:h-8"
                variant={categorySlug === c.slug ? 'default' : 'outline'}
                onClick={() => {
                  setCategorySlug(c.slug);
                  setPage(1);
                }}
              >
                {c.name}
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        ) : (data?.data ?? []).length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Belum ada berita yang dipublikasikan.
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {data!.data.map((post) => (
                <Card
                  key={post.id}
                  className="group flex flex-col overflow-hidden transition-colors hover:border-primary/40"
                >
                  <div className="aspect-16/10 w-full overflow-hidden border-b bg-muted/40">
                    {post.coverImageUrl ? (
                      <img
                        src={normalizeImageUrl(post.coverImageUrl)}
                        alt={post.title}
                        width={640}
                        height={400}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-muted-foreground/50">
                        <Newspaper className="size-7" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {post.isPinned && (
                        <Badge variant="secondary" className="gap-1">
                          <Pin className="size-3" aria-hidden="true" />
                          Penting
                        </Badge>
                      )}
                      {post.category && <Badge variant="outline">{post.category.name}</Badge>}
                      {post.publishedAt && (
                        <span className="text-sm text-muted-foreground">
                          {new Date(post.publishedAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      )}
                    </div>
                    <CardTitle className="line-clamp-2 text-base leading-snug">
                      <Link
                        to={postHref(schoolSlug, post.slug)}
                        className="inline-block py-1 group-hover:text-primary group-hover:underline"
                      >
                        {post.title}
                      </Link>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="mt-auto flex flex-col gap-3">
                    {post.excerpt && (
                      <p className="line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>
                    )}
                    <Link
                      to={postHref(schoolSlug, post.slug)}
                      className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      Baca selengkapnya
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>

            <PaginationBar
              page={data!.meta.page}
              pageSize={data!.meta.pageSize}
              total={data!.meta.total}
              onPageChange={setPage}
            />
          </>
        )}
      </main>
    </PublicSiteShell>
  );
}
