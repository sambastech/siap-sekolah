import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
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
import { useStudents } from '@/features/core/hooks';
import { useCreateInvoice, useFeeTypes } from '../hooks';
import { currentYm, defaultPeriodFor } from '../invoice-period';
import { InvoicePeriodField } from './invoice-period-field';

const singleSchema = z.object({
  studentId: z.string().min(1, 'Siswa wajib dipilih'),
  feeTypeId: z.string().min(1, 'Jenis biaya wajib dipilih'),
  period: z.string().trim().max(30).optional(),
  dueDate: z.string().optional(),
});

export function CreateInvoiceSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { data: studentsRes } = useStudents({ page: 1, pageSize: 100 });
  const { data: feeTypesRes } = useFeeTypes({ page: 1, pageSize: 100 });
  const createMut = useCreateInvoice();

  const {
    control,
    handleSubmit,
    register,
    reset,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof singleSchema>>({
    resolver: zodResolver(singleSchema),
    defaultValues: { studentId: '', feeTypeId: '', period: '', dueDate: '' },
  });

  const selectedFeeTypeId = useWatch({ control, name: 'feeTypeId' });
  const selectedFeeType = (feeTypesRes?.data ?? []).find((f) => f.id === selectedFeeTypeId);

  useEffect(() => {
    if (!open) return;
    createMut.reset();
    reset({ studentId: '', feeTypeId: '', period: currentYm(), dueDate: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reset]);

  const onSubmit = (v: z.infer<typeof singleSchema>) => {
    createMut.mutate(
      {
        studentId: v.studentId,
        dueDate: v.dueDate || undefined,
        items: [{ feeTypeId: v.feeTypeId, period: v.period || undefined }],
      },
      {
        onSuccess: (inv) => {
          toast.success(`Tagihan ${inv.number} berhasil dibuat`);
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Buat tagihan satuan</DialogTitle>
          <DialogDescription>
            Nominal otomatis diambil dari aturan tarif dan diskon siswa.
          </DialogDescription>
        </DialogHeader>
        <form
          id="single-invoice-form"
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
            <Label htmlFor="inv-student">Siswa</Label>
            <Controller
              control={control}
              name="studentId"
              render={({ field }) => (
                <SearchableSelect
                  id="inv-student"
                  value={field.value}
                  onValueChange={field.onChange}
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
          <div className="flex flex-col gap-2">
            <Label htmlFor="inv-ft">Jenis biaya</Label>
            <Controller
              control={control}
              name="feeTypeId"
              render={({ field }) => (
                <SearchableSelect
                  id="inv-ft"
                  value={field.value}
                  onValueChange={(nextId) => {
                    field.onChange(nextId);
                    const ft = (feeTypesRes?.data ?? []).find((f) => f.id === nextId);
                    setValue('period', defaultPeriodFor(ft?.recurrence));
                  }}
                  placeholder="Pilih jenis biaya"
                  searchPlaceholder="Cari jenis biaya..."
                  aria-invalid={!!errors.feeTypeId}
                  options={(feeTypesRes?.data ?? [])
                    .filter((f) => f.isActive)
                    .map((f) => ({
                      value: f.id,
                      label: `${f.code} — ${f.name}`,
                    }))}
                />
              )}
            />
            {errors.feeTypeId && (
              <p className="text-sm text-destructive">{errors.feeTypeId.message}</p>
            )}
          </div>
          <Controller
            control={control}
            name="period"
            render={({ field }) => (
              <InvoicePeriodField
                id="inv-period"
                recurrence={selectedFeeType?.recurrence}
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
          <div className="flex flex-col gap-2">
            <Label htmlFor="inv-due">Jatuh tempo (opsional, default dari pengaturan)</Label>
            <Input id="inv-due" type="date" {...register('dueDate')} />
          </div>
        </form>
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="single-invoice-form" disabled={createMut.isPending}>
            {createMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Buat tagihan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
