import { Pencil, Plus, Tent } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { RowActions } from '@/components/row-actions';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useUrlState } from '@/hooks/use-url-state';

import { ExtraMembersEditor } from '../components/extra-members-editor';
import {
  useAcademicOptions,
  useEnsureScouting,
  useExtraMembers,
  useExtracurriculars,
  useSaveExtracurricular,
} from '../hooks';
import type { Extracurricular } from '../types';

export function Component() {
  const list = useExtracurriculars();
  const options = useAcademicOptions();
  const save = useSaveExtracurricular();
  const scouting = useEnsureScouting();
  const [editing, setEditing] = useState<Extracurricular | 'new' | null>(null);
  const current = editing && editing !== 'new' ? editing : null;
  const [extraParam, setExtra] = useUrlState('extra', '');
  const [classParam, setClass] = useUrlState('class', '');
  const [termParam, setTerm] = useUrlState('term', '');
  const extras = list.data ?? [];
  const extraId = extraParam || extras.find((e) => e.isActive)?.id || '';
  const classroomId = classParam || options.data?.classrooms[0]?.id || '';
  const termId = termParam || options.data?.currentTermId || '';
  const members = useExtraMembers(extraId, classroomId, termId);

  const columns = useMemo<DataTableColumn<Extracurricular>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama',
        mobile: 'title',
        hideable: false,
        cell: (e) => (
          <span className="font-medium">
            {e.name}
            {e.isMandatory && (
              <Badge variant="secondary" className="ml-2">
                Wajib
              </Badge>
            )}
          </span>
        ),
      },
      { id: 'coach', header: 'Pembina', cell: (e) => e.coachName ?? '—' },
      {
        id: 'status',
        header: 'Status',
        cell: (e) => (
          <Badge variant={e.isActive ? 'outline' : 'secondary'}>
            {e.isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (e) => (
          <RowActions
            label={e.name}
            items={[{ label: 'Ubah', icon: Pencil, onSelect: () => setEditing(e) }]}
          />
        ),
      },
    ],
    [],
  );

  if (list.error) return <QueryError error={list.error} onRetry={() => void list.refetch()} />;
  const selected = extras.find((e) => e.id === extraId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Ekstrakurikuler"
        description="Daftar ekskul, anggota per kelas, dan predikat untuk rapor. Pramuka wajib (Permendikdasmen 13/2025)."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={scouting.isPending}
              onClick={() =>
                scouting.mutate(undefined, {
                  onSuccess: () => toast.success('Pramuka siap sebagai ekskul wajib'),
                  onError: (e) => toast.error(e.message),
                })
              }
            >
              <Tent className="size-4" aria-hidden="true" />
              Pramuka (wajib)
            </Button>
            <Button onClick={() => setEditing('new')}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah ekskul
            </Button>
          </div>
        }
      />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={extras}
            columns={columns}
            getRowId={(e) => e.id}
            isLoading={list.isLoading}
            onRefresh={() => void list.refetch()}
            isRefreshing={list.isFetching && !list.isLoading}
            emptyMessage="Belum ada ekstrakurikuler."
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Anggota & predikat</CardTitle>
          <CardDescription>
            Pilih ekskul, kelas, dan semester lalu centang anggotanya.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="ex-extra">Ekstrakurikuler</Label>
              <SearchableSelect
                id="ex-extra"
                value={extraId}
                onValueChange={setExtra}
                placeholder="Pilih ekskul"
                options={extras
                  .filter((e) => e.isActive)
                  .map((e) => ({ value: e.id, label: e.name }))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ex-class">Kelas</Label>
              <SearchableSelect
                id="ex-class"
                value={classroomId}
                onValueChange={setClass}
                placeholder="Pilih kelas"
                options={(options.data?.classrooms ?? []).map((c) => ({
                  value: c.id,
                  label: c.name,
                }))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ex-term">Semester</Label>
              <SearchableSelect
                id="ex-term"
                value={termId}
                onValueChange={setTerm}
                placeholder="Pilih semester"
                options={(options.data?.terms ?? []).map((t) => ({ value: t.id, label: t.name }))}
              />
            </div>
          </div>
          {members.error ? (
            <QueryError error={members.error} onRetry={() => void members.refetch()} />
          ) : !selected || !classroomId || !termId ? (
            <p className="text-sm text-muted-foreground">
              Lengkapi pilihan di atas untuk mengisi anggota.
            </p>
          ) : members.data ? (
            <ExtraMembersEditor
              key={`${extraId}-${classroomId}-${termId}-${members.dataUpdatedAt}`}
              extra={selected}
              rows={members.data.rows}
              classroomId={classroomId}
              termId={termId}
            />
          ) : (
            <Skeleton className="h-40" />
          )}
        </CardContent>
      </Card>
      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={current ? 'Ubah ekstrakurikuler' : 'Tambah ekstrakurikuler'}
        fields={[
          { name: 'name', label: 'Nama', required: true, maxLength: 100 },
          { name: 'coachName', label: 'Pembina', maxLength: 150 },
          { name: 'isMandatory', label: 'Wajib untuk semua siswa', type: 'checkbox' },
          { name: 'isActive', label: 'Aktif', type: 'checkbox' },
        ]}
        initial={{
          name: current?.name ?? '',
          coachName: current?.coachName ?? '',
          isMandatory: current?.isMandatory ?? false,
          isActive: current?.isActive ?? true,
        }}
        onSubmit={async (v) => {
          await save.mutateAsync({
            id: current?.id,
            body: {
              name: v.name,
              coachName: v.coachName,
              isMandatory: v.isMandatory === true,
              isActive: v.isActive === true,
            },
          });
          toast.success('Ekstrakurikuler disimpan');
        }}
      />
    </div>
  );
}
