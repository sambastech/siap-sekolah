import { ArrowRight, GraduationCap, Newspaper } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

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
  STAT_COLS,
  resolveHeroSlides,
  type HomeLayoutProps,
} from './utils';

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
        <span className="h-0.5 w-6 bg-sidebar-primary" aria-hidden="true" />
        {eyebrow}
      </div>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{title}</h2>
    </div>
  );
}

export function ClassicHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts, categories } = data;
  const slides = resolveHeroSlides(website);
  const [featuredPost, ...otherPosts] = latestPosts;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);

  return (
    <>
      <section id="beranda" className="relative overflow-hidden bg-sidebar text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_55%)]"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-4 py-12 lg:grid-cols-12 lg:gap-10 lg:py-16">
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold tracking-widest text-white/90 uppercase">
              <span className="h-0.5 w-8 bg-sidebar-primary" aria-hidden="true" />
              <span>{website.tagline || school.name}</span>
            </div>

            <h1 className="text-[clamp(1.875rem,7vw,2.5rem)] leading-tight font-bold tracking-tight text-balance sm:text-5xl lg:leading-[1.08]">
              {heroTitle}
            </h1>

            {website.heroSubtitle && (
              <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                {website.heroSubtitle}
              </p>
            )}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
              {data.ppdbOpen && (
                <Button
                  asChild
                  size="lg"
                  className="h-11 bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                >
                  <Link to={ppdbHref(school.slug)}>
                    <GraduationCap className="size-4" aria-hidden="true" />
                    Daftar SPMB Online
                  </Link>
                </Button>
              )}
              <Button asChild size="lg" className="h-11 bg-white text-slate-950 hover:bg-white/90">
                <Link to={blogHref(school.slug)}>
                  <Newspaper className="size-4" aria-hidden="true" />
                  Berita &amp; Pengumuman
                </Link>
              </Button>
              {hasPrincipal(data) && (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 border-white/40 bg-black/20 text-white backdrop-blur-xs hover:bg-white/15 hover:text-white"
                >
                  <a href="#sambutan">
                    Sambutan {leader}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroSlideshowCard
              slides={slides}
              schoolName={school.name}
              variant="card"
              aspectClassName="aspect-[16/10] sm:aspect-[4/3]"
            />
          </div>
        </div>
      </section>

      {statItems.length > 0 && (
        <section aria-label={`Data ${terms.unit.toLowerCase()}`} className="border-b bg-card">
          <dl
            className={`mx-auto grid max-w-6xl grid-cols-2 gap-px bg-border ${STAT_COLS[statItems.length]}`}
          >
            {statItems.map((item) => (
              <div
                key={item.key}
                className="flex flex-col-reverse gap-0.5 bg-card px-4 py-5 sm:px-6"
              >
                <dt className="text-sm font-medium text-muted-foreground">{item.label}</dt>
                <dd className="text-2xl font-bold tracking-tight text-primary tabular-nums sm:text-3xl">
                  {formatNumber(item.value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-4 py-12 md:gap-20 md:py-16">
        {hasPrincipal(data) && (
          <section id="sambutan" className="scroll-mt-24">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-12">
              <div className="flex flex-col items-center gap-4 md:col-span-4">
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute -right-3 -bottom-3 size-full rounded-2xl bg-sidebar-primary/30"
                  />
                  <PrincipalPhoto
                    url={website.principalPhotoUrl}
                    name={website.principalName || leader}
                    className="relative aspect-4/5 w-56 rounded-2xl border shadow-sm sm:w-64"
                  />
                </div>
                <div className="pt-2 text-center">
                  <div className="text-base font-bold">{website.principalName || leader}</div>
                  <div className="mt-0.5 text-sm text-muted-foreground">
                    {leader} {school.name}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-5 md:col-span-8">
                <SectionHeading
                  eyebrow={`Sambutan ${leader}`}
                  title={`Selamat Datang di ${school.name}`}
                />
                {website.principalMessage && (
                  <Paragraphs
                    text={website.principalMessage}
                    className="max-w-prose text-base leading-relaxed text-muted-foreground"
                  />
                )}
              </div>
            </div>
          </section>
        )}

        {hasVisionMission(data) && (
          <section id="visi-misi" className="scroll-mt-24 flex flex-col gap-6">
            <SectionHeading eyebrow="Arah Pendidikan" title={`Visi & Misi ${terms.unit}`} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {website.vision && (
                <div
                  className={`flex flex-col justify-center gap-3 rounded-2xl bg-sidebar p-6 text-white sm:p-8 ${
                    website.missions.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
                  }`}
                >
                  <div className="text-xs font-semibold tracking-widest text-sidebar-primary uppercase">
                    Visi
                  </div>
                  <blockquote className="text-lg leading-relaxed font-medium text-pretty sm:text-xl">
                    “{website.vision}”
                  </blockquote>
                </div>
              )}
              {website.missions.length > 0 && (
                <div
                  className={`rounded-2xl border bg-card p-6 sm:p-8 ${
                    website.vision ? 'lg:col-span-7' : 'lg:col-span-12'
                  }`}
                >
                  <div className="text-xs font-semibold tracking-widest text-primary uppercase">
                    Misi
                  </div>
                  <ol className="mt-3 divide-y">
                    {website.missions.map((m, idx) => (
                      <li key={idx} className="flex items-start gap-4 py-3 last:pb-0">
                        <span className="font-mono text-sm font-semibold text-primary tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 text-base leading-relaxed wrap-break-word text-muted-foreground">
                          {m}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </section>
        )}

        {majors.length > 0 && (
          <section id="program" className="scroll-mt-24 flex flex-col gap-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading eyebrow={`${majors.length} ${terms.program}`} title={terms.program} />
              <p className="max-w-md text-sm text-muted-foreground">{terms.programDescription}</p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((major) => (
                <article
                  key={major.code}
                  className="group overflow-hidden rounded-2xl border bg-card transition-colors hover:border-primary/50"
                >
                  <CoverImage
                    src={major.imageUrl}
                    alt={major.name}
                    className="aspect-16/10 border-b"
                    imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                    fallback={
                      <div className="flex size-full items-center justify-center bg-linear-to-br from-primary/15 to-muted">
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
                    <h3 className="text-base leading-snug font-semibold">{major.name}</h3>
                    {major.summary && (
                      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {major.summary}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {highlights.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionHeading eyebrow="Keunggulan" title={`Mengapa Memilih ${school.name}?`} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map((pillar, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={`${pillar.title}-${idx}`}
                    className="flex flex-col gap-3 rounded-2xl border bg-card p-6"
                  >
                    <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold">{pillar.title}</h3>
                    {pillar.description && (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {pillar.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading eyebrow="Kabar Terkini" title="Berita & Kegiatan Terbaru" />
            <div className="flex flex-wrap items-center gap-2">
              {categories.slice(0, 4).map((cat) => (
                <Button key={cat.slug} asChild variant="outline" size="sm">
                  <Link to={blogHref(school.slug, cat.slug)}>{cat.name}</Link>
                </Button>
              ))}
              <Button asChild size="sm">
                <Link to={blogHref(school.slug)}>
                  Semua berita
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          {latestPosts.length === 0 ? (
            <p className="rounded-2xl border border-dashed py-12 text-center text-sm text-muted-foreground">
              Belum ada berita yang dipublikasikan.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {featuredPost && (
                <article className="group flex flex-col overflow-hidden rounded-2xl border bg-card lg:col-span-7">
                  <CoverImage
                    src={featuredPost.coverImageUrl}
                    alt={featuredPost.title}
                    className="aspect-video border-b"
                    imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                  />
                  <div className="flex flex-col gap-3 p-6">
                    <PostMeta
                      post={featuredPost}
                      className="text-muted-foreground [&>span:first-child]:text-primary"
                    />
                    <h3 className="text-xl leading-snug font-bold sm:text-2xl">
                      <Link
                        to={postHref(school.slug, featuredPost.slug)}
                        className="hover:text-primary hover:underline"
                      >
                        {featuredPost.title}
                      </Link>
                    </h3>
                    {featuredPost.excerpt && (
                      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {featuredPost.excerpt}
                      </p>
                    )}
                  </div>
                </article>
              )}

              {otherPosts.length > 0 && (
                <div className="flex flex-col divide-y rounded-2xl border bg-card lg:col-span-5">
                  {otherPosts.slice(0, 4).map((post) => (
                    <article key={post.id} className="group flex gap-4 p-4">
                      <CoverImage
                        src={post.coverImageUrl}
                        alt=""
                        className="aspect-4/3 w-24 shrink-0 rounded-lg sm:w-28"
                      />
                      <div className="flex min-w-0 flex-col gap-1">
                        <PostMeta post={post} className="text-muted-foreground" />
                        <h3 className="line-clamp-3 text-sm leading-snug font-semibold">
                          <Link
                            to={postHref(school.slug, post.slug)}
                            className="hover:text-primary hover:underline"
                          >
                            {post.title}
                          </Link>
                        </h3>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {data.ppdbOpen && (
          <section className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-sidebar p-6 text-white sm:p-10 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-xl font-bold sm:text-2xl">
                Penerimaan Murid Baru{' '}
                {stats.activeAcademicYear ? `TA ${stats.activeAcademicYear}` : ''}
              </h2>
              <p className="mt-1.5 text-sm text-white/80 sm:text-base">
                Daftar secara online, unggah berkas, dan pantau status seleksi dari mana saja.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="h-11 w-full shrink-0 bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 md:w-auto"
            >
              <Link to={ppdbHref(school.slug)}>
                Daftar Sekarang
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </section>
        )}
      </main>
    </>
  );
}
