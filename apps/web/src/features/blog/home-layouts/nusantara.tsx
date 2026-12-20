import { ArrowRight, Camera, GraduationCap, Newspaper } from 'lucide-react';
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
  STAT_COLS,
  resolveHeroSlides,
  type HomeLayoutProps,
} from './utils';

function NusantaraHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
        <span className="h-0.5 w-6 bg-sidebar-primary" aria-hidden="true" />
        <span>{eyebrow}</span>
      </div>
      <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight text-balance text-stone-900 sm:text-3xl">
        {title}
      </h2>
    </div>
  );
}

export function NusantaraHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const slides = resolveHeroSlides(website);
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const hasGallery = (website.gallery?.length ?? 0) > 0;

  return (
    <div className="bg-[#faf7f2] text-stone-900">
      <div
        aria-hidden="true"
        className="h-1.5 w-full bg-linear-to-r from-primary via-sidebar-primary to-primary"
      />
      <section id="beranda" className="border-b border-stone-200/80 bg-[#f4efe6]/70">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-10 lg:grid-cols-12 lg:py-16">
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-stone-300 bg-white/80 px-3.5 py-1 text-xs font-semibold tracking-wide text-primary uppercase">
              {stats.activeAcademicYear
                ? `TA ${stats.activeAcademicYear}`
                : website.tagline || school.name}
            </div>
            <h1 className="font-serif text-[clamp(2rem,6vw,3.35rem)] leading-[1.1] font-bold tracking-tight text-balance text-stone-950">
              {heroTitle}
            </h1>
            {website.heroSubtitle && (
              <p className="max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
                {website.heroSubtitle}
              </p>
            )}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
              {data.ppdbOpen && (
                <Button asChild size="lg" className="h-11 rounded-lg px-6 font-semibold">
                  <Link to={ppdbHref(school.slug)}>
                    <GraduationCap className="size-4" aria-hidden="true" />
                    Daftar SPMB Online
                  </Link>
                </Button>
              )}
              <Button
                asChild
                size="lg"
                variant={data.ppdbOpen ? 'outline' : 'default'}
                className="h-11 rounded-lg px-6"
              >
                <Link to={blogHref(school.slug)}>
                  <Newspaper className="size-4" aria-hidden="true" />
                  Berita &amp; Pengumuman
                </Link>
              </Button>
              {hasGallery && (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 rounded-lg bg-white/80 px-5"
                >
                  <Link to={`${siteBase(school.slug)}/galeri`}>
                    <Camera className="size-4" aria-hidden="true" />
                    Galeri
                  </Link>
                </Button>
              )}
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <div
              aria-hidden="true"
              className="absolute -right-2 -bottom-2 hidden size-full rounded-xl border border-sidebar-primary/50 bg-sidebar-primary/15 sm:block"
            />
            <HeroSlideshowCard
              slides={slides}
              schoolName={school.name}
              variant="editorial"
              aspectClassName="aspect-[16/10] sm:aspect-[4/3]"
              className="relative"
            />
          </div>
        </div>
      </section>

      {statItems.length > 0 && (
        <section
          aria-label={`Statistik ${terms.unit.toLowerCase()}`}
          className="border-b border-stone-200 bg-white"
        >
          <dl
            className={`mx-auto grid max-w-6xl grid-cols-2 divide-stone-200 sm:divide-x ${STAT_COLS[statItems.length]}`}
          >
            {statItems.map((item) => (
              <div key={item.key} className="flex flex-col-reverse gap-0.5 px-4 py-5 text-center">
                <dt className="text-xs font-medium tracking-wide text-stone-500 uppercase">
                  {item.label}
                </dt>
                <dd className="font-serif text-2xl font-bold text-primary tabular-nums sm:text-3xl">
                  {formatNumber(item.value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-12 md:gap-20 md:py-16">
        {hasPrincipal(data) && (
          <section
            id="sambutan"
            className="scroll-mt-24 rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs sm:p-10"
          >
            <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
              <div className="flex flex-col items-center gap-3 md:col-span-4">
                <PrincipalPhoto
                  url={website.principalPhotoUrl}
                  name={website.principalName || leader}
                  className="aspect-4/5 w-52 rounded-xl border border-stone-200 shadow-xs"
                />
                <div className="text-center">
                  <div className="font-serif text-base font-bold text-stone-900">
                    {website.principalName || leader}
                  </div>
                  <div className="text-xs text-stone-500">{leader}</div>
                </div>
              </div>
              <div className="flex flex-col gap-4 md:col-span-8">
                <NusantaraHeading
                  eyebrow={`Sambutan ${leader}`}
                  title={`Selamat Datang di ${school.name}`}
                />
                {website.principalMessage && (
                  <Paragraphs
                    text={website.principalMessage}
                    className="text-base leading-relaxed text-stone-600"
                  />
                )}
              </div>
            </div>
          </section>
        )}

        {hasVisionMission(data) && (
          <section id="visi-misi" className="scroll-mt-24 flex flex-col gap-6">
            <NusantaraHeading eyebrow="Arah & Nilai" title={`Visi & Misi ${terms.unit}`} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {website.vision && (
                <div className="flex flex-col justify-center rounded-2xl bg-sidebar p-7 text-white lg:col-span-5">
                  <div className="text-xs font-semibold tracking-widest text-sidebar-primary uppercase">
                    Visi
                  </div>
                  <blockquote className="mt-3 font-serif text-lg leading-relaxed text-pretty sm:text-xl">
                    “{website.vision}”
                  </blockquote>
                </div>
              )}
              {website.missions.length > 0 && (
                <div
                  className={`rounded-2xl border border-stone-200 bg-white p-7 ${
                    website.vision ? 'lg:col-span-7' : 'lg:col-span-12'
                  }`}
                >
                  <div className="text-xs font-semibold tracking-widest text-primary uppercase">
                    Misi
                  </div>
                  <ol className="mt-3 divide-y divide-stone-200">
                    {website.missions.map((m, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-4 py-3 text-sm text-stone-600 sm:text-base"
                      >
                        <span className="font-serif font-bold text-primary">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="leading-relaxed">{m}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </section>
        )}

        {highlights.length > 0 && (
          <section className="flex flex-col gap-6">
            <NusantaraHeading eyebrow="Keunggulan" title="Pilar Pendidikan Kami" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map((h, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={`${h.title}-${idx}`}
                    className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-5"
                  >
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif text-base font-bold text-stone-900">{h.title}</h3>
                    {h.description && (
                      <p className="text-sm leading-relaxed text-stone-600">{h.description}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {majors.length > 0 && (
          <section id="program" className="scroll-mt-24 flex flex-col gap-6">
            <NusantaraHeading eyebrow={terms.program} title={terms.program} />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((major) => (
                <article
                  key={major.code}
                  className="overflow-hidden rounded-xl border border-stone-200 bg-white"
                >
                  <CoverImage
                    src={major.imageUrl}
                    alt={major.name}
                    className="aspect-16/10 border-b border-stone-200"
                    fallback={
                      <div className="flex size-full items-center justify-center bg-stone-100 font-serif text-2xl font-bold text-primary/70">
                        {major.code}
                      </div>
                    }
                  />
                  <div className="flex flex-col gap-1.5 p-5">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {major.code}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-stone-900">{major.name}</h3>
                    {major.summary && (
                      <p className="line-clamp-3 text-sm text-stone-600">{major.summary}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section id="berita" className="scroll-mt-24 flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <NusantaraHeading eyebrow="Berita & Pengumuman" title="Kabar Terbaru Sekolah" />
            <Button asChild variant="outline" className="h-10 bg-white">
              <Link to={blogHref(school.slug)}>
                Semua Berita
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          {latestPosts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-stone-300 bg-white py-12 text-center text-sm text-stone-500">
              Belum ada berita yang dipublikasikan.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestPosts.slice(0, 6).map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white"
                >
                  <CoverImage
                    src={post.coverImageUrl}
                    alt={post.title}
                    className="aspect-16/10 border-b border-stone-200"
                  />
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <PostMeta post={post} className="text-stone-500" />
                    <h3 className="line-clamp-2 font-serif text-base font-bold text-stone-900">
                      <Link
                        to={postHref(school.slug, post.slug)}
                        className="hover:text-primary hover:underline"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    {post.excerpt && (
                      <p className="line-clamp-3 text-sm text-stone-600">{post.excerpt}</p>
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
