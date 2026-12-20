import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePermission } from '@/features/auth/use-me';
import { useInstitutionTerms } from '@/features/auth/use-institution-terms';
import { api } from '@/lib/api';
import {
  useAcademicYears,
  useCreateClassroom,
  useGradeLevels,
  useMajors,
  useUpdateClassroom,
} from '../hooks';
import type { Classroom } from '../types';
import { NONE } from '@/lib/select-values';

const classroomSchema = z.object({
  academicYearId: z.string().min(1, 'Tahun ajaran wajib dipilih'),
  gradeLevelId: z.string().min(1, 'Tingkat wajib dipilih'),
  majorId: z.string().optional(),
  homeroomTeacherId: z.string().optional(),
  name: z.string().trim().min(1, 'Nama kelas wajib diisi').max(100, 'Maksimal 100 karakter'),
});

type ClassroomFormValues = z.infer<typeof classroomSchema>;

export function ClassroomFormSheet({
  open,
  onOpenChange,
  classroom,
  defaultAcademicYearId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classroom: Classroom | null;
  defaultAcademicYearId: string;
}) {
  const isEdit = !!classroom;
  const canReadTeachers = usePermission('core.teacher.read');
  const { data: yearsRes } = useAcademicYears({ page: 1, pageSize: 100 }, open);
  const { data: gradesRes } = useGradeLevels({ page: 1, pageSize: 100 }, open);
  const { data: majorsRes } = useMajors({ page: 1, pageSize: 100 }, open);
  const terms = useInstitutionTerms();
  const showMajorField = terms.usesMajors || (majorsRes?.data ?? []).length > 0;
  const { data: teachersRes } = useQuery({
    queryKey: ['core', 'teachers', 'select'],
    queryFn: () =>
      api.get<{ data: { id: string; name: string; nip: string | null }[] }>(
        '/core/teachers?status=ACTIVE&pageSize=100',
      ),
    enabled: open && canReadTeachers,
  });
  const createMutation = useCreateClassroom();
  const updateMutation = useUpdateClassroom();
  const mutation = isEdit ? updateMutation : createMutation;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClassroomFormValues>({
    resolver: zodResolver(classroomSchema),
    defaultValues: {
      academicYearId: defaultAcademicYearId,
      gradeLevelId: '',
      majorId: NONE,
      homeroomTeacherId: NONE,
      name: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    createMutation.reset();
    updateMutation.reset();
    if (classroom) {
      reset({
        academicYearId: classroom.academicYear.id,
        gradeLevelId: classroom.gradeLevel.id,
        majorId: classroom.major?.id ?? NONE,
        homeroomTeacherId: classroom.homeroomTeacher?.id ?? NONE,
        name: classroom.name,
      });
    } else {
      reset({
        academicYearId: defaultAcademicYearId,
        gradeLevelId: '',
        majorId: NONE,
        homeroomTeacherId: NONE,
        name: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, classroom, defaultAcademicYearId, reset]);

  const onSubmit = (values: ClassroomFormValues) => {
    const majorId = values.majorId && values.majorId !== NONE ? values.majorId : null;
    const homeroomTeacherId =
      values.homeroomTeacherId && values.homeroomTeacherId !== NONE
        ? values.homeroomTeacherId
        : null;
    if (isEdit && classroom) {
      updateMutation.mutate(
        {
          id: classroom.id,
          gradeLevelId: values.gradeLevelId,
          majorId,
          homeroomTeacherId,
          name: values.name,
        },
        {
          onSuccess: () => {
            toast.success('Kelas berhasil diperbarui');
            onOpenChange(false);
          },
        },
      );
      return;
    }
    createMutation.mutate(
      {
        academicYearId: values.academicYearId,
        gradeLevelId: values.gradeLevelId,
        majorId,
        homeroomTeacherId,
        name: values.name,
      },
      {
        onSuccess: () => {
          toast.success('Kelas baru berhasil ditambahkan');
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah kelas' : 'Tambah kelas'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Perbarui nama, tingkat${showMajorField ? `, atau ${terms.major.toLowerCase()}` : ''} kelas. Tahun ajaran tidak dapat diubah.`
              : 'Tambahkan rombongan belajar baru.'}
          </DialogDescription>
        </DialogHeader>

        <form
          id="classroom-form"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-4"
        >
          {mutation.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{mutation.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="classroom-year">Tahun ajaran</Label>
            <Controller
              control={control}
              name="academicYearId"
              render={({ field }) => (
                <SearchableSelect
                  id="classroom-year"
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isEdit}
                  aria-invalid={!!errors.academicYearId}
                  options={(yearsRes?.data ?? []).map((y) => ({
                    value: y.id,
                    label: y.name,
                    description: y.isActive ? 'Aktif' : undefined,
                  }))}
                  placeholder="Pilih tahun ajaran"
                  searchPlaceholder="Cari tahun ajaran..."
                  emptyMessage="Tahun ajaran tidak ditemukan."
                />
              )}
            />
            {errors.academicYearId && (
              <p className="text-sm text-destructive">{errors.academicYearId.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="classroom-grade">Tingkat</Label>
            <Controller
              control={control}
              name="gradeLevelId"
              render={({ field }) => (
                <SearchableSelect
                  id="classroom-grade"
                  value={field.value}
                  onValueChange={field.onChange}
                  aria-invalid={!!errors.gradeLevelId}
                  options={(gradesRes?.data ?? []).map((g) => ({
                    value: g.id,
                    label: g.name,
                  }))}
                  placeholder="Pilih tingkat"
                  searchPlaceholder="Cari tingkat..."
                  emptyMessage="Tingkat tidak ditemukan."
                />
              )}
            />
            {errors.gradeLevelId && (
              <p className="text-sm text-destructive">{errors.gradeLevelId.message}</p>
            )}
          </div>

          {showMajorField && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="classroom-major">{terms.major} (opsional)</Label>
              <Controller
                control={control}
                name="majorId"
                render={({ field }) => (
                  <SearchableSelect
                    id="classroom-major"
                    value={field.value ?? NONE}
                    onValueChange={field.onChange}
                    options={[
                      { value: NONE, label: `Tanpa ${terms.major.toLowerCase()}` },
                      ...(majorsRes?.data ?? []).map((m) => ({
                        value: m.id,
                        label: `${m.code} — ${m.name}`,
                      })),
                    ]}
                    placeholder={`Tanpa ${terms.major.toLowerCase()}`}
                    searchPlaceholder="Cari kode atau nama..."
                    emptyMessage="Data tidak ditemukan."
                  />
                )}
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor="classroom-name">Nama kelas</Label>
            <Input
              id="classroom-name"
              placeholder={`Contoh: ${terms.classExample}`}
              aria-invalid={!!errors.name}
              {...register('name')}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          {canReadTeachers && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="classroom-homeroom">Wali kelas (opsional)</Label>
              <Controller
                control={control}
                name="homeroomTeacherId"
                render={({ field }) => (
                  <SearchableSelect
                    id="classroom-homeroom"
                    value={field.value ?? NONE}
                    onValueChange={field.onChange}
                    options={[
                      { value: NONE, label: 'Belum ditentukan' },
                      ...(teachersRes?.data ?? []).map((t) => ({
                        value: t.id,
                        label: t.nip ? `${t.name} (NIP ${t.nip})` : t.name,
                      })),
                    ]}
                    placeholder="Belum ditentukan"
                    searchPlaceholder="Cari nama atau NIP guru..."
                    emptyMessage="Guru tidak ditemukan."
                  />
                )}
              />
            </div>
          )}
        </form>

        <DialogFooter className="border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Batal
          </Button>
          <Button type="submit" form="classroom-form" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {isEdit ? 'Simpan perubahan' : 'Simpan kelas'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
