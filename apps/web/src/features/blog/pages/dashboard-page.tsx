import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  ExternalLink,
  Eye,
  FileEdit,
  FolderTree,
  Image as ImageIcon,
  Newspaper,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/stat-card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useInstitutionTerms, useTermText } from '@/features/auth/use-institution-terms';
import { useMe } from '@/features/auth/use-me';
import { api } from '@/lib/api';

type BlogDashboardSummary = {
  schoolSlug: string | null;
  kpi: {
    publishedPosts: number;
    draftPosts: number;
    archivedPosts: number;
    categoriesCount: number;
    totalMajors: number;
    majorsWithImage: number;
  };
  checklist: {
    hasHeroImage: boolean;
    hasPrincipalGreeting: boolean;
    hasContactInfo: boolean;
    hasAllMajorImages: boolean;
  };
  recentPosts: {
    id: string;
    title: string;
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    categoryName: string | null;
    publishedAt: string | null;
    updatedAt: string;
    viewCount: number;
  }[];
  analytics: {
    totalViews: number;
    todayViews: number;
    todayVisitors: number;
    last7DaysViews: number;
    last7DaysVisitors: number;
    last30DaysViews: number;
    last30DaysVisitors: number;
    dailyChart: { date: string; views: number; visitors: number }[];
    topPosts: { id: string; title: string; slug: string; views: number }[];
  };
};

const POST_STATUS_LABELS: Record<'DRAFT' | 'PUBLISHED' | 'ARCHIVED', string> = {
  DRAFT: 'Draf',
  PUBLISHED: 'Terbit',
  ARCHIVED: 'Arsip',
};

