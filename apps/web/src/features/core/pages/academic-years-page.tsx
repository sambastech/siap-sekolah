import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Calendar, CheckCircle2, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { PageHeader } from '@/components/layout/page-header';
import { PaginationBar } from '@/components/pagination-bar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Skeleton } from '@/components/ui/skeleton';

import {
  useAcademicYears,
  useActivateAcademicYear,
  useCreateAcademicYear,
  useCreateTerm,
  useDeleteAcademicYear,
  useUpdateAcademicYear,
  useUpdateTerm,
} from '../hooks';
import { formatDateId, type AcademicYear, type Term } from '../types';

const dateRangeSchema = z
  .object({
    name: z.string().trim().min(1, 'Nama wajib diisi').max(50, 'Maksimal 50 karakter'),
    startDate: z.string().min(1, 'Tanggal mulai wajib diisi'),
    endDate: z.string().min(1, 'Tanggal selesai wajib diisi'),
  })
  .refine((v) => v.startDate < v.endDate, {
    message: 'Tanggal selesai harus setelah tanggal mulai',
    path: ['endDate'],
  });

type DateRangeForm = z.infer<typeof dateRangeSchema>;

function AcademicYearFormSheet({
  open,
  onOpenChange,
  year,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  year: AcademicYear | null;
}) {
  const isEdit = !!year;
  const createMutation = useCreateAcademicYear();
  const updateMutation = useUpdateAcademicYear();
  const mutation = isEdit ? updateMutation : createMutation;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DateRangeForm>({
    resolver: zodResolver(dateRangeSchema),
    defaultValues: { name: '', startDate: '', endDate: '' },
  });

  useEffect(() => {
    if (!open) return;
    createMutation.reset();
    updateMutation.reset();
    reset(
      year
        ? { name: year.name, startDate: year.startDate, endDate: year.endDate }
        : { name: '', startDate: '', endDate: '' },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, year, reset]);

  const onSubmit = (values: DateRangeForm) => {
    if (isEdit && year) {
      updateMutation.mutate(
        { id: year.id, ...values },
        {
          onSuccess: () => {
            toast.success('Tahun ajaran berhasil diperbarui');
            onOpenChange(false);
          },
        },
      );
      return;
    }
    createMutation.mutate(values, {
      onSuccess: () => {
        toast.success('Tahun ajaran baru berhasil ditambahkan');
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah tahun ajaran' : 'Tambah tahun ajaran'}</DialogTitle>
          <DialogDescription>Contoh: 2026/2027 (1 Juli 2026 s.d. 30 Juni 2027).</DialogDescription>
        </DialogHeader>

        <form
          id="year-form"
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
            <Label htmlFor="year-name">Nama tahun ajaran</Label>
            <Input id="year-name" placeholder="Contoh: 2026/2027" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="year-start">Tanggal mulai</Label>
              <Input id="year-start" type="date" {...register('startDate')} />
              {errors.startDate && (
                <p className="text-sm text-destructive">{errors.startDate.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="year-end">Tanggal selesai</Label>
              <Input id="year-end" type="date" {...register('endDate')} />
              {errors.endDate && (
                <p className="text-sm text-destructive">{errors.endDate.message}</p>
              )}
            </div>
          </div>
        </form>

        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="year-form" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TermFormSheet({
  open,
  onOpenChange,
  academicYear,
  term,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  academicYear: AcademicYear | null;
  term: Term | null;
}) {
  const isEdit = !!term;
  const createMutation = useCreateTerm();
  const updateMutation = useUpdateTerm();
  const mutation = isEdit ? updateMutation : createMutation;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DateRangeForm>({
    resolver: zodResolver(dateRangeSchema),
    defaultValues: { name: '', startDate: '', endDate: '' },
  });

  useEffect(() => {
    if (!open) return;
    createMutation.reset();
    updateMutation.reset();
    reset(
      term
        ? { name: term.name, startDate: term.startDate, endDate: term.endDate }
        : {
            name: '',
            startDate: academicYear?.startDate ?? '',
            endDate: academicYear?.endDate ?? '',
          },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, term, academicYear, reset]);

  const onSubmit = (values: DateRangeForm) => {
    if (!academicYear) return;
    if (isEdit && term) {
      updateMutation.mutate(
        { academicYearId: academicYear.id, termId: term.id, ...values },
        {
          onSuccess: () => {
            toast.success('Semester berhasil diperbarui');
            onOpenChange(false);
          },
        },
      );
      return;
    }
    createMutation.mutate(
      { academicYearId: academicYear.id, ...values },
      {
        onSuccess: () => {
          toast.success('Semester baru berhasil ditambahkan');
          onOpenChange(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah semester' : 'Tambah semester'}</DialogTitle>
          <DialogDescription>
            {academicYear
              ? `Tahun ajaran ${academicYear.name} (${formatDateId(academicYear.startDate)} – ${formatDateId(academicYear.endDate)})`
              : ''}
          </DialogDescription>
        </DialogHeader>

        <form
          id="term-form"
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
            <Label htmlFor="term-name">Nama semester</Label>
            <Input id="term-name" placeholder="Contoh: Ganjil" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="term-start">Tanggal mulai</Label>
              <Input id="term-start" type="date" {...register('startDate')} />
              {errors.startDate && (
                <p className="text-sm text-destructive">{errors.startDate.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="term-end">Tanggal selesai</Label>
              <Input id="term-end" type="date" {...register('endDate')} />
              {errors.endDate && (
                <p className="text-sm text-destructive">{errors.endDate.message}</p>
              )}
            </div>
          </div>
        </form>

        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="term-form" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Component() {
  const [page, setPage] = useState(1);
  const { data: yearsRes, isLoading, error } = useAcademicYears({ page, pageSize: 20 });
  const activateMutation = useActivateAcademicYear();
  const deleteMutation = useDeleteAcademicYear();

  const [yearSheetOpen, setYearSheetOpen] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [deletingYear, setDeletingYear] = useState<AcademicYear | null>(null);

  const [termSheetOpen, setTermSheetOpen] = useState(false);
  const [termYear, setTermYear] = useState<AcademicYear | null>(null);
  const [editingTerm, setEditingTerm] = useState<Term | null>(null);

  const years = yearsRes?.data ?? [];
  const meta = yearsRes?.meta ?? { page: 1, pageSize: 20, total: 0 };

  const handleActivate = (year: AcademicYear) => {
    activateMutation.mutate(year.id, {
      onSuccess: () => toast.success(`Tahun ajaran ${year.name} diaktifkan`),
      onError: (err) => toast.error(err.message),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tahun ajaran"
        description="Atur tahun ajaran aktif dan pembagian semester"
        actions={
          <Button
            type="button"
            onClick={() => {
              setEditingYear(null);
              setYearSheetOpen(true);
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            Tambah tahun ajaran
          </Button>
        }
      />

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : years.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Belum ada tahun ajaran. Tambahkan tahun ajaran pertama untuk mulai mengatur kelas.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {years.map((y) => (
            <Card key={y.id}>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Calendar className="size-4 text-primary" aria-hidden="true" />
                    <span>{y.name}</span>
                    {y.isActive && <Badge variant="secondary">Aktif</Badge>}
                  </CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatDateId(y.startDate)} – {formatDateId(y.endDate)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!y.isActive && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={activateMutation.isPending}
                      onClick={() => handleActivate(y)}
                    >
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      Aktifkan
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingYear(y);
                      setYearSheetOpen(true);
                    }}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Ubah
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTermYear(y);
                      setEditingTerm(null);
                      setTermSheetOpen(true);
                    }}
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Semester
                  </Button>
                  {!y.isActive && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setDeletingYear(y)}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Hapus
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {(y.terms ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">Belum ada semester.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(y.terms ?? []).map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-2 rounded-md border bg-muted/20 px-3 py-2 text-sm"
                      >
                        <div>
                          <div className="font-medium">{t.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatDateId(t.startDate)} – {formatDateId(t.endDate)}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setTermYear(y);
                            setEditingTerm(t);
                            setTermSheetOpen(true);
                          }}
                        >
                          Ubah
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          {meta.total > meta.pageSize && (
            <PaginationBar
              page={meta.page}
              pageSize={meta.pageSize}
              total={meta.total}
              onPageChange={setPage}
            />
          )}
        </div>
      )}

      <AcademicYearFormSheet
        open={yearSheetOpen}
        onOpenChange={setYearSheetOpen}
        year={editingYear}
      />
      <TermFormSheet
        open={termSheetOpen}
        onOpenChange={setTermSheetOpen}
        academicYear={termYear}
        term={editingTerm}
      />

      <Dialog open={!!deletingYear} onOpenChange={(o) => !o && setDeletingYear(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus tahun ajaran</DialogTitle>
            <DialogDescription>
              Tahun ajaran <strong>{deletingYear?.name}</strong> dan daftar semesternya akan dihapus
              permanen. Tahun ajaran yang masih memiliki kelas, siswa, tarif, atau data SPMB tidak
              dapat dihapus.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingYear(null)}
              disabled={deleteMutation.isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending || !deletingYear}
              onClick={() => {
                if (!deletingYear) return;
                deleteMutation.mutate(deletingYear.id, {
                  onSuccess: () => {
                    toast.success(`Tahun ajaran ${deletingYear.name} dihapus`);
                    setDeletingYear(null);
                  },
                  onError: (err) => toast.error(err.message),
                });
              }}
            >
              {deleteMutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Hapus tahun ajaran
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
