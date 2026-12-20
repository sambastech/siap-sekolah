import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from 'cn';

export type StatCardColor = 'blue' | 'emerald' | 'violet' | 'amber' | 'cyan' | 'rose';

type StatCardProps = {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'primary' | 'destructive';
  color?: StatCardColor;
  to?: string;
};

const COLOR_STYLES: Record<StatCardColor, string> = {
  blue: 'border-blue-700/40 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-blue-900/15',
  emerald:
    'border-emerald-700/40 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-emerald-900/15',
  violet:
    'border-violet-700/40 bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-violet-900/15',
  amber:
    'border-amber-600/40 bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-900/15',
  cyan: 'border-cyan-700/40 bg-gradient-to-br from-cyan-600 to-sky-700 text-white shadow-cyan-900/15',
  rose: 'border-rose-700/40 bg-gradient-to-br from-rose-600 to-red-700 text-white shadow-rose-900/15',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
  color,
  to,
}: StatCardProps) {
  const resolvedColor: StatCardColor | null =
    color ?? (tone === 'destructive' ? 'rose' : tone === 'primary' ? 'blue' : null);

  if (resolvedColor) {
    const className = cn(
      '@container group relative flex h-full min-h-[124px] flex-col justify-between overflow-hidden rounded-xl border p-4 shadow-sm',
      to &&
        'cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
      COLOR_STYLES[resolvedColor],
    );
    const content = (
      <>
        <Icon
          className="pointer-events-none absolute -right-3 -bottom-3 size-24 text-white/10 transition-transform duration-300 group-hover:scale-105"
          aria-hidden="true"
        />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span className="line-clamp-2 text-xs font-medium text-white/85 sm:text-sm">{title}</span>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/20 text-white ring-1 ring-white/25">
            <Icon className="size-4" aria-hidden="true" />
          </span>
        </div>
        <div className="relative z-10 mt-3 flex items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="text-[clamp(0.875rem,8.5cqi,1.5rem)] leading-tight font-bold tracking-tight text-white tabular-nums">
              {value}
            </div>
            {subtitle && <p className="line-clamp-2 text-xs text-white/80">{subtitle}</p>}
          </div>
          {to && (
            <ArrowUpRight
              className="size-4 shrink-0 text-white/75 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white"
              aria-hidden="true"
            />
          )}
        </div>
      </>
    );

    if (to) {
      return (
        <Link to={to} className={className}>
          {content}
        </Link>
      );
    }

    return <div className={className}>{content}</div>;
  }

  const neutralClassName = cn(
    '@container group relative flex h-full min-h-[124px] flex-col justify-between overflow-hidden rounded-xl border bg-card p-4 text-card-foreground shadow-xs',
    to &&
      'cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
  );
  const neutralContent = (
    <>
      <Icon
        className="pointer-events-none absolute -right-3 -bottom-3 size-24 text-foreground/[0.04]"
        aria-hidden="true"
      />
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="line-clamp-2 text-xs font-medium text-muted-foreground sm:text-sm">
          {title}
        </span>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="relative z-10 mt-3 flex items-end justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="text-[clamp(0.875rem,8.5cqi,1.5rem)] leading-tight font-bold tracking-tight tabular-nums">
            {value}
          </div>
          {subtitle && <p className="line-clamp-2 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {to && (
          <ArrowUpRight
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
            aria-hidden="true"
          />
        )}
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} className={neutralClassName}>
        {neutralContent}
      </Link>
    );
  }

  return <div className={neutralClassName}>{neutralContent}</div>;
}
