import { ArrowRight, Award, Camera, GraduationCap, Newspaper, Sparkles } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { siteBase } from '@/lib/site-host';

import { HeroSlideshowCard } from '../components/hero-slideshow-card';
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
  resolveHeroSlides,
  type HomeLayoutProps,
} from './utils';

function BentoHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
        <Sparkles className="size-3" aria-hidden="true" />
        {eyebrow}
      </span>
      <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{title}</h2>
    </div>
  );
}

export function BentoHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const slides = resolveHeroSlides(website);
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const hasGallery = (website.gallery?.length ?? 0) > 0;

  return (
    <div className="bg-slate-50/70">
      <section id="beranda" className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 pt-8 pb-12 lg:grid-cols-12 lg:gap-10 lg:pt-12 lg:pb-16">
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-semibold text-primary">
                <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                {stats.activeAcademicYear
                  ? `Tahun Ajaran ${stats.activeAcademicYear}`
                  : website.tagline || school.name}
              </span>
              {website.accreditation && (
                <span className="rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  Akreditasi {website.accreditation}
                </span>
              )}
            </div>

            <h1 className="text-[clamp(2rem,6vw,3.25rem)] leading-[1.08] font-extrabold tracking-tight text-balance text-slate-950">
              {heroTitle}
            </h1>

            {website.heroSubtitle && (
              <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
                {website.heroSubtitle}
              </p>
            )}

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap">
              {data.ppdbOpen && (
                <Button asChild size="lg" className="h-11 rounded-xl px-5 font-semibold shadow-sm">
                  <Link to={ppdbHref(school.slug)}>
                    <GraduationCap className="size-4" aria-hidden="true" />
                    Daftar SPMB
                  </Link>
                </Button>
              )}
              {hasGallery && (
                <Button
                  asChild
                  size="lg"
                  variant={data.ppdbOpen ? 'outline' : 'default'}
                  className="h-11 rounded-xl px-5 font-semibold"
                >
                  <Link to={`${siteBase(school.slug)}/galeri`}>
                    <Camera className="size-4" aria-hidden="true" />
                    Galeri Sekolah
                  </Link>
                </Button>
              )}
              <Button asChild size="lg" variant="outline" className="h-11 rounded-xl px-5">
                <Link to={blogHref(school.slug)}>
                  <Newspaper className="size-4" aria-hidden="true" />
                  Berita Terbaru
                </Link>
              </Button>
            </div>

            {statItems.length > 0 && (
              <dl className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-3">
                {statItems.slice(0, 3).map((s) => (
                  <div
                    key={s.key}
                    className="flex flex-col-reverse rounded-xl border border-slate-200/90 bg-slate-50/80 px-3.5 py-3"
                  >
                    <dt className="text-xs font-medium text-slate-500">{s.label}</dt>
                    <dd className="text-xl font-extrabold tracking-tight text-primary tabular-nums sm:text-2xl">
                      {formatNumber(s.value)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div className="lg:col-span-7">
            <HeroSlideshowCard
              slides={slides}
              schoolName={school.name}
              variant="card"
              aspectClassName="aspect-[4/3] sm:aspect-[16/10]"
              showThumbs
            />
          </div>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-12 md:gap-20 md:py-16">
        {highlights.length > 0 && (
          <section className="flex flex-col gap-6">
            <BentoHeading eyebrow="Keunggulan" title={`Mengapa Memilih ${school.name}?`} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map((item, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                const isLead = idx === 0;
                return (
                  <div
                    key={`${item.title}-${idx}`}
                    className={
                      isLead
                        ? 'flex flex-col justify-between gap-4 rounded-2xl bg-primary p-6 text-primary-foreground shadow-sm sm:col-span-2 lg:col-span-1'
                        : 'flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs'
                    }
                  >
                    <div
                      className={
                        isLead
                          ? 'flex size-10 items-center justify-center rounded-xl bg-white/15'
                          : 'flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary'
                      }
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold">{item.title}</h3>
                      {item.description && (
                        <p
                          className={
                            isLead
                              ? 'mt-1.5 text-sm leading-relaxed text-primary-foreground/85'
                              : 'mt-1.5 text-sm leading-relaxed text-slate-600'
                          }
                        >
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {(hasPrincipal(data) || hasVisionMission(data)) && (
          <section id="sambutan" className="scroll-mt-24 flex flex-col gap-6">
            <BentoHeading eyebrow="Profil Sekolah" title={`Mengenal ${school.name}`} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {hasPrincipal(data) && (
                <div className="flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8 lg:col-span-6">
                  <div className="flex items-center gap-4">
                    <PrincipalPhoto
                      url={website.principalPhotoUrl}
                      name={website.principalName || leader}
                      className="size-16 shrink-0 rounded-2xl border"
                      iconClassName="size-8"
                    />
                    <div>
                      <div className="text-xs font-semibold tracking-wider text-primary uppercase">
                        Sambutan {leader}
                      </div>
                      <div className="text-base font-bold text-slate-900">
                        {website.principalName || leader}
                      </div>
                    </div>
                  </div>
                  {website.principalMessage && (
                    <Paragraphs
                      text={website.principalMessage}
                      className="text-sm leading-relaxed text-slate-600 sm:text-base"
                    />
                  )}
                </div>
              )}

              {hasVisionMission(data) && (
                <div
                  id="visi-misi"
                  className={`flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8 ${
                    hasPrincipal(data) ? 'lg:col-span-6' : 'lg:col-span-12'
                  }`}
                >
                  {website.vision && (
                    <div className="rounded-xl bg-sidebar p-5 text-white">
                      <div className="flex items-center gap-1.5 text-xs font-semibold tracking-widest text-sidebar-primary uppercase">
                        <Award className="size-3.5" aria-hidden="true" />
                        Visi Sekolah
                      </div>
                      <blockquote className="mt-2 text-base leading-relaxed font-medium text-pretty">
                        “{website.vision}”
                      </blockquote>
                    </div>
                  )}
                  {website.missions.length > 0 && (
                    <div>
                      <div className="text-xs font-semibold tracking-widest text-primary uppercase">
                        Misi Sekolah
                      </div>
                      <ol className="mt-2.5 space-y-2.5">
                        {website.missions.map((m, idx) => (
                          <li key={idx} className="flex items-start gap-3 text-sm text-slate-600">
                            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[11px] font-bold text-primary">
                              {idx + 1}
                            </span>
                            <span className="leading-relaxed">{m}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {majors.length > 0 && (
          <section id="program" className="scroll-mt-24 flex flex-col gap-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <BentoHeading eyebrow={`${majors.length} Program`} title={terms.program} />
              <p className="max-w-md text-sm text-slate-500">{terms.programDescription}</p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((major) => (
                <article
                  key={major.code}
                  className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <CoverImage
                    src={major.imageUrl}
                    alt={major.name}
                    className="aspect-16/10 border-b"
                    imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                    fallback={
                      <div className="flex size-full items-center justify-center bg-linear-to-br from-primary/15 to-sidebar-primary/20">
                        <span className="font-mono text-2xl font-bold text-primary/70">
                          {major.code}
                        </span>
                      </div>
                    }
                  />
                  <div className="flex flex-col gap-1.5 p-5">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {major.code}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{major.name}</h3>
                    {major.summary && (
                      <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {major.summary}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section id="berita" className="scroll-mt-24 flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <BentoHeading eyebrow="Kabar Sekolah" title="Berita & Pengumuman Terbaru" />
            <Button asChild variant="outline" className="h-10 rounded-full px-5">
              <Link to={blogHref(school.slug)}>
                Semua Berita
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          {latestPosts.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-white py-12 text-center text-sm text-muted-foreground">
              Belum ada berita yang dipublikasikan.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestPosts.slice(0, 6).map((post) => (
                <article
                  key={post.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-shadow hover:shadow-md"
                >
                  <CoverImage
                    src={post.coverImageUrl}
                    alt={post.title}
                    className="aspect-16/10 border-b"
                    imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                  />
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <PostMeta post={post} className="text-slate-500" />
                    <h3 className="line-clamp-2 text-base font-bold text-slate-900">
                      <Link
                        to={postHref(school.slug, post.slug)}
                        className="hover:text-primary hover:underline"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    {post.excerpt && (
                      <p className="line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {post.excerpt}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
