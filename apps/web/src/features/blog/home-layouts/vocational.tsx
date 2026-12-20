import { ArrowRight, ArrowUpRight, GraduationCap, Newspaper, Quote } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import { leaderTitle } from '../site-terms';
import { CoverImage, GridPattern, Paragraphs, PostMeta, PrincipalPhoto } from './shared';
import {
  blogHref,
  buildStats,
  formatNumber,
  hasPrincipal,
  hasVisionMission,
  PILLAR_ICONS,
  postHref,
  ppdbHref,
  type HomeLayoutProps,
} from './utils';
import { getLearningPath } from './learning-path';

function SectionHeading({
  index,
  eyebrow,
  title,
  dark = false,
}: {
  index: string;
  eyebrow: string;
  title: string;
  dark?: boolean;
}) {
  return (
    <div>
      <div
        className={`flex items-center gap-3 font-mono text-xs font-semibold tracking-widest uppercase ${
          dark ? 'text-sidebar-primary' : 'text-primary'
        }`}
      >
        <span>{index}</span>
        <span className={`h-px w-10 ${dark ? 'bg-white/30' : 'bg-border'}`} aria-hidden="true" />
        <span>{eyebrow}</span>
      </div>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-balance uppercase sm:text-3xl">
        {title}
      </h2>
    </div>
  );
}

