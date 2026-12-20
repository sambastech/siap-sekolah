import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { ReportFormDialog } from '@/features/safety/components/report-form-dialog';
import { ReportStatusList } from '@/features/safety/components/report-status-list';
import type { SafetyReportSummary } from '@/features/safety/types';
import { api } from '@/lib/api';

import { PortalError, PortalLoading } from '../components/portal-query-state';
import { PortalPageHeader } from '../components/portal-ui';
import { softHero } from '../styles';

export function Component() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const q = useQuery({
    queryKey: ['portal', 'safety'],
    queryFn: () =>
      api.get<{ reports: SafetyReportSummary[]; pokjaContact: string }>('/portal/safety'),
  });
  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api.post<SafetyReportSummary>('/portal/safety', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['portal', 'safety'] }),
  });
  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Gagal memuat data" />;
  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Lapor Kejadian"
        description="Ceritakan bila kamu atau temanmu mengalami perundungan atau kekerasan. Aduanmu dirahasiakan."
        backTo="/portal"
      />
      <section className={`${softHero} flex flex-col gap-3 p-5 md:p-6`}>
        <p className="text-sm text-muted-foreground">
          Aduan hanya dibaca kepala sekolah atau guru yang ditunjuk. Kamu bisa menyembunyikan
          identitasmu.
          {q.data.pokjaContact ? ` Kontak Pokja daerah: ${q.data.pokjaContact}.` : ''}
        </p>
        <Button className="self-start" onClick={() => setOpen(true)}>
          <ShieldPlus className="size-4" aria-hidden="true" />
          Buat aduan
        </Button>
      </section>
      <ReportStatusList reports={q.data.reports} />
      <ReportFormDialog
        open={open}
        onOpenChange={setOpen}
        pokjaContact={q.data.pokjaContact}
        onSubmit={async (body) => {
          const res = await create.mutateAsync(body);
          toast.success(`Aduan terkirim dengan nomor ${res.code}`);
        }}
      />
    </div>
  );
}
