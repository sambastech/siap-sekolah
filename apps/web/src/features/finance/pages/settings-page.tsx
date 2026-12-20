import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { AlertCircle, Loader2, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { ExcelImportButton } from '@/components/excel-import-button';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormActions } from '@/components/form-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

type FinanceConfig = {
  allowInstallment: boolean;
  minInstallment: string;
  autoAllocate: boolean;
  dueDay: number;
  lateFee: { type: 'NONE' | 'FLAT' | 'DAILY'; amount: string };
  methods: ('CASH' | 'TRANSFER')[];
  voidRequiresApproval: boolean;
  allowSelfVoidApproval: boolean;
  invoiceNumberFormat: string;
  receiptNumberFormat: string;
};

export function Component() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ['finance', 'settings'],
    queryFn: () => api.get<FinanceConfig>('/finance/settings'),
  });

  const saveMut = useMutation({
    mutationFn: (cfg: FinanceConfig) => api.put<FinanceConfig>('/finance/settings', cfg),
    onSuccess: (next) => {
      qc.setQueryData(['finance', 'settings'], next);
      setForm(next);
      toast.success('Pengaturan keuangan berhasil disimpan');
    },
  });

  const [form, setForm] = useState<FinanceConfig | null>(null);
  const dirty = !!form && !!data && JSON.stringify(form) !== JSON.stringify(data);
  useUnsavedChanges(dirty);

  useEffect(() => {
    if (data && !form) {
      setForm(data);
    }
  }, [data, form]);

  const toggleMethod = (m: 'CASH' | 'TRANSFER', checked: boolean) => {
    if (!form) return;
    const next = checked
      ? Array.from(new Set([...form.methods, m]))
      : form.methods.filter((x) => x !== m);
    if (next.length === 0) return;
    setForm({ ...form, methods: next });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    saveMut.mutate(form);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pengaturan keuangan"
        description="Atur aturan cicilan, jatuh tempo, metode pembayaran, denda, dan persetujuan pembatalan"
        actions={
          <ExcelImportButton
            label="Impor tunggakan awal"
            title="Impor Tunggakan Awal (Excel)"
            description="Untuk pindahan dari sistem lama. Tiap baris menjadi satu tagihan dengan nominal tetap (tanpa tarif/diskon) dan nomor tagihan resmi. Tagihan yang sudah ada untuk NIS, kode biaya, dan periode yang sama ditolak; semua baris valid disimpan dalam satu transaksi dan dicatat di log audit."
            templatePath="/finance/invoices/opening/import/template"
            templateFilename="template-tunggakan-awal.xlsx"
            importPath="/finance/invoices/opening/import"
            invalidateKey={['finance']}
          />
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading || !form ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-4">
          {saveMut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{saveMut.error.message}</AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pembayaran &amp; Cicilan</CardTitle>
              <CardDescription>Kontrol cara kasir mencatat pembayaran siswa.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox
                  checked={form.allowInstallment}
                  onCheckedChange={(c) => setForm({ ...form, allowInstallment: c === true })}
                />
                Izinkan pembayaran cicilan (sebagian)
              </label>

              {form.allowInstallment && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cfg-min-inst">Minimal nominal cicilan (Rp)</Label>
                  <Input
                    id="cfg-min-inst"
                    inputMode="numeric"
                    value={form.minInstallment}
                    onChange={(e) => setForm({ ...form, minInstallment: e.target.value })}
                  />
                </div>
              )}

              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox
                  checked={form.autoAllocate}
                  onCheckedChange={(c) => setForm({ ...form, autoAllocate: c === true })}
                />
                Alokasi otomatis ke tagihan jatuh tempo terlama
              </label>

              <label className="flex items-center gap-3 text-sm font-medium">
                <Checkbox
                  checked={form.voidRequiresApproval}
                  onCheckedChange={(c) => setForm({ ...form, voidRequiresApproval: c === true })}
                />
                Pembatalan (void) pembayaran membutuhkan persetujuan petugas lain
              </label>

              {form.voidRequiresApproval && (
                <label className="ml-7 flex items-center gap-3 text-sm text-muted-foreground">
                  <Checkbox
                    checked={form.allowSelfVoidApproval}
                    onCheckedChange={(c) => setForm({ ...form, allowSelfVoidApproval: c === true })}
                  />
                  Izinkan pengaju menyetujui pembatalan miliknya sendiri (untuk bendahara tunggal)
                </label>
              )}

              <div className="flex flex-col gap-2">
                <Label>Metode pembayaran aktif</Label>
                <div className="flex gap-6">
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={form.methods.includes('CASH')}
                      onCheckedChange={(c) => toggleMethod('CASH', c === true)}
                    />
                    Tunai (CASH)
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={form.methods.includes('TRANSFER')}
                      onCheckedChange={(c) => toggleMethod('TRANSFER', c === true)}
                    />
                    Transfer (TRANSFER)
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tagihan, Denda &amp; Penomoran</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cfg-due-day">Tanggal jatuh tempo default (1–28)</Label>
                  <Input
                    id="cfg-due-day"
                    inputMode="numeric"
                    type="number"
                    min={1}
                    max={28}
                    value={form.dueDay}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dueDay: Math.min(28, Math.max(1, Number(e.target.value) || 1)),
                      })
                    }
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cfg-late-type">Strategi denda keterlambatan</Label>
                  <Select
                    value={form.lateFee.type}
                    onValueChange={(v) =>
                      setForm({
                        ...form,
                        lateFee: { ...form.lateFee, type: v as 'NONE' | 'FLAT' | 'DAILY' },
                      })
                    }
                  >
                    <SelectTrigger id="cfg-late-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">Tanpa denda</SelectItem>
                      <SelectItem value="FLAT">Tetap (Flat)</SelectItem>
                      <SelectItem value="DAILY">Harian (Per hari terlambat)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {form.lateFee.type !== 'NONE' && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cfg-late-amt">Nominal denda (Rp)</Label>
                  <Input
                    id="cfg-late-amt"
                    inputMode="numeric"
                    value={form.lateFee.amount}
                    onChange={(e) =>
                      setForm({ ...form, lateFee: { ...form.lateFee, amount: e.target.value } })
                    }
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cfg-inv-fmt">Format nomor tagihan</Label>
                  <Input
                    id="cfg-inv-fmt"
                    value={form.invoiceNumberFormat}
                    onChange={(e) => setForm({ ...form, invoiceNumberFormat: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cfg-rcp-fmt">Format nomor kwitansi</Label>
                  <Input
                    id="cfg-rcp-fmt"
                    value={form.receiptNumberFormat}
                    onChange={(e) => setForm({ ...form, receiptNumberFormat: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <FormActions>
            <Button type="submit" disabled={saveMut.isPending}>
              {saveMut.isPending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              Simpan pengaturan
            </Button>
          </FormActions>
        </form>
      )}
    </div>
  );
}
