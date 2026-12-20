import { toast } from 'sonner';

import type { FormField } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { SettingsForm } from '@/components/settings-form';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useLibrarySettings, useSaveLibrarySettings } from '../hooks';
import type { LibraryConfig } from '../types';

const FIELDS: FormField[] = [
  { name: 'loanDays', label: 'Lama pinjam (hari)', type: 'number', required: true },
  {
    name: 'maxActiveLoans',
    label: 'Maks. buku dipinjam per orang',
    type: 'number',
    required: true,
  },
  {
    name: 'finePerDay',
    label: 'Denda per hari terlambat (Rp)',
    type: 'number',
    required: true,
    hint: 'Isi 0 bila tanpa denda. Denda dibayar tunai di perpustakaan.',
  },
  {
    name: 'numberFormat',
    label: 'Format nomor peminjaman',
    required: true,
    hint: 'Wajib memuat {YYYY}, {MM}, dan satu nomor urut seperti {0001}',
  },
];

const toValues = (c: LibraryConfig) => ({
  loanDays: String(c.loanDays),
  maxActiveLoans: String(c.maxActiveLoans),
  finePerDay: String(Number(c.finePerDay)),
  numberFormat: c.numberFormat,
});

export function Component() {
  const { data, error, refetch } = useLibrarySettings();
  const save = useSaveLibrarySettings();
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title="Pengaturan perpustakaan" description="Aturan peminjaman dan denda" />
      {error && <QueryError error={error} onRetry={() => void refetch()} />}
      <Card>
        <CardContent className="pt-6">
          {data ? (
            <SettingsForm
              fields={FIELDS}
              initial={toValues(data)}
              onSave={async (v) => {
                const res = await save.mutateAsync({
                  loanDays: Number(v.loanDays),
                  maxActiveLoans: Number(v.maxActiveLoans),
                  finePerDay: String(v.finePerDay),
                  numberFormat: String(v.numberFormat),
                });
                toast.success('Pengaturan perpustakaan disimpan');
                return toValues(res);
              }}
            />
          ) : (
            <Skeleton className="h-48 w-full" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
