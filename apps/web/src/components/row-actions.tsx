import { type LucideIcon, MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { type ConfirmOptions, useConfirm } from '@/hooks/use-confirm';

export type RowMenuAction = {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  confirm?: ConfirmOptions;
};

export function RowActions({
  label,
  children,
  items = [],
}: {
  label: string;
  children?: ReactNode;
  items?: RowMenuAction[];
}) {
  const confirm = useConfirm();
  const visibleItems = items.filter((item) => !item.hidden);
  const run = (item: RowMenuAction) => {
    if (!item.confirm) {
      item.onSelect();
      return;
    }
    const options = item.confirm;
    window.setTimeout(() => {
      void confirm(options).then((ok) => ok && item.onSelect());
    }, 0);
  };
  return (
    <div
      className="flex items-center justify-end gap-1.5 whitespace-nowrap"
      onClick={(e) => e.stopPropagation()}
    >
      {children}
      {items.length > 0 && visibleItems.length === 0 && (
        <span className="size-8 shrink-0 max-md:hidden" aria-hidden="true" />
      )}
      {visibleItems.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Aksi lain untuk ${label}`}
              title="Aksi lain"
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              return (
                <DropdownMenuItem
                  key={item.label}
                  variant={item.destructive ? 'destructive' : 'default'}
                  disabled={item.disabled}
                  onSelect={() => run(item)}
                >
                  {Icon && <Icon aria-hidden="true" />}
                  {item.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

export function RowActionButton({
  children,
  icon: Icon,
  onClick,
  to,
  disabled,
}: {
  children: ReactNode;
  icon?: LucideIcon;
  onClick?: () => void;
  to?: string;
  disabled?: boolean;
}) {
  const content = (
    <>
      {Icon && <Icon className="size-3.5" aria-hidden="true" />}
      {children}
    </>
  );
  if (to) {
    return (
      <Button asChild variant="outline" size="sm">
        <Link to={to}>{content}</Link>
      </Button>
    );
  }
  return (
    <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onClick}>
      {content}
    </Button>
  );
}
