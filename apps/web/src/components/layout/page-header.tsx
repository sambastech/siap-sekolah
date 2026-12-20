import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: ReactNode;
  description?: string;
  actions?: ReactNode;
};

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 md:items-start">
      <h1 className="min-w-0 flex-1 basis-32 text-2xl font-bold tracking-tight break-words text-primary max-md:basis-full">
        {title}
      </h1>
      {actions && (
        <div
          data-slot="page-header-actions"
          className="flex flex-wrap items-center gap-2 max-md:order-last max-md:w-full max-md:pt-1"
        >
          {actions}
        </div>
      )}
      {description && (
        <p className="basis-full text-sm text-muted-foreground md:order-last">{description}</p>
      )}
    </div>
  );
}
