import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Inbox,
  RefreshCw,
  RotateCcw,
  Rows3,
} from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';

import { DataTableSkeleton } from '@/components/data-table-skeleton';
import {
  ColumnVisibilityMenu,
  DataTableToolbarSlot,
  FilterToggleButton,
} from '@/components/data-table-toolbar';
import { useToolbarCollapse } from '@/hooks/use-toolbar-collapse';
import { PaginationBar } from '@/components/pagination-bar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from 'cn';

export type DataTableColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number | null | undefined;
  align?: 'left' | 'right' | 'center';
  className?: string;
  headerClassName?: string;
  hideable?: boolean;
  defaultHidden?: boolean;
  mobile?: 'title' | 'full' | 'hidden' | 'actions';
};

type SortState = { id: string; dir: 'asc' | 'desc' } | null;

type DataTableProps<T> = {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;
  isLoading?: boolean;
  error?: Error | null;
  onRetry?: () => void;
  toolbar?: ReactNode;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  emptyMessage?: string;
  emptyFilteredMessage?: string;
  emptyAction?: ReactNode;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (pageSize: number) => void;
  };
  selectable?: boolean;
  selectedIds?: Set<string>;
  onSelectionChange?: (next: Set<string>) => void;
  bulkActions?: (selectedRows: T[], clearSelection: () => void) => ReactNode;
  renderMobileCard?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
};

