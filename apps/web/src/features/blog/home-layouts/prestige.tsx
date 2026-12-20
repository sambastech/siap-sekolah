import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

import { HeroSlideshowCard } from '../components/hero-slideshow-card';
import { leaderTitle } from '../site-terms';
import { CoverImage, Paragraphs, PostMeta, PrincipalPhoto } from './shared';
import {
  blogHref,
  buildStats,
  formatNumber,
  hasPrincipal,
  hasVisionMission,
  postHref,
  ppdbHref,
  STAT_COLS,
  resolveHeroSlides,
  type HomeLayoutProps,
} from './utils';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function GoldRule() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-2 text-sidebar-primary">
      <span className="h-px w-10 bg-current" />
      <span className="size-1.5 rotate-45 bg-current" />
      <span className="h-px w-10 bg-current" />
    </div>
  );
}

function Heading({ kicker, title, dark }: { kicker: string; title: string; dark?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="text-xs tracking-[0.3em] text-sidebar-primary uppercase">{kicker}</div>
      <h2
        className={`font-serif text-3xl tracking-tight text-balance sm:text-4xl ${dark ? 'text-white' : 'text-slate-900'}`}
      >
        {title}
      </h2>
      <GoldRule />
    </div>
  );
}

const goldBtn =
  'inline-flex min-h-11 items-center gap-2 border border-sidebar-primary px-6 text-xs tracking-[0.2em] uppercase transition-colors';

