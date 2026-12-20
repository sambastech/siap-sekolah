import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SelectFilter } from '@/components/filter-bar';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { useUrlNumber, useUrlState } from '@/hooks/use-url-state';
import { formatDateTime } from '@/lib/format';

import { useSafetyReports, useSafetySettings, useSaveSafetySettings } from '../api';
import { CATEGORY_LABEL, STATUS_LABEL, type SafetyReportSummary } from '../types';

const STATUSES = [
  'OPEN',
  'ALL',
  'RECEIVED',
  'IN_REVIEW',
  'COLLABORATIVE',
  'REFERRED',
  'CLOSED',
] as const;

export function Component() {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const canSettings = !!me?.permissions.includes('safety.settings.manage');
  const [status, setStatus] = useUrlState('status', 'OPEN', STATUSES);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settings = useSafetySettings(canSettings);
  const saveSettings = useSaveSafetySettings();
  const { data, isLoading, isFetching, error, refetch } = useSafetyReports({
    page,
    pageSize,
    status: status === 'ALL' ? undefined : status,
  });
  const columns = useMemo<DataTableColumn<SafetyReportSummary>[]>(
    () => [
      { id: 'code', header: 'Nomor', className: 'font-mono text-xs', cell: (r) => r.code },
      {
        id: 'category',
        header: 'Jenis',
        mobile: 'title',
        hideable: false,
        cell: (r) => CATEGORY_LABEL[r.category],
      },
      {
        id: 'reporter',
        header: 'Pelapor',
        cell: (r) =>
          `${r.reporterType === 'STUDENT' ? 'Siswa' : 'Warga sekolah'}${r.anonymous ? ' (anonim)' : ''}`,
      },
      { id: 'created', header: 'Diterima', cell: (r) => formatDateTime(r.createdAt) },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => (
          <Badge variant={r.status === 'CLOSED' ? 'secondary' : 'outline'}>
            {STATUS_LABEL[r.status]}
          </Badge>
        ),
      },
    ],
    [],
  );
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Penanganan aduan"
        description="Telaah, penanganan kolaboratif (tata tertib/kode etik) atau rujukan ke Pokja (pelanggaran hukum). Rahasiakan identitas pelapor dan korban."
        actions={
          canSettings ? (
            <Button variant="outline" onClick={() => setSettingsOpen(true)}>
              Kontak Pokja
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            onRowClick={(r) => navigate(`/safety/cases/${r.id}`)}
            emptyMessage="Tidak ada aduan."
            toolbar={
              <FilterBar>
                <SelectFilter
                  id="safety-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={STATUSES.map((s) => ({
                    value: s,
                    label: s === 'OPEN' ? 'Belum selesai' : s === 'ALL' ? 'Semua' : STATUS_LABEL[s],
                  }))}
                />
              </FilterBar>
            }
            pagination={{
              page: data?.meta.page ?? page,
              pageSize: data?.meta.pageSize ?? pageSize,
              total: data?.meta.total ?? 0,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
          />
        </CardContent>
      </Card>
      {settings.data && (
        <FormDialog
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          title="Kontak Pokja & petugas"
          fields={[
            {
              name: 'pokjaContact',
              label: 'Kontak Pokja Pemerintah Daerah',
              maxLength: 300,
              hint: 'Ditampilkan ke pelapor, terutama untuk aduan terhadap kepala sekolah.',
            },
            {
              name: 'handlerNote',
              label: 'Guru yang ditunjuk menerima aduan',
              maxLength: 300,
            },
          ]}
          initial={settings.data}
          onSubmit={async (v) => {
            await saveSettings.mutateAsync({
              pokjaContact: String(v.pokjaContact),
              handlerNote: String(v.handlerNote),
            });
            toast.success('Pengaturan disimpan');
          }}
        />
      )}
    </div>
  );
}
