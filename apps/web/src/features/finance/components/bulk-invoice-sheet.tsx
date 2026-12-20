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
import { useInstitutionTerms } from '@/features/auth/use-institution-terms';
import { useClassrooms, useGradeLevels, useMajors } from '@/features/core/hooks';
import { useBulkCreateInvoices, useFeeTypes } from '../hooks';
import { NONE } from '@/lib/select-values';
import { currentYm, defaultPeriodFor } from '../invoice-period';
import { InvoicePeriodField } from './invoice-period-field';

const bulkSchema = z.object({
  feeTypeId: z.string().min(1, 'Jenis biaya wajib dipilih'),
  period: z.string().trim().max(30).optional(),
  classroomId: z.string().optional(),
  gradeLevelId: z.string().optional(),
  majorId: z.string().optional(),
  dueDate: z.string().optional(),
});

export function BulkInvoiceSheet({
  open,
  onOpenChange,
  canReadClassrooms,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  canReadClassrooms: boolean;
}) {
  const { data: feeTypesRes } = useFeeTypes({ page: 1, pageSize: 100 });
  const { data: classroomsRes } = useClassrooms(
    { page: 1, pageSize: 100 },
    open && canReadClassrooms,
  );
  const { data: gradesRes } = useGradeLevels({ page: 1, pageSize: 100 }, open && canReadClassrooms);
  const { data: majorsRes } = useMajors({ page: 1, pageSize: 100 }, open && canReadClassrooms);
  const terms = useInstitutionTerms();
  const showMajors = terms.usesMajors || (majorsRes?.data ?? []).length > 0;
  const bulkMut = useBulkCreateInvoices();
  const result = bulkMut.data ?? null;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof bulkSchema>>({
    resolver: zodResolver(bulkSchema),
    defaultValues: {
      feeTypeId: '',
      period: '',
      classroomId: NONE,
      gradeLevelId: NONE,
      majorId: NONE,
      dueDate: '',
    },
  });

  const selectedBulkFeeTypeId = useWatch({ control, name: 'feeTypeId' });
  const selectedBulkFeeType = (feeTypesRes?.data ?? []).find((f) => f.id === selectedBulkFeeTypeId);

  useEffect(() => {
    if (!open) return;
    bulkMut.reset();
    reset({
      feeTypeId: '',
      period: currentYm(),
      classroomId: NONE,
      gradeLevelId: NONE,
      majorId: NONE,
      dueDate: '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reset]);

  const onSubmit = (v: z.infer<typeof bulkSchema>) => {
    bulkMut.mutate(
      {
        feeTypeId: v.feeTypeId,
        period: v.period || undefined,
        classroomId: v.classroomId && v.classroomId !== NONE ? v.classroomId : undefined,
        gradeLevelId: v.gradeLevelId && v.gradeLevelId !== NONE ? v.gradeLevelId : undefined,
        majorId: v.majorId && v.majorId !== NONE ? v.majorId : undefined,
        dueDate: v.dueDate || undefined,
      },
      {
        onSuccess: (res) => {
          toast.success(`${res.created} tagihan berhasil dibuat`);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Buat tagihan massal</DialogTitle>
          <DialogDescription>
            Siswa yang sudah memiliki tagihan aktif pada periode sama akan dilewati otomatis.
          </DialogDescription>
        </DialogHeader>
        <form
          id="bulk-invoice-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-1 flex-col gap-4"
        >
          {bulkMut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{bulkMut.error.message}</AlertDescription>
            </Alert>
          )}
          {result && (
            <Alert>
              <AlertDescription>
                <div className="font-medium">
                  Berhasil dibuat: {result.created} tagihan · Dilewati: {result.skipped.length}
                </div>
                {result.skipped.length > 0 && (
                  <ul className="mt-2 max-h-32 list-disc overflow-y-auto pl-4 text-xs">
                    {result.skipped.map((s) => (
                      <li key={s.studentId}>
                        {s.studentName}: {s.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="bulk-ft">Jenis biaya</Label>
            <Controller
              control={control}
              name="feeTypeId"
              render={({ field }) => (
                <SearchableSelect
                  id="bulk-ft"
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
                id="bulk-period"
                recurrence={selectedBulkFeeType?.recurrence}
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
          {canReadClassrooms && (
            <>
              <div className="flex flex-col gap-2">
                <Label htmlFor="bulk-class">Kelas (opsional)</Label>
                <Controller
                  control={control}
                  name="classroomId"
                  render={({ field }) => (
                    <SearchableSelect
                      id="bulk-class"
                      value={field.value ?? NONE}
                      onValueChange={field.onChange}
                      placeholder="Semua kelas"
                      searchPlaceholder="Cari kelas..."
                      options={[
                        { value: NONE, label: 'Semua kelas' },
                        ...(classroomsRes?.data ?? []).map((c) => ({
                          value: c.id,
                          label: c.name,
                        })),
                      ]}
                    />
                  )}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="bulk-grade">Tingkat</Label>
                  <Controller
                    control={control}
                    name="gradeLevelId"
                    render={({ field }) => (
                      <SearchableSelect
                        id="bulk-grade"
                        value={field.value ?? NONE}
                        onValueChange={field.onChange}
                        placeholder="Semua"
                        searchPlaceholder="Cari tingkat..."
                        options={[
                          { value: NONE, label: 'Semua' },
                          ...(gradesRes?.data ?? []).map((g) => ({
                            value: g.id,
                            label: g.name,
                          })),
                        ]}
                      />
                    )}
                  />
                </div>
                {showMajors && (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="bulk-major">{terms.major}</Label>
                    <Controller
                      control={control}
                      name="majorId"
                      render={({ field }) => (
                        <SearchableSelect
                          id="bulk-major"
                          value={field.value ?? NONE}
                          onValueChange={field.onChange}
                          placeholder="Semua"
                          searchPlaceholder="Cari..."
                          options={[
                            { value: NONE, label: 'Semua' },
                            ...(majorsRes?.data ?? []).map((m) => ({
                              value: m.id,
                              label: m.code,
                              keywords: [m.name],
                            })),
                          ]}
                        />
                      )}
                    />
                  </div>
                )}
              </div>
            </>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="bulk-due">Jatuh tempo (opsional)</Label>
            <Input id="bulk-due" type="date" {...register('dueDate')} />
          </div>
        </form>
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
          <Button type="submit" form="bulk-invoice-form" disabled={bulkMut.isPending}>
            {bulkMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Proses massal
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
