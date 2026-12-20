import { Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { ExcelImportButton } from '@/components/excel-import-button';
import { ExcelExportButton } from '@/components/excel-export-button';
import { PageHeader } from '@/components/layout/page-header';
import { RowActionButton, RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { blankToUndefined } from '@/lib/form-values';
import { ALL } from '@/lib/select-values';
import { toQuery } from '@/lib/to-query';

import { useBooks, useSaveBook } from '../hooks';
import type { Book } from '../types';

const STATUSES = ['ACTIVE', 'INACTIVE', 'ALL'] as const;
const FIELDS: FormField[] = [
  {
    name: 'code',
    label: 'Kode buku',
    required: true,
    maxLength: 40,
    placeholder: 'Contoh: B-0001',
  },
  { name: 'copies', label: 'Jumlah eksemplar', type: 'number', required: true },
  { name: 'title', label: 'Judul', required: true, wide: true, maxLength: 200 },
  { name: 'author', label: 'Pengarang', maxLength: 150 },
  { name: 'publisher', label: 'Penerbit', maxLength: 150 },
  { name: 'publishYear', label: 'Tahun terbit', type: 'number' },
  { name: 'isbn', label: 'ISBN', maxLength: 20 },
  { name: 'category', label: 'Kategori', maxLength: 80, placeholder: 'Contoh: Fiksi' },
  { name: 'shelf', label: 'Rak', maxLength: 40 },
  { name: 'isActive', label: 'Aktif (bisa dipinjam)', type: 'checkbox' },
];

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('library.book.manage');
  const canExport = !!me?.permissions.includes('library.report.export');
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', 'ACTIVE', STATUSES);
  const [category, setCategory] = useUrlState('category', ALL);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data, isLoading, isFetching, error, refetch } = useBooks({
    page,
    pageSize,
    search: debounced || undefined,
    status,
    category: category !== ALL ? category : undefined,
  });
  const save = useSaveBook();
  const [editing, setEditing] = useState<Book | 'new' | null>(null);
  const initial = useMemo<FormValues>(() => {
    const b = editing && editing !== 'new' ? editing : null;
    return {
      code: b?.code ?? '',
      copies: b ? String(b.copies) : '1',
      title: b?.title ?? '',
      author: b?.author ?? '',
      publisher: b?.publisher ?? '',
      publishYear: b?.publishYear ? String(b.publishYear) : '',
      isbn: b?.isbn ?? '',
      category: b?.category ?? '',
      shelf: b?.shelf ?? '',
      isActive: b?.isActive ?? true,
    };
  }, [editing]);

  const columns = useMemo<DataTableColumn<Book>[]>(
    () => [
      {
        id: 'title',
        header: 'Judul',
        mobile: 'title',
        hideable: false,
        sortValue: (b) => b.title,
        cell: (b) => (
          <div>
            <div className="font-medium">{b.title}</div>
            <div className="text-xs text-muted-foreground">
              {[b.author, b.publisher, b.publishYear].filter(Boolean).join(' · ') || '—'}
            </div>
          </div>
        ),
      },
      { id: 'code', header: 'Kode', className: 'font-mono text-xs', cell: (b) => b.code },
      { id: 'category', header: 'Kategori', cell: (b) => b.category ?? '—' },
      { id: 'shelf', header: 'Rak', defaultHidden: true, cell: (b) => b.shelf ?? '—' },
      {
        id: 'stock',
        header: 'Tersedia',
        align: 'right',
        className: 'tabular-nums',
        sortValue: (b) => b.available,
        cell: (b) => (
          <span className={b.available === 0 ? 'text-destructive' : ''}>
            {b.available}/{b.copies}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (b) => (
          <Badge variant={b.isActive ? 'outline' : 'secondary'}>
            {b.isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (b) =>
          canManage ? (
            <RowActions label={b.title}>
              <RowActionButton icon={Pencil} onClick={() => setEditing(b)}>
                Ubah
              </RowActionButton>
            </RowActions>
          ) : null,
      },
    ],
    [canManage],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Katalog buku"
        description="Koleksi buku perpustakaan dan stok yang tersedia"
        actions={
          canManage || canExport ? (
            <div className="flex flex-wrap gap-2">
              {canExport && (
                <ExcelExportButton
                  path={`/library/books/export${toQuery({ search: debounced || undefined, status, category: category !== ALL ? category : undefined })}`}
                  filename="katalog-buku.xlsx"
                  label="Export katalog"
                />
              )}
              {canManage && (
                <ExcelImportButton
                  title="Import Katalog Buku (Excel)"
                  description="Unggah file Excel sesuai template untuk menambahkan banyak buku sekaligus. Periksa hasil pratinjau sebelum menyimpan."
                  templatePath="/library/books/import/template"
                  templateFilename="template-import-buku.xlsx"
                  importPath="/library/books/import"
                  invalidateKey={['library', 'books']}
                />
              )}
              {canManage && (
                <Button onClick={() => setEditing('new')}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah buku
                </Button>
              )}
            </div>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(b) => b.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={!!debounced || status !== 'ACTIVE' || category !== ALL}
            onResetFilters={() => {
              setSearch('');
              setStatus('ACTIVE');
              setCategory(ALL);
              setPage(1);
            }}
            emptyMessage="Belum ada buku."
            emptyAction={
              canManage ? (
                <Button size="sm" onClick={() => setEditing('new')}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah buku
                </Button>
              ) : undefined
            }
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="book-search"
                  label="Cari buku"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Judul, kode, pengarang, ISBN"
                />
                <SelectFilter
                  id="book-category"
                  label="Kategori"
                  value={category}
                  onChange={(v) => {
                    setCategory(v);
                    setPage(1);
                  }}
                  options={[
                    { value: ALL, label: 'Semua' },
                    ...(data?.categories ?? []).map((c) => ({ value: c, label: c })),
                  ]}
                />
                <SelectFilter
                  id="book-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ACTIVE', label: 'Aktif' },
                    { value: 'INACTIVE', label: 'Nonaktif' },
                    { value: 'ALL', label: 'Semua' },
                  ]}
                />
              </FilterBar>
            }
            pagination={{
              page: data?.meta.page ?? page,
              pageSize: data?.meta.pageSize ?? pageSize,
              total: data?.meta.total ?? 0,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
          />
        </CardContent>
      </Card>
      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing === 'new' ? 'Tambah buku' : 'Ubah buku'}
        fields={FIELDS}
        initial={initial}
        onSubmit={async (v) => {
          await save.mutateAsync({
            id: editing && editing !== 'new' ? editing.id : undefined,
            body: {
              code: String(v.code).trim(),
              title: String(v.title).trim(),
              copies: Number(v.copies),
              author: blankToUndefined(v.author),
              publisher: blankToUndefined(v.publisher),
              publishYear: blankToUndefined(v.publishYear) ? Number(v.publishYear) : undefined,
              isbn: blankToUndefined(v.isbn),
              category: blankToUndefined(v.category),
              shelf: blankToUndefined(v.shelf),
              isActive: v.isActive === true,
            },
          });
          toast.success('Buku disimpan');
        }}
      />
    </div>
  );
}
