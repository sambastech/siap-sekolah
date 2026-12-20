import { Megaphone, Newspaper, UserRound } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';

import { cn } from '@/lib/utils';

import { normalizeImageUrl, type BlogPostListItem, type WebsiteLayoutPreset } from '../types';
import { blogHref, formatDate, postHref, splitParagraphs } from './utils';

export function CoverImage({
  src,
  alt,
  className,
  imgClassName,
  fallback,
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  fallback?: ReactNode;
  eager?: boolean;
}) {
  const url = normalizeImageUrl(src);
  return (
    <div className={cn('overflow-hidden bg-muted/50', className)}>
      {url ? (
        <img
          src={url}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          className={cn('size-full object-cover', imgClassName)}
        />
      ) : (
        (fallback ?? (
          <div className="flex size-full items-center justify-center text-muted-foreground/50">
            <Newspaper className="size-7" aria-hidden="true" />
          </div>
        ))
      )}
    </div>
  );
}

export function PrincipalPhoto({
  url,
  name,
  className,
  iconClassName = 'size-16',
}: {
  url: string | null;
  name: string;
  className?: string;
  iconClassName?: string;
}) {
  const src = normalizeImageUrl(url);
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        decoding="async"
        className={cn('object-cover', className)}
      />
    );
  }
  return (
    <div
      className={cn('flex items-center justify-center bg-muted text-muted-foreground', className)}
    >
      <UserRound className={iconClassName} aria-hidden="true" />
    </div>
  );
}

export function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('space-y-3.5', className)}>
      {splitParagraphs(text).map((para, idx) => (
        <p key={idx}>{para}</p>
      ))}
    </div>
  );
}

