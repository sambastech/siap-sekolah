import { ArrowLeft, Ban, Pencil, Printer } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { formatDate } from '@/lib/format';

import { outgoingFileUrl } from '../api';
import { LetterFiles } from '../components/letter-files';
import { OutgoingDialog } from '../components/outgoing-dialog';
import { useCancelOutgoing, useOutgoing, useUploadOutgoingFile } from '../hooks';
import { SECURITY_LABEL } from '../labels';
import { printOutgoingLetter } from '../print-letter';

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  );
}

export function Component() {
  const { id = '' } = useParams();
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('letters.outgoing.manage');
  const { data, error, refetch } = useOutgoing(id);
  const upload = useUploadOutgoingFile();
  const cancel = useCancelOutgoing();
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  const active = data?.status === 'ISSUED';

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/letters/outgoing"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Surat keluar
      </Link>
      <PageHeader
        title={data?.subject ?? 'Memuat...'}
        description={data ? `${data.number} · Kepada ${data.recipient}` : undefined}
        actions={
          data ? (
            <div className="flex flex-wrap gap-2">
              {active && (
                <Button
                  onClick={() =>
                    printOutgoingLetter(data, me ? { name: me.school.name } : undefined)
                  }
                >
                  <Printer className="size-4" aria-hidden="true" />
                  Cetak surat
                </Button>
              )}
              {canManage && active && (
                <>
                  <Button variant="outline" onClick={() => setEditing(true)}>
                    <Pencil className="size-4" aria-hidden="true" />
                    Ubah
                  </Button>
                  <Button variant="outline" onClick={() => setCancelling(true)}>
                    <Ban className="size-4" aria-hidden="true" />
                    Batalkan
                  </Button>
                </>
              )}
            </div>
          ) : undefined
        }
      />
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <Card>
            <CardContent className="grid grid-cols-2 gap-4 pt-6 sm:grid-cols-4">
              <Item label="Nomor">
                <span className="font-mono text-xs">{data.number}</span>
              </Item>
              <Item label="Tanggal">{formatDate(data.letterDate)}</Item>
              <Item label="Klasifikasi">
                {data.classification
                  ? `${data.classification.code} — ${data.classification.name}`
                  : '—'}
              </Item>
              <Item label="Status">
                {active ? (
                  <Badge variant="outline">Terbit</Badge>
                ) : (
                  <Badge variant="destructive">Dibatalkan</Badge>
                )}
              </Item>
              <Item label="Lampiran">{data.attachmentNote || '—'}</Item>
              <Item label="Keamanan">{SECURITY_LABEL[data.security]}</Item>
              <Item label="Template">{data.template?.name ?? '—'}</Item>
              {data.cancelReason && <Item label="Alasan batal">{data.cancelReason}</Item>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Isi surat</CardTitle>
            </CardHeader>
            <CardContent>
              {data.body ? (
                <p className="text-sm whitespace-pre-line">{data.body}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Isi surat tidak dicatat.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Arsip berkas</CardTitle>
            </CardHeader>
            <CardContent>
              <LetterFiles
                files={data.files}
                urlFor={(fileId) => outgoingFileUrl(id, fileId)}
                uploading={upload.isPending}
                onUpload={
                  canManage
                    ? async (file) => {
                        await upload.mutateAsync({ id, file });
                        toast.success('Berkas diunggah');
                      }
                    : undefined
                }
              />
            </CardContent>
          </Card>
          <OutgoingDialog letter={editing ? data : null} onClose={() => setEditing(false)} />
          <FormDialog
            open={cancelling}
            onOpenChange={(o) => !o && setCancelling(false)}
            title={`Batalkan surat ${data.number}`}
            description="Nomor yang dibatalkan tidak dipakai ulang dan tetap tercatat di arsip."
            fields={[
              { name: 'reason', label: 'Alasan', type: 'textarea', required: true, maxLength: 500 },
            ]}
            initial={{ reason: '' }}
            submitLabel="Batalkan surat"
            onSubmit={async (v) => {
              await cancel.mutateAsync({ id, reason: String(v.reason) });
              toast.success('Surat dibatalkan');
            }}
          />
        </>
      )}
    </div>
  );
}