export function VocationalHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, majors, latestPosts } = data;
  const [featuredPost, ...otherPosts] = latestPosts;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const learningPath = getLearningPath(terms);
  const sectionOrder = [
    majors.length > 0 && 'program',
    'path',
    highlights.length > 0 && 'highlights',
    'news',
    hasPrincipal(data) && 'principal',
    hasVisionMission(data) && 'vision',
  ].filter(Boolean);
  const no = (key: string) => String(sectionOrder.indexOf(key) + 1).padStart(2, '0');

  return (
    <>
      <section id="beranda" className="relative overflow-hidden bg-zinc-950 text-white">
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
              ? 'absolute inset-0 bg-linear-to-r from-zinc-950/95 via-zinc-950/80 to-zinc-950/55'
              : 'absolute inset-0 bg-zinc-950'
          }
        />
        <GridPattern className="text-white/[0.05]" />
        <div className="relative mx-auto grid min-h-[500px] max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 lg:grid-cols-12 lg:py-20">
          <div className="flex flex-col gap-5 lg:col-span-7">
            <div className="w-fit border border-sidebar-primary/60 bg-zinc-950/60 px-2.5 py-1 font-mono text-xs font-semibold tracking-widest text-sidebar-primary uppercase">
              {website.tagline || school.name}
            </div>
            <h1 className="text-[clamp(1.875rem,7vw,2.5rem)] leading-[1.05] font-extrabold tracking-tight text-balance uppercase sm:text-5xl lg:text-6xl">
              {heroTitle}
            </h1>
            {website.heroSubtitle && (
              <p className="max-w-xl border-l-4 border-sidebar-primary pl-4 text-base leading-relaxed text-white/90 sm:text-lg">
                {website.heroSubtitle}
              </p>
            )}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
              {data.ppdbOpen && (
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-none bg-sidebar-primary px-6 font-bold text-sidebar-primary-foreground uppercase hover:bg-sidebar-primary/90"
                >
                  <Link to={ppdbHref(school.slug)}>
                    <GraduationCap className="size-4" aria-hidden="true" />
                    Daftar SPMB
                  </Link>
                </Button>
              )}
              {majors.length > 0 ? (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-none border-white/40 bg-zinc-950/40 px-6 font-bold text-white uppercase backdrop-blur-[2px] hover:bg-white hover:text-slate-950"
                >
                  <a href="#program">
                    {terms.program}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              ) : (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 rounded-none border-white/40 bg-zinc-950/40 px-6 font-bold text-white uppercase backdrop-blur-[2px] hover:bg-white hover:text-slate-950"
                >
                  <Link to={blogHref(school.slug)}>
                    <Newspaper className="size-4" aria-hidden="true" />
                    Berita
                  </Link>
                </Button>
              )}
            </div>
          </div>

          {(statItems.length > 0 || majors.length > 0) && (
            <aside className="flex flex-col border border-white/15 bg-zinc-950/80 backdrop-blur-sm lg:col-span-5">
              <div className="border-b border-white/15 px-5 py-3 font-mono text-xs font-semibold tracking-widest text-sidebar-primary uppercase">
                Data &amp; Kompetensi
              </div>
              {statItems.length > 0 && (
                <dl className="grid grid-cols-2 divide-x divide-y divide-white/10">
                  {statItems.map((item) => (
                    <div key={item.key} className="flex flex-col-reverse gap-0.5 px-5 py-4">
                      <dt className="text-[11px] font-semibold tracking-wider text-white/65 uppercase">
                        {item.label}
                      </dt>
                      <dd className="font-mono text-2xl font-bold text-white tabular-nums sm:text-3xl">
                        {formatNumber(item.value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {majors.length > 0 && (
                <div className="border-t border-white/15 px-5 py-4">
                  <div className="font-mono text-[11px] tracking-wider text-white/60 uppercase">
                    {terms.program}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {majors.map((m) => (
                      <a
                        key={m.code}
                        href="#program"
                        title={m.name}
                        className="border border-white/20 bg-white/5 px-2.5 py-1 font-mono text-xs font-bold text-sidebar-primary transition-colors hover:bg-sidebar-primary hover:text-sidebar-primary-foreground"
                      >
                        {m.code}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>
      </section>

      <main className="flex flex-1 flex-col">
        {majors.length > 0 && (
          <section
            id="program"
            className="scroll-mt-24 mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-14 md:py-20"
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <SectionHeading
                index={no('program')}
                eyebrow={terms.isVocational ? 'Kompetensi' : 'Program'}
                title={terms.program}
              />
              <p className="max-w-md text-sm text-muted-foreground">{terms.programDescription}</p>
            </div>
            <div className="grid grid-cols-1 gap-px border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((major, idx) => (
                <article key={major.code} className="group relative flex flex-col bg-card">
                  <CoverImage
                    src={major.imageUrl}
                    alt={major.name}
                    className="aspect-16/10"
                    imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                    fallback={
                      <div className="relative flex size-full items-center justify-center bg-zinc-950 text-white">
                        <GridPattern className="text-white/[0.07]" />
                        <span className="relative font-mono text-3xl font-extrabold">
                          {major.code}
                        </span>
                      </div>
                    }
                  />
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <div className="flex items-center justify-between">
                      <span className="bg-primary px-2 py-0.5 font-mono text-xs font-bold text-primary-foreground">
                        {major.code}
                      </span>
                      <span className="font-mono text-2xl font-extrabold text-muted-foreground/30">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h3 className="text-lg leading-snug font-bold">{major.name}</h3>
                    {major.summary && (
                      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                        {major.summary}
                      </p>
                    )}
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-sidebar-primary transition-transform duration-300 group-hover:scale-x-100"
                  />
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="border-y bg-muted/40">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-14 md:py-20">
            <SectionHeading index={no('path')} eyebrow="Alur Belajar" title={learningPath.title} />
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {learningPath.steps.map((step, idx) => (
                <li
                  key={step.stage}
                  className="relative flex flex-col gap-2 border-t-4 border-primary bg-card p-5"
                >
                  <div className="flex items-center justify-between font-mono text-xs font-semibold text-primary uppercase">
                    <span>{step.stage}</span>
                    {idx < learningPath.steps.length - 1 && (
                      <ArrowRight className="hidden size-4 lg:block" aria-hidden="true" />
                    )}
                  </div>
                  <h3 className="text-base font-bold">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {highlights.length > 0 && (
          <section className="relative overflow-hidden bg-zinc-950 text-white">
            <GridPattern className="text-white/[0.05]" />
            <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 py-14 md:py-20">
              <SectionHeading
                dark
                index={no('highlights')}
                eyebrow="Keunggulan"
                title={`Kenapa ${school.name}?`}
              />
              <div className="grid grid-cols-1 gap-px bg-white/15 sm:grid-cols-2 lg:grid-cols-3">
                {highlights.map((pillar, idx) => {
                  const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                  return (
                    <div
                      key={`${pillar.title}-${idx}`}
                      className="flex flex-col gap-3 bg-zinc-950 p-6"
                    >
                      <Icon className="size-7 text-sidebar-primary" aria-hidden="true" />
                      <h3 className="text-base font-bold uppercase">{pillar.title}</h3>
                      {pillar.description && (
                        <p className="text-sm leading-relaxed text-white/75">
                          {pillar.description}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-14 md:gap-20 md:py-20">
          <section id="berita" className="scroll-mt-24 flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <SectionHeading
                index={no('news')}
                eyebrow="Kabar Terkini"
                title="Berita & Kegiatan"
              />
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-none font-semibold uppercase"
              >
                <Link to={blogHref(school.slug)}>
                  Semua berita
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            {latestPosts.length === 0 ? (
              <p className="border border-dashed py-12 text-center text-sm text-muted-foreground">
                Belum ada berita yang dipublikasikan.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {featuredPost && (
                  <Link
                    to={postHref(school.slug, featuredPost.slug)}
                    className="group relative flex min-h-80 flex-col justify-end overflow-hidden bg-zinc-950 text-white"
                  >
                    <CoverImage
                      src={featuredPost.coverImageUrl}
                      alt=""
                      className="absolute inset-0 bg-transparent"
                      imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                      fallback={<GridPattern className="text-white/[0.06]" />}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-linear-to-t from-black/90 via-black/40 to-transparent"
                    />
                    <div className="relative flex flex-col gap-2 p-6">
                      <PostMeta
                        post={featuredPost}
                        className="text-white/80 [&>span:first-child]:text-sidebar-primary"
                      />
                      <h3 className="text-xl leading-snug font-bold group-hover:underline sm:text-2xl">
                        {featuredPost.title}
                      </h3>
                    </div>
                  </Link>
                )}
                <ul className="flex flex-col divide-y border-y">
                  {otherPosts.slice(0, 4).map((post) => (
                    <li key={post.id}>
                      <Link
                        to={postHref(school.slug, post.slug)}
                        className="group flex items-start justify-between gap-4 py-4"
                      >
                        <div className="min-w-0">
                          <PostMeta
                            post={post}
                            className="text-muted-foreground [&>span:first-child]:text-primary"
                          />
                          <h3 className="mt-1 line-clamp-2 font-semibold group-hover:text-primary group-hover:underline">
                            {post.title}
                          </h3>
                        </div>
                        <ArrowUpRight
                          className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                  {otherPosts.length === 0 && (
                    <li className="py-8 text-center text-sm text-muted-foreground">
                      Berita lain akan tampil di sini.
                    </li>
                  )}
                </ul>
              </div>
            )}
          </section>

          {hasPrincipal(data) && (
            <section id="sambutan" className="scroll-mt-24 grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="md:col-span-4">
                <div className="relative mx-auto w-56 sm:w-64 md:w-full">
                  <div
                    aria-hidden="true"
                    className="absolute -right-3 -bottom-3 size-full border-2 border-primary"
                  />
                  <PrincipalPhoto
                    url={website.principalPhotoUrl}
                    name={website.principalName || leader}
                    className="relative aspect-4/5 w-full"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-5 md:col-span-8">
                <SectionHeading
                  index={no('principal')}
                  eyebrow={`Sambutan ${leader}`}
                  title={school.name}
                />
                <Quote className="size-8 text-sidebar-primary" aria-hidden="true" />
                {website.principalMessage && (
                  <Paragraphs
                    text={website.principalMessage}
                    className="max-w-prose text-base leading-relaxed text-muted-foreground"
                  />
                )}
                <div className="border-l-4 border-primary pl-3">
                  <div className="font-bold">{website.principalName || leader}</div>
                  <div className="text-sm text-muted-foreground">{leader}</div>
                </div>
              </div>
            </section>
          )}

          {hasVisionMission(data) && (
            <section id="visi-misi" className="scroll-mt-24 flex flex-col gap-8">
              <SectionHeading index={no('vision')} eyebrow="Arah" title="Visi & Misi" />
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {website.vision && (
                  <div
                    className={`bg-primary p-6 text-primary-foreground sm:p-8 ${
                      website.missions.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
                    }`}
                  >
                    <div className="font-mono text-xs font-semibold tracking-widest uppercase opacity-80">
                      Visi
                    </div>
                    <p className="mt-3 text-lg leading-relaxed font-bold text-pretty sm:text-xl">
                      {website.vision}
                    </p>
                  </div>
                )}
                {website.missions.length > 0 && (
                  <ol
                    className={`flex flex-col divide-y border ${
                      website.vision ? 'lg:col-span-7' : 'lg:col-span-12'
                    }`}
                  >
                    {website.missions.map((m, idx) => (
                      <li key={idx} className="flex items-start gap-4 p-4">
                        <span className="font-mono text-sm font-bold text-primary">
                          M{String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                          {m}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </section>
          )}
        </div>

        {data.ppdbOpen && (
          <section className="bg-sidebar-primary text-sidebar-primary-foreground">
            <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 py-10 md:flex-row md:items-center">
              <div>
                <h2 className="text-2xl font-extrabold uppercase sm:text-3xl">SPMB Telah Dibuka</h2>
                <p className="mt-1 text-sm opacity-85 sm:text-base">
                  Daftar secara online, unggah berkas, dan pantau status seleksi dari mana saja.
                </p>
              </div>
              <Button
                asChild
                size="lg"
                className="h-12 w-full rounded-none bg-slate-950 px-8 font-bold text-white uppercase hover:bg-slate-800 md:w-auto"
              >
                <Link to={ppdbHref(school.slug)}>
                  Daftar Sekarang
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
