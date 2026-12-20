import { FolderOpen, Pencil, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FormDialog, type FormField } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { QuestionSubject } from '../api';
import { useQuestionSubjects, useRenameQuestionSubject } from '../hooks';

const SUBJECT_FIELD: FormField[] = [
  { name: 'name', label: 'Nama mapel', required: true, maxLength: 100, wide: true },
];

const subjectPath = (name: string) => `/cbt/questions/${encodeURIComponent(name)}`;

export function Component() {
  const navigate = useNavigate();
  const { data, isLoading, isFetching, error, refetch } = useQuestionSubjects();
  const rename = useRenameQuestionSubject();
  const [renaming, setRenaming] = useState<QuestionSubject | null>(null);
  const [creating, setCreating] = useState(false);

  const rows = useMemo<QuestionSubject[]>(
    () => [
      ...(data?.subjects ?? []),
      ...(data?.suggestions ?? []).map((name) => ({ name, total: 0, active: 0, inactive: 0 })),
    ],
    [data],
  );

  const columns = useMemo<DataTableColumn<QuestionSubject>[]>(
    () => [
      {
        id: 'name',
        header: 'Mata pelajaran',
        mobile: 'title',
        hideable: false,
        sortValue: (s) => s.name,
        cell: (s) => (
          <span className="flex items-center gap-2 font-medium">
            <FolderOpen className="size-4 text-muted-foreground" aria-hidden="true" />
            {s.name}
            {s.total === 0 && <Badge variant="secondary">Dari mapel akademik</Badge>}
          </span>
        ),
      },
      {
        id: 'active',
        header: 'Soal aktif',
        align: 'right',
        className: 'tabular-nums',
        sortValue: (s) => s.active,
        cell: (s) => s.active,
      },
      {
        id: 'inactive',
        header: 'Nonaktif',
        align: 'right',
        className: 'tabular-nums text-muted-foreground',
        sortValue: (s) => s.inactive,
        cell: (s) => s.inactive,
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
            items={[
              {
                label: 'Buka soal',
                icon: FolderOpen,
                onSelect: () => navigate(subjectPath(s.name)),
              },
              ...(s.total > 0
                ? [{ label: 'Ganti nama', icon: Pencil, onSelect: () => setRenaming(s) }]
                : []),
            ]}
          />
        ),
      },
    ],
    [navigate],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Bank soal"
        description="Soal dikelompokkan per mata pelajaran. Pilih mapel untuk melihat dan menambah soal."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setCreating(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Mapel baru
            </Button>
          </div>
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={rows}
            columns={columns}
            getRowId={(s) => s.name}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            onRowClick={(s) => navigate(subjectPath(s.name))}
            emptyMessage="Belum ada soal. Buat mapel baru, lalu tambah soal atau impor dari Excel di halaman mapel."
          />
        </CardContent>
      </Card>
      <FormDialog
        open={creating}
        onOpenChange={setCreating}
        title="Mapel baru"
        description="Mapel tersimpan setelah soal pertama ditambahkan."
        fields={SUBJECT_FIELD}
        initial={{ name: '' }}
        submitLabel="Lanjut"
        onSubmit={(v) => {
          navigate(subjectPath(String(v.name).trim()));
          return Promise.resolve();
        }}
      />
      <FormDialog
        open={renaming !== null}
        onOpenChange={(o) => !o && setRenaming(null)}
        title="Ganti nama mapel"
        description="Berlaku untuk semua soal di mapel ini. Ujian yang sudah dibuat tidak berubah."
        fields={SUBJECT_FIELD}
        initial={{ name: renaming?.name ?? '' }}
        onSubmit={async (v) => {
          if (!renaming) return;
          const res = await rename.mutateAsync({ from: renaming.name, to: String(v.name).trim() });
          toast.success(`${res.updated} soal dipindahkan ke "${String(v.name).trim()}"`);
        }}
      />
    </div>
  );
}
