import { ShieldPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useCreateSafetyReport, useMySafetyReports, useSafetyInfo } from '../api';
import { ReportFormDialog } from '../components/report-form-dialog';
import { ReportStatusList } from '../components/report-status-list';

export function Component() {
  const info = useSafetyInfo();
  const mine = useMySafetyReports();
  const create = useCreateSafetyReport();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Lapor kejadian"
        description="Kanal aduan rahasia Budaya Sekolah Aman dan Nyaman (Permendikdasmen 6/2026)."
        actions={
          <Button onClick={() => setOpen(true)}>
            <ShieldPlus className="size-4" aria-hidden="true" />
            Buat aduan
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Aduan saya</CardTitle>
          <CardDescription>
            Status penanganan aduan yang pernah Anda kirim. Isi aduan tidak ditampilkan ulang demi
            kerahasiaan.
            {info.data?.pokjaContact ? ` Kontak Pokja daerah: ${info.data.pokjaContact}.` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {mine.error ? (
            <QueryError error={mine.error} onRetry={() => void mine.refetch()} />
          ) : mine.data ? (
            <ReportStatusList reports={mine.data} />
          ) : (
            <Skeleton className="h-32" />
          )}
        </CardContent>
      </Card>
      <ReportFormDialog
        open={open}
        onOpenChange={setOpen}
        pokjaContact={info.data?.pokjaContact}
        onSubmit={async (body) => {
          const res = await create.mutateAsync(body);
          toast.success(`Aduan terkirim dengan nomor ${res.code}`);
        }}
      />
    </div>
  );
}
