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
import { useAcademicYears, useClassrooms, useGradeLevels, useMajors } from '@/features/core/hooks';
import { useCreateFeeRule, useFeeTypes, useUpdateFeeRule } from '../hooks';
import { type FeeRule } from '../types';
import { NONE } from '@/lib/select-values';

const feeRuleSchema = z.object({
  feeTypeId: z.string().min(1, 'Jenis biaya wajib dipilih'),
  academicYearId: z.string().min(1, 'Tahun ajaran wajib dipilih'),
  classroomId: z.string().optional(),
  gradeLevelId: z.string().optional(),
  majorId: z.string().optional(),
  amount: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Nominal harus angka valid'),
});

export function FeeRuleSheet({
  open,
  onOpenChange,
  item,
  defaultYearId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  item: FeeRule | null;
  defaultYearId: string;
}) {
  const isEdit = !!item;
  const { data: feeTypesRes } = useFeeTypes({ page: 1, pageSize: 100 });
  const { data: yearsRes } = useAcademicYears({ page: 1, pageSize: 100 }, open);
  const { data: gradesRes } = useGradeLevels({ page: 1, pageSize: 100 }, open);
  const { data: majorsRes } = useMajors({ page: 1, pageSize: 100 }, open);
  const terms = useInstitutionTerms();
  const showMajors = terms.usesMajors || (majorsRes?.data ?? []).length > 0;
  const majorLower = terms.major.toLowerCase();
  const createMut = useCreateFeeRule();
  const updateMut = useUpdateFeeRule();
  const mut = isEdit ? updateMut : createMut;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof feeRuleSchema>>({
    resolver: zodResolver(feeRuleSchema),
    defaultValues: {
      feeTypeId: '',
      academicYearId: defaultYearId,
      classroomId: NONE,
      gradeLevelId: NONE,
      majorId: NONE,
      amount: '',
    },
  });

  const selectedYearId = useWatch({ control, name: 'academicYearId' });
  const { data: classroomsRes } = useClassrooms(
    { page: 1, pageSize: 100, academicYearId: selectedYearId || undefined },
    open,
  );

  useEffect(() => {
    if (!open) return;
    createMut.reset();
    updateMut.reset();
    reset(
      item
        ? {
            feeTypeId: item.feeType.id,
            academicYearId: item.academicYear.id,
            classroomId: item.classroom?.id ?? NONE,
            gradeLevelId: item.gradeLevel?.id ?? NONE,
            majorId: item.major?.id ?? NONE,
            amount: String(Number(item.amount)),
          }
        : {
            feeTypeId: '',
            academicYearId: defaultYearId,
            classroomId: NONE,
            gradeLevelId: NONE,
            majorId: NONE,
            amount: '',
          },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item, defaultYearId, reset]);

  const onSubmit = (v: z.infer<typeof feeRuleSchema>) => {
    const classroomId = v.classroomId && v.classroomId !== NONE ? v.classroomId : null;
    const gradeLevelId = v.gradeLevelId && v.gradeLevelId !== NONE ? v.gradeLevelId : null;
    const majorId = v.majorId && v.majorId !== NONE ? v.majorId : null;
    if (isEdit && item) {
      updateMut.mutate(
        { id: item.id, classroomId, gradeLevelId, majorId, amount: v.amount },
        {
          onSuccess: () => {
            toast.success('Aturan tarif diperbarui');
            onOpenChange(false);
          },
        },
      );
      return;
    }
    createMut.mutate(
      {
        feeTypeId: v.feeTypeId,
        academicYearId: v.academicYearId,
        classroomId,
        gradeLevelId,
        majorId,
        amount: v.amount,
      },
      {
        onSuccess: () => {
          toast.success('Aturan tarif ditambahkan');
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah aturan tarif' : 'Tambah aturan tarif'}</DialogTitle>
          <DialogDescription>
            {showMajors
              ? `Prioritas tarif: Kelas/Rombel > Tingkat + ${terms.major} > Tingkat > ${terms.major} > Umum.`
              : 'Prioritas tarif: Kelas/Rombel > Tingkat > Umum.'}
          </DialogDescription>
        </DialogHeader>
        <form
          id="fee-rule-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-1 flex-col gap-4"
        >
          {mut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{mut.error.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="fr-ft">Jenis biaya</Label>
            <Controller
              control={control}
              name="feeTypeId"
              render={({ field }) => (
                <SearchableSelect
                  id="fr-ft"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isEdit}
                  placeholder="Pilih jenis biaya"
                  searchPlaceholder="Cari jenis biaya..."
                  aria-invalid={!!errors.feeTypeId}
                  options={(feeTypesRes?.data ?? []).map((ft) => ({
                    value: ft.id,
                    label: `${ft.code} — ${ft.name}`,
                  }))}
                />
              )}
            />
            {errors.feeTypeId && (
              <p className="text-sm text-destructive">{errors.feeTypeId.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="fr-year">Tahun ajaran</Label>
            <Controller
              control={control}
              name="academicYearId"
              render={({ field }) => (
                <SearchableSelect
                  id="fr-year"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isEdit}
                  placeholder="Pilih tahun ajaran"
                  searchPlaceholder="Cari tahun ajaran..."
                  aria-invalid={!!errors.academicYearId}
                  options={(yearsRes?.data ?? []).map((y) => ({
                    value: y.id,
                    label: `${y.name}${y.isActive ? ' (Aktif)' : ''}`,
                  }))}
                />
              )}
            />
            {errors.academicYearId && (
              <p className="text-sm text-destructive">{errors.academicYearId.message}</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="fr-classroom">Kelas / Rombel (opsional — prioritas tertinggi)</Label>
            <Controller
              control={control}
              name="classroomId"
              render={({ field }) => (
                <SearchableSelect
                  id="fr-classroom"
                  value={field.value ?? NONE}
                  onValueChange={field.onChange}
                  placeholder="Semua kelas"
                  searchPlaceholder="Cari kelas..."
                  options={[
                    {
                      value: NONE,
                      label: showMajors
                        ? `Semua kelas (ikut tingkat/${majorLower})`
                        : 'Semua kelas (ikut tingkat)',
                    },
                    ...(classroomsRes?.data ?? []).map((c) => ({
                      value: c.id,
                      label: c.name,
                    })),
                  ]}
                />
              )}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="fr-grade">Tingkat (opsional)</Label>
            <Controller
              control={control}
              name="gradeLevelId"
              render={({ field }) => (
                <SearchableSelect
                  id="fr-grade"
                  value={field.value ?? NONE}
                  onValueChange={field.onChange}
                  placeholder="Semua tingkat"
                  searchPlaceholder="Cari tingkat..."
                  options={[
                    { value: NONE, label: 'Semua tingkat (umum)' },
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
              <Label htmlFor="fr-major">{terms.major} (opsional)</Label>
              <Controller
                control={control}
                name="majorId"
                render={({ field }) => (
                  <SearchableSelect
                    id="fr-major"
                    value={field.value ?? NONE}
                    onValueChange={field.onChange}
                    placeholder={`Semua ${majorLower}`}
                    searchPlaceholder="Cari..."
                    options={[
                      { value: NONE, label: `Semua ${majorLower} (umum)` },
                      ...(majorsRes?.data ?? []).map((m) => ({
                        value: m.id,
                        label: `${m.code} — ${m.name}`,
                      })),
                    ]}
                  />
                )}
              />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="fr-amount">Nominal (Rp)</Label>
            <Input
              id="fr-amount"
              inputMode="numeric"
              placeholder="250000"
              {...register('amount')}
            />
            {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
          </div>
        </form>
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="fee-rule-form" disabled={mut.isPending}>
            {mut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
