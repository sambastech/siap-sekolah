import { ArrowLeft, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Card } from '@/components/ui/card';

import { pageTitle, softCard } from '../styles';

export function PortalPageHeader({
  title,
  description,
  backTo,
  backLabel = 'Beranda',
  action,
}: {
  title: string;
  description?: string;
  backTo?: string;
  backLabel?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      {backTo && (
        <Link
          to={backTo}
          className="inline-flex w-fit items-center gap-1 rounded-md py-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className={pageTitle}>{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}

export function PortalEmpty({
  icon: Icon,
  title,
  description,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  compact?: boolean;
}) {
  return (
    <Card
      size="sm"
      className={`${softCard} items-center gap-2 px-6 text-center ${compact ? 'py-7' : 'py-10'}`}
    >
      <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/8 text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium">{title}</p>
      {description && (
        <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{description}</p>
      )}
    </Card>
  );
}

export type StatusTone = 'attention' | 'success' | 'neutral';
