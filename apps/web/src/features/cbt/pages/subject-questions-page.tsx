import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { ExcelImportButton } from '@/components/excel-import-button';
import { PageHeader } from '@/components/layout/page-header';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';

import { QuestionDialog } from '../components/question-dialog';
import { keySummary, TYPE_LABELS } from '../question-types';
import { useQuestions } from '../hooks';
import type { Question } from '../types';

const STATUSES = ['ACTIVE', 'INACTIVE', 'ALL'] as const;

export function Component() {
  const [search, setSearch] = useUrlSearch();
  const subject = useParams().subject ?? '';
  const [status, setStatus] = useUrlState('status', 'ACTIVE', STATUSES);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const { data, isLoading, isFetching, error, refetch } = useQuestions({
    page,
    pageSize,
    search: debounced || undefined,
    subject,
    status,
  });
  const [editing, setEditing] = useState<Question | 'new' | null>(null);
  const columns = useMemo<DataTableColumn<Question>[]>(
    () => [
      {
        id: 'prompt',
        header: 'Soal',
        mobile: 'title',
        hideable: false,
        cell: (q) => (
          <div className="max-w-xl">
            <div className="line-clamp-2 font-medium whitespace-pre-line">{q.prompt}</div>
            <div className="line-clamp-1 text-xs text-muted-foreground">{keySummary(q)}</div>
          </div>
        ),
      },
      {
        id: 'type',
        header: 'Jenis',
        sortValue: (q) => TYPE_LABELS[q.type],
        cell: (q) => <Badge variant="outline">{TYPE_LABELS[q.type]}</Badge>,
      },
      {
        id: 'points',
        header: 'Bobot',
        align: 'right',
        className: 'tabular-nums',
        cell: (q) => q.points,
      },
      {
        id: 'used',
        header: 'Dipakai',
        align: 'right',
        className: 'tabular-nums',
        defaultHidden: true,
        cell: (q) => `${q.usedInExams} ujian`,
      },
      {
        id: 'status',
        header: 'Status',
        cell: (q) => (
          <Badge variant={q.isActive ? 'outline' : 'secondary'}>
            {q.isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (q) => (
          <RowActions
            label="soal"
            items={[{ label: 'Ubah', icon: Pencil, onSelect: () => setEditing(q) }]}
          />
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/cbt/questions"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Bank soal
      </Link>
      <PageHeader
        title={subject}
        description={`Soal mapel ${subject}${data ? ` · ${data.meta.total} soal` : ''}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <ExcelImportButton
              title={`Import soal ${subject}`}
              description="Satu file untuk satu mapel. Template berisi satu sheet per jenis soal (PG, PG Kompleks, Benar-Salah, Menjodohkan, Isian, Uraian); isi kolom no sebagai nomor soal. Sheet yang tidak dipakai boleh dikosongkan."
              templatePath="/cbt/questions/import/template"
              templateFilename="template-import-soal.xlsx"
              importPath={`/cbt/questions/import?subject=${encodeURIComponent(subject)}`}
              invalidateKey={['cbt']}
            />
            <Button onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah soal
            </Button>
          </div>
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(q) => q.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={!!debounced || status !== 'ACTIVE'}
            onResetFilters={() => {
              setSearch('');
              setStatus('ACTIVE');
              setPage(1);
            }}
            emptyMessage="Belum ada soal di mapel ini."
            emptyAction={
              <Button size="sm" onClick={() => setEditing('new')}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah soal
              </Button>
            }
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="q-search"
                  label="Cari soal"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Isi pertanyaan"
                />
                <SelectFilter
                  id="q-status"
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
      <QuestionDialog
        question={editing}
        defaultSubject={subject}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
