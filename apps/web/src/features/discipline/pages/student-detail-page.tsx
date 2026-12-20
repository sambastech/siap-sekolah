import { ArrowLeft, NotebookPen } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { DataTable } from '@/components/data-table';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { formatDateTime } from '@/lib/format';
import { cn } from 'cn';

import { useRecordColumns } from '../components/use-record-columns';
import { VoidRecordDialog } from '../components/void-record-dialog';
import { useAddNote, useStudentDiscipline } from '../hooks';
import type { DisciplineRecord } from '../types';

const NOTE_FIELDS = [
  {
    name: 'action',
    label: 'Tindakan',
    required: true,
    placeholder: 'Contoh: Pemanggilan orang tua',
    wide: true,
  },
  { name: 'note', label: 'Catatan', type: 'textarea' as const, maxLength: 1000 },
];
const NOTE_INITIAL = { action: '', note: '' };

export function Component() {
  const { studentId } = useParams();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const { data, isLoading, error, refetch } = useStudentDiscipline(studentId);
  const addNote = useAddNote();
  const [noteOpen, setNoteOpen] = useState(false);
  const [voidTarget, setVoidTarget] = useState<DisciplineRecord | null>(null);
  const onVoid = useCallback((r: DisciplineRecord) => setVoidTarget(r), []);
  const columns = useRecordColumns({
    showStudent: false,
    onVoid: perms.has('discipline.record.void') ? onVoid : undefined,
  });

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/discipline/students"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Poin siswa
      </Link>
      <PageHeader
        title={data?.student.name ?? 'Memuat...'}
        description={
          data
            ? `${data.student.nis}${data.student.classroomName ? ` · ${data.student.classroomName}` : ''}`
            : undefined
        }
        actions={
          perms.has('discipline.note.write') ? (
            <Button onClick={() => setNoteOpen(true)}>
              <NotebookPen className="size-4" aria-hidden="true" />
              Catatan pembinaan
            </Button>
          ) : undefined
        }
      />
      {data && (
        <Card>
          <CardContent className="flex flex-col gap-4 pt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-sm text-muted-foreground">Total poin tahun ajaran aktif</div>
                <div className="text-3xl font-bold tabular-nums">{data.points}</div>
              </div>
              {data.threshold && <Badge variant="destructive">{data.threshold.label}</Badge>}
            </div>
            <ol className="flex flex-wrap gap-2">
              {data.thresholds.map((t) => (
                <li
                  key={t.points}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs',
                    data.points >= t.points
                      ? 'border-destructive bg-destructive/10 text-destructive'
                      : 'text-muted-foreground',
                  )}
                >
                  {t.points} poin · {t.label}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Riwayat pelanggaran</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={data?.records ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            emptyMessage="Belum ada catatan pelanggaran."
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Catatan pembinaan</CardTitle>
        </CardHeader>
        <CardContent>
          {data && data.notes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada catatan pembinaan.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {data?.notes.map((n) => (
                <li key={n.id} className="py-3">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="font-medium">{n.action}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(n.createdAt)} · {n.createdBy ?? '—'}
                    </span>
                  </div>
                  {n.note && <p className="mt-1 text-sm whitespace-pre-line">{n.note}</p>}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <FormDialog
        open={noteOpen}
        onOpenChange={setNoteOpen}
        title="Catatan pembinaan"
        fields={NOTE_FIELDS}
        initial={NOTE_INITIAL}
        onSubmit={async (v) => {
          await addNote.mutateAsync({
            id: studentId!,
            action: String(v.action).trim(),
            note: String(v.note).trim() || undefined,
          });
          toast.success('Catatan pembinaan disimpan');
        }}
      />
      <VoidRecordDialog target={voidTarget} onClose={() => setVoidTarget(null)} />
    </div>
  );
}
