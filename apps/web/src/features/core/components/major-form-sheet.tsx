import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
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
import { useCreateMajor, useUpdateMajor } from '../hooks';
import type { Major } from '../types';

const majorSchema = z.object({
  code: z.string().trim().min(1, 'Kode jurusan wajib diisi').max(20, 'Maksimal 20 karakter'),
  name: z.string().trim().min(1, 'Nama jurusan wajib diisi').max(100, 'Maksimal 100 karakter'),
});

type MajorFormValues = z.infer<typeof majorSchema>;

export function MajorFormSheet({
  open,
  onOpenChange,
  major,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  major: Major | null;
}) {
  const terms = useInstitutionTerms();
  const isEdit = !!major;
  const createMutation = useCreateMajor();
  const updateMutation = useUpdateMajor();
  const mutation = isEdit ? updateMutation : createMutation;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MajorFormValues>({
    resolver: zodResolver(majorSchema),
    defaultValues: { code: '', name: '' },
  });

  useEffect(() => {
    if (!open) return;
    createMutation.reset();
    updateMutation.reset();
    reset(major ? { code: major.code, name: major.name } : { code: '', name: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, major, reset]);

  const onSubmit = (values: MajorFormValues) => {
    if (isEdit && major) {
      updateMutation.mutate(
        { id: major.id, ...values },
        {
          onSuccess: () => {
            toast.success(`${terms.major} berhasil diperbarui`);
            onOpenChange(false);
          },
        },
      );
      return;
    }
    createMutation.mutate(values, {
      onSuccess: () => {
        toast.success(`${terms.major} baru berhasil ditambahkan`);
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Ubah ${terms.major.toLowerCase()}` : `Tambah ${terms.major.toLowerCase()}`}
          </DialogTitle>
          <DialogDescription>Contoh: AKL — Akuntansi dan Keuangan Lembaga.</DialogDescription>
        </DialogHeader>

        <form
          id="major-form"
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
            <Label htmlFor="major-code">Kode</Label>
            <Input id="major-code" placeholder="Contoh: AKL" {...register('code')} />
            {errors.code && <p className="text-sm text-destructive">{errors.code.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="major-name">Nama {terms.major.toLowerCase()}</Label>
            <Input
              id="major-name"
              placeholder="Contoh: Akuntansi dan Keuangan Lembaga"
              {...register('name')}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
        </form>

        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="major-form" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
