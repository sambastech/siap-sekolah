import { ArrowLeft, CheckCircle2, Forward } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { dispositionFileUrl } from '../api';
import { DispositionDialog } from '../components/disposition-dialog';
import { DispositionTimeline } from '../components/disposition-timeline';
import { LetterFiles } from '../components/letter-files';
import { LetterInfo } from '../components/letter-info';
import { useDisposition, useForwardDisposition, useRespondDisposition } from '../hooks';

export function Component() {
  const { id = '' } = useParams();
  const { data, error, refetch } = useDisposition(id);
  const respond = useRespondDisposition();
  const forward = useForwardDisposition();
  const [responding, setResponding] = useState(false);
  const [forwarding, setForwarding] = useState(false);

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  const done = data?.disposition.status === 'DONE';

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/letters/dispositions"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Disposisi saya
      </Link>
      <PageHeader
        title={data?.letter.subject ?? 'Memuat...'}
        description={data ? `${data.letter.sender} · ${data.letter.letterNumber}` : undefined}
        actions={
          data && !done ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setForwarding(true)}>
                <Forward className="size-4" aria-hidden="true" />
                Teruskan
              </Button>
              <Button onClick={() => setResponding(true)}>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Laporkan selesai
              </Button>
            </div>
          ) : undefined
        }
      />
      {!data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {done && data.disposition.response && (
            <Card>
              <CardContent className="pt-6 text-sm">
                <span className="font-medium">Tindak lanjut Anda:</span> {data.disposition.response}
              </CardContent>
            </Card>
          )}
          <Card>
            <CardContent className="pt-6">
              <LetterInfo letter={data.letter} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lampiran</CardTitle>
            </CardHeader>
            <CardContent>
              <LetterFiles files={data.letter.files} urlFor={(f) => dispositionFileUrl(id, f)} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Alur disposisi</CardTitle>
            </CardHeader>
            <CardContent>
              <DispositionTimeline items={data.letter.dispositions} />
            </CardContent>
          </Card>
          <FormDialog
            open={responding}
            onOpenChange={setResponding}
            title="Laporkan tindak lanjut"
            fields={[
              {
                name: 'response',
                label: 'Hasil tindak lanjut',
                type: 'textarea',
                required: true,
                maxLength: 2000,
              },
            ]}
            initial={{ response: '' }}
            submitLabel="Tandai selesai"
            onSubmit={async (v) => {
              await respond.mutateAsync({ id, response: String(v.response) });
              toast.success('Disposisi ditandai selesai');
            }}
          />
          <DispositionDialog
            open={forwarding}
            title="Teruskan disposisi"
            recipients={data.recipients}
            onClose={() => setForwarding(false)}
            onSend={(body) => forward.mutateAsync({ id, body })}
          />
        </>
      )}
    </div>
  );
}