export function Component() {
  const { data: me } = useMe();
  const terms = useInstitutionTerms();
  const t = useTermText();
  const perms = new Set(me?.permissions ?? []);
  const canReadBlog = perms.has('blog.post.read');
  const canWrite = perms.has('blog.post.write');
  const [chartRange, setChartRange] = useState<'7d' | '30d'>('30d');

  const { data, isLoading, error } = useQuery({
    queryKey: ['blog', 'dashboard'],
    queryFn: () => api.get<BlogDashboardSummary>('/blog/dashboard'),
  });

  const checklistItems = data
    ? [
        { label: 'Gambar hero beranda terpasang', done: data.checklist.hasHeroImage },
        {
          label: `Sambutan ${terms.leader.toLowerCase()} terisi`,
          done: data.checklist.hasPrincipalGreeting,
        },
        { label: t('Kontak & alamat sekolah terisi'), done: data.checklist.hasContactInfo },
        ...(data.kpi.totalMajors > 0
          ? [
              {
                label: `Foto ${terms.major.toLowerCase()} lengkap (${data.kpi.majorsWithImage}/${data.kpi.totalMajors})`,
                done: data.checklist.hasAllMajorImages,
              },
            ]
          : []),
      ]
    : [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('Dashboard Website Sekolah')}
        description="Ringkasan publikasi berita, kategori, dan kesiapan tampilan beranda publik"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <a href="/" target="_blank" rel="noreferrer">
                <ExternalLink className="size-4" aria-hidden="true" />
                Lihat Website
              </a>
            </Button>
            {canWrite && (
              <Button asChild>
                <Link to="/blog/posts/new">
                  <Plus className="size-4" aria-hidden="true" />
                  Tulis Berita
                </Link>
              </Button>
            )}
          </div>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading || !data ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
            <StatCard
              title="Berita Terbit"
              value={data.kpi.publishedPosts}
              subtitle="Tayang di website publik"
              icon={Newspaper}
              color="amber"
              to={canReadBlog ? '/blog/posts?status=PUBLISHED' : undefined}
            />
            <StatCard
              title="Draf"
              value={data.kpi.draftPosts}
              subtitle={`${data.kpi.archivedPosts} diarsipkan`}
              icon={FileEdit}
              color="blue"
              to={canReadBlog ? '/blog/posts?status=DRAFT' : undefined}
            />
            <StatCard
              title="Kategori"
              value={data.kpi.categoriesCount}
              subtitle="Rubrik berita aktif"
              icon={FolderTree}
              color="violet"
              to={canReadBlog ? '/blog/categories' : undefined}
            />
            <StatCard
              title={data.kpi.totalMajors > 0 ? `Foto ${terms.major}` : 'Foto Program'}
              value={`${data.kpi.majorsWithImage} / ${data.kpi.totalMajors}`}
              subtitle={t('Tampil di beranda sekolah')}
              icon={ImageIcon}
              color="emerald"
              to={canReadBlog ? '/blog/settings' : undefined}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                <div>
                  <CardTitle className="text-base">Statistik Pengunjung Website</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Tren kunjungan halaman publik &amp; artikel{' '}
                    {chartRange === '30d' ? '30 hari' : '7 hari'} terakhir
                  </p>
                </div>
                <div className="inline-flex rounded-lg border bg-muted/30 p-0.5">
                  <button
                    type="button"
                    onClick={() => setChartRange('7d')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      chartRange === '7d'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    7 Hari
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartRange('30d')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      chartRange === '30d'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    30 Hari
                  </button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 pt-0">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border bg-muted/20 px-3 py-2.5">
                    <div className="text-xs text-muted-foreground">Hari Ini</div>
                    <div className="mt-1 text-lg font-bold leading-none tabular-nums">
                      {data.analytics.todayVisitors.toLocaleString('id-ID')}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        visitor
                      </span>
                    </div>
                    <div className="mt-1 text-2xs text-muted-foreground tabular-nums">
                      {data.analytics.todayViews.toLocaleString('id-ID')} tayangan
                    </div>
                  </div>
                  <div className="rounded-lg border bg-muted/20 px-3 py-2.5">
                    <div className="text-xs text-muted-foreground">
                      {chartRange === '30d' ? '30 Hari Terakhir' : '7 Hari Terakhir'}
                    </div>
                    <div className="mt-1 text-lg font-bold leading-none tabular-nums">
                      {(chartRange === '30d'
                        ? data.analytics.last30DaysVisitors
                        : data.analytics.last7DaysVisitors
                      ).toLocaleString('id-ID')}
                      <span className="ml-1 text-xs font-normal text-muted-foreground">
                        visitor
                      </span>
                    </div>
                    <div className="mt-1 text-2xs text-muted-foreground tabular-nums">
                      {(chartRange === '30d'
                        ? data.analytics.last30DaysViews
                        : data.analytics.last7DaysViews
                      ).toLocaleString('id-ID')}{' '}
                      tayangan
                    </div>
                  </div>
                  <div className="rounded-lg border bg-muted/20 px-3 py-2.5">
                    <div className="text-xs text-muted-foreground">Total Tayangan</div>
                    <div className="mt-1 text-lg font-bold leading-none tabular-nums">
                      {data.analytics.totalViews.toLocaleString('id-ID')}
                    </div>
                    <div className="mt-1 text-2xs text-muted-foreground">Kumulatif web</div>
                  </div>
                </div>

                {(() => {
                  const series =
                    chartRange === '7d'
                      ? data.analytics.dailyChart.slice(-7)
                      : data.analytics.dailyChart;
                  const chartData = series.map((d) => ({
                    ...d,
                    label: `${d.date.slice(8, 10)}/${d.date.slice(5, 7)}`,
                  }));

                  return (
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={chartData}
                          margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="blogViewsFill" x1="0" y1="0" x2="0" y2="1">
                              <stop
                                offset="5%"
                                stopColor="var(--color-primary)"
                                stopOpacity={0.28}
                              />
                              <stop
                                offset="95%"
                                stopColor="var(--color-primary)"
                                stopOpacity={0.02}
                              />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            className="stroke-border"
                          />
                          <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            minTickGap={chartRange === '30d' ? 18 : 6}
                            tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--color-popover)',
                              borderColor: 'var(--color-border)',
                              borderRadius: '8px',
                              fontSize: '12px',
                            }}
                            labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ''}
                            formatter={(value, name) => [
                              Number(value ?? 0).toLocaleString('id-ID'),
                              name === 'views' ? 'Tayangan' : 'Visitor Unik',
                            ]}
                          />
                          <Area
                            type="monotone"
                            dataKey="views"
                            stroke="var(--color-primary)"
                            strokeWidth={2}
                            fill="url(#blogViewsFill)"
                            activeDot={{ r: 4 }}
                          />
                          <Area
                            type="monotone"
                            dataKey="visitors"
                            stroke="#10b981"
                            strokeWidth={2}
                            fill="transparent"
                            activeDot={{ r: 4 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-base">Postingan Terpopuler</CardTitle>
                <TrendingUp className="size-4 text-muted-foreground" aria-hidden="true" />
              </CardHeader>
              <CardContent className="pt-0">
                {data.analytics.topPosts.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Belum ada data kunjungan postingan.
                  </p>
                ) : (
                  <div className="flex flex-col divide-y">
                    {data.analytics.topPosts.map((post, idx) => (
                      <div key={post.id} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="w-4 shrink-0 text-xs font-semibold text-muted-foreground tabular-nums">
                            {idx + 1}.
                          </span>
                          <Link
                            to={`/blog/posts/${post.id}/edit`}
                            className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {post.title}
                          </Link>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
                          <Eye className="size-3.5" aria-hidden="true" />
                          {post.views.toLocaleString('id-ID')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Berita &amp; Info Terbaru</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/blog/posts">Lihat semua</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {data.recentPosts.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Belum ada berita. Klik &ldquo;Tulis Berita&rdquo; untuk membuat artikel pertama.
                  </p>
                ) : (
                  <div className="flex flex-col divide-y">
                    {data.recentPosts.map((post) => (
                      <div key={post.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/blog/posts/${post.id}/edit`}
                            className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {post.title}
                          </Link>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {post.categoryName ?? 'Tanpa kategori'} · Diperbarui{' '}
                            {post.updatedAt.slice(0, 10)}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                            <Eye className="size-3.5" aria-hidden="true" />
                            {post.viewCount.toLocaleString('id-ID')}
                          </span>
                          <Badge
                            variant={post.status === 'PUBLISHED' ? 'secondary' : 'outline'}
                            className="shrink-0"
                          >
                            {POST_STATUS_LABELS[post.status]}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Kesiapan Website</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/blog/settings">Atur</Link>
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {checklistItems.map((item) => (
                  <div key={item.label} className="flex items-start gap-2.5 text-sm">
                    {item.done ? (
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 size-4 shrink-0 text-muted-foreground/50"
                        aria-hidden="true"
                      />
                    )}
                    <span className={item.done ? 'text-foreground' : 'text-muted-foreground'}>
                      {item.label}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
