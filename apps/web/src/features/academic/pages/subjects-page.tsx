import { Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { ExcelImportButton } from '@/components/excel-import-button';
import { PageHeader } from '@/components/layout/page-header';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { blankToUndefined } from '@/lib/form-values';

import { useSaveSubject, useSubjects } from '../hooks';
import type { Subject } from '../types';

const FIELDS: FormField[] = [
  { name: 'code', label: 'Kode', required: true, maxLength: 20, placeholder: 'Contoh: MTK' },
  { name: 'name', label: 'Nama mata pelajaran', required: true, maxLength: 100 },
  {
    name: 'group',
    label: 'Kelompok',
    maxLength: 60,
    placeholder: 'Contoh: Umum, Kejuruan, Muatan lokal',
  },
  { name: 'kkm', label: 'KKM bawaan', type: 'number', required: true },
  { name: 'sortOrder', label: 'Urutan di rapor', type: 'number' },
  { name: 'isActive', label: 'Aktif', type: 'checkbox' },
];

export function Component() {
  const { data, isLoading, error, refetch } = useSubjects();
  const save = useSaveSubject();
  const [editing, setEditing] = useState<Subject | 'new' | null>(null);
  const current = editing && editing !== 'new' ? editing : null;
  const initial = useMemo<FormValues>(
    () => ({
      code: current?.code ?? '',
      name: current?.name ?? '',
      group: current?.group ?? '',
      kkm: String(current?.kkm ?? 75),
      sortOrder: String(current?.sortOrder ?? (data?.length ?? 0) + 1),
      isActive: current?.isActive ?? true,
    }),
    [current, data?.length],
  );
  const columns = useMemo<DataTableColumn<Subject>[]>(
    () => [
      {
        id: 'name',
        header: 'Mata pelajaran',
        mobile: 'title',
        hideable: false,
        sortValue: (s) => s.sortOrder,
        cell: (s) => (
          <div>
            <div className="font-medium">{s.name}</div>
            <div className="font-mono text-xs text-muted-foreground">{s.code}</div>
          </div>
        ),
      },
      { id: 'group', header: 'Kelompok', cell: (s) => s.group ?? '—' },
      { id: 'kkm', header: 'KKM', align: 'right', className: 'tabular-nums', cell: (s) => s.kkm },
      {
        id: 'status',
        header: 'Status',
        cell: (s) => (
          <Badge variant={s.isActive ? 'outline' : 'secondary'}>
            {s.isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (s) => (
          <RowActions
            label={s.name}
            items={[{ label: 'Ubah', icon: Pencil, onSelect: () => setEditing(s) }]}
          />
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Mata pelajaran"
        description="Daftar mapel, KKM bawaan, dan urutan di rapor"
        actions={
          <div className="flex flex-wrap gap-2">
            <ExcelImportButton
              title="Import Mata Pelajaran (Excel)"
              description="Unggah daftar mapel sesuai template: kode unik, nama, kelompok, KKM (0–100, kosong = 75), dan urutan di rapor."
              templatePath="/academic/subjects/import/template"
              templateFilename="template-import-mapel.xlsx"
              importPath="/academic/subjects/import"
              invalidateKey={['academic']}
            />
            <Button onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah mapel
            </Button>
          </div>
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data ?? []}
            columns={columns}
            getRowId={(s) => s.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            emptyMessage="Belum ada mata pelajaran."
            emptyAction={
              <Button size="sm" onClick={() => setEditing('new')}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah mapel
              </Button>
            }
          />
        </CardContent>
      </Card>
      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={current ? 'Ubah mata pelajaran' : 'Tambah mata pelajaran'}
        fields={FIELDS}
        initial={initial}
        onSubmit={async (v) => {
          await save.mutateAsync({
            id: current?.id,
            body: {
              code: String(v.code).trim(),
              name: String(v.name).trim(),
              group: blankToUndefined(v.group),
              kkm: Number(v.kkm),
              sortOrder: Number(v.sortOrder) || 0,
              isActive: v.isActive === true,
            },
          });
          toast.success('Mata pelajaran disimpan');
        }}
      />
    </div>
  );
}
