import { Printer, Send } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useConfirm } from '@/hooks/use-confirm';
import { useUrlState } from '@/hooks/use-url-state';

import { getReportCard } from '../api';
import { useAcademicOptions, usePublishReportCards, useReportCards } from '../hooks';
import { printReportCards } from '../print-report-card';
import type { ReportCardList } from '../types';

type Row = ReportCardList['rows'][number];

export function Component() {
  const options = useAcademicOptions();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [classParam, setClassroom] = useUrlState('classroom', '');
  const [termParam, setTerm] = useUrlState('term', '');
  const classroomId = classParam || options.data?.classrooms[0]?.id || '';
  const termId = termParam || options.data?.currentTermId || '';
  const { data, isLoading, error, refetch } = useReportCards(classroomId, termId);
  const detailHref = useCallback(
    (studentId: string) => `/academic/report-cards/${studentId}?term=${termId}`,
    [termId],
  );
  const publish = usePublishReportCards();
  const drafts = (data?.rows ?? []).filter((r) => r.status === 'DRAFT').length;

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
            <Link to={detailHref(r.student.id)} className="font-medium hover:underline">
              {r.student.name}
            </Link>
            <div className="text-xs text-muted-foreground">{r.student.nis}</div>
          </div>
        ),
      },
      {
        id: 'completed',
        header: 'Nilai terisi',
        align: 'right',
        className: 'tabular-nums',
        cell: (r) => (
          <span className={r.completed < (data?.subjectCount ?? 0) ? 'text-amber-600' : ''}>
            {r.completed}/{data?.subjectCount ?? 0}
          </span>
        ),
      },
      {
        id: 'average',
        header: 'Rata-rata',
        align: 'right',
        className: 'tabular-nums',
        sortValue: (r) => r.average ?? -1,
        cell: (r) => (r.average === null ? '—' : Math.round(r.average)),
      },
      {
        id: 'note',
        header: 'Catatan',
        cell: (r) => (r.hasNote ? 'Ada' : <span className="text-muted-foreground">Belum</span>),
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => (
          <Badge variant={r.status === 'PUBLISHED' ? 'default' : 'secondary'}>
            {r.status === 'PUBLISHED' ? 'Terbit' : 'Draf'}
          </Badge>
        ),
      },
    ],
    [data?.subjectCount, detailHref],
  );

  const [printing, setPrinting] = useState(false);
  const printAll = async () => {
    if (!data) return;
    setPrinting(true);
    try {
      const cards = [];
      for (const row of data.rows) cards.push(await getReportCard(row.student.id, termId));
      printReportCards(cards, `Rapor ${data.classroom.name} ${data.term.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyiapkan rapor');
    } finally {
      setPrinting(false);
    }
  };

  const publishAll = async () => {
    const incomplete = (data?.rows ?? []).filter(
      (r) => r.status === 'DRAFT' && r.completed < (data?.subjectCount ?? 0),
    ).length;
    const ok = await confirm({
      title: `Terbitkan ${drafts} rapor kelas ${data?.classroom.name}?`,
      description: incomplete
        ? `${incomplete} siswa nilainya belum lengkap. Rapor terbit dapat dilihat siswa di portal dan nilainya terkunci.`
        : 'Rapor terbit dapat dilihat siswa di portal dan nilainya terkunci.',
      confirmLabel: 'Terbitkan',
    });
    if (!ok) return;
    publish.mutate(
      { classroomId, termId },
      {
        onSuccess: (res) => toast.success(`${res.published} rapor diterbitkan`),
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Rapor"
        description={
          data?.homeroomTeacher
            ? `Wali kelas: ${data.homeroomTeacher.name}`
            : 'Kelengkapan nilai, catatan wali kelas, dan penerbitan rapor'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {(data?.rows.length ?? 0) > 0 && (
              <Button variant="outline" disabled={printing} onClick={() => void printAll()}>
                <Printer className="size-4" aria-hidden="true" />
                {printing ? 'Menyiapkan...' : 'Cetak rapor sekelas'}
              </Button>
            )}
            {data?.canPublish && drafts > 0 && (
              <Button disabled={publish.isPending} onClick={() => void publishAll()}>
                <Send className="size-4" aria-hidden="true" />
                Terbitkan rapor kelas
              </Button>
            )}
          </div>
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.rows ?? []}
            columns={columns}
            getRowId={(r) => r.student.id}
            onRowClick={(r) => void navigate(detailHref(r.student.id))}
            isLoading={isLoading || options.isLoading}
            error={error ?? options.error}
            onRetry={() => void refetch()}
            emptyMessage={
              options.data && !options.data.classrooms.length
                ? 'Tidak ada kelas yang bisa Anda lihat.'
                : 'Kelas belum punya siswa.'
            }
            toolbar={
              <FilterBar>
                <SelectFilter
                  id="rc-classroom"
                  label="Kelas"
                  value={classroomId}
                  onChange={setClassroom}
                  options={(options.data?.classrooms ?? []).map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                />
                <SelectFilter
                  id="rc-term"
                  label="Semester"
                  value={termId}
                  onChange={setTerm}
                  options={(options.data?.terms ?? []).map((t) => ({ value: t.id, label: t.name }))}
                />
              </FilterBar>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
