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
import { useCreateDiscount, useUpdateDiscount } from '../hooks';
import { DISCOUNT_TYPE_LABELS, type Discount } from '../types';

const discountSchema = z.object({
  name: z.string().trim().min(1, 'Nama diskon wajib diisi').max(100),
  type: z.enum(['PERCENT', 'FIXED']),
  value: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'Nilai harus angka valid'),
  isActive: z.boolean(),
});

export function DiscountSheet({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  item: Discount | null;
}) {
  const isEdit = !!item;
  const createMut = useCreateDiscount();
  const updateMut = useUpdateDiscount();
  const mut = isEdit ? updateMut : createMut;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof discountSchema>>({
    resolver: zodResolver(discountSchema),
    defaultValues: { name: '', type: 'PERCENT', value: '', isActive: true },
  });

  useEffect(() => {
    if (!open) return;
    createMut.reset();
    updateMut.reset();
    reset(
      item
        ? {
            name: item.name,
            type: item.type,
            value: String(Number(item.value)),
            isActive: item.isActive,
          }
        : { name: '', type: 'PERCENT', value: '', isActive: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item, reset]);

  const onSubmit = (v: z.infer<typeof discountSchema>) => {
    if (isEdit && item) {
      updateMut.mutate(
        { id: item.id, ...v },
        {
          onSuccess: () => {
            toast.success('Diskon diperbarui');
            onOpenChange(false);
          },
        },
      );
      return;
    }
    createMut.mutate(v, {
      onSuccess: () => {
        toast.success('Diskon ditambahkan');
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah diskon' : 'Tambah diskon'}</DialogTitle>
          <DialogDescription>Potongan persen atau nominal tetap untuk siswa.</DialogDescription>
        </DialogHeader>
        <form
          id="discount-form"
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
            <Label htmlFor="disc-name">Nama diskon</Label>
            <Input id="disc-name" placeholder="Beasiswa Prestasi" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="disc-type">Tipe</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="disc-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENT">{DISCOUNT_TYPE_LABELS.PERCENT}</SelectItem>
                    <SelectItem value="FIXED">{DISCOUNT_TYPE_LABELS.FIXED}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="disc-value">Nilai</Label>
            <Input
              id="disc-value"
              inputMode="numeric"
              placeholder="25 atau 50000"
              {...register('value')}
            />
            {errors.value && <p className="text-sm text-destructive">{errors.value.message}</p>}
          </div>
        </form>
        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="discount-form" disabled={mut.isPending}>
            {mut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
