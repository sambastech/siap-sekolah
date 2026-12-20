import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';

import { HeroSlideshowCard } from '../components/hero-slideshow-card';
import { leaderTitle } from '../site-terms';
import { Paragraphs, PostMeta, PrincipalPhoto } from './shared';
import {
  blogHref,
  buildStats,
  formatNumber,
  hasPrincipal,
  hasVisionMission,
  postHref,
  ppdbHref,
  resolveHeroSlides,
  STAT_COLS,
  type HomeLayoutProps,
} from './utils';

function Label({ index, children }: { index: string; children: string }) {
  return (
    <h2 className="flex items-baseline gap-3 text-xs font-normal tracking-widest text-muted-foreground uppercase">
      <span className="font-mono text-primary">{index}</span>
      <span>{children}</span>
    </h2>
  );
}

export function MinimalHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  let n = 0;
  const next = () => String(++n).padStart(2, '0');

  return (
    <div className="bg-white">
      <section id="beranda" className="mx-auto max-w-5xl px-4 pt-16 pb-10 md:pt-28">
        <p className="text-sm text-muted-foreground">{website.tagline || school.name}</p>
        <h1 className="mt-4 max-w-4xl text-[clamp(2.25rem,8vw,4.5rem)] leading-[1.02] font-semibold tracking-tight text-balance">
          {heroTitle}
        </h1>
        {website.heroSubtitle && (
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {website.heroSubtitle}
          </p>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-medium">
          {data.ppdbOpen && (
            <Link
              to={ppdbHref(school.slug)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-6 text-background hover:bg-foreground/85"
            >
              Daftar SPMB
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
          <Link
            to={blogHref(school.slug)}
            className="inline-flex min-h-11 items-center gap-1 underline decoration-foreground/30 underline-offset-4 hover:decoration-primary"
          >
            Berita terbaru
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        {resolveHeroSlides(website).length > 0 && (
          <HeroSlideshowCard
            slides={resolveHeroSlides(website)}
            schoolName={school.name}
            variant="wide"
            aspectClassName="aspect-[16/10] sm:aspect-21/9"
            className="mt-10"
          />
        )}
      </section>

      {statItems.length > 0 && (
        <section aria-label={`Data ${terms.unit.toLowerCase()}`} className="mx-auto max-w-5xl px-4">
          <dl
            className={`grid grid-cols-2 border-y border-foreground/10 ${STAT_COLS[statItems.length]}`}
          >
            {statItems.map((item) => (
              <div key={item.key} className="flex flex-col-reverse gap-1 py-6 pr-4">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="text-3xl font-light tracking-tight tabular-nums sm:text-4xl">
                  {formatNumber(item.value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <main className="mx-auto flex w-full max-w-5xl flex-col px-4">
        {hasPrincipal(data) && (
          <section
            id="sambutan"
            className="grid scroll-mt-24 grid-cols-1 gap-8 border-b border-foreground/10 py-16 md:grid-cols-12 md:py-24"
          >
            <div className="md:col-span-4">
              <Label index={next()}>{`Sambutan ${leader}`}</Label>
              <PrincipalPhoto
                url={website.principalPhotoUrl}
                name={website.principalName || leader}
                className="mt-6 aspect-square w-40 rounded-full"
              />
              <div className="mt-4 text-sm font-medium">{website.principalName || leader}</div>
              <div className="text-xs text-muted-foreground">{leader}</div>
            </div>
            {website.principalMessage && (
              <Paragraphs
                text={website.principalMessage}
                className="text-lg leading-relaxed text-foreground/80 md:col-span-8"
              />
            )}
          </section>
        )}

        {hasVisionMission(data) && (
          <section
            id="visi-misi"
            className="grid scroll-mt-24 grid-cols-1 gap-8 border-b border-foreground/10 py-16 md:grid-cols-12 md:py-24"
          >
            <div className="md:col-span-4">
              <Label index={next()}>Visi &amp; Misi</Label>
            </div>
            <div className="flex flex-col gap-10 md:col-span-8">
              {website.vision && (
                <p className="text-2xl leading-snug font-medium tracking-tight text-pretty sm:text-3xl">
                  {website.vision}
                </p>
              )}
              {website.missions.length > 0 && (
                <ol className="flex flex-col">
                  {website.missions.map((m, idx) => (
                    <li
                      key={idx}
                      className="flex gap-6 border-t border-foreground/10 py-4 text-base leading-relaxed text-foreground/80"
                    >
                      <span className="font-mono text-sm text-muted-foreground tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 wrap-break-word">{m}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        )}

        {majors.length > 0 && (
          <section
            id="program"
            className="scroll-mt-24 border-b border-foreground/10 py-16 md:py-24"
          >
            <Label index={next()}>{terms.program}</Label>
            <p className="mt-4 max-w-xl text-muted-foreground">{terms.programDescription}</p>
            <ul className="mt-10 flex flex-col">
              {majors.map((major) => (
                <li
                  key={major.code}
                  className="grid grid-cols-1 gap-2 border-t border-foreground/10 py-6 sm:grid-cols-12 sm:gap-6"
                >
                  <span className="font-mono text-sm text-primary sm:col-span-2">{major.code}</span>
                  <h3 className="text-xl font-medium tracking-tight sm:col-span-4">{major.name}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-6">
                    {major.summary}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {highlights.length > 0 && (
          <section className="border-b border-foreground/10 py-16 md:py-24">
            <Label index={next()}>Keunggulan</Label>
            <div className="mt-10 grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2">
              {highlights.map((h, idx) => (
                <div key={`${h.title}-${idx}`} className="border-l-2 border-primary pl-5">
                  <h3 className="text-lg font-medium">{h.title}</h3>
                  {h.description && (
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {h.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="berita" className="scroll-mt-24 py-16 md:py-24">
          <div className="flex items-end justify-between gap-4">
            <Label index={next()}>Berita</Label>
            <Link
              to={blogHref(school.slug)}
              className="inline-flex min-h-11 items-center gap-1 text-sm underline underline-offset-4"
            >
              Semua berita
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {latestPosts.length === 0 ? (
            <p className="mt-8 text-sm text-muted-foreground">
              Belum ada berita yang dipublikasikan.
            </p>
          ) : (
            <ul className="mt-8 flex flex-col">
              {latestPosts.slice(0, 5).map((post) => (
                <li key={post.id} className="border-t border-foreground/10">
                  <Link
                    to={postHref(school.slug, post.slug)}
                    className="group grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:items-baseline sm:gap-6"
                  >
                    <PostMeta post={post} className="text-muted-foreground sm:col-span-3" />
                    <h3 className="text-lg leading-snug font-medium group-hover:text-primary sm:col-span-8">
                      {post.title}
                    </h3>
                    <ArrowUpRight
                      className="hidden size-4 justify-self-end text-muted-foreground group-hover:text-primary sm:block"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {data.ppdbOpen && (
          <section className="mb-16 flex flex-col items-start gap-6 border-t-2 border-foreground pt-10 md:flex-row md:items-end md:justify-between">
            <h2 className="max-w-xl text-3xl font-semibold tracking-tight text-balance">
              Penerimaan Murid Baru{' '}
              {stats.activeAcademicYear ? `TA ${stats.activeAcademicYear}` : ''} telah dibuka.
            </h2>
            <Link
              to={ppdbHref(school.slug)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background hover:bg-foreground/85"
            >
              Daftar sekarang
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
