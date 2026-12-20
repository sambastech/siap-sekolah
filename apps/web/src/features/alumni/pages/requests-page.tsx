import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SelectFilter } from '@/components/filter-bar';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useUrlNumber, useUrlState } from '@/hooks/use-url-state';
import { formatDateTime } from '@/lib/format';

import { useAlumniRequests, useUpdateAlumniRequest } from '../api';
import { type AlumniRequest, KIND_LABEL, REQUEST_STATUS_LABEL } from '../types';

const FILTERS = ['ALL', 'SUBMITTED', 'PROCESSING', 'READY', 'DONE', 'REJECTED'] as const;
type Row = AlumniRequest & { student: { name: string; nis: string } };

export function Component() {
  const [status, setStatus] = useUrlState('status', 'ALL', FILTERS);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const [editing, setEditing] = useState<Row | null>(null);
  const update = useUpdateAlumniRequest();
  const { data, isLoading, isFetching, error, refetch } = useAlumniRequests({
    page,
    pageSize,
    status: status === 'ALL' ? undefined : status,
  });
  const columns = useMemo<DataTableColumn<Row>[]>(
    () => [
      { id: 'code', header: 'Nomor', className: 'font-mono text-xs', cell: (r) => r.code },
      {
        id: 'student',
        header: 'Alumni',
        mobile: 'title',
        hideable: false,
        cell: (r) => `${r.student.name} (${r.student.nis})`,
      },
      { id: 'kind', header: 'Jenis', cell: (r) => `${KIND_LABEL[r.kind]} · ${r.copies} lbr` },
      { id: 'purpose', header: 'Keperluan', cell: (r) => r.purpose },
      { id: 'created', header: 'Diajukan', cell: (r) => formatDateTime(r.createdAt) },
      {
        id: 'status',
        header: 'Status',
        cell: (r) => (
          <Badge variant={r.status === 'DONE' || r.status === 'REJECTED' ? 'secondary' : 'outline'}>
            {REQUEST_STATUS_LABEL[r.status]}
          </Badge>
        ),
      },
    ],
    [],
  );
  const closed = editing?.status === 'DONE' || editing?.status === 'REJECTED';
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Permohonan alumni"
        description="Permohonan legalisir dan surat keterangan dari alumni lewat portal. Klik baris untuk memperbarui status."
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
            onRowClick={(r) => setEditing(r)}
            emptyMessage="Belum ada permohonan."
            toolbar={
              <FilterBar>
                <SelectFilter
                  id="alumni-request-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={FILTERS.map((s) => ({
                    value: s,
                    label: s === 'ALL' ? 'Semua' : REQUEST_STATUS_LABEL[s],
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
      <FormDialog
        open={!!editing && !closed}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing ? `Permohonan ${editing.code}` : 'Permohonan'}
        description={editing ? `${editing.student.name} · ${editing.purpose}` : undefined}
        fields={[
          {
            name: 'status',
            label: 'Status',
            type: 'select',
            required: true,
            options: (['PROCESSING', 'READY', 'DONE', 'REJECTED'] as const).map((s) => ({
              value: s,
              label: REQUEST_STATUS_LABEL[s],
            })),
          },
          {
            name: 'staffNote',
            label: 'Catatan untuk alumni',
            type: 'textarea',
            maxLength: 300,
            hint: 'Wajib diisi bila ditolak. Contoh: siap diambil di TU, bawa ijazah asli.',
          },
        ]}
        initial={{
          status: editing?.status === 'SUBMITTED' ? 'PROCESSING' : (editing?.status ?? ''),
          staffNote: editing?.staffNote ?? '',
        }}
        submitLabel="Simpan"
        onSubmit={async (v) => {
          if (!editing) return;
          await update.mutateAsync({
            id: editing.id,
            status: String(v.status),
            staffNote: String(v.staffNote),
          });
          toast.success('Status permohonan diperbarui');
          setEditing(null);
        }}
      />
    </div>
  );
}
