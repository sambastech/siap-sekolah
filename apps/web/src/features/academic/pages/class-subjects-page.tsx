import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SelectFilter } from '@/components/filter-bar';
import { FormDialog, type FormField } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { RowActions } from '@/components/row-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useUrlState } from '@/hooks/use-url-state';

import {
  useAcademicOptions,
  useAddClassSubjects,
  useClassSubjects,
  useRemoveClassSubject,
  useSubjectOptions,
  useUpdateClassSubject,
} from '../hooks';
import type { ClassSubject } from '../types';

const NONE = '__none__';

export function Component() {
  const options = useAcademicOptions();
  const [classroomId, setClassroomId] = useUrlState('classroom', '');
  const activeClassroom = classroomId || options.data?.classrooms[0]?.id || '';
  const { data, isLoading, error, refetch } = useClassSubjects(activeClassroom);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<ClassSubject | null>(null);
  const subjects = useSubjectOptions(adding);
  const add = useAddClassSubjects();
  const update = useUpdateClassSubject();
  const remove = useRemoveClassSubject();
  const existing = new Set((data ?? []).map((c) => c.subject.id));
  const addFields: FormField[] = [
    {
      name: 'subjectIds',
      label: 'Pilih mata pelajaran',
      type: 'checkboxes',
      options: (subjects.data ?? [])
        .filter((s) => s.isActive && !existing.has(s.id))
        .map((s) => ({ value: s.id, label: s.name })),
      hint: 'KKM mengikuti KKM bawaan mapel dan bisa diubah per kelas',
    },
  ];
  const editFields: FormField[] = [
    {
      name: 'teacherId',
      label: 'Guru pengampu',
      type: 'select',
      options: [
        { value: NONE, label: '— Belum ditentukan —' },
        ...(options.data?.teachers ?? []).map((t) => ({ value: t.id, label: t.name })),
      ],
    },
    { name: 'kkm', label: 'KKM kelas ini', type: 'number', required: true },
  ];
  const columns = useMemo<DataTableColumn<ClassSubject>[]>(
    () => [
      {
        id: 'subject',
        header: 'Mata pelajaran',
        mobile: 'title',
        hideable: false,
        cell: (c) => (
          <div>
            <div className="font-medium">{c.subject.name}</div>
            <div className="text-xs text-muted-foreground">{c.subject.group ?? c.subject.code}</div>
          </div>
        ),
      },
      {
        id: 'teacher',
        header: 'Guru pengampu',
        cell: (c) =>
          c.teacher?.name ?? <span className="text-muted-foreground">Belum ditentukan</span>,
      },
      { id: 'kkm', header: 'KKM', align: 'right', className: 'tabular-nums', cell: (c) => c.kkm },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (c) => (
          <RowActions
            label={c.subject.name}
            items={[
              { label: 'Atur guru & KKM', icon: Pencil, onSelect: () => setEditing(c) },
              {
                label: 'Lepas dari kelas',
                icon: Trash2,
                destructive: true,
                hidden: c.gradeCount > 0,
                confirm: {
                  title: `Lepas ${c.subject.name} dari kelas?`,
                  confirmLabel: 'Lepas',
                  destructive: true,
                },
                onSelect: () =>
                  remove.mutate(c.id, {
                    onSuccess: () => toast.success('Mapel dilepas dari kelas'),
                    onError: (e) => toast.error(e.message),
                  }),
              },
            ]}
          />
        ),
      },
    ],
    [remove],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pembagian mengajar"
        description={
          options.data?.academicYear
            ? `Mapel per kelas dan guru pengampu · ${options.data.academicYear.name}`
            : 'Mapel per kelas dan guru pengampu'
        }
        actions={
          activeClassroom ? (
            <Button onClick={() => setAdding(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah mapel ke kelas
            </Button>
          ) : undefined
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data ?? []}
            columns={columns}
            getRowId={(c) => c.id}
            isLoading={isLoading || options.isLoading}
            error={error ?? options.error}
            onRetry={() => void refetch()}
            emptyMessage={
              options.data && !options.data.classrooms.length
                ? 'Belum ada kelas di tahun ajaran aktif.'
                : 'Kelas ini belum punya mata pelajaran.'
            }
            toolbar={
              <FilterBar>
                <SelectFilter
                  id="cs-classroom"
                  label="Kelas"
                  value={activeClassroom}
                  onChange={setClassroomId}
                  options={(options.data?.classrooms ?? []).map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                />
              </FilterBar>
            }
          />
        </CardContent>
      </Card>
      <FormDialog
        open={adding}
        onOpenChange={setAdding}
        title="Tambah mapel ke kelas"
        fields={addFields}
        initial={{ subjectIds: '' }}
        submitLabel="Tambahkan"
        onSubmit={async (v) => {
          const ids = v.subjectIds ? String(v.subjectIds).split(',') : [];
          if (!ids.length) throw new Error('Pilih minimal satu mata pelajaran');
          const res = await add.mutateAsync({ classroomId: activeClassroom, subjectIds: ids });
          toast.success(`${res.created} mapel ditambahkan`);
        }}
      />
      <FormDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={editing ? editing.subject.name : ''}
        fields={editFields}
        initial={{ teacherId: editing?.teacher?.id ?? NONE, kkm: String(editing?.kkm ?? 75) }}
        onSubmit={async (v) => {
          await update.mutateAsync({
            id: editing!.id,
            teacherId: v.teacherId && v.teacherId !== NONE ? String(v.teacherId) : null,
            kkm: Number(v.kkm),
          });
          toast.success('Pembagian mengajar disimpan');
        }}
      />
    </div>
  );
}
