import { useMemo } from 'react';
import { toast } from 'sonner';

import { FormDialog, type FormField, type FormValues } from '@/components/form-dialog';
import { blankToUndefined } from '@/lib/form-values';

import { useLocations, useSaveItem } from '../hooks';
import { CONDITION_OPTIONS } from '../labels';
import type { InventoryItem } from '../types';

const NONE = '__none__';

export function ItemDialog({
  item,
  onClose,
}: {
  item: InventoryItem | 'new' | null;
  onClose: () => void;
}) {
  const locations = useLocations();
  const save = useSaveItem();
  const current = item && item !== 'new' ? item : null;
  const fields = useMemo<FormField[]>(
    () => [
      { name: 'name', label: 'Nama barang', required: true, wide: true, maxLength: 150 },
      {
        name: 'code',
        label: 'Kode barang',
        maxLength: 40,
        hint: current ? undefined : 'Kosongkan untuk kode otomatis (INV-tahun-nomor)',
      },
      { name: 'category', label: 'Kategori', maxLength: 80, placeholder: 'Contoh: Elektronik' },
      {
        name: 'locationId',
        label: 'Lokasi',
        type: 'select',
        options: [
          { value: NONE, label: '— Tanpa lokasi —' },
          ...(locations.data ?? []).map((l) => ({ value: l.id, label: l.name })),
        ],
      },
      {
        name: 'condition',
        label: 'Kondisi',
        type: 'select',
        required: true,
        options: CONDITION_OPTIONS,
      },
      { name: 'quantity', label: 'Jumlah', type: 'number', required: true },
      { name: 'unit', label: 'Satuan', maxLength: 20, placeholder: 'unit, buah, set' },
      { name: 'acquiredAt', label: 'Tanggal perolehan', type: 'date' },
      { name: 'acquisitionCost', label: 'Harga satuan (Rp)', type: 'number' },
      { name: 'fundingSource', label: 'Sumber dana', maxLength: 80, placeholder: 'Contoh: BOS' },
      { name: 'note', label: 'Keterangan', type: 'textarea', wide: true, maxLength: 500 },
      ...(current
        ? [
            {
              name: 'changeNote',
              label: 'Catatan perubahan (masuk riwayat)',
              wide: true,
              maxLength: 300,
            } satisfies FormField,
          ]
        : []),
    ],
    [locations.data, current],
  );
  const initial = useMemo<FormValues>(
    () => ({
      name: current?.name ?? '',
      code: current?.code ?? '',
      category: current?.category ?? '',
      locationId: current?.location?.id ?? NONE,
      condition: current?.condition ?? 'GOOD',
      quantity: String(current?.quantity ?? 1),
      unit: current?.unit ?? 'unit',
      acquiredAt: current?.acquiredAt ?? '',
      acquisitionCost: current?.acquisitionCost ? String(Number(current.acquisitionCost)) : '',
      fundingSource: current?.fundingSource ?? '',
      note: current?.note ?? '',
      changeNote: '',
    }),
    [current],
  );

  return (
    <FormDialog
      open={item !== null}
      onOpenChange={(o) => !o && onClose()}
      title={current ? 'Ubah barang' : 'Tambah barang'}
      fields={fields}
      initial={initial}
      onSubmit={async (v) => {
        await save.mutateAsync({
          id: current?.id,
          body: {
            name: String(v.name).trim(),
            code: blankToUndefined(v.code),
            category: blankToUndefined(v.category),
            locationId: v.locationId && v.locationId !== NONE ? v.locationId : null,
            condition: v.condition,
            quantity: Number(v.quantity),
            unit: blankToUndefined(v.unit),
            acquiredAt: blankToUndefined(v.acquiredAt),
            acquisitionCost: blankToUndefined(v.acquisitionCost),
            fundingSource: blankToUndefined(v.fundingSource),
            note: blankToUndefined(v.note),
            changeNote: blankToUndefined(v.changeNote),
          },
        });
        toast.success('Barang disimpan');
      }}
    />
  );
}
