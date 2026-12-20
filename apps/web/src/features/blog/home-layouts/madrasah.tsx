import { ArrowRight, GraduationCap, Newspaper } from 'lucide-react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';

import { leaderTitle } from '../site-terms';
import {
  CoverImage,
  IslamicPattern,
  OrnamentDivider,
  Paragraphs,
  PostMeta,
  PrincipalPhoto,
  StarOrnament,
} from './shared';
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

const ARCH = 'rounded-2xl border-2 border-sidebar-primary/60 shadow-xl';

function SectionHeading({
  eyebrow,
  title,
  dark = false,
}: {
  eyebrow: string;
  title: string;
  dark?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div
        className={`text-xs font-semibold tracking-[0.2em] uppercase ${
          dark ? 'text-sidebar-primary' : 'text-primary'
        }`}
      >
        {eyebrow}
      </div>
      <h2 className="font-serif text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      <OrnamentDivider className={`mt-1 ${dark ? 'text-sidebar-primary' : 'text-primary'}`} />
    </div>
  );
}

export function MadrasahHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const startsWithSalam = /^\s*assalamu/i.test(website.principalMessage);

  return (
    <>
      <section
        id="beranda"
        className="relative flex min-h-[500px] items-center overflow-hidden bg-sidebar text-white md:min-h-[580px]"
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
              ? 'absolute inset-0 bg-linear-to-b from-sidebar/80 via-sidebar/75 to-sidebar/95'
              : 'absolute inset-0 bg-sidebar'
          }
        />
        <IslamicPattern className="text-white/[0.06]" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-2xl border border-sidebar-primary/35 md:inset-8"
        />
        <div className="relative mx-auto w-full max-w-4xl px-6 pt-16 pb-28 text-center md:pt-24 md:pb-32">
          <div className="mx-auto flex flex-col items-center gap-5">
            <p
              lang="ar"
              dir="rtl"
              className="font-serif text-2xl leading-loose text-sidebar-primary sm:text-3xl"
            >
              بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-sidebar-primary/40 bg-sidebar/60 px-4 py-1 text-xs font-semibold tracking-[0.18em] text-white/90 uppercase">
              {website.tagline || school.name}
            </div>
            <h1 className="font-serif text-[clamp(2rem,7vw,2.75rem)] leading-tight font-bold text-balance sm:text-5xl lg:text-6xl">
              {heroTitle}
            </h1>
            <OrnamentDivider className="text-sidebar-primary" />
            {website.heroSubtitle && (
              <p className="max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
                {website.heroSubtitle}
              </p>
            )}
            <div className="flex w-full flex-col justify-center gap-3 pt-2 sm:w-auto sm:flex-row sm:flex-wrap">
              {data.ppdbOpen && (
                <Button
                  asChild
                  size="lg"
                  className="h-12 rounded-full bg-sidebar-primary px-7 text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                >
                  <Link to={ppdbHref(school.slug)}>
                    <GraduationCap className="size-4" aria-hidden="true" />
                    Daftar SPMB Online
                  </Link>
                </Button>
              )}
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full border-white/40 bg-slate-950/25 px-7 text-white backdrop-blur-[2px] hover:bg-white/15 hover:text-white"
              >
                <Link to={blogHref(school.slug)}>
                  <Newspaper className="size-4" aria-hidden="true" />
                  Berita &amp; Pengumuman
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <main className="flex flex-1 flex-col">
        {statItems.length > 0 && (
          <div className="relative z-10 mx-auto -mt-12 w-full max-w-5xl px-4">
            <dl
              className={`grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border shadow-lg ${STAT_COLS[statItems.length]}`}
            >
              {statItems.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col-reverse items-center gap-1 bg-card px-4 py-5 text-center"
                >
                  <dt className="text-xs font-medium text-muted-foreground sm:text-sm">
                    {item.label}
                  </dt>
                  <dd className="font-serif text-3xl font-bold text-primary tabular-nums">
                    {formatNumber(item.value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {hasPrincipal(data) && (
          <div className="mx-auto w-full max-w-6xl px-4 py-16 md:py-20">
            <section id="sambutan" className="scroll-mt-24 flex flex-col gap-10">
              <SectionHeading
                eyebrow={`Sambutan ${leader}`}
                title={`Ahlan wa Sahlan di ${school.name}`}
              />
              <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-12">
                <div className="flex flex-col items-center gap-4 md:col-span-4">
                  <div className="relative w-56 sm:w-64">
                    <div
                      aria-hidden="true"
                      className={`absolute -inset-2 border border-primary/40 ${ARCH}`}
                    />
                    <PrincipalPhoto
                      url={website.principalPhotoUrl}
                      name={website.principalName || leader}
                      className={`relative aspect-3/4 w-full ${ARCH}`}
                    />
                  </div>
                  <div className="text-center">
                    <div className="font-serif text-lg font-bold">
                      {website.principalName || leader}
                    </div>
                    <div className="text-sm text-muted-foreground">{leader}</div>
                  </div>
                </div>
                <div className="flex flex-col gap-4 md:col-span-8">
                  {!startsWithSalam && (
                    <p className="font-serif text-lg text-primary italic">
                      Assalamu&rsquo;alaikum warahmatullahi wabarakatuh,
                    </p>
                  )}
                  {website.principalMessage && (
                    <Paragraphs
                      text={website.principalMessage}
                      className="max-w-prose text-base leading-loose text-muted-foreground"
                    />
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {hasVisionMission(data) && (
          <section
            id="visi-misi"
            className="relative scroll-mt-24 overflow-hidden bg-sidebar text-white"
          >
            <IslamicPattern className="text-white/[0.05]" />
            <div className="relative mx-auto flex max-w-5xl flex-col gap-10 px-4 py-16 md:py-20">
              <SectionHeading dark eyebrow="Arah & Cita-cita" title={`Visi & Misi ${terms.unit}`} />
              {website.vision && (
                <blockquote className="mx-auto max-w-3xl text-center font-serif text-xl leading-relaxed text-pretty sm:text-2xl">
                  “{website.vision}”
                </blockquote>
              )}
              {website.missions.length > 0 && (
                <ol className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {website.missions.map((m, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/5 p-4 text-sm leading-relaxed text-white/85 sm:text-base"
                    >
                      <span className="relative mt-0.5 flex size-7 shrink-0 items-center justify-center">
                        <StarOrnament className="absolute size-7 text-sidebar-primary" />
                        <span className="relative text-xs font-bold text-sidebar-primary-foreground">
                          {idx + 1}
                        </span>
                      </span>
                      <span>{m}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        )}

        <div className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-4 py-16 md:gap-24 md:py-20">
          {majors.length > 0 && (
            <section id="program" className="scroll-mt-24 flex flex-col gap-10">
              <SectionHeading eyebrow={`${majors.length} Pilihan Program`} title={terms.program} />
              <p className="-mt-6 text-center text-sm text-muted-foreground">
                {terms.programDescription}
              </p>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {majors.map((major) => (
                  <article
                    key={major.code}
                    className="group flex flex-col items-center gap-4 text-center"
                  >
                    <CoverImage
                      src={major.imageUrl}
                      alt={major.name}
                      className={`aspect-4/5 w-full max-w-xs border ${ARCH}`}
                      imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                      fallback={
                        <div className="relative flex size-full items-center justify-center bg-secondary">
                          <IslamicPattern className="text-primary/15" />
                          <span className="relative font-serif text-3xl font-bold text-primary">
                            {major.code}
                          </span>
                        </div>
                      }
                    />
                    <div className="flex flex-col items-center gap-1.5 px-2">
                      <span className="rounded-full bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary">
                        {major.code}
                      </span>
                      <h3 className="font-serif text-xl font-bold">{major.name}</h3>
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
            <section className="flex flex-col gap-10">
              <SectionHeading eyebrow="Keunggulan" title={`Mengapa Memilih ${school.name}?`} />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {highlights.map((pillar, idx) => {
                  const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                  return (
                    <div
                      key={`${pillar.title}-${idx}`}
                      className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-6 text-center"
                    >
                      <div className="relative flex size-14 items-center justify-center">
                        <StarOrnament className="absolute size-14 text-primary/10" />
                        <Icon className="relative size-6 text-primary" aria-hidden="true" />
                      </div>
                      <h3 className="font-serif text-lg font-bold">{pillar.title}</h3>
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

          <section id="berita" className="scroll-mt-24 flex flex-col gap-10">
            <SectionHeading eyebrow={`Kabar ${terms.unit}`} title="Berita & Kegiatan" />
            {latestPosts.length === 0 ? (
              <p className="rounded-2xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                Belum ada berita yang dipublikasikan.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {latestPosts.slice(0, 3).map((post) => (
                  <article
                    key={post.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-lg"
                  >
                    <CoverImage
                      src={post.coverImageUrl}
                      alt={post.title}
                      className="aspect-16/10"
                      imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                    />
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <PostMeta
                        post={post}
                        className="text-muted-foreground [&>span:first-child]:text-primary"
                      />
                      <h3 className="line-clamp-2 font-serif text-lg leading-snug font-bold">
                        <Link
                          to={postHref(school.slug, post.slug)}
                          className="hover:text-primary hover:underline"
                        >
                          {post.title}
                        </Link>
                      </h3>
                      {post.excerpt && (
                        <p className="line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
            <div className="flex justify-center">
              <Button asChild variant="outline" size="lg" className="h-11 rounded-full px-6">
                <Link to={blogHref(school.slug)}>
                  Lihat semua berita
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </section>

          {data.ppdbOpen && (
            <section className="relative overflow-hidden rounded-3xl bg-sidebar px-6 py-12 text-center text-white sm:px-10">
              <IslamicPattern className="text-white/[0.06]" />
              <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-4">
                <StarOrnament className="size-6 text-sidebar-primary" />
                <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                  Penerimaan Murid Baru Telah Dibuka
                </h2>
                <p className="text-sm text-white/80 sm:text-base">
                  Bergabunglah bersama keluarga besar {school.name}. Daftar online, unggah berkas,
                  dan pantau hasil seleksi dari rumah.
                </p>
                <Button
                  asChild
                  size="lg"
                  className="mt-2 h-12 w-full rounded-full bg-sidebar-primary px-8 text-sidebar-primary-foreground hover:bg-sidebar-primary/90 sm:w-auto"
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
      </main>
    </>
  );
}
