import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type PaginationBarProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
};

const numberFormatter = new Intl.NumberFormat('id-ID');

function getPageNumbers(current: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | 'ellipsis')[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(totalPages - 1, current + 1);

  if (left > 2) pages.push('ellipsis');
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);
  return pages;
}

export function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
}: PaginationBarProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);
  const pageNumbers = getPageNumbers(page, totalPages);
  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-col gap-3 border-t pt-4 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between"
    >
      <div className="flex items-center justify-between gap-3 md:justify-start">
        <span aria-live="polite">
          <span className="max-md:hidden">Menampilkan </span>
          <span className="font-medium text-foreground tabular-nums">
            {numberFormatter.format(start)}–{numberFormatter.format(end)}
          </span>{' '}
          dari{' '}
          <span className="font-medium text-foreground tabular-nums">
            {numberFormatter.format(total)}
          </span>{' '}
          data
        </span>
        {onPageSizeChange && (
          <label className="flex items-center gap-2">
            <span className="text-xs whitespace-nowrap">
              <span className="max-md:hidden">Baris per halaman</span>
              <span className="md:hidden">Per hal.</span>
            </span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => {
                onPageSizeChange(Number(v));
                onPageChange(1);
              }}
            >
              <SelectTrigger
                className="h-8 w-[72px] text-xs max-md:h-10 max-md:w-20"
                aria-label="Jumlah baris per halaman"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((opt) => (
                  <SelectItem key={opt} value={String(opt)}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1 max-md:gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 max-sm:hidden max-md:size-11"
          aria-label="Halaman pertama"
          disabled={isFirst}
          onClick={() => onPageChange(1)}
        >
          <ChevronsLeft className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2.5 max-md:h-11 max-md:flex-1"
          aria-label="Halaman sebelumnya"
          disabled={isFirst}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="max-[22rem]:sr-only">Sebelumnya</span>
        </Button>

        <div className="hidden items-center gap-1 md:flex">
          {pageNumbers.map((item, idx) =>
            item === 'ellipsis' ? (
              <span
                key={`e-${idx}`}
                className="px-1.5 text-xs text-muted-foreground"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <Button
                key={item}
                type="button"
                variant={item === page ? 'default' : 'outline'}
                size="icon"
                className="size-8 text-xs"
                onClick={() => onPageChange(item)}
                aria-label={`Halaman ${item}`}
                aria-current={item === page ? 'page' : undefined}
              >
                {item}
              </Button>
            ),
          )}
        </div>

        <span className="shrink-0 px-1 text-center text-sm font-medium text-foreground tabular-nums md:hidden">
          {page} / {totalPages}
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2.5 max-md:h-11 max-md:flex-1"
          aria-label="Halaman berikutnya"
          disabled={isLast}
          onClick={() => onPageChange(page + 1)}
        >
          <span className="max-[22rem]:sr-only">Berikutnya</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 max-sm:hidden max-md:size-11"
          aria-label="Halaman terakhir"
          disabled={isLast}
          onClick={() => onPageChange(totalPages)}
        >
          <ChevronsRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
