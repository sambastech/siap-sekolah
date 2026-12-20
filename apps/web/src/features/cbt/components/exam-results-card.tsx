import { Download, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format';

import { exportResults } from '../api';
import { useExamResults, useResetAttempt } from '../hooks';
import type { ExamResults } from '../types';

type Row = ExamResults['rows'][number];

const PAGE_SIZE = 25;
const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Semua status' },
  { value: 'SUBMITTED', label: 'Selesai' },
  { value: 'IN_PROGRESS', label: 'Mengerjakan' },
  { value: 'NOT_STARTED', label: 'Belum' },
];

const STATUS: Record<
  Row['status'],
  { label: string; variant: 'default' | 'secondary' | 'outline' }
> = {
  NOT_STARTED: { label: 'Belum', variant: 'outline' },
  IN_PROGRESS: { label: 'Mengerjakan', variant: 'secondary' },
  SUBMITTED: { label: 'Selesai', variant: 'default' },
};

export function ExamResultsCard({
  examId,
  live,
  canExport,
  canReset,
}: {
  examId: string;
  live: boolean;
  canExport: boolean;
  canReset: boolean;
}) {
  const { data, isLoading, error, refetch } = useExamResults(examId, true, live);
  const reset = useResetAttempt();
  const [exporting, setExporting] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.rows ?? []).filter(
      (r) =>
        (status === 'ALL' || r.status === status) &&
        (!q ||
          r.student.name.toLowerCase().includes(q) ||
          r.student.nis.toLowerCase().includes(q) ||
          (r.classroom ?? '').toLowerCase().includes(q)),
    );
  }, [data, search, status]);
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = search !== '' || status !== 'ALL';
  const columns = useMemo<DataTableColumn<Row>[]>(
    () => [
      {
        id: 'student',
        header: 'Siswa',
        mobile: 'title',
        hideable: false,
        sortValue: (r) => r.student.name,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.student.name}</div>
            <div className="text-xs text-muted-foreground">
              {r.student.nis}
              {r.classroom ? ` · ${r.classroom}` : ''}
            </div>
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => <Badge variant={STATUS[r.status].variant}>{STATUS[r.status].label}</Badge>,
      },
      {
        id: 'submittedAt',
        header: 'Dikumpulkan',
        defaultHidden: true,
        cell: (r) => (r.submittedAt ? formatDateTime(r.submittedAt) : '—'),
      },
      {
        id: 'correct',
        header: 'Benar',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => r.correctCount ?? '—',
      },
      {
        id: 'score',
        header: 'Nilai',
        align: 'right',
        className: 'tabular-nums font-medium',
        sortValue: (r) => r.score ?? -1,
        cell: (r) =>
          r.score !== null ? (
            r.score
          ) : r.gradingPending ? (
            <Badge variant="secondary">Menunggu koreksi</Badge>
          ) : (
            '—'
          ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (r) =>
          canReset && r.status !== 'NOT_STARTED' ? (
            <RowActions
              label={r.student.name}
              items={[
                {
                  label: 'Ulang ujian',
                  icon: RotateCcw,
                  destructive: true,
                  confirm: {
                    title: `Izinkan ${r.student.name} mengulang?`,
                    description: 'Jawaban dan nilai sebelumnya dihapus (tercatat di log audit).',
                    confirmLabel: 'Ulang',
                    destructive: true,
                  },
                  onSelect: () =>
                    reset.mutate(
                      { examId, studentId: r.student.id },
                      {
                        onSuccess: () => toast.success('Siswa bisa mengerjakan ulang'),
                        onError: (e) => toast.error(e.message),
                      },
                    ),
                },
              ]}
            />
          ) : null,
      },
    ],
    [canReset, examId, reset],
  );
  const s = data?.summary;
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base">Hasil</CardTitle>
          {s && (
            <CardDescription>
              {s.submitted}/{s.participants} selesai
              {s.inProgress ? ` · ${s.inProgress} mengerjakan` : ''}
              {s.average !== null
                ? ` · rata-rata ${s.average} (tertinggi ${s.highest}, terendah ${s.lowest})`
                : ''}
            </CardDescription>
          )}
        </div>
        {canExport && (
          <Button
            variant="outline"
            size="sm"
            disabled={exporting}
            onClick={() => {
              setExporting(true);
              exportResults(examId)
                .catch((e: Error) => toast.error(e.message))
                .finally(() => setExporting(false));
            }}
          >
            <Download className="size-4" aria-hidden="true" />
            Excel
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <DataTable
          data={pageRows}
          columns={columns}
          getRowId={(r) => r.student.id}
          isLoading={isLoading}
          error={error}
          onRetry={() => void refetch()}
          emptyMessage="Belum ada siswa di kelas peserta."
          hasActiveFilters={hasFilters}
          onResetFilters={() => {
            setSearch('');
            setStatus('ALL');
            setPage(1);
          }}
          toolbar={
            <FilterBar>
              <SearchFilter
                id="result-search"
                label="Cari siswa"
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                placeholder="Nama, NIS, atau kelas"
              />
              <SelectFilter
                id="result-status"
                label="Status"
                value={status}
                onChange={(v) => {
                  setStatus(v);
                  setPage(1);
                }}
                options={STATUS_OPTIONS}
              />
            </FilterBar>
          }
          pagination={{
            page,
            pageSize: PAGE_SIZE,
            total: filtered.length,
            onPageChange: setPage,
          }}
        />
      </CardContent>
    </Card>
  );
}
