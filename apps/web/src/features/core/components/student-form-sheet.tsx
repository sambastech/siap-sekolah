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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { useClassrooms, useCreateStudent, useUpdateStudent } from '../hooks';
import {
  GENDER_LABELS,
  STUDENT_STATUS_LABELS,
  todayYmd,
  type Gender,
  type StudentDetail,
  type StudentStatus,
} from '../types';

const NONE_VALUE = '__none__';

const schema = z.object({
  nis: z.string().trim().min(1, 'NIS wajib diisi').max(30, 'Maksimal 30 karakter'),
  nisn: z.string().trim().max(30, 'Maksimal 30 karakter').optional(),
  name: z.string().trim().min(1, 'Nama lengkap wajib diisi').max(150, 'Maksimal 150 karakter'),
  gender: z.enum(['MALE', 'FEMALE']),
  birthDate: z.string().optional(),
  status: z.enum(['ACTIVE', 'GRADUATED', 'TRANSFERRED', 'DROPPED']),
  classroomId: z.string().optional(),
  enrollmentStartDate: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

type StudentFormSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: StudentDetail | null;
  canReadClassrooms: boolean;
};

export function StudentFormSheet({
  open,
  onOpenChange,
  student,
  canReadClassrooms,
}: StudentFormSheetProps) {
  const isEdit = !!student;
  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();
  const { data: classroomsRes } = useClassrooms(
    { page: 1, pageSize: 100 },
    open && !isEdit && canReadClassrooms,
  );

  const mutation = isEdit ? updateStudent : createStudent;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nis: '',
      nisn: '',
      name: '',
      gender: 'MALE',
      birthDate: '',
      status: 'ACTIVE',
      classroomId: NONE_VALUE,
      enrollmentStartDate: todayYmd(),
    },
  });

  useEffect(() => {
    if (!open) return;
    createStudent.reset();
    updateStudent.reset();
    if (student) {
      reset({
        nis: student.nis,
        nisn: student.nisn ?? '',
        name: student.name,
        gender: student.gender,
        birthDate: student.birthDate ?? '',
        status: student.status,
        classroomId: NONE_VALUE,
        enrollmentStartDate: todayYmd(),
      });
    } else {
      reset({
        nis: '',
        nisn: '',
        name: '',
        gender: 'MALE',
        birthDate: '',
        status: 'ACTIVE',
        classroomId: NONE_VALUE,
        enrollmentStartDate: todayYmd(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, student, reset]);

  const selectedClassroom = useWatch({ control, name: 'classroomId' });

  const onSubmit = (values: FormValues) => {
    if (isEdit && student) {
      updateStudent.mutate(
        {
          id: student.id,
          nis: values.nis,
          nisn: values.nisn ? values.nisn : null,
          name: values.name,
          gender: values.gender as Gender,
          birthDate: values.birthDate ? values.birthDate : null,
          status: values.status as StudentStatus,
        },
        {
          onSuccess: () => {
            toast.success('Data siswa berhasil diperbarui');
            onOpenChange(false);
          },
        },
      );
      return;
    }

    const classroomId =
      values.classroomId && values.classroomId !== NONE_VALUE ? values.classroomId : undefined;

    createStudent.mutate(
      {
        nis: values.nis,
        nisn: values.nisn ? values.nisn : null,
        name: values.name,
        gender: values.gender as Gender,
        birthDate: values.birthDate ? values.birthDate : null,
        ...(classroomId
          ? {
              classroomId,
              enrollmentStartDate: values.enrollmentStartDate || todayYmd(),
            }
          : {}),
      },
      {
        onSuccess: () => {
          toast.success('Siswa baru berhasil ditambahkan');
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah data siswa' : 'Tambah siswa'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Perbarui identitas atau status siswa.'
              : 'Masukkan identitas siswa baru dan penempatan kelas opsional.'}
          </DialogDescription>
        </DialogHeader>

        <form
          id="student-form"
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
            <Label htmlFor="student-nis">NIS</Label>
            <Input
              id="student-nis"
              placeholder="Contoh: 260001"
              aria-invalid={!!errors.nis}
              {...register('nis')}
            />
            {errors.nis && <p className="text-sm text-destructive">{errors.nis.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="student-nisn">NISN (opsional)</Label>
            <Input
              id="student-nisn"
              inputMode="numeric"
              placeholder="10 digit NISN"
              aria-invalid={!!errors.nisn}
              {...register('nisn')}
            />
            {errors.nisn && <p className="text-sm text-destructive">{errors.nisn.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="student-name">Nama lengkap</Label>
            <Input
              id="student-name"
              placeholder="Nama lengkap siswa"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="student-gender">Jenis kelamin</Label>
              <Controller
                control={control}
                name="gender"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="student-gender" className="w-full">
                      <SelectValue placeholder="Pilih jenis kelamin" />
                    </SelectTrigger>
                    <SelectContent>
                      {(['MALE', 'FEMALE'] as const).map((g) => (
                        <SelectItem key={g} value={g}>
                          {GENDER_LABELS[g]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="student-birth-date">Tanggal lahir</Label>
              <Input id="student-birth-date" type="date" {...register('birthDate')} />
            </div>
          </div>

          {isEdit && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="student-status">Status siswa</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="student-status" className="w-full">
                      <SelectValue placeholder="Pilih status" />
                    </SelectTrigger>
                    <SelectContent>
                      {(['ACTIVE', 'GRADUATED', 'TRANSFERRED', 'DROPPED'] as const).map((st) => (
                        <SelectItem key={st} value={st}>
                          {STUDENT_STATUS_LABELS[st]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}

          {!isEdit && canReadClassrooms && (
            <>
              <div className="flex flex-col gap-2">
                <Label htmlFor="student-classroom">Kelas awal (opsional)</Label>
                <Controller
                  control={control}
                  name="classroomId"
                  render={({ field }) => (
                    <SearchableSelect
                      id="student-classroom"
                      value={field.value ?? NONE_VALUE}
                      onValueChange={field.onChange}
                      options={[
                        { value: NONE_VALUE, label: 'Belum ditempatkan' },
                        ...(classroomsRes?.data ?? []).map((c) => ({
                          value: c.id,
                          label: c.name,
                          description: c.academicYear.name,
                        })),
                      ]}
                      placeholder="Belum ditempatkan"
                      searchPlaceholder="Cari kelas..."
                      emptyMessage="Kelas tidak ditemukan."
                    />
                  )}
                />
              </div>

              {selectedClassroom && selectedClassroom !== NONE_VALUE && (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="student-enroll-start">Tanggal mulai masuk kelas</Label>
                  <Input
                    id="student-enroll-start"
                    type="date"
                    {...register('enrollmentStartDate')}
                  />
                </div>
              )}
            </>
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
          <Button type="submit" form="student-form" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {isEdit ? 'Simpan perubahan' : 'Simpan siswa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