export function DataTable<T>({
  data,
  columns,
  getRowId,
  isLoading = false,
  error = null,
  onRetry,
  toolbar,
  hasActiveFilters = false,
  onResetFilters,
  onRefresh,
  isRefreshing = false,
  emptyMessage = 'Belum ada data.',
  emptyFilteredMessage = 'Tidak ada data yang sesuai dengan filter.',
  emptyAction,
  pagination,
  selectable = false,
  selectedIds,
  onSelectionChange,
  bulkActions,
  renderMobileCard,
  onRowClick,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>(null);
  const filters = useToolbarCollapse();
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(
    () => new Set(columns.filter((c) => c.defaultHidden).map((c) => c.id)),
  );

  const visibleColumns = useMemo(
    () => columns.filter((c) => !hiddenCols.has(c.id)),
    [columns, hiddenCols],
  );
  const mobileTitleId = (
    visibleColumns.find((c) => c.mobile === 'title') ??
    visibleColumns.find((c) => !c.mobile || c.mobile === 'full')
  )?.id;

  const sortedData = useMemo(() => {
    if (!sort) return data;
    const col = columns.find((c) => c.id === sort.id);
    if (!col?.sortValue) return data;
    const getter = col.sortValue;
    return [...data].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), 'id', { numeric: true, sensitivity: 'base' });
      return sort.dir === 'asc' ? cmp : -cmp;
    });
  }, [data, columns, sort]);

  const toggleSort = (colId: string) => {
    setSort((prev) => {
      if (!prev || prev.id !== colId) return { id: colId, dir: 'asc' };
      if (prev.dir === 'asc') return { id: colId, dir: 'desc' };
      return null;
    });
  };

  const toggleColumn = (colId: string) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(colId)) next.delete(colId);
      else next.add(colId);
      return next;
    });
  };

  const allVisibleIds = useMemo(() => sortedData.map(getRowId), [sortedData, getRowId]);
  const allSelected =
    selectable &&
    !!selectedIds &&
    allVisibleIds.length > 0 &&
    allVisibleIds.every((id) => selectedIds.has(id));
  const someSelected =
    selectable && !!selectedIds && allVisibleIds.some((id) => selectedIds.has(id)) && !allSelected;

  const selectedRows = useMemo(() => {
    if (!selectable || !selectedIds || selectedIds.size === 0) return [];
    return sortedData.filter((r) => selectedIds.has(getRowId(r)));
  }, [selectable, selectedIds, sortedData, getRowId]);

  const toggleAll = () => {
    if (!onSelectionChange || !selectedIds) return;
    const next = new Set(selectedIds);
    if (allSelected) {
      allVisibleIds.forEach((id) => next.delete(id));
    } else {
      allVisibleIds.forEach((id) => next.add(id));
    }
    onSelectionChange(next);
  };

  const toggleRow = (id: string) => {
    if (!onSelectionChange || !selectedIds) return;
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange(next);
  };

  const hideableCols = columns.filter((c) => c.hideable !== false);
  const cellPad = density === 'compact' ? 'py-1.5 px-2.5 text-xs' : 'py-2.5 px-3 text-sm';

  return (
    <div data-slot="data-table" className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        {toolbar && (
          <DataTableToolbarSlot
            id={filters.id}
            toolbarRef={filters.ref}
            collapsed={filters.collapsed}
          >
            {toolbar}
          </DataTableToolbarSlot>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {filters.collapsible && (
              <FilterToggleButton
                controls={filters.id}
                expanded={filters.expanded}
                active={hasActiveFilters}
                onToggle={filters.toggle}
              />
            )}
            {hasActiveFilters && onResetFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={onResetFilters}>
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filter
              </Button>
            )}
            {selectedRows.length > 0 && bulkActions && (
              <div className="flex items-center gap-2 rounded-md border bg-primary/5 px-2.5 py-1 text-xs">
                <span className="font-medium text-primary">{selectedRows.length} dipilih</span>
                {bulkActions(selectedRows, () => onSelectionChange?.(new Set()))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onRefresh && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8"
                onClick={onRefresh}
                disabled={isRefreshing}
                aria-label="Muat ulang data"
              >
                <RefreshCw
                  className={cn('size-3.5', isRefreshing && 'animate-spin')}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Muat ulang</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 max-md:hidden"
              onClick={() => setDensity((d) => (d === 'comfortable' ? 'compact' : 'comfortable'))}
              title="Ubah kerapatan baris"
            >
              <Rows3 className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {density === 'comfortable' ? 'Nyaman' : 'Rapat'}
              </span>
            </Button>

            {hideableCols.length > 0 && (
              <ColumnVisibilityMenu
                columns={hideableCols}
                hiddenIds={hiddenCols}
                onToggle={toggleColumn}
              />
            )}
          </div>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription className="flex items-center justify-between gap-2">
            <span>{error.message}</span>
            {onRetry && (
              <Button type="button" variant="outline" size="sm" onClick={onRetry}>
                Coba lagi
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <DataTableSkeleton headers={visibleColumns} selectable={selectable} />
      ) : sortedData.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-12 text-center">
          <Inbox className="size-10 text-muted-foreground/60" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            {hasActiveFilters ? emptyFilteredMessage : emptyMessage}
          </p>
          <div className="flex items-center gap-2">
            {hasActiveFilters && onResetFilters && (
              <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset filter
              </Button>
            )}
            {emptyAction}
          </div>
        </div>
      ) : (
        <>
          <div
            className={cn(
              'overflow-hidden rounded-lg border',
              renderMobileCard
                ? 'hidden md:block'
                : 'block max-md:overflow-visible max-md:rounded-none max-md:border-0',
            )}
          >
            <Table className={renderMobileCard ? undefined : 'table-cards'}>
              <TableHeader className="sticky top-0 z-10">
                <TableRow className="bg-secondary/70 hover:bg-secondary/70">
                  {selectable && (
                    <TableHead className="w-10 px-3">
                      <Checkbox
                        checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                        onCheckedChange={toggleAll}
                        aria-label="Pilih semua baris"
                      />
                    </TableHead>
                  )}
                  {visibleColumns.map((col) => {
                    const isSorted = sort?.id === col.id;
                    const alignClass =
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';
                    return (
                      <TableHead
                        key={col.id}
                        className={cn('px-3 font-semibold', alignClass, col.headerClassName)}
                      >
                        {col.sortValue ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col.id)}
                            className={cn(
                              'inline-flex items-center gap-1.5 hover:text-primary',
                              col.align === 'right' && 'ml-auto flex-row-reverse',
                            )}
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sort.dir === 'asc' ? (
                                <ArrowUp className="size-3.5 text-primary" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="size-3.5 text-primary" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown
                                className="size-3.5 text-muted-foreground/60"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedData.map((row) => {
                  const id = getRowId(row);
                  const isSelected = !!selectedIds?.has(id);
                  return (
                    <TableRow
                      key={id}
                      data-state={isSelected ? 'selected' : undefined}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={cn(onRowClick && 'cursor-pointer')}
                    >
                      {selectable && (
                        <TableCell
                          data-mobile="select"
                          className="w-10 px-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleRow(id)}
                            aria-label="Pilih baris"
                          />
                        </TableCell>
                      )}
                      {visibleColumns.map((col) => {
                        const alignClass =
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left';
                        return (
                          <TableCell
                            key={col.id}
                            data-mobile={col.id === mobileTitleId ? 'title' : col.mobile}
                            className={cn(cellPad, 'whitespace-normal', alignClass, col.className)}
                          >
                            {col.cell(row)}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {renderMobileCard && (
            <div className="flex flex-col gap-3 md:hidden [&>div>*]:bg-card [&>div>*]:shadow-xs">
              {sortedData.map((row) => (
                <div key={getRowId(row)}>{renderMobileCard(row)}</div>
              ))}
            </div>
          )}

          {pagination && (
            <PaginationBar
              page={pagination.page}
              pageSize={pagination.pageSize}
              total={pagination.total}
              onPageChange={pagination.onPageChange}
              onPageSizeChange={pagination.onPageSizeChange}
            />
          )}
        </>
      )}
    </div>
  );
}
