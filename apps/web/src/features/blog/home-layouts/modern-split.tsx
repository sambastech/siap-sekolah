import { ArrowRight, Award, GraduationCap, Newspaper } from 'lucide-react';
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

function SectionHeading({
  eyebrow,
  title,
  center = false,
}: {
  eyebrow: string;
  title: string;
  center?: boolean;
}) {
  return (
    <div className={center ? 'text-center' : undefined}>
      <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
        <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
        {eyebrow}
      </span>
      <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{title}</h2>
    </div>
  );
}

const TILE_TONES = [
  'bg-sky-100 text-sky-950',
  'bg-amber-100 text-amber-950',
  'bg-emerald-100 text-emerald-950',
  'bg-rose-100 text-rose-950',
  'bg-violet-100 text-violet-950',
  'bg-lime-100 text-lime-950',
];

export function ModernSplitHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const [firstPost, ...morePosts] = latestPosts;

  return (
    <>
      <section
        id="beranda"
        className="relative overflow-x-clip border-b border-slate-200/80 bg-slate-50/70"
      >
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-10 pb-14 md:grid-cols-12 md:pt-16 md:pb-20">
          <div className="flex flex-col gap-6 md:col-span-6">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-sm font-medium shadow-xs">
              <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
              {stats.activeAcademicYear
                ? `Tahun Ajaran ${stats.activeAcademicYear}`
                : website.tagline || school.name}
            </span>
            <h1 className="text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {heroTitle}
            </h1>
            {website.heroSubtitle && (
              <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
                {website.heroSubtitle}
              </p>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {data.ppdbOpen && (
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full px-7 text-base shadow-lg shadow-primary/25"
                >
                  <Link to={ppdbHref(school.slug)}>
                    <GraduationCap className="size-5" aria-hidden="true" />
                    Daftar Sekarang
                  </Link>
                </Button>
              )}
              <Button
                asChild
                size="lg"
                variant={data.ppdbOpen ? 'outline' : 'default'}
                className="h-12 rounded-full bg-background/70 px-7 text-base"
              >
                <Link to={blogHref(school.slug)}>
                  <Newspaper className="size-5" aria-hidden="true" />
                  Kabar Terbaru
                </Link>
              </Button>
            </div>
          </div>

          <div className="relative md:col-span-6">
            <CoverImage
              src={website.heroImageUrl}
              alt={school.name}
              eager
              className="aspect-[5/4] rounded-2xl border border-slate-200 bg-card shadow-xl"
              fallback={
                <div className="flex size-full items-center justify-center bg-linear-to-br from-primary/20 to-sidebar-primary/30">
                  <GraduationCap className="size-20 text-primary" aria-hidden="true" />
                </div>
              }
            />
          </div>
        </div>
      </section>

      {statItems.length > 0 && (
        <section
          aria-label={`Data ${terms.unit.toLowerCase()}`}
          className="mx-auto w-full max-w-6xl px-4"
        >
          <dl className={`grid grid-cols-2 gap-3 ${STAT_COLS[statItems.length]}`}>
            {statItems.map((s, idx) => (
              <div
                key={s.key}
                className={`flex flex-col-reverse gap-1 rounded-[2rem] p-5 sm:p-6 ${TILE_TONES[idx % TILE_TONES.length]}`}
              >
                <dt className="text-sm font-medium opacity-80">{s.label}</dt>
                <dd className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                  {formatNumber(s.value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-20 px-4 py-12 md:gap-28 md:py-16">
        {highlights.length > 0 && (
          <section className="flex flex-col gap-8">
            <SectionHeading center eyebrow="Sekilas" title={`Kenapa ${school.name}?`} />
            <div className="grid auto-rows-[minmax(9rem,auto)] grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="col-span-2 row-span-2 flex flex-col justify-between gap-6 rounded-2xl bg-primary p-7 text-primary-foreground">
                <Award className="size-8 opacity-85" aria-hidden="true" />
                <div>
                  <p className="text-2xl leading-snug font-bold text-balance sm:text-3xl">
                    {website.tagline || `Belajar nyaman di ${school.name}`}
                  </p>
                </div>
              </div>
              {highlights.map((pillar, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={`${pillar.title}-${idx}`}
                    className={`flex flex-col gap-3 rounded-2xl p-6 ${TILE_TONES[idx % TILE_TONES.length]} ${
                      idx === 0 && highlights.length % 2 === 1
                        ? 'col-span-2'
                        : 'col-span-2 sm:col-span-1'
                    }`}
                  >
                    <Icon className="size-6" aria-hidden="true" />
                    <h3 className="text-base font-bold">{pillar.title}</h3>
                    {pillar.description && (
                      <p className="text-sm leading-relaxed opacity-80">{pillar.description}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {majors.length > 0 && (
          <section id="program" className="scroll-mt-24 flex flex-col gap-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading eyebrow={`${majors.length} pilihan`} title={terms.program} />
              <p className="max-w-sm text-sm text-muted-foreground">
                {terms.programDescription} Geser untuk melihat semua.
              </p>
            </div>
            <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:thin]">
              {majors.map((major) => (
                <li
                  key={major.code}
                  className="group relative w-72 shrink-0 snap-start overflow-hidden rounded-2xl sm:w-80"
                >
                  <CoverImage
                    src={major.imageUrl}
                    alt={major.name}
                    className="aspect-[3/4]"
                    imgClassName="transition-transform duration-700 motion-safe:group-hover:scale-110"
                    fallback={
                      <div className="size-full bg-linear-to-br from-primary to-sidebar-primary/80" />
                    }
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent"
                  />
                  <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 font-mono text-xs font-bold text-slate-900">
                    {major.code}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-5 text-white">
                    <h3 className="text-xl leading-snug font-bold">{major.name}</h3>
                    {major.summary && (
                      <p className="line-clamp-3 text-sm text-white/80">{major.summary}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="berita" className="scroll-mt-24 flex flex-col gap-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionHeading eyebrow={`Kabar ${terms.unit}`} title="Cerita Terbaru" />
            <Button asChild variant="outline" className="h-11 rounded-full px-5">
              <Link to={blogHref(school.slug)}>
                Semua cerita
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          {!firstPost ? (
            <p className="rounded-2xl border border-dashed py-12 text-center text-sm text-muted-foreground">
              Belum ada berita yang dipublikasikan.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[firstPost, ...morePosts.slice(0, 2)].map((post, idx) => (
                <article
                  key={post.id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-xl ${
                    idx === 0 ? 'md:col-span-2 md:row-span-2' : ''
                  }`}
                >
                  <CoverImage
                    src={post.coverImageUrl}
                    alt={post.title}
                    className={idx === 0 ? 'aspect-video md:aspect-auto md:flex-1' : 'aspect-[2/1]'}
                    imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                  />
                  <div className="flex flex-col gap-1.5 p-5">
                    <PostMeta
                      post={post}
                      className="text-muted-foreground [&>span:first-child]:text-primary"
                    />
                    <h3
                      className={`leading-snug font-bold ${idx === 0 ? 'text-xl sm:text-2xl' : 'line-clamp-2 text-base'}`}
                    >
                      <Link to={postHref(school.slug, post.slug)} className="hover:text-primary">
                        {post.title}
                      </Link>
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {hasPrincipal(data) && (
          <section id="sambutan" className="scroll-mt-24 flex flex-col gap-8">
            <SectionHeading eyebrow={`Pesan ${leader}`} title="Kata Sambutan" />
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
              <div className="flex shrink-0 items-center gap-3 sm:flex-col sm:items-center">
                <PrincipalPhoto
                  url={website.principalPhotoUrl}
                  name={website.principalName || leader}
                  className="size-20 rounded-full ring-4 ring-primary/20 sm:size-28"
                  iconClassName="size-10"
                />
                <div className="sm:text-center">
                  <div className="text-sm font-bold">{website.principalName || leader}</div>
                  <div className="text-xs text-muted-foreground">{leader}</div>
                </div>
              </div>
              <div className="relative rounded-2xl bg-secondary p-6 sm:p-8">
                {website.principalMessage ? (
                  <Paragraphs
                    text={website.principalMessage}
                    className="text-base leading-relaxed text-foreground/85"
                  />
                ) : (
                  <p className="text-muted-foreground">Selamat datang di {school.name}.</p>
                )}
              </div>
            </div>
          </section>
        )}

        {hasVisionMission(data) && (
          <section id="visi-misi" className="scroll-mt-24 flex flex-col gap-8">
            <SectionHeading center eyebrow="Komitmen kami" title={`Visi & Misi ${terms.unit}`} />
            {website.vision && (
              <div className="rounded-2xl bg-primary p-8 text-center text-primary-foreground sm:p-10">
                <div className="text-xs font-semibold tracking-widest uppercase opacity-80">
                  Visi
                </div>
                <p className="mx-auto mt-3 max-w-3xl text-xl leading-relaxed font-semibold text-balance sm:text-2xl">
                  “{website.vision}”
                </p>
              </div>
            )}
            {website.missions.length > 0 && (
              <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {website.missions.map((m, idx) => (
                  <li key={idx} className="flex flex-col gap-3 rounded-2xl border bg-card p-6">
                    <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed text-foreground/85">{m}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </main>
    </>
  );
}
