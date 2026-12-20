import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateFeeType, useUpdateFeeType } from '../hooks';
import { RECURRENCE_LABELS, type FeeType } from '../types';

const feeTypeSchema = z.object({
  code: z.string().trim().min(1, 'Kode wajib diisi').max(30),
  name: z.string().trim().min(1, 'Nama wajib diisi').max(100),
  recurrence: z.enum(['MONTHLY', 'SEMESTER', 'ONCE']),
  isActive: z.boolean(),
});

export function FeeTypeSheet({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  item: FeeType | null;
}) {
  const isEdit = !!item;
  const createMut = useCreateFeeType();
  const updateMut = useUpdateFeeType();
  const mut = isEdit ? updateMut : createMut;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof feeTypeSchema>>({
    resolver: zodResolver(feeTypeSchema),
    defaultValues: { code: '', name: '', recurrence: 'MONTHLY', isActive: true },
  });

  useEffect(() => {
    if (!open) return;
    createMut.reset();
    updateMut.reset();
    reset(
      item
        ? { code: item.code, name: item.name, recurrence: item.recurrence, isActive: item.isActive }
        : { code: '', name: '', recurrence: 'MONTHLY', isActive: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item, reset]);

  const onSubmit = (v: z.infer<typeof feeTypeSchema>) => {
    if (isEdit && item) {
      updateMut.mutate(
        { id: item.id, ...v },
        {
          onSuccess: () => {
            toast.success('Jenis biaya diperbarui');
            onOpenChange(false);
          },
        },
      );
      return;
    }
    createMut.mutate(v, {
      onSuccess: () => {
        toast.success('Jenis biaya ditambahkan');
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah jenis biaya' : 'Tambah jenis biaya'}</DialogTitle>
          <DialogDescription>Contoh: SPP (Bulanan), UANG_GEDUNG (Sekali bayar).</DialogDescription>
        </DialogHeader>
        <form
          id="fee-type-form"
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
            <Label htmlFor="ft-code">Kode</Label>
            <Input id="ft-code" placeholder="SPP" {...register('code')} />
            {errors.code && <p className="text-sm text-destructive">{errors.code.message}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="ft-name">Nama biaya</Label>
            <Input id="ft-name" placeholder="SPP Bulanan" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="ft-rec">Periode tagih</Label>
            <Controller
              control={control}
              name="recurrence"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="ft-rec" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(['MONTHLY', 'SEMESTER', 'ONCE'] as const).map((r) => (
                      <SelectItem key={r} value={r}>
                        {RECURRENCE_LABELS[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          {isEdit && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="ft-active">Status</Label>
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <Select
                    value={field.value ? 'true' : 'false'}
                    onValueChange={(val) => field.onChange(val === 'true')}
                  >
                    <SelectTrigger id="ft-active" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Aktif</SelectItem>
                      <SelectItem value="false">Nonaktif</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}
        </form>
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="fee-type-form" disabled={mut.isPending}>
            {mut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
