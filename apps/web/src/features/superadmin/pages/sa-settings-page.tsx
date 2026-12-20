import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DatabaseBackup, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { errorText } from '@/lib/error-text';

import { SaSettingsAccountsSection } from '../components/sa-settings-accounts';
import { SaBillingSettingsForm, SaWaGatewayForm } from '../components/sa-settings-forms';
import { SaErrorAlert, SaPageHeader, SaStatusBadge } from '../components/sa-ui';
import { saApi } from '../sa-api';
import { formatSaDateTime, type SaProfile, type SaSettingsResponse } from '../sa-types';

export function SaSettingsPage({ saPath, me }: { saPath: string; me: SaProfile }) {
  const qc = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ['sa', saPath, 'settings'],
    queryFn: ({ signal }) => saApi.get<SaSettingsResponse>(saPath, '/settings', signal),
  });

  const resetDemoMutation = useMutation({
    mutationFn: () =>
      saApi.post<{ ok: true; mode: string; message: string }>(saPath, '/settings/demo/reset'),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'settings'] });
      toast.success(res.message);
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mereset data demo')),
  });

  return (
    <div className="space-y-6">
      <SaPageHeader
        title="Pengaturan Platform"
        description="Konfigurasi billing, rekening pembayaran, WhatsApp gateway, akun Super Admin internal, dan tenant demo."
      />

      {settingsQuery.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      ) : settingsQuery.isError || !settingsQuery.data ? (
        <SaErrorAlert
          message={errorText(settingsQuery.error, 'Gagal memuat pengaturan platform')}
          onRetry={() => void settingsQuery.refetch()}
        />
      ) : (
        <>
          <SaBillingSettingsForm
            key={JSON.stringify(settingsQuery.data.settings.billing ?? {})}
            saPath={saPath}
            initial={settingsQuery.data.settings.billing ?? {}}
          />

          <SaWaGatewayForm
            key={JSON.stringify(settingsQuery.data.settings.wa_gateway ?? {})}
            saPath={saPath}
            initial={settingsQuery.data.settings.wa_gateway ?? {}}
          />

          <SaSettingsAccountsSection saPath={saPath} me={me} />

          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <DatabaseBackup className="size-4 text-amber-600" />
                Tenant Demo Publik
              </CardTitle>
              <CardDescription>
                Pantau status sandbox demo dan jalankan pembersihan sesi atau reset data demo secara
                manual.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <div className="space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {settingsQuery.data.demo.school?.name ?? 'Tenant demo belum terdaftar'}
                    </span>
                    {settingsQuery.data.demo.school && (
                      <SaStatusBadge status={settingsQuery.data.demo.school.status} />
                    )}
                    <Badge variant="outline">
                      Mode Demo: {settingsQuery.data.demo.demoMode ? 'Aktif' : 'Standar'}
                    </Badge>
                    {settingsQuery.data.demo.autoResetEnabled && (
                      <Badge
                        variant="outline"
                        className="border-amber-200 bg-amber-50 text-amber-800"
                      >
                        Auto-reset tiap {settingsQuery.data.demo.resetIntervalHours} jam
                      </Badge>
                    )}
                  </div>
                  {settingsQuery.data.demo.school && (
                    <div className="text-slate-500">
                      Slug:{' '}
                      <span className="font-mono">
                        {settingsQuery.data.demo.school.slug ?? '-'}
                      </span>{' '}
                      · Terakhir diperbarui:{' '}
                      {formatSaDateTime(settingsQuery.data.demo.school.updatedAt)}
                    </div>
                  )}
                </div>

                <Button
                  variant="destructive"
                  disabled={
                    resetDemoMutation.isPending ||
                    (!settingsQuery.data.demo.autoResetEnabled && !settingsQuery.data.demo.school)
                  }
                  onClick={() => {
                    if (
                      window.confirm(
                        'Jalankan reset data/sesi Tenant Demo sekarang? Seluruh sesi demo aktif akan dikeluarkan.',
                      )
                    ) {
                      resetDemoMutation.mutate();
                    }
                  }}
                >
                  <RotateCcw className="size-4" />
                  {resetDemoMutation.isPending ? 'Mereset...' : 'Reset Data Demo'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
