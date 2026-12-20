import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { FormDialog, type FormField } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatDateTime } from '@/lib/format';

import { useSafetyAction, useSafetyConclude, useSafetyReport } from '../api';
import { CATEGORY_LABEL, OUTCOME_LABEL, STATUS_LABEL } from '../types';

type Dialog = 'REVIEW' | 'COLLABORATIVE' | 'REFER' | 'NOTE' | 'CONCLUDE' | null;

const ACTION_TITLE = {
  REVIEW: 'Mulai telaah',
  COLLABORATIVE: 'Penanganan kolaboratif (tata tertib/kode etik)',
  REFER: 'Rujuk ke Pokja (dugaan pelanggaran hukum)',
  NOTE: 'Tambah catatan',
} as const;

const CONCLUDE_FIELDS: FormField[] = [
  {
    name: 'outcome',
    label: 'Hasil',
    type: 'select',
    options: [
      { value: 'PROVEN', label: 'Terbukti' },
      { value: 'NOT_PROVEN', label: 'Tidak terbukti' },
    ],
  },
  { name: 'conclusion', label: 'Kesimpulan', type: 'textarea', required: true, maxLength: 3000 },
  { name: 'recommendation', label: 'Rekomendasi', type: 'textarea', maxLength: 3000 },
  {
    name: 'recovery',
    label: 'Pemulihan',
    type: 'textarea',
    maxLength: 2000,
    hint: 'Wajib bila tidak terbukti: pemulihan nama baik, pengembalian hak, dukungan psikologis.',
  },
];

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm whitespace-pre-line">{children}</div>
    </div>
  );
}

export function Component() {
  const { id = '' } = useParams();
  const { data, error, refetch } = useSafetyReport(id);
  const action = useSafetyAction(id);
  const conclude = useSafetyConclude(id);
  const [dialog, setDialog] = useState<Dialog>(null);
  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  const open = data && data.status !== 'CLOSED';
  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/safety/cases"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Penanganan aduan
      </Link>
      <PageHeader
        title={data ? `${data.code} · ${CATEGORY_LABEL[data.category]}` : 'Memuat...'}
        description={data ? STATUS_LABEL[data.status] : undefined}
        actions={
          open ? (
            <div className="flex flex-wrap gap-2">
              {data.status === 'RECEIVED' && (
                <Button onClick={() => setDialog('REVIEW')}>Mulai telaah</Button>
              )}
              {data.status !== 'RECEIVED' && (
                <>
                  <Button variant="outline" onClick={() => setDialog('COLLABORATIVE')}>
                    Kolaboratif
                  </Button>
                  <Button variant="outline" onClick={() => setDialog('REFER')}>
                    Rujuk ke Pokja
                  </Button>
                  <Button onClick={() => setDialog('CONCLUDE')}>Tutup aduan</Button>
                </>
              )}
              <Button variant="ghost" onClick={() => setDialog('NOTE')}>
                Catatan
              </Button>
            </div>
          ) : undefined
        }
      />
      {!data ? (
        <Skeleton className="h-64" />
      ) : (
        <>
          <Card>
            <CardContent className="grid grid-cols-2 gap-4 pt-6 sm:grid-cols-4">
              <Item label="Pelapor">
                {data.reporter ??
                  `${data.reporterType === 'STUDENT' ? 'Siswa' : 'Warga sekolah'} (identitas dirahasiakan)`}
              </Item>
              <Item label="Tanggal kejadian">
                {data.incidentDate ? formatDate(data.incidentDate) : '—'}
              </Item>
              <Item label="Tempat">{data.location ?? '—'}</Item>
              <Item label="Diterima">{formatDateTime(data.createdAt)}</Item>
              <div className="col-span-2 sm:col-span-4">
                <Item label="Pihak terlibat">{data.involved ?? '—'}</Item>
              </div>
              <div className="col-span-2 sm:col-span-4">
                <Item label="Uraian">{data.description}</Item>
              </div>
              {data.outcome && (
                <>
                  <Item label="Hasil">
                    <Badge variant="secondary">{OUTCOME_LABEL[data.outcome]}</Badge>
                  </Item>
                  <div className="col-span-2 sm:col-span-3">
                    <Item label="Kesimpulan">{data.conclusion}</Item>
                  </div>
                  {data.recommendation && (
                    <div className="col-span-2 sm:col-span-4">
                      <Item label="Rekomendasi">{data.recommendation}</Item>
                    </div>
                  )}
                  {data.recovery && (
                    <div className="col-span-2 sm:col-span-4">
                      <Item label="Pemulihan">{data.recovery}</Item>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Riwayat penanganan</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-3 border-l pl-4">
                {data.logs.map((l) => (
                  <li key={l.id} className="text-sm">
                    <div className="font-medium">{STATUS_LABEL[l.status]}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(l.createdAt)}
                      {l.actor ? ` · ${l.actor}` : ''}
                    </div>
                    {l.note && <p className="mt-1 whitespace-pre-line">{l.note}</p>}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </>
      )}
      <FormDialog
        open={!!dialog && dialog !== 'CONCLUDE'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialog && dialog !== 'CONCLUDE' ? ACTION_TITLE[dialog] : ''}
        fields={[
          {
            name: 'note',
            label: dialog === 'REFER' ? 'Ringkasan rujukan ke Pokja' : 'Catatan',
            type: 'textarea',
            required: dialog === 'REFER' || dialog === 'NOTE',
            maxLength: 2000,
          },
        ]}
        initial={{ note: '' }}
        onSubmit={async (v) => {
          if (!dialog || dialog === 'CONCLUDE') return;
          await action.mutateAsync({ action: dialog, note: String(v.note) || undefined });
          toast.success('Penanganan dicatat');
        }}
      />
      <FormDialog
        open={dialog === 'CONCLUDE'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Tutup aduan"
        fields={CONCLUDE_FIELDS}
        initial={{ outcome: 'PROVEN', conclusion: '', recommendation: '', recovery: '' }}
        onSubmit={async (v) => {
          await conclude.mutateAsync({
            outcome: v.outcome,
            conclusion: v.conclusion,
            recommendation: v.recommendation || undefined,
            recovery: v.recovery || undefined,
          });
          toast.success('Aduan ditutup');
        }}
      />
    </div>
  );
}
