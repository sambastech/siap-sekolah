import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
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
import { Label } from '@/components/ui/label';
import { useAcademicYears, useStudents } from '@/features/core/hooks';
import { formatRupiah } from '@/lib/format';
import { useCreateStudentDiscount, useDiscounts, useFeeTypes } from '../hooks';
import { NONE } from '@/lib/select-values';

const studentDiscountSchema = z.object({
  studentId: z.string().min(1, 'Siswa wajib dipilih'),
  discountId: z.string().min(1, 'Diskon wajib dipilih'),
  academicYearId: z.string().min(1, 'Tahun ajaran wajib dipilih'),
  feeTypeId: z.string().optional(),
});

export function StudentDiscountSheet({
  open,
  onOpenChange,
  defaultYearId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultYearId: string;
}) {
  const { data: studentsRes } = useStudents({ page: 1, pageSize: 100 });
  const { data: discountsRes } = useDiscounts({ page: 1, pageSize: 100 });
  const { data: yearsRes } = useAcademicYears({ page: 1, pageSize: 100 }, open);
  const { data: feeTypesRes } = useFeeTypes({ page: 1, pageSize: 100 });
  const createMut = useCreateStudentDiscount();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof studentDiscountSchema>>({
    resolver: zodResolver(studentDiscountSchema),
    defaultValues: {
      studentId: '',
      discountId: '',
      academicYearId: defaultYearId,
      feeTypeId: NONE,
    },
  });

  useEffect(() => {
    if (!open) return;
    createMut.reset();
    reset({ studentId: '', discountId: '', academicYearId: defaultYearId, feeTypeId: NONE });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultYearId, reset]);

  const onSubmit = (v: z.infer<typeof studentDiscountSchema>) => {
    createMut.mutate(
      {
        studentId: v.studentId,
        discountId: v.discountId,
        academicYearId: v.academicYearId,
        feeTypeId: v.feeTypeId && v.feeTypeId !== NONE ? v.feeTypeId : null,
      },
      {
        onSuccess: () => {
          toast.success('Diskon siswa berhasil diberikan');
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Berikan diskon ke siswa</DialogTitle>
          <DialogDescription>
            Diskon akan otomatis diterapkan saat pembuatan tagihan.
          </DialogDescription>
        </DialogHeader>
        <form
          id="sd-form"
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
            <Label htmlFor="sd-student">Siswa</Label>
            <Controller
              control={control}
              name="studentId"
              render={({ field }) => (
                <SearchableSelect
                  id="sd-student"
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
            <Label htmlFor="sd-discount">Diskon</Label>
            <Controller
              control={control}
              name="discountId"
              render={({ field }) => (
                <SearchableSelect
                  id="sd-discount"
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Pilih diskon"
                  searchPlaceholder="Cari diskon..."
                  aria-invalid={!!errors.discountId}
                  options={(discountsRes?.data ?? []).map((d) => ({
                    value: d.id,
                    label: `${d.name} (${
                      d.type === 'PERCENT' ? `${Number(d.value)}%` : formatRupiah(d.value)
                    })`,
                  }))}
                />
              )}
            />
            {errors.discountId && (
              <p className="text-sm text-destructive">{errors.discountId.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="sd-year">Tahun ajaran</Label>
            <Controller
              control={control}
              name="academicYearId"
              render={({ field }) => (
                <SearchableSelect
                  id="sd-year"
                  value={field.value}
                  onValueChange={field.onChange}
                  placeholder="Pilih tahun ajaran"
                  searchPlaceholder="Cari tahun ajaran..."
                  aria-invalid={!!errors.academicYearId}
                  options={(yearsRes?.data ?? []).map((y) => ({
                    value: y.id,
                    label: y.name,
                  }))}
                />
              )}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="sd-ft">Jenis biaya (opsional)</Label>
            <Controller
              control={control}
              name="feeTypeId"
              render={({ field }) => (
                <SearchableSelect
                  id="sd-ft"
                  value={field.value ?? NONE}
                  onValueChange={field.onChange}
                  placeholder="Semua jenis biaya"
                  searchPlaceholder="Cari jenis biaya..."
                  options={[
                    { value: NONE, label: 'Semua jenis biaya' },
                    ...(feeTypesRes?.data ?? []).map((ft) => ({
                      value: ft.id,
                      label: `${ft.code} — ${ft.name}`,
                    })),
                  ]}
                />
              )}
            />
          </div>
        </form>
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="sd-form" disabled={createMut.isPending}>
            {createMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
