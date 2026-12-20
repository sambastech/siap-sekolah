import { ArrowRight, ArrowUpRight, GraduationCap, Newspaper } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import { leaderTitle } from '../site-terms';
import { CoverImage, Paragraphs, PostMeta, PrincipalPhoto } from './shared';
import {
  blogHref,
  buildStats,
  formatNumber,
  hasPrincipal,
  hasVisionMission,
  PILLAR_ICONS,
  postHref,
  ppdbHref,
  STAT_COLS,
  type HomeLayoutProps,
} from './utils';

function SectionHeading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div>
      <div className="text-xs font-bold tracking-[0.16em] text-primary uppercase">{kicker}</div>
      <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-balance text-slate-900 sm:text-3xl md:text-4xl">
        {title}
      </h2>
      <div className="mt-3 h-1 w-12 rounded-full bg-sidebar-primary" aria-hidden="true" />
    </div>
  );
}

export function GradientHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const [featuredPost, ...otherPosts] = latestPosts;

  return (
    <div className="bg-white text-slate-900">
      <section
        id="beranda"
        className="relative flex min-h-[520px] items-end overflow-hidden bg-sidebar text-white lg:min-h-[600px]"
      >
        {website.heroImageUrl && (
          <img
            src={website.heroImageUrl}
            alt={school.name}
            loading="eager"
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <div
          aria-hidden="true"
          className={
            website.heroImageUrl
              ? 'absolute inset-0 bg-linear-to-t from-slate-950/95 via-slate-950/50 to-slate-950/15'
              : 'absolute inset-0 bg-linear-to-br from-sidebar via-sidebar to-slate-950'
          }
        />
        <div className="relative mx-auto w-full max-w-6xl px-4 pt-24 pb-12 lg:pb-16">
          <div className="flex max-w-3xl flex-col gap-4">
            <div className="inline-flex w-fit items-center gap-2 border-l-4 border-sidebar-primary pl-3 text-xs font-semibold tracking-[0.16em] text-sidebar-primary uppercase">
              {stats.activeAcademicYear
                ? `Tahun Ajaran ${stats.activeAcademicYear}`
                : website.tagline || school.name}
            </div>
            <h1 className="text-3xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.4rem]">
              {heroTitle}
            </h1>
            {website.heroSubtitle && (
              <p className="max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                {website.heroSubtitle}
              </p>
            )}
          </div>
        </div>
      </section>

      <section aria-label="Akses cepat" className="border-b border-slate-200 bg-sidebar text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {data.ppdbOpen ? (
            <Link
              to={ppdbHref(school.slug)}
              className="group flex items-center justify-between gap-4 bg-sidebar-primary px-6 py-5 text-sidebar-primary-foreground transition-colors hover:bg-sidebar-primary/90"
            >
              <div>
                <div className="text-[11px] font-bold tracking-widest uppercase opacity-80">
                  Penerimaan Baru
                </div>
                <div className="mt-0.5 text-base font-bold">Daftar SPMB Online</div>
              </div>
              <GraduationCap className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          ) : (
            <a
              href="#profil"
              className="group flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-white/5"
            >
              <div>
                <div className="text-[11px] font-bold tracking-widest text-sidebar-primary uppercase">
                  Institusi
                </div>
                <div className="mt-0.5 text-base font-bold">Profil &amp; Sambutan</div>
              </div>
              <ArrowUpRight className="size-5 shrink-0 text-white/70" aria-hidden="true" />
            </a>
          )}
          <a
            href={majors.length > 0 ? '#program' : '#profil'}
            className="group flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-white/5"
          >
            <div>
              <div className="text-[11px] font-bold tracking-widest text-sidebar-primary uppercase">
                Akademik
              </div>
              <div className="mt-0.5 text-base font-bold">
                {majors.length > 0 ? `${majors.length} ${terms.program}` : 'Visi & Misi'}
              </div>
            </div>
            <ArrowRight
              className="size-5 shrink-0 text-white/70 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </a>
          <Link
            to={blogHref(school.slug)}
            className="group flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:bg-white/5"
          >
            <div>
              <div className="text-[11px] font-bold tracking-widest text-sidebar-primary uppercase">
                Publikasi
              </div>
              <div className="mt-0.5 text-base font-bold">Berita &amp; Pengumuman</div>
            </div>
            <ArrowUpRight className="size-5 shrink-0 text-white/70" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {statItems.length > 0 && (
        <section
          aria-label={`Data ${terms.unit.toLowerCase()}`}
          className="border-b border-slate-200 bg-slate-50"
        >
          <dl
            className={`mx-auto grid max-w-6xl grid-cols-2 divide-x divide-y divide-slate-200 sm:divide-y-0 ${STAT_COLS[statItems.length]}`}
          >
            {statItems.map((item) => (
              <div key={item.label} className="px-5 py-6 text-center sm:text-left">
                <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  {item.label}
                </dt>
                <dd className="mt-1 text-2xl font-bold tracking-tight text-sidebar tabular-nums sm:text-3xl">
                  {formatNumber(item.value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="mx-auto max-w-6xl space-y-20 px-4 py-16 md:py-20">
        <section id="berita" className="scroll-mt-24 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading kicker="Publikasi" title="Berita & Pengumuman Terbaru" />
            <Link
              to={blogHref(school.slug)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Semua berita
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          {latestPosts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              Belum ada berita yang dipublikasikan.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {featuredPost && (
                <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-7">
                  <Link to={postHref(school.slug, featuredPost.slug)} className="block">
                    <CoverImage
                      src={featuredPost.coverImageUrl}
                      alt={featuredPost.title}
                      className="aspect-16/10"
                      fallback={
                        <div className="flex size-full items-center justify-center bg-slate-100">
                          <Newspaper className="size-10 text-slate-400" aria-hidden="true" />
                        </div>
                      }
                    />
                  </Link>
                  <div className="flex flex-1 flex-col gap-2.5 p-6">
                    <PostMeta post={featuredPost} />
                    <h3 className="text-xl leading-snug font-bold text-slate-900">
                      <Link
                        to={postHref(school.slug, featuredPost.slug)}
                        className="hover:text-primary hover:underline"
                      >
                        {featuredPost.title}
                      </Link>
                    </h3>
                    {featuredPost.excerpt && (
                      <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {featuredPost.excerpt}
                      </p>
                    )}
                  </div>
                </article>
              )}

              <div className="flex flex-col divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white lg:col-span-5">
                {otherPosts.slice(0, 4).map((post) => (
                  <article key={post.id} className="p-5 transition-colors hover:bg-slate-50">
                    <PostMeta post={post} />
                    <h3 className="mt-1.5 line-clamp-2 text-base leading-snug font-bold text-slate-900">
                      <Link
                        to={postHref(school.slug, post.slug)}
                        className="hover:text-primary hover:underline"
                      >
                        {post.title}
                      </Link>
                    </h3>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>

        {majors.length > 0 && (
          <section id="program" className="scroll-mt-24 space-y-8">
            <SectionHeading kicker="Akademik" title="Program & Kompetensi Keahlian" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((major) => (
                <div
                  key={major.code}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md"
                >
                  {major.imageUrl && (
                    <CoverImage src={major.imageUrl} alt={major.name} className="aspect-16/10" />
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <span className="w-fit rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-primary">
                      {major.code}
                    </span>
                    <h3 className="mt-2.5 text-lg font-bold text-slate-900">{major.name}</h3>
                    {major.summary && (
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                        {major.summary}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {hasPrincipal(data) && (
          <section
            id="profil"
            className="grid scroll-mt-24 grid-cols-1 items-center gap-10 md:grid-cols-12"
          >
            <div className="md:col-span-4">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <PrincipalPhoto
                  url={website.principalPhotoUrl}
                  name={website.principalName}
                  className="aspect-4/5 w-full"
                />
              </div>
            </div>
            <div className="space-y-4 md:col-span-8">
              <SectionHeading kicker="Sambutan Pimpinan" title={leader} />
              <div className="space-y-3 text-base leading-relaxed text-slate-600">
                <Paragraphs text={website.principalMessage} />
              </div>
              {website.principalName && (
                <div className="border-t border-slate-200 pt-4">
                  <div className="font-bold text-slate-900">{website.principalName}</div>
                  <div className="text-sm text-slate-500">
                    {leader} · {school.name}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {hasVisionMission(data) && (
          <section className="grid grid-cols-1 gap-6 rounded-xl border border-slate-200 bg-slate-50 p-6 md:grid-cols-12 md:p-10">
            <div className="space-y-3 md:col-span-5">
              <SectionHeading kicker="Visi Institusi" title="Arah & Tujuan" />
              <p className="text-base leading-relaxed font-medium text-slate-800">
                {website.vision}
              </p>
            </div>
            <div className="md:col-span-7">
              <div className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
                Misi {terms.unit}
              </div>
              <ol className="mt-4 space-y-3">
                {website.missions.map((m, idx) => (
                  <li
                    key={m}
                    className="flex gap-3 text-sm leading-relaxed text-slate-700 sm:text-base"
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-sidebar text-xs font-bold text-white">
                      {idx + 1}
                    </span>
                    <span>{m}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {highlights.length > 0 && (
          <section className="space-y-8">
            <SectionHeading kicker="Keunggulan" title={`Mengapa Memilih ${school.name}`} />
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {highlights.map((item, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-primary/40"
                  >
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                    {item.description && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {data.ppdbOpen && (
          <section className="rounded-xl bg-sidebar px-6 py-10 text-white sm:px-10 md:py-12">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <div className="text-xs font-bold tracking-[0.16em] text-sidebar-primary uppercase">
                  Penerimaan Murid Baru
                </div>
                <h2 className="mt-1.5 text-2xl font-bold sm:text-3xl">
                  SPMB {stats.activeAcademicYear ? `Tahun Ajaran ${stats.activeAcademicYear}` : ''}{' '}
                  Telah Dibuka
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Daftar secara online, lengkapi berkas, dan pantau hasil seleksi langsung melalui
                  portal resmi {school.name}.
                </p>
              </div>
              <Button
                asChild
                size="lg"
                className="h-11 rounded-lg bg-sidebar-primary px-6 font-semibold text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
              >
                <Link to={ppdbHref(school.slug)}>
                  Daftar Sekarang
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