export function PrestigeHomeLayout({ data, heroTitle, terms }: HomeLayoutProps) {
  const { school, website, stats, majors, latestPosts } = data;
  const highlights = website.highlights ?? [];
  const statItems = buildStats(data, terms);
  const leader = leaderTitle(website, terms);
  const [featured, ...rest] = latestPosts;

  return (
    <div className="bg-[#faf8f3]">
      <section id="beranda" className="relative overflow-hidden bg-slate-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 border border-sidebar-primary/30 md:inset-8"
        />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-8 py-14 lg:grid-cols-12 lg:py-20">
          <div className="flex flex-col items-center gap-5 text-center lg:col-span-6 lg:items-start lg:text-left">
            <div className="text-xs tracking-[0.35em] text-sidebar-primary uppercase">
              {website.tagline || school.name}
            </div>
            <h1 className="font-serif text-[clamp(2.25rem,7vw,3.5rem)] leading-[1.08] text-balance">
              {heroTitle}
            </h1>
            <GoldRule />
            {website.heroSubtitle && (
              <p className="max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
                {website.heroSubtitle}
              </p>
            )}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              {data.ppdbOpen && (
                <Link
                  to={ppdbHref(school.slug)}
                  className={`${goldBtn} justify-center bg-sidebar-primary text-slate-950 hover:bg-sidebar-primary/90`}
                >
                  Pendaftaran Dibuka
                </Link>
              )}
              <Link
                to={blogHref(school.slug)}
                className={`${goldBtn} justify-center text-sidebar-primary hover:bg-white/5`}
              >
                Kabar {terms.unit}
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            <HeroSlideshowCard
              slides={resolveHeroSlides(website)}
              schoolName={school.name}
              variant="arch"
              aspectClassName="aspect-[16/10] sm:aspect-[4/3]"
            />
          </div>
        </div>
      </section>

      {statItems.length > 0 && (
        <section
          aria-label={`Data ${terms.unit.toLowerCase()}`}
          className="bg-slate-900 text-white"
        >
          <dl
            className={`mx-auto grid max-w-6xl grid-cols-2 divide-x divide-sidebar-primary/20 ${STAT_COLS[statItems.length]}`}
          >
            {statItems.map((item) => (
              <div
                key={item.key}
                className="flex flex-col-reverse items-center gap-1 px-4 py-8 text-center"
              >
                <dt className="text-2xs tracking-[0.25em] text-white/60 uppercase">{item.label}</dt>
                <dd className="font-serif text-4xl text-sidebar-primary tabular-nums">
                  {formatNumber(item.value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <main className="flex flex-1 flex-col">
        {hasPrincipal(data) && (
          <section id="sambutan" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-20">
            <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-12">
              <div className="mx-auto p-3 md:col-span-5">
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-2.5 border border-sidebar-primary/60"
                  />
                  <PrincipalPhoto
                    url={website.principalPhotoUrl}
                    name={website.principalName || leader}
                    className="relative aspect-3/4 w-60 sm:w-72"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-5 md:col-span-7">
                <div className="text-xs tracking-[0.3em] text-sidebar-primary uppercase">
                  Sambutan {leader}
                </div>
                <h2 className="font-serif text-3xl text-slate-900 sm:text-4xl">
                  {website.principalName || leader}
                </h2>
                {website.principalMessage && (
                  <Paragraphs
                    text={website.principalMessage}
                    className="font-serif text-lg leading-relaxed text-slate-600"
                  />
                )}
              </div>
            </div>
          </section>
        )}

        {hasVisionMission(data) && (
          <section id="visi-misi" className="scroll-mt-24 bg-slate-950 px-4 py-20 text-white">
            <div className="mx-auto flex max-w-5xl flex-col gap-12">
              <Heading kicker="Arah & Tujuan" title={`Visi & Misi ${terms.unit}`} dark />
              {website.vision && (
                <blockquote className="mx-auto max-w-3xl text-center font-serif text-2xl leading-relaxed text-pretty italic sm:text-3xl">
                  “{website.vision}”
                </blockquote>
              )}
              {website.missions.length > 0 && (
                <ol className="grid grid-cols-1 gap-x-10 border-t border-sidebar-primary/20 sm:grid-cols-2">
                  {website.missions.map((m, idx) => (
                    <li key={idx} className="flex gap-5 border-b border-sidebar-primary/20 py-6">
                      <span className="w-8 shrink-0 font-serif text-xl text-sidebar-primary">
                        {ROMAN[idx] ?? idx + 1}
                      </span>
                      <span className="min-w-0 leading-relaxed wrap-break-word text-white/75">
                        {m}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        )}

        {majors.length > 0 && (
          <section id="program" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-20">
            <Heading kicker={`${majors.length} Pilihan`} title={terms.program} />
            <p className="mx-auto mt-4 max-w-xl text-center text-slate-600">
              {terms.programDescription}
            </p>
            <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {majors.map((major) => (
                <article key={major.code} className="group border border-slate-200 bg-white">
                  <CoverImage
                    src={major.imageUrl}
                    alt={major.name}
                    className="aspect-4/3"
                    imgClassName="transition-transform duration-500 motion-safe:group-hover:scale-105"
                    fallback={
                      <div className="flex size-full items-center justify-center bg-slate-900">
                        <span className="font-serif text-3xl text-sidebar-primary">
                          {major.code}
                        </span>
                      </div>
                    }
                  />
                  <div className="flex flex-col gap-2 border-t-2 border-sidebar-primary p-6">
                    <h3 className="font-serif text-xl text-slate-900">{major.name}</h3>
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

        {highlights.length > 0 && (
          <section className="border-y border-sidebar-primary/30 bg-white px-4 py-20">
            <div className="mx-auto max-w-6xl">
              <Heading kicker="Keunggulan" title={`Tradisi ${school.name}`} />
              <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
                {highlights.map((h, idx) => (
                  <div
                    key={`${h.title}-${idx}`}
                    className="flex flex-col items-center gap-3 text-center"
                  >
                    <span className="flex size-14 items-center justify-center rounded-full border border-sidebar-primary font-serif text-xl text-sidebar-primary">
                      {ROMAN[idx] ?? idx + 1}
                    </span>
                    <h3 className="font-serif text-lg text-slate-900">{h.title}</h3>
                    {h.description && (
                      <p className="text-sm leading-relaxed text-slate-600">{h.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="berita" className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-20">
          <Heading kicker="Warta" title="Berita & Kegiatan" />
          {latestPosts.length === 0 ? (
            <p className="mt-10 text-center text-sm text-slate-500">
              Belum ada berita yang dipublikasikan.
            </p>
          ) : (
            <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
              {featured && (
                <article className="group lg:col-span-7">
                  <CoverImage
                    src={featured.coverImageUrl}
                    alt={featured.title}
                    className="aspect-video"
                    imgClassName="transition-transform duration-700 motion-safe:group-hover:scale-105"
                  />
                  <PostMeta
                    post={featured}
                    className="mt-5 tracking-widest text-sidebar-primary uppercase"
                  />
                  <h3 className="mt-2 font-serif text-2xl leading-snug text-slate-900 sm:text-3xl">
                    <Link to={postHref(school.slug, featured.slug)} className="hover:underline">
                      {featured.title}
                    </Link>
                  </h3>
                  {featured.excerpt && (
                    <p className="mt-2 line-clamp-3 text-slate-600">{featured.excerpt}</p>
                  )}
                </article>
              )}
              <div className="flex flex-col divide-y divide-slate-200 lg:col-span-5">
                {rest.slice(0, 4).map((post) => (
                  <article key={post.id} className="py-5 first:pt-0">
                    <PostMeta post={post} className="tracking-wider text-slate-500 uppercase" />
                    <h3 className="mt-1.5 font-serif text-lg leading-snug text-slate-900">
                      <Link to={postHref(school.slug, post.slug)} className="hover:underline">
                        {post.title}
                      </Link>
                    </h3>
                  </article>
                ))}
                <Link
                  to={blogHref(school.slug)}
                  className="inline-flex min-h-11 items-center gap-2 pt-5 text-xs tracking-[0.2em] text-slate-900 uppercase hover:text-sidebar-primary"
                >
                  Seluruh warta
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </section>

        {data.ppdbOpen && (
          <section className="bg-slate-950 px-4 py-16 text-center text-white">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-5">
              <GoldRule />
              <h2 className="font-serif text-3xl text-balance">
                Penerimaan Murid Baru{' '}
                {stats.activeAcademicYear ? `TA ${stats.activeAcademicYear}` : ''}
              </h2>
              <p className="text-white/70">
                Daftar secara online, unggah berkas, dan pantau status seleksi dari mana saja.
              </p>
              <Link
                to={ppdbHref(school.slug)}
                className={`${goldBtn} bg-sidebar-primary text-slate-950 hover:bg-sidebar-primary/90`}
              >
                Daftar Sekarang
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
