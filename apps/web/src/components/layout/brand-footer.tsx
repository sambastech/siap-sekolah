import { Link } from 'react-router';

import { cn } from 'cn';
import { APP_DOMAIN, BRAND, PRIMARY_ORIGIN } from '@/lib/site-host';

export function BrandFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        'flex flex-wrap items-center justify-center gap-x-2 gap-y-1 py-4 text-center text-xs text-muted-foreground',
        className,
      )}
    >
      <span>
        © {new Date().getFullYear()} {BRAND.company} · Ditenagai oleh{' '}
        <a
          href={PRIMARY_ORIGIN}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-foreground/80 underline-offset-4 hover:text-primary hover:underline"
        >
          {BRAND.name} ({APP_DOMAIN})
        </a>
      </span>
      <span aria-hidden="true">·</span>
      <a
        href={BRAND.sourceRepoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="underline-offset-4 hover:text-primary hover:underline"
      >
        Lisensi {BRAND.licenseName} · Source Code
      </a>
      <span aria-hidden="true">·</span>
      <Link
        to="/about"
        className="rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary ring-1 ring-primary/20 transition-colors hover:bg-primary/15"
      >
        v{__APP_VERSION__}
      </Link>
    </footer>
  );
}
