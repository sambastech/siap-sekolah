import { Check, CheckCheck } from 'lucide-react';
import { useMemo, useState } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { usePermission } from '@/features/auth/use-me';
import { formatDateId } from '@/features/core/types';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlState } from '@/hooks/use-url-state';

import { usePklJournals, usePklMutations } from '../hooks';
import { JOURNAL_STATUS_LABEL, type PklJournal, type PklJournalStatus } from '../types';

const STATUS_FILTERS = ['ALL', 'SUBMITTED', 'APPROVED', 'REVISION'] as const;

export function Component() {
  const canReview = usePermission('pkl.journal.review');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 250);
  const [status, setStatus] = useUrlState('status', 'ALL', STATUS_FILTERS);
  const [page, setPage] = useUrlNumber('page', 1);
  const [limit, setLimit] = useUrlNumber('size', 20);
  const [reviewing, setReviewing] = useState<PklJournal | null>(null);
  const [rStatus, setRStatus] = useState<PklJournalStatus>('APPROVED');
  const [rComment, setRComment] = useState('');

  const { data, isLoading, isFetching, error, refetch } = usePklJournals({
    search: debouncedSearch || undefined,
    status: status === 'ALL' ? undefined : (status as PklJournalStatus),
    page,
    limit,
  });
  const m = usePklMutations();
  const { isPending: isReviewPending, mutate: mutateReview } = m.reviewJournal;

  const pendingIds = useMemo(
    () => (data?.items ?? []).filter((j) => j.status === 'SUBMITTED').map((j) => j.id),
    [data?.items],
  );

  const openReview = (j: PklJournal) => {
    setReviewing(j);
    setRStatus(j.status === 'SUBMITTED' ? 'APPROVED' : j.status);
    setRComment(j.teacherComment ?? '');
  };

  const columns = useMemo<DataTableColumn<PklJournal>[]>(
    () => [
      {
        id: 'date',
        header: 'Tanggal',
        className: 'whitespace-nowrap',
        cell: (r) => formatDateId(r.journalDate),
      },
      {
        id: 'student',
        header: 'Siswa',
        mobile: 'title',
        hideable: false,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.placement.student.name}</div>
            <div className="text-xs text-muted-foreground">{r.placement.partner.name}</div>
          </div>
        ),
      },
      {
        id: 'activity',
        header: 'Uraian Kegiatan',
        cell: (r) => (
          <div className="max-w-md text-sm">
            <div>{r.activity}</div>
            {r.teacherComment && (
              <div className="mt-1 text-xs text-muted-foreground">
                Catatan guru: {r.teacherComment}
              </div>
            )}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => (
          <Badge
            variant={
              r.status === 'APPROVED'
                ? 'default'
                : r.status === 'REVISION'
                  ? 'destructive'
                  : 'outline'
            }
          >
            {JOURNAL_STATUS_LABEL[r.status]}
          </Badge>
        ),
      },
      ...(canReview
        ? [
            {
              id: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              cell: (r: PklJournal) =>
                r.status !== 'APPROVED' ? (
                  <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isReviewPending}
                      onClick={() => mutateReview({ id: r.id, body: { status: 'APPROVED' } })}
                    >
                      <Check className="mr-1 size-3.5" />
                      Setujui
                    </Button>
                  </div>
                ) : null,
            },
          ]
        : []),
    ],
    [canReview, isReviewPending, mutateReview],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Jurnal Harian PKL"
        description="Pantau dan verifikasi logbook kegiatan harian siswa selama PKL. Klik Setujui untuk verifikasi 1 klik."
        actions={
          canReview && pendingIds.length > 0 ? (
            <Button
              disabled={m.bulkReviewJournals.isPending}
              onClick={() =>
                m.bulkReviewJournals.mutate({ ids: pendingIds, status: 'APPROVED' })
              }
            >
              <CheckCheck className="mr-1.5 size-4" />
              {m.bulkReviewJournals.isPending
                ? 'Memproses...'
                : `Setujui Semua Menunggu (${pendingIds.length})`}
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.items ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            onRowClick={canReview ? openReview : undefined}
            emptyMessage="Belum ada jurnal PKL yang dikirim siswa."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="pkl-journal-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Cari siswa, DUDI, atau kegiatan..."
                />
                <SelectFilter
                  id="pkl-journal-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v as (typeof STATUS_FILTERS)[number]);
                    setPage(1);
                  }}
                  options={STATUS_FILTERS.map((s) => ({
                    value: s,
                    label: s === 'ALL' ? 'Semua status' : JOURNAL_STATUS_LABEL[s],
                  }))}
                />
              </FilterBar>
            }
          />
          {data && (
            <PaginationBar
              page={data.page}
              pageSize={data.limit}
              total={data.total}
              onPageChange={setPage}
              onPageSizeChange={(n) => {
                setLimit(n);
                setPage(1);
              }}
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={!!reviewing} onOpenChange={(o) => !o && setReviewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verifikasi Jurnal — {reviewing?.placement.student.name ?? ''}</DialogTitle>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!reviewing) return;
              mutateReview(
                {
                  id: reviewing.id,
                  body: { status: rStatus, teacherComment: rComment || undefined },
                },
                { onSuccess: () => setReviewing(null) },
              );
            }}
          >
            {reviewing && (
              <div className="rounded-md border bg-muted/40 p-3 text-sm">
                <div className="text-xs text-muted-foreground">
                  {formatDateId(reviewing.journalDate)} · {reviewing.placement.partner.name}
                </div>
                <div className="mt-1">{reviewing.activity}</div>
              </div>
            )}
            <div>
              <Label>Status Verifikasi</Label>
              <Select value={rStatus} onValueChange={(v) => setRStatus(v as PklJournalStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="APPROVED">{JOURNAL_STATUS_LABEL.APPROVED}</SelectItem>
                  <SelectItem value="REVISION">{JOURNAL_STATUS_LABEL.REVISION}</SelectItem>
                  <SelectItem value="SUBMITTED">{JOURNAL_STATUS_LABEL.SUBMITTED}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Catatan Pembimbing</Label>
              <Textarea
                value={rComment}
                onChange={(e) => setRComment(e.target.value)}
                rows={3}
                placeholder="Berikan tanggapan atau arahan revisi..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewing(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={isReviewPending}>
                {isReviewPending ? 'Menyimpan...' : 'Simpan Verifikasi'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
