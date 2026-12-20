import { Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { NumberingCard } from '../components/numbering-card';
import { TemplatesCard } from '../components/templates-card';
import { useLetterSettings, useSaveClassification } from '../hooks';
import type { Classification } from '../types';

export function Component() {
  const { data, error, refetch, isLoading, isFetching } = useLetterSettings();
  const save = useSaveClassification();
  const [editing, setEditing] = useState<Classification | 'new' | null>(null);
  const current = editing && editing !== 'new' ? editing : null;
  const columns = useMemo<DataTableColumn<Classification>[]>(
    () => [
      { id: 'code', header: 'Kode', className: 'font-mono', cell: (c) => c.code },
      { id: 'name', header: 'Nama', mobile: 'title', hideable: false, cell: (c) => c.name },
      {
        id: 'status',
        header: 'Status',
        cell: (c) => (
          <Badge variant={c.isActive ? 'outline' : 'secondary'}>
            {c.isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (c) => (
          <RowActions
            label={c.name}
            items={[{ label: 'Ubah', icon: Pencil, onSelect: () => setEditing(c) }]}
          />
        ),
      },
    ],
    [],
  );
  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pengaturan surat"
        description="Klasifikasi arsip, format nomor, dan template surat keluar."
      />
      {data ? (
        <NumberingCard key={JSON.stringify(data.config)} config={data.config} />
      ) : (
        <Skeleton className="h-48" />
      )}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">Klasifikasi surat</CardTitle>
            <CardDescription>
              Kode klasifikasi arsip, mis. 005 Undangan, 421.2 Kurikulum.
            </CardDescription>
          </div>
          <Button size="sm" onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden="true" />
            Tambah
          </Button>
        </CardHeader>
        <CardContent>
          <DataTable
            data={data?.classifications ?? []}
            columns={columns}
            getRowId={(c) => c.id}
            isLoading={isLoading}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            emptyMessage="Belum ada klasifikasi."
          />
        </CardContent>
      </Card>
      <TemplatesCard classifications={data?.classifications ?? []} />
      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={current ? 'Ubah klasifikasi' : 'Tambah klasifikasi'}
        fields={[
          { name: 'code', label: 'Kode', required: true, maxLength: 20 },
          { name: 'name', label: 'Nama', required: true, maxLength: 150 },
          { name: 'isActive', label: 'Aktif', type: 'checkbox' },
        ]}
        initial={{
          code: current?.code ?? '',
          name: current?.name ?? '',
          isActive: current?.isActive ?? true,
        }}
        onSubmit={async (v) => {
          await save.mutateAsync({
            id: current?.id,
            body: { code: v.code, name: v.name, isActive: v.isActive === true },
          });
          toast.success('Klasifikasi disimpan');
        }}
      />
    </div>
  );
}