export function PostMeta({ post, className }: { post: BlogPostListItem; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-xs', className)}>
      {post.category && <span className="font-semibold">{post.category.name}</span>}
      {post.category && post.publishedAt && <span aria-hidden="true">·</span>}
      {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
    </div>
  );
}

const TICKER_STYLES: Record<
  WebsiteLayoutPreset,
  {
    section: string;
    inner: string;
    label: string;
    labelText: string;
    item: string;
    date: string;
    sep: string;
    fade: string;
  }
> = {
  classic: {
    section: 'border-b bg-card',
    inner: '',
    label: 'bg-primary text-primary-foreground hover:bg-primary/90',
    labelText: 'Pengumuman',
    item: 'text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-primary/50',
    fade: 'from-card',
  },
  'modern-split': {
    section: 'px-3 pt-3',
    inner: 'rounded-full border bg-card shadow-xs',
    label: 'm-1 rounded-full bg-primary text-primary-foreground normal-case tracking-normal',
    labelText: 'Info terbaru',
    item: 'text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-sidebar-primary',
    fade: 'from-card',
  },
  portal: {
    section: 'border-b bg-background',
    inner: '',
    label: 'bg-foreground text-background font-serif tracking-widest',
    labelText: 'Kilas Info',
    item: 'font-serif text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-foreground/40',
    fade: 'from-background',
  },
  vocational: {
    section: 'bg-zinc-900 text-white',
    inner: '',
    label: 'bg-sidebar-primary text-zinc-950 font-mono font-bold',
    labelText: 'Info',
    item: 'font-mono text-white/90 hover:text-sidebar-primary',
    date: 'text-white/50',
    sep: 'text-sidebar-primary',
    fade: 'from-zinc-900',
  },
  madrasah: {
    section: 'border-b border-sidebar-primary/30 bg-sidebar-primary/10',
    inner: '',
    label: 'rounded-r-full bg-sidebar text-white pr-5 font-serif normal-case tracking-normal',
    labelText: 'Pengumuman',
    item: 'text-foreground hover:text-primary',
    date: 'text-muted-foreground',
    sep: 'text-sidebar-primary',
    fade: 'from-[#fbfaf6]',
  },
  minimal: {
    section: 'border-b border-foreground/10 bg-white',
    inner: 'max-w-5xl',
    label: 'text-primary normal-case tracking-normal',
    labelText: 'Info',
    item: 'text-foreground/80 font-normal hover:text-foreground',
    date: 'text-muted-foreground',
    sep: 'text-foreground/20',
    fade: 'from-white',
  },
  playful: {
    section: 'bg-amber-100',
    inner: '',
    label: 'm-1 rounded-2xl bg-rose-400 text-white normal-case tracking-normal font-extrabold',
    labelText: 'Info Seru',
    item: 'font-bold text-slate-700 hover:text-primary',
    date: 'text-amber-700',
    sep: 'text-sky-400',
    fade: 'from-amber-100',
  },
  prestige: {
    section: 'border-b border-sidebar-primary/30 bg-slate-900 text-white',
    inner: '',
    label: 'border-r border-sidebar-primary/40 text-sidebar-primary tracking-[0.25em] font-normal',
    labelText: 'Maklumat',
    item: 'font-serif text-white/85 hover:text-sidebar-primary',
    date: 'text-white/45',
    sep: 'text-sidebar-primary/60',
    fade: 'from-slate-900',
  },
  nature: {
    section: 'bg-emerald-900 text-white',
    inner: '',
    label: 'm-1 rounded-full bg-emerald-400 text-emerald-950 normal-case tracking-normal',
    labelText: 'Kabar',
    item: 'text-emerald-50 hover:text-emerald-300',
    date: 'text-emerald-200/60',
    sep: 'text-emerald-400',
    fade: 'from-emerald-900',
  },
  gradient: {
    section: 'bg-linear-to-r from-primary to-sidebar-primary text-white',
    inner: '',
    label: 'm-1 rounded-lg bg-white/20 text-white normal-case tracking-normal backdrop-blur',
    labelText: 'Info',
    item: 'text-white hover:text-white/80',
    date: 'text-white/65',
    sep: 'text-white/50',
    fade: 'from-sidebar-primary',
  },
  nusantara: {
    section: 'border-b border-stone-200 bg-[#f4efe6]',
    inner: '',
    label: 'bg-primary text-primary-foreground font-serif normal-case tracking-normal',
    labelText: 'Warta',
    item: 'text-stone-900 hover:text-primary',
    date: 'text-stone-500',
    sep: 'text-sidebar-primary',
    fade: 'from-[#f4efe6]',
  },
  bento: {
    section: 'px-3 pt-3 bg-slate-50/70',
    inner: 'rounded-full border bg-white shadow-xs',
    label: 'm-1 rounded-full bg-primary text-primary-foreground normal-case tracking-normal',
    labelText: 'Pengumuman',
    item: 'text-slate-900 hover:text-primary',
    date: 'text-slate-500',
    sep: 'text-sidebar-primary',
    fade: 'from-white',
  },
};

export function AnnouncementTicker({
  posts,
  schoolSlug,
  variant = 'classic',
}: {
  posts: BlogPostListItem[];
  schoolSlug: string;
  variant?: WebsiteLayoutPreset;
}) {
  if (posts.length === 0) return null;
  const st = TICKER_STYLES[variant] ?? TICKER_STYLES.classic;

  const renderItems = (copy: 'main' | 'clone') =>
    posts.map((post) => (
      <li key={`${copy}-${post.id}`} className="flex shrink-0 items-center">
        <Link
          to={postHref(schoolSlug, post.slug)}
          tabIndex={copy === 'clone' ? -1 : undefined}
          className={cn(
            'inline-flex min-h-10 items-center gap-2 px-4 text-sm font-medium hover:underline',
            st.item,
          )}
        >
          {post.publishedAt && (
            <time dateTime={post.publishedAt} className={cn('text-xs font-normal', st.date)}>
              {formatDate(post.publishedAt)}
            </time>
          )}
          <span className="whitespace-nowrap">{post.title}</span>
        </Link>
        <StarOrnament className={cn('size-2.5', st.sep)} />
      </li>
    ));

  return (
    <section aria-label="Pengumuman penting" className={st.section}>
      <div className={cn('mx-auto flex max-w-6xl items-stretch overflow-hidden', st.inner)}>
        <Link
          to={blogHref(schoolSlug)}
          className={cn(
            'relative z-10 inline-flex shrink-0 items-center gap-1.5 px-3 text-xs font-semibold tracking-wide uppercase sm:px-4',
            st.label,
          )}
        >
          <Megaphone className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">{st.labelText}</span>
        </Link>
        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div className="erp-marquee-track">
            <ul className="flex min-w-6xl shrink-0 items-center">{renderItems('main')}</ul>
            <ul aria-hidden="true" className="flex min-w-6xl shrink-0 items-center">
              {renderItems('clone')}
            </ul>
          </div>
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l to-transparent',
              st.fade,
            )}
          />
        </div>
      </div>
    </section>
  );
}

export function IslamicPattern({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 size-full', className)}
    >
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="16" y="16" width="24" height="24" />
            <rect x="16" y="16" width="24" height="24" transform="rotate(45 28 28)" />
            <circle cx="28" cy="28" r="5" />
            <path d="M0 0 L8 8 M56 0 L48 8 M0 56 L8 48 M56 56 L48 48" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function StarOrnament({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-4', className)}>
      <g fill="currentColor">
        <rect x="6" y="6" width="12" height="12" />
        <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
      </g>
    </svg>
  );
}

export function OrnamentDivider({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('flex items-center justify-center gap-3', className)}>
      <span className="h-px w-12 bg-current opacity-40" />
      <StarOrnament className="size-3.5" />
      <span className="h-px w-12 bg-current opacity-40" />
    </div>
  );
}

export function GridPattern({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0', className)}
      style={{
        backgroundImage:
          'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
        backgroundSize: '40px 40px',
      }}
    />
  );
}
