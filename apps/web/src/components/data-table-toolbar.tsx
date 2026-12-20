import { ChevronDown, Columns3, SlidersHorizontal } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function DataTableToolbarSlot({
  id,
  toolbarRef,
  collapsed,
  children,
}: {
  id: string;
  toolbarRef: RefObject<HTMLDivElement | null>;
  collapsed: boolean;
  children: ReactNode;
}) {
  return (
    <div
      ref={toolbarRef}
      id={id}
      data-slot="data-table-toolbar"
      data-collapsed={collapsed ? '' : undefined}
    >
      {children}
    </div>
  );
}

export function FilterToggleButton({
  controls,
  expanded,
  active,
  onToggle,
}: {
  controls: string;
  expanded: boolean;
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="relative md:hidden"
      aria-expanded={expanded}
      aria-controls={controls}
      onClick={onToggle}
    >
      <SlidersHorizontal className="size-4" aria-hidden="true" />
      Filter
      {active && (
        <span className="size-2 rounded-full bg-primary" aria-label="Filter aktif" role="status" />
      )}
      <ChevronDown
        className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
        aria-hidden="true"
      />
    </Button>
  );
}

export function ColumnVisibilityMenu({
  columns,
  hiddenIds,
  onToggle,
}: {
  columns: { id: string; header: string }[];
  hiddenIds: Set<string>;
  onToggle: (id: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="h-8 max-md:hidden">
          <Columns3 className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Kolom</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>Tampilkan kolom</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {columns.map((col) => (
          <DropdownMenuCheckboxItem
            key={col.id}
            checked={!hiddenIds.has(col.id)}
            onCheckedChange={() => onToggle(col.id)}
          >
            {col.header}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
