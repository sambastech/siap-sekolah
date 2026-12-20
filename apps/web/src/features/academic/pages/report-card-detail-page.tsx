import { ArrowLeft, Pencil, Printer, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { useUrlState } from '@/hooks/use-url-state';
import { formatDateTime } from '@/lib/format';

import { ReportCardView } from '../components/report-card-view';
import { useReportCard, useSaveNote, useUnpublishReportCard } from '../hooks';
import { printReportCard } from '../print-report-card';

const NOTE_FIELDS = [
  {
    name: 'homeroomNote',
    label: 'Catatan wali kelas',
    type: 'textarea' as const,
    maxLength: 1000,
    placeholder: 'Contoh: Ananda aktif di kelas. Tingkatkan ketelitian dalam berhitung.',
  },
  {
    name: 'cocurricular',
    label: 'Kokurikuler',
    type: 'textarea' as const,
    maxLength: 2000,
    placeholder:
      'Deskripsi capaian kegiatan kokurikuler/projek, mis. dimensi profil lulusan yang menonjol.',
  },
];
const UNPUBLISH_FIELDS = [
  { name: 'reason', label: 'Alasan menarik rapor', type: 'textarea' as const, required: true },
];

export function Component() {
  const { studentId } = useParams();
  const [termId] = useUrlState('term', '');
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const { data, error, refetch } = useReportCard(studentId, termId);
  const saveNote = useSaveNote();
  const unpublish = useUnpublishReportCard();
  const [noteOpen, setNoteOpen] = useState(false);
  const [unpublishOpen, setUnpublishOpen] = useState(false);
  const back = data
    ? `/academic/report-cards?classroom=${data.classroom.id}&term=${termId}`
    : '/academic/report-cards';

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  const published = data?.status === 'PUBLISHED';

  return (
    <div className="flex flex-col gap-6">
      <Link
        to={back}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Rapor kelas
      </Link>
      <PageHeader
        title={data?.student.name ?? 'Memuat...'}
        description={
          data
            ? published
              ? `Terbit ${data.publishedAt ? formatDateTime(data.publishedAt) : ''}${data.publishedBy ? ` oleh ${data.publishedBy}` : ''}`
              : 'Draf, belum terlihat oleh siswa'
            : undefined
        }
        actions={
          data ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => printReportCard(data)}>
                <Printer className="size-4" aria-hidden="true" />
                Cetak
              </Button>
              {!published && perms.has('academic.report_card.write') && (
                <Button variant="outline" onClick={() => setNoteOpen(true)}>
                  <Pencil className="size-4" aria-hidden="true" />
                  Catatan wali kelas
                </Button>
              )}
              {published && perms.has('academic.report_card.publish') && (
                <Button variant="outline" onClick={() => setUnpublishOpen(true)}>
                  <Undo2 className="size-4" aria-hidden="true" />
                  Tarik rapor
                </Button>
              )}
            </div>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6">
          {data ? (
            <>
              <div className="mb-4">
                <Badge variant={published ? 'default' : 'secondary'}>
                  {published ? 'Terbit' : 'Draf'}
                </Badge>
              </div>
              <ReportCardView report={data} />
            </>
          ) : (
            <Skeleton className="h-80 w-full" />
          )}
        </CardContent>
      </Card>
      <FormDialog
        open={noteOpen}
        onOpenChange={setNoteOpen}
        title="Catatan wali kelas & kokurikuler"
        fields={NOTE_FIELDS}
        initial={{
          homeroomNote: data?.homeroomNote ?? '',
          cocurricular: data?.cocurricular ?? '',
        }}
        onSubmit={async (v) => {
          await saveNote.mutateAsync({
            studentId: studentId!,
            termId,
            homeroomNote: String(v.homeroomNote),
            cocurricular: String(v.cocurricular),
          });
          toast.success('Catatan disimpan');
        }}
      />
      <FormDialog
        open={unpublishOpen}
        onOpenChange={setUnpublishOpen}
        title="Tarik rapor"
        description="Rapor kembali menjadi draf dan tidak terlihat di portal siswa. Nilai bisa diubah lagi."
        fields={UNPUBLISH_FIELDS}
        initial={{ reason: '' }}
        submitLabel="Tarik rapor"
        onSubmit={async (v) => {
          await unpublish.mutateAsync({
            studentId: studentId!,
            termId,
            reason: String(v.reason).trim(),
          });
          toast.success('Rapor ditarik menjadi draf');
        }}
      />
    </div>
  );
}
