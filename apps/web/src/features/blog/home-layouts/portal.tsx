import { ArrowRight, GraduationCap } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import { HeroSlideshowCard } from '../components/hero-slideshow-card';
import { leaderTitle } from '../site-terms';
import { CoverImage, PostMeta, PrincipalPhoto } from './shared';
import {
  blogHref,
  buildStats,
  formatNumber,
  hasPrincipal,
  hasVisionMission,
  PILLAR_ICONS,
  postHref,
  ppdbHref,
  splitParagraphs,
  STAT_COLS,
  resolveHeroSlides,
  type HomeLayoutProps,
} from './utils';

function Rubric({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 border-b-2 border-foreground pb-1.5">
      <h2 className="font-serif text-xl font-black tracking-tight uppercase">{title}</h2>
      {action}
    </div>
  );
}

export function PortalHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, majors, latestPosts, categories } = data;
  const [lead, ...rest] = latestPosts;
  const recentList = rest.slice(0, 4);
  const secondary = rest.slice(4, 7);
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const paragraphs = splitParagraphs(website.principalMessage);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-4 py-8 md:py-10">
      <section id="beranda" aria-labelledby="judul-halaman" className="flex flex-col gap-6">
        <div className="flex flex-col items-start justify-between gap-3 border-b pb-4 sm:flex-row sm:items-end">
          <div>
            <h1
              id="judul-halaman"
              className="font-serif text-3xl leading-tight font-black text-balance sm:text-4xl"
            >
              {heroTitle}
            </h1>
            {website.heroSubtitle && (
              <p className="mt-1 max-w-2xl text-muted-foreground">{website.heroSubtitle}</p>
            )}
          </div>
          {data.ppdbOpen && (
            <Button asChild className="h-11 shrink-0 rounded-none">
              <Link to={ppdbHref(school.slug)}>
                <GraduationCap className="size-4" aria-hidden="true" />
                SPMB Online Dibuka
              </Link>
            </Button>
          )}
        </div>
        {resolveHeroSlides(website).length > 0 && (
          <HeroSlideshowCard
            slides={resolveHeroSlides(website)}
            schoolName={school.name}
            variant="sharp"
            aspectClassName="aspect-[16/10] sm:aspect-21/9"
          />
        )}
        {statItems.length > 0 && (
          <dl
            aria-label="Dalam angka"
            className={`grid grid-cols-2 border-y-4 border-double border-foreground/70 ${STAT_COLS[statItems.length]}`}
          >
            {statItems.map((s) => (
              <div
                key={s.key}
                className="flex flex-col-reverse gap-0.5 px-3 py-3 text-center sm:px-4 sm:not-last:border-r"
              >
                <dt className="text-xs tracking-wide text-muted-foreground uppercase">{s.label}</dt>
                <dd className="font-serif text-2xl font-black tabular-nums sm:text-3xl">
                  {formatNumber(s.value)}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section
        id="berita"
        aria-labelledby="judul-berita"
        className="scroll-mt-24 flex flex-col gap-6"
      >
        <div className="flex items-end justify-between gap-3 border-b-2 border-foreground pb-1.5">
          <h2 id="judul-berita" className="font-serif text-xl font-black tracking-tight uppercase">
            Berita Utama
          </h2>
          <Link
            to={blogHref(school.slug)}
            className="inline-flex items-center gap-1 text-xs font-semibold tracking-wide text-primary uppercase hover:underline"
          >
            Arsip berita
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {lead ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <article className="group lg:col-span-8">
              <Link to={postHref(school.slug, lead.slug)} className="flex flex-col gap-3">
                <CoverImage
                  src={lead.coverImageUrl}
                  alt={lead.title}
                  className="aspect-video"
                  imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-[1.02]"
                />
                <PostMeta post={lead} className="tracking-wide text-primary uppercase" />
                <h3 className="font-serif text-2xl leading-tight font-black text-balance group-hover:underline sm:text-3xl">
                  {lead.title}
                </h3>
                {lead.excerpt && (
                  <p className="font-serif text-lg leading-relaxed text-muted-foreground">
                    {lead.excerpt}
                  </p>
                )}
              </Link>
            </article>

            <aside className="flex flex-col lg:col-span-4 lg:border-l lg:pl-8">
              <Rubric title="Terkini" />
              <ol className="flex flex-col divide-y">
                {recentList.map((post, idx) => (
                  <li key={post.id} className="flex gap-3 py-3">
                    <span className="font-serif text-3xl leading-none font-black text-primary/30 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-serif text-base leading-snug font-bold">
                        <Link
                          to={postHref(school.slug, post.slug)}
                          className="hover:text-primary hover:underline"
                        >
                          {post.title}
                        </Link>
                      </h3>
                      <PostMeta post={post} className="mt-1 text-muted-foreground" />
                    </div>
                  </li>
                ))}
                {rest.length === 0 && (
                  <li className="py-6 text-sm text-muted-foreground">
                    Berita lain akan tampil di sini.
                  </li>
                )}
              </ol>
            </aside>
          </div>
        ) : (
          <p className="border-y py-12 text-center font-serif text-lg text-muted-foreground italic">
            Belum ada berita yang dipublikasikan.
          </p>
        )}

        {secondary.length > 0 && (
          <div className="grid grid-cols-1 border-t-2 border-foreground pt-6 md:grid-cols-3 md:divide-x">
            {secondary.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col gap-2 py-3 md:px-5 md:py-0 md:first:pl-0 md:last:pr-0"
              >
                <CoverImage src={post.coverImageUrl} alt="" className="aspect-16/10" />
                <PostMeta post={post} className="text-primary uppercase" />
                <h3 className="font-serif text-lg leading-snug font-bold">
                  <Link to={postHref(school.slug, post.slug)} className="group-hover:underline">
                    {post.title}
                  </Link>
                </h3>
              </article>
            ))}
          </div>
        )}

        {categories.length > 0 && (
          <ul className="flex flex-wrap gap-2 border-t pt-4">
            {categories.map((cat) => (
              <li key={cat.slug}>
                <Link
                  to={blogHref(school.slug, cat.slug)}
                  className="inline-flex min-h-9 items-center border px-3 text-sm font-medium hover:border-foreground hover:bg-foreground hover:text-background"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div
        className={`grid grid-cols-1 gap-12 ${
          highlights.length > 0 ? 'lg:grid-cols-12 lg:gap-10' : ''
        }`}
      >
        <div className={`flex flex-col gap-12 ${highlights.length > 0 ? 'lg:col-span-8' : ''}`}>
          {hasPrincipal(data) && (
            <section id="sambutan" className="scroll-mt-24 flex flex-col gap-5">
              <Rubric title={`Sambutan ${leader}`} />
              <div className="flex items-center gap-4">
                <PrincipalPhoto
                  url={website.principalPhotoUrl}
                  name={website.principalName || leader}
                  className="size-16 rounded-full"
                  iconClassName="size-7"
                />
                <div>
                  <div className="font-serif text-lg font-bold">
                    {website.principalName || leader}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {leader} {school.name}
                  </div>
                </div>
              </div>
              {paragraphs.length > 0 && (
                <div className="max-w-3xl space-y-4 font-serif text-[17px] leading-relaxed text-foreground/85">
                  {paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}
            </section>
          )}

          {hasVisionMission(data) && (
            <section id="visi-misi" className="scroll-mt-24 flex flex-col gap-5">
              <Rubric title="Visi & Misi" />
              {website.vision && (
                <blockquote className="border-y-4 border-double border-foreground/70 py-5 text-center font-serif text-xl leading-relaxed font-bold text-balance italic sm:text-2xl">
                  “{website.vision}”
                </blockquote>
              )}
              {website.missions.length > 0 && (
                <ol className="list-[upper-roman] space-y-2 pl-8 font-serif text-base leading-relaxed text-foreground/85 marker:font-bold marker:text-primary">
                  {website.missions.map((m, idx) => (
                    <li key={idx} className="pl-1">
                      {m}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          {majors.length > 0 && (
            <section id="program" className="scroll-mt-24 flex flex-col gap-5">
              <Rubric title={terms.program} />
              <div className="grid grid-cols-1 border-t border-l sm:grid-cols-2">
                {majors.map((major) => (
                  <article key={major.code} className="flex gap-4 border-r border-b p-4">
                    <CoverImage
                      src={major.imageUrl}
                      alt={major.name}
                      className="size-20 shrink-0"
                      fallback={
                        <div className="flex size-full items-center justify-center bg-foreground font-mono text-sm font-bold text-background">
                          {major.code}
                        </div>
                      }
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-primary">{major.code}</div>
                      <h3 className="font-serif text-base leading-snug font-bold">{major.name}</h3>
                      {major.summary && (
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {major.summary}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        {highlights.length > 0 && (
          <aside className="flex flex-col gap-10 lg:col-span-4">
            <section className="flex flex-col gap-3">
              <Rubric title="Keunggulan" />
              <ul className="flex flex-col gap-4">
                {highlights.map((pillar, idx) => {
                  const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                  return (
                    <li key={`${pillar.title}-${idx}`} className="flex gap-3">
                      <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                      <div>
                        <h3 className="font-serif font-bold">{pillar.title}</h3>
                        {pillar.description && (
                          <p className="text-sm leading-relaxed text-muted-foreground">
                            {pillar.description}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </aside>
        )}
      </div>
    </main>
  );
}
