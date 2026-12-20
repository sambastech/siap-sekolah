import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { Textarea } from '@/components/ui/textarea';
import { useStudents } from '@/features/core/hooks';
import { formatDateId } from '@/features/core/types';
import { formatRupiah } from '@/lib/format';
import { useCreatePayment, useInvoices } from '../hooks';
import { PAYMENT_METHOD_LABELS, type Payment } from '../types';

const paymentSchema = z.object({
  studentId: z.string().min(1, 'Siswa wajib dipilih'),
  amount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Nominal harus angka valid'),
  method: z.enum(['CASH', 'TRANSFER']),
  note: z.string().trim().max(300).optional(),
});

export function CreatePaymentSheet({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: (payment: Payment) => void;
}) {
  const { data: studentsRes } = useStudents({ page: 1, pageSize: 100 });
  const createMut = useCreatePayment();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { studentId: '', amount: '', method: 'CASH', note: '' },
  });

  const [allocMode, setAllocMode] = useState<'auto' | 'manual'>('auto');
  const [manualAlloc, setManualAlloc] = useState<Record<string, string>>({});
  const [manualErr, setManualErr] = useState<string | null>(null);

  const selectedStudentId = useWatch({ control, name: 'studentId' });
  const { data: openInvoicesRes, isLoading: loadingInv } = useInvoices(
    { studentId: selectedStudentId, page: 1, pageSize: 50 },
    open && !!selectedStudentId,
  );

  const openInvoices = useMemo(
    () =>
      (openInvoicesRes?.data ?? []).filter(
        (inv) => inv.status === 'UNPAID' || inv.status === 'PARTIAL',
      ),
    [openInvoicesRes?.data],
  );

  const manualTotal = useMemo(
    () =>
      openInvoices.reduce((sum, inv) => {
        const raw = manualAlloc[inv.id];
        if (raw === undefined) return sum;
        const n = Number(raw);
        return Number.isFinite(n) && n > 0 ? sum + n : sum;
      }, 0),
    [openInvoices, manualAlloc],
  );

  useEffect(() => {
    if (allocMode === 'manual') {
      setValue('amount', manualTotal > 0 ? String(manualTotal) : '');
    }
  }, [allocMode, manualTotal, setValue]);

  useEffect(() => {
    if (!open) return;
    createMut.reset();
    reset({ studentId: '', amount: '', method: 'CASH', note: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reset]);

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setAllocMode('auto');
      setManualAlloc({});
      setManualErr(null);
    }
    onOpenChange(nextOpen);
  };

  const toggleManualInvoice = (invoiceId: string, remaining: string, checked: boolean) => {
    setManualErr(null);
    setManualAlloc((prev) => {
      const next = { ...prev };
      if (checked) {
        next[invoiceId] = String(Number(remaining));
      } else {
        delete next[invoiceId];
      }
      return next;
    });
  };

  const onSubmit = (v: z.infer<typeof paymentSchema>) => {
    setManualErr(null);
    if (allocMode === 'manual') {
      const allocations = openInvoices
        .filter((inv) => manualAlloc[inv.id] !== undefined && Number(manualAlloc[inv.id]) > 0)
        .map((inv) => ({ invoiceId: inv.id, amount: String(Number(manualAlloc[inv.id])) }));
      if (allocations.length === 0) {
        setManualErr('Centang minimal 1 tagihan dan isi nominal bayarnya.');
        return;
      }
      createMut.mutate(
        {
          studentId: v.studentId,
          amount: String(manualTotal),
          method: v.method,
          note: v.note || undefined,
          allocations,
        },
        {
          onSuccess: (payment) => {
            toast.success(`Pembayaran ${payment.receiptNumber} berhasil dicatat`);
            handleDialogOpenChange(false);
            onCreated(payment);
          },
        },
      );
      return;
    }

    createMut.mutate(
      {
        studentId: v.studentId,
        amount: v.amount,
        method: v.method,
        note: v.note || undefined,
      },
      {
        onSuccess: (payment) => {
          toast.success(`Pembayaran ${payment.receiptNumber} berhasil dicatat`);
          onOpenChange(false);
          onCreated(payment);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catat pembayaran</DialogTitle>
          <DialogDescription>
            Pilih siswa, periksa tagihan terbuka, lalu masukkan nominal yang diterima (dialokasikan
            otomatis ke jatuh tempo terlama).
          </DialogDescription>
        </DialogHeader>

        <form
          id="create-payment-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-1 flex-col gap-4"
        >
          {createMut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{createMut.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="pay-student">Siswa</Label>
            <Controller
              control={control}
              name="studentId"
              render={({ field }) => (
                <SearchableSelect
                  id="pay-student"
                  value={field.value}
                  onValueChange={(nextStudentId) => {
                    field.onChange(nextStudentId);
                    setManualAlloc({});
                    setManualErr(null);
                  }}
                  placeholder="Pilih siswa"
                  searchPlaceholder="Cari nama atau NIS..."
                  aria-invalid={!!errors.studentId}
                  options={(studentsRes?.data ?? []).map((s) => ({
                    value: s.id,
                    label: s.name,
                    description: `NIS ${s.nis}`,
                  }))}
                />
              )}
            />
            {errors.studentId && (
              <p className="text-sm text-destructive">{errors.studentId.message}</p>
            )}
          </div>

          {selectedStudentId && (
            <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Tagihan terbuka siswa ({openInvoices.length})
                </div>
                {openInvoices.length > 0 && (
                  <div className="flex gap-1 rounded-md border bg-background p-0.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={allocMode === 'auto' ? 'default' : 'ghost'}
                      className="h-7 px-2.5 text-xs"
                      onClick={() => {
                        setAllocMode('auto');
                        setManualErr(null);
                      }}
                    >
                      Otomatis
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={allocMode === 'manual' ? 'default' : 'ghost'}
                      className="h-7 px-2.5 text-xs"
                      onClick={() => {
                        setAllocMode('manual');
                        setManualErr(null);
                      }}
                    >
                      Pilih Manual
                    </Button>
                  </div>
                )}
              </div>

              <p className="text-xs text-muted-foreground">
                {allocMode === 'auto'
                  ? 'Mode Otomatis: Nominal yang Anda masukkan akan otomatis melunasi tagihan dengan jatuh tempo paling lama terlebih dahulu.'
                  : 'Mode Pilih Manual: Centang tagihan yang ingin dibayar. Anda bisa mengubah nominal per tagihan jika dibayar sebagian (cicilan).'}
              </p>

              {loadingInv ? (
                <Skeleton className="h-16 w-full" />
              ) : openInvoices.length === 0 ? (
                <p className="text-sm text-muted-foreground">Tidak ada tagihan terbuka.</p>
              ) : (
                <ul className="flex flex-col gap-2 text-sm">
                  {openInvoices.map((inv) => {
                    const checked = manualAlloc[inv.id] !== undefined;
                    const itemDesc =
                      inv.items && inv.items.length > 0
                        ? inv.items
                            .map((it) =>
                              it.period && it.period !== 'ONCE'
                                ? `${it.feeType.name} (${it.period})`
                                : it.feeType.name,
                            )
                            .join(', ')
                        : null;
                    return (
                      <li
                        key={inv.id}
                        className="flex flex-col gap-1.5 rounded-md border bg-background p-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex cursor-pointer items-start gap-2.5">
                            {allocMode === 'manual' && (
                              <Checkbox
                                className="mt-0.5"
                                checked={checked}
                                onCheckedChange={(c) =>
                                  toggleManualInvoice(inv.id, inv.remaining, c === true)
                                }
                              />
                            )}
                            <div className="flex flex-col">
                              {itemDesc && <span className="text-xs font-medium">{itemDesc}</span>}
                              <span className="font-mono text-2xs text-muted-foreground">
                                {inv.number} · JT {formatDateId(inv.dueDate)}
                              </span>
                            </div>
                          </label>
                          <span className="shrink-0 text-xs font-semibold tabular-nums">
                            Sisa {formatRupiah(inv.remaining)}
                          </span>
                        </div>

                        {allocMode === 'manual' && checked && (
                          <div className="flex items-center justify-end gap-2 pl-6">
                            <Label
                              htmlFor={`alloc-${inv.id}`}
                              className="text-xs text-muted-foreground"
                            >
                              Bayar (Rp):
                            </Label>
                            <Input
                              id={`alloc-${inv.id}`}
                              inputMode="numeric"
                              className="h-8 w-36 text-right text-xs tabular-nums"
                              value={manualAlloc[inv.id] ?? ''}
                              onChange={(e) => {
                                setManualErr(null);
                                setManualAlloc((prev) => ({
                                  ...prev,
                                  [inv.id]: e.target.value,
                                }));
                              }}
                            />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {manualErr && <p className="text-xs text-destructive">{manualErr}</p>}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="pay-amount">
                Nominal diterima (Rp){allocMode === 'manual' ? ' — otomatis dari pilihan' : ''}
              </Label>
              <Input
                id="pay-amount"
                inputMode="numeric"
                placeholder="250000"
                readOnly={allocMode === 'manual'}
                className={allocMode === 'manual' ? 'bg-muted font-semibold tabular-nums' : ''}
                {...register('amount')}
              />
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="pay-method">Metode</Label>
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="pay-method" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">{PAYMENT_METHOD_LABELS.CASH}</SelectItem>
                      <SelectItem value="TRANSFER">{PAYMENT_METHOD_LABELS.TRANSFER}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="pay-note">Catatan (opsional)</Label>
            <Textarea
              id="pay-note"
              rows={2}
              placeholder="Misal: Transfer BCA"
              {...register('note')}
            />
          </div>
        </form>

        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="submit"
            form="create-payment-form"
            disabled={createMut.isPending || (!!selectedStudentId && openInvoices.length === 0)}
          >
            {createMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan pembayaran
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
