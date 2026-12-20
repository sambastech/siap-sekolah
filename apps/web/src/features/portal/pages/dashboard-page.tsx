import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarCheck2,
  ChevronRight,
  GraduationCap,
  Megaphone,
  PiggyBank,
  Pin,
  Receipt,
} from 'lucide-react';
import { Link } from 'react-router';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/stat-card';

import { formatDateShort, formatRupiah, getPortalDashboard, portalKeys } from '../api';
import { availableNav } from '../components/portal-nav';
import { PortalServices } from '../components/portal-services';
import { softCard } from '../styles';

const heroChip = 'rounded-full bg-white/15 px-2.5 py-0.5 text-white/90 ring-1 ring-white/20';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || 'S';
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function Component() {
  const q = useQuery({
    queryKey: portalKeys.dashboard,
    queryFn: getPortalDashboard,
  });

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-36 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    );
  }

  if (q.error || !q.data) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription>{q.error?.message ?? 'Gagal memuat beranda'}</AlertDescription>
      </Alert>
    );
  }

  const { profile, financeSummary, attendanceSummary, savingsSummary, announcements } = q.data;
  const schoolSlug = profile.school.slug;
  const pct = attendanceSummary?.percentPresent ?? null;
  const hasDebt = (financeSummary?.unpaidCount ?? 0) > 0;
  const showNews = profile.modules.includes('blog');
  const statCount = [financeSummary, attendanceSummary, savingsSummary].filter(Boolean).length;
  const services = availableNav(profile.modules).filter((item) => !item.primary && item.module);

  return (
    <div className="flex flex-col gap-6">
      <section className="relative overflow-hidden rounded-xl border border-primary/40 bg-linear-to-br from-primary to-primary/80 p-4 text-primary-foreground shadow-sm md:p-5">
        <GraduationCap
          className="pointer-events-none absolute -right-3 -bottom-4 size-28 text-white/10"
          aria-hidden="true"
        />
        <div className="relative flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/20 text-base font-semibold ring-1 ring-white/25">
            {getInitials(profile.student.name)}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-white/80">{greeting()},</p>
            <h1 className="truncate text-lg leading-tight font-semibold tracking-tight md:text-xl">
              {profile.student.name}
            </h1>
          </div>
        </div>
        <div className="relative mt-3 flex flex-wrap gap-1.5 text-xs">
          <span className={heroChip}>
            {profile.student.nisn ? `NISN ${profile.student.nisn}` : `NIS ${profile.student.nis}`}
          </span>
          {profile.activeClass && (
            <>
              <span className={heroChip}>Kelas {profile.activeClass.classroomName}</span>
              <span className={heroChip}>TA {profile.activeClass.academicYear}</span>
            </>
          )}
        </div>
      </section>

      <div
        className={`grid grid-cols-2 gap-3 empty:hidden [&>*:last-child:nth-child(odd)]:col-span-2 ${statCount === 3 ? 'lg:grid-cols-3 lg:[&>*:last-child:nth-child(odd)]:col-span-1' : ''}`}
      >
        {financeSummary && (
          <StatCard
            title="Tagihan SPP"
            value={hasDebt ? formatRupiah(financeSummary.totalUnpaid) : 'Lunas'}
            subtitle={
              hasDebt
                ? `${financeSummary.unpaidCount} tagihan${financeSummary.overdueCount ? ` · ${financeSummary.overdueCount} lewat tempo` : ''}`
                : 'Tidak ada tunggakan'
            }
            icon={Receipt}
            color={hasDebt ? 'rose' : 'emerald'}
            to="/portal/finance"
          />
        )}
        {attendanceSummary && (
          <StatCard
            title="Kehadiran bulan ini"
            value={pct !== null ? `${pct}%` : '—'}
            subtitle={`${attendanceSummary.PRESENT + attendanceSummary.LATE} hadir · ${attendanceSummary.SICK + attendanceSummary.PERMIT} izin/sakit · ${attendanceSummary.ABSENT} alpa`}
            icon={CalendarCheck2}
            color="blue"
            to="/portal/attendance"
          />
        )}
        {savingsSummary && (
          <StatCard
            title="Saldo tabungan"
            value={formatRupiah(savingsSummary.balance)}
            subtitle={savingsSummary.status === 'ACTIVE' ? 'Rekening aktif' : 'Rekening ditutup'}
            icon={PiggyBank}
            color="violet"
            to="/portal/savings"
          />
        )}
      </div>

      <PortalServices items={services} modules={profile.modules} />

      {showNews && (
        <section className="flex flex-col gap-3" aria-labelledby="announcements-heading">
          <div className="flex items-center justify-between px-1">
            <h2
              id="announcements-heading"
              className="flex items-center gap-2 text-sm font-semibold text-foreground/90"
            >
              <Megaphone className="size-4 text-primary/80" aria-hidden="true" />
              Pengumuman Sekolah
            </h2>
            {schoolSlug && (
              <Link
                to={`/site/${schoolSlug}/blog`}
                className="text-xs font-medium text-primary/90 hover:underline"
              >
                Lihat semua
              </Link>
            )}
          </div>

          {announcements.length === 0 ? (
            <Card size="sm" className={`${softCard} items-center py-10 text-center`}>
              <Megaphone className="size-6 text-muted-foreground/40" aria-hidden="true" />
              <p className="text-xs text-muted-foreground">Belum ada pengumuman terbaru.</p>
            </Card>
          ) : (
            <Card size="sm" className={`${softCard} gap-0 py-0`}>
              <ul className="divide-y divide-border/50">
                {announcements.map((post) => {
                  const content = (
                    <div className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/40">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          {post.isPinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-2xs font-medium text-amber-700">
                              <Pin className="size-2.5" aria-hidden="true" />
                              Penting
                            </span>
                          )}
                          {post.categoryName && (
                            <span className="font-medium text-primary/90">{post.categoryName}</span>
                          )}
                          {post.publishedAt && (
                            <span className="text-muted-foreground">
                              · {formatDateShort(post.publishedAt.slice(0, 10))}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 line-clamp-2 text-sm leading-snug font-medium">
                          {post.title}
                        </div>
                        {post.excerpt && (
                          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                            {post.excerpt}
                          </p>
                        )}
                      </div>
                      {schoolSlug && (
                        <ChevronRight
                          className="mt-1 size-4 shrink-0 text-muted-foreground/50"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );

                  return (
                    <li key={post.id}>
                      {schoolSlug ? (
                        <Link to={`/site/${schoolSlug}/blog/${post.slug}`} className="block">
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </section>
      )}
    </div>
  );
}
