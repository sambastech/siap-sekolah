import { Pencil, Plus, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FormDialog } from '@/components/form-dialog';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { useInstallPresets, useSaveTemplate, useTemplates } from '../hooks';
import { AUDIENCE_LABEL, toOptions } from '../labels';
import type { Classification, LetterTemplate } from '../types';

export function TemplatesCard({ classifications }: { classifications: Classification[] }) {
  const { data, isLoading, isFetching, refetch } = useTemplates();
  const save = useSaveTemplate();
  const presets = useInstallPresets();
  const [editing, setEditing] = useState<LetterTemplate | 'new' | null>(null);
  const current = editing && editing !== 'new' ? editing : null;
  const columns = useMemo<DataTableColumn<LetterTemplate>[]>(
    () => [
      { id: 'name', header: 'Nama', mobile: 'title', hideable: false, cell: (t) => t.name },
      { id: 'subject', header: 'Perihal', cell: (t) => t.subject },
      { id: 'audience', header: 'Isian', cell: (t) => AUDIENCE_LABEL[t.audience] },
      {
        id: 'status',
        header: 'Status',
        cell: (t) => (
          <Badge variant={t.isActive ? 'outline' : 'secondary'}>
            {t.isActive ? 'Aktif' : 'Nonaktif'}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (t) => (
          <RowActions
            label={t.name}
            items={[{ label: 'Ubah', icon: Pencil, onSelect: () => setEditing(t) }]}
          />
        ),
      },
    ],
    [],
  );
  const placeholders = (data?.placeholders ?? []).map((p) => `{{${p}}}`).join(' ');
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base">Template surat</CardTitle>
          <CardDescription>
            Isi otomatis dari data siswa/pegawai saat membuat surat keluar.
          </CardDescription>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={presets.isPending}
            onClick={() =>
              presets.mutate(undefined, {
                onSuccess: (r) =>
                  toast.success(
                    r.created
                      ? `${r.created} template contoh ditambahkan`
                      : 'Semua contoh sudah ada',
                  ),
                onError: (e) => toast.error(e.message),
              })
            }
          >
            <Sparkles className="size-4" aria-hidden="true" />
            Tambah contoh
          </Button>
          <Button size="sm" onClick={() => setEditing('new')}>
            <Plus className="size-4" aria-hidden="true" />
            Tambah
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <DataTable
          data={data?.data ?? []}
          columns={columns}
          getRowId={(t) => t.id}
          isLoading={isLoading}
          onRefresh={() => void refetch()}
          isRefreshing={isFetching && !isLoading}
          emptyMessage="Belum ada template. Klik Tambah contoh untuk memulai."
        />
      </CardContent>
      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => !o && setEditing(null)}
        title={current ? 'Ubah template' : 'Tambah template'}
        fields={[
          { name: 'name', label: 'Nama template', required: true, maxLength: 100 },
          {
            name: 'audience',
            label: 'Isian data',
            type: 'select',
            options: toOptions(AUDIENCE_LABEL),
            hint: 'Siswa/Pegawai: saat membuat surat, pilih orangnya untuk mengisi data.',
          },
          { name: 'subject', label: 'Perihal', required: true, maxLength: 300, wide: true },
          {
            name: 'classificationId',
            label: 'Klasifikasi',
            type: 'select',
            options: [
              { value: '', label: 'Tanpa klasifikasi' },
              ...classifications
                .filter((c) => c.isActive)
                .map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` })),
            ],
          },
          {
            name: 'body',
            label: 'Isi',
            type: 'textarea',
            required: true,
            maxLength: 20000,
            hint: `Isian: ${placeholders}`,
          },
          { name: 'isActive', label: 'Aktif', type: 'checkbox' },
        ]}
        initial={{
          name: current?.name ?? '',
          audience: current?.audience ?? 'NONE',
          subject: current?.subject ?? '',
          classificationId: current?.classificationId ?? '',
          body: current?.body ?? '',
          isActive: current?.isActive ?? true,
        }}
        onSubmit={async (v) => {
          await save.mutateAsync({
            id: current?.id,
            body: { ...v, isActive: v.isActive === true },
          });
          toast.success('Template disimpan');
        }}
      />
    </Card>
  );
}
