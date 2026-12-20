import { ArrowLeft, CheckCircle2, Pencil, RotateCcw, Send } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';

import { incomingFileUrl } from '../api';
import { DispositionDialog } from '../components/disposition-dialog';
import { DispositionTimeline } from '../components/disposition-timeline';
import { IncomingDialog } from '../components/incoming-dialog';
import { LetterFiles } from '../components/letter-files';
import { LetterInfo } from '../components/letter-info';
import {
  useCreateDisposition,
  useIncoming,
  useIncomingMeta,
  useIncomingStatus,
  useUploadIncomingFile,
} from '../hooks';

export function Component() {
  const { id = '' } = useParams();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canManage = perms.has('letters.incoming.manage');
  const canDispose = perms.has('letters.disposition.create');
  const { data, error, refetch } = useIncoming(id);
  const meta = useIncomingMeta();
  const upload = useUploadIncomingFile();
  const status = useIncomingStatus();
  const dispose = useCreateDisposition();
  const [editing, setEditing] = useState(false);
  const [disposing, setDisposing] = useState(false);

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;

  const toggle = () => {
    if (!data) return;
    const next = data.status === 'DONE' ? 'OPEN' : 'DONE';
    status.mutate(
      { id, status: next },
      {
        onSuccess: () =>
          toast.success(next === 'DONE' ? 'Surat ditandai selesai' : 'Surat dibuka kembali'),
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/letters/incoming"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Surat masuk
      </Link>
      <PageHeader
        title={data?.subject ?? 'Memuat...'}
        description={data ? `${data.sender} · ${data.letterNumber}` : undefined}
        actions={
          data ? (
            <div className="flex flex-wrap gap-2">
              {canDispose && (
                <Button onClick={() => setDisposing(true)}>
                  <Send className="size-4" aria-hidden="true" />
                  Disposisi
                </Button>
              )}
              {canManage && (
                <>
                  <Button variant="outline" onClick={() => setEditing(true)}>
                    <Pencil className="size-4" aria-hidden="true" />
                    Ubah
                  </Button>
                  <Button variant="outline" disabled={status.isPending} onClick={toggle}>
                    {data.status === 'DONE' ? (
                      <RotateCcw className="size-4" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                    )}
                    {data.status === 'DONE' ? 'Buka kembali' : 'Tandai selesai'}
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
            <CardContent className="pt-6">
              <LetterInfo letter={data} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lampiran</CardTitle>
            </CardHeader>
            <CardContent>
              <LetterFiles
                files={data.files}
                urlFor={(fileId) => incomingFileUrl(id, fileId)}
                uploading={upload.isPending}
                onUpload={
                  canManage
                    ? async (file) => {
                        await upload.mutateAsync({ id, file });
                        toast.success('Lampiran diunggah');
                      }
                    : undefined
                }
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Alur disposisi</CardTitle>
            </CardHeader>
            <CardContent>
              <DispositionTimeline items={data.dispositions} />
            </CardContent>
          </Card>
          <IncomingDialog letter={editing ? data : null} onClose={() => setEditing(false)} />
          <DispositionDialog
            open={disposing}
            title="Beri disposisi"
            recipients={meta.data?.recipients ?? []}
            onClose={() => setDisposing(false)}
            onSend={(body) => dispose.mutateAsync({ letterId: id, body })}
          />
        </>
      )}
    </div>
  );
}
