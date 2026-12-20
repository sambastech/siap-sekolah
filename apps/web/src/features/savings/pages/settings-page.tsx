import { AlertCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { ExcelImportButton } from '@/components/excel-import-button';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { ApiError } from '@/lib/api';

import { useSavingsSettings, useUpdateSavingsSettings } from '../hooks';
import { METHOD_LABELS, type SavingsConfig, type SavingsMethod } from '../types';

export function Component() {
  const { data, isLoading } = useSavingsSettings();
  const saveMut = useUpdateSavingsSettings();
  const [draft, setDraft] = useState<SavingsConfig | null>(null);
  const form = draft ?? data;
  const dirty = !!draft && !!data && JSON.stringify(draft) !== JSON.stringify(data);
  const { allowNavigation } = useUnsavedChanges(dirty);

  if (isLoading || !form) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }

  const set = <K extends keyof SavingsConfig>(key: K, value: SavingsConfig[K]) =>
    setDraft({ ...form, [key]: value });

  const toggleMethod = (m: SavingsMethod, on: boolean) =>
    set('methods', on ? [...form.methods, m] : form.methods.filter((x) => x !== m));

  const fieldError = (field: string) =>
    saveMut.error instanceof ApiError
      ? saveMut.error.details?.find((d) => d.field === field)?.messages[0]
      : undefined;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    saveMut.mutate(form, {
      onSuccess: () => {
        allowNavigation();
        setDraft(null);
        toast.success('Pengaturan tabungan disimpan');
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pengaturan tabungan"
        description="Aturan setoran, penarikan, dan format nomor bukti"
        actions={
          <ExcelImportButton
            label="Impor saldo awal"
            title="Impor Saldo Awal Tabungan (Excel)"
            description="Untuk pindahan dari buku/aplikasi lama. Tiap baris menjadi satu setoran 'Saldo awal' dengan nomor bukti resmi. Hanya untuk siswa aktif yang belum punya transaksi tabungan; semua baris valid disimpan dalam satu transaksi dan dicatat di log audit."
            templatePath="/savings/opening-balances/import/template"
            templateFilename="template-saldo-awal-tabungan.xlsx"
            importPath="/savings/opening-balances/import"
            invalidateKey={['savings']}
          />
        }
      />
      <form onSubmit={save} className="flex max-w-2xl flex-col gap-6">
        {saveMut.error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{saveMut.error.message}</AlertDescription>
          </Alert>
        )}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Setoran & penarikan</CardTitle>
            <CardDescription>Nominal dalam rupiah tanpa titik.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="sv-min-deposit">Setoran minimal</Label>
                <Input
                  id="sv-min-deposit"
                  inputMode="decimal"
                  value={form.minDeposit}
                  onChange={(e) => set('minDeposit', e.target.value)}
                  aria-invalid={!!fieldError('minDeposit')}
                />
                {fieldError('minDeposit') && (
                  <span className="text-xs text-destructive">{fieldError('minDeposit')}</span>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="sv-min-balance">Saldo minimal yang harus tersisa</Label>
                <Input
                  id="sv-min-balance"
                  inputMode="decimal"
                  value={form.minBalance}
                  onChange={(e) => set('minBalance', e.target.value)}
                  aria-invalid={!!fieldError('minBalance')}
                />
                {fieldError('minBalance') && (
                  <span className="text-xs text-destructive">{fieldError('minBalance')}</span>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
              <div>
                <Label htmlFor="sv-withdrawal">Penarikan dibuka</Label>
                <p className="text-xs text-muted-foreground">
                  Matikan bila penarikan hanya dibuka pada waktu tertentu, misalnya akhir tahun.
                </p>
              </div>
              <Checkbox
                id="sv-withdrawal"
                checked={form.withdrawalEnabled}
                onCheckedChange={(v) => set('withdrawalEnabled', v === true)}
                className="size-5"
              />
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Metode yang diterima</legend>
              {(['CASH', 'TRANSFER'] as const).map((m) => (
                <label key={m} className="flex min-h-11 items-center gap-2 text-sm">
                  <Checkbox
                    checked={form.methods.includes(m)}
                    onCheckedChange={(v) => toggleMethod(m, v === true)}
                  />
                  {METHOD_LABELS[m]}
                </label>
              ))}
              {fieldError('methods') && (
                <span className="text-xs text-destructive">{fieldError('methods')}</span>
              )}
            </fieldset>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nomor bukti</CardTitle>
            <CardDescription>
              Wajib memuat {'{YYYY}'}, {'{MM}'}, dan satu nomor urut seperti {'{0001}'}. Nomor urut
              dimulai lagi setiap bulan.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Label htmlFor="sv-number-format">Format</Label>
            <Input
              id="sv-number-format"
              value={form.numberFormat}
              onChange={(e) => set('numberFormat', e.target.value)}
              aria-invalid={!!fieldError('numberFormat')}
            />
            {fieldError('numberFormat') && (
              <span className="text-xs text-destructive">{fieldError('numberFormat')}</span>
            )}
          </CardContent>
        </Card>
        <div className="flex gap-2">
          <Button type="submit" disabled={!dirty || saveMut.isPending}>
            {saveMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan pengaturan
          </Button>
          {dirty && (
            <Button type="button" variant="outline" onClick={() => setDraft(null)}>
              Batalkan perubahan
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
