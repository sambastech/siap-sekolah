import { zodResolver } from '@hookform/resolvers/zod';
import { useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { FilterBar, SearchFilter } from '@/components/filter-bar';
import { AlertCircle, Loader2, Pencil, Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { useCreateGuardian, useGuardians, useUpdateGuardian } from '../hooks';
import { RELATION_LABELS, type Guardian } from '../types';

const guardianSchema = z.object({
  name: z.string().trim().min(1, 'Nama wali wajib diisi').max(150, 'Maksimal 150 karakter'),
  phone: z.string().trim().max(30, 'Maksimal 30 karakter').optional(),
  email: z
    .string()
    .trim()
    .max(150, 'Maksimal 150 karakter')
    .refine((v) => v === '' || z.email().safeParse(v).success, 'Format email tidak valid')
    .optional(),
});

type GuardianFormValues = z.infer<typeof guardianSchema>;

function GuardianFormSheet({
  open,
  onOpenChange,
  guardian,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guardian: Guardian | null;
}) {
  const isEdit = !!guardian;
  const createMutation = useCreateGuardian();
  const updateMutation = useUpdateGuardian();
  const mutation = isEdit ? updateMutation : createMutation;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GuardianFormValues>({
    resolver: zodResolver(guardianSchema),
    defaultValues: { name: '', phone: '', email: '' },
  });

  useEffect(() => {
    if (!open) return;
    createMutation.reset();
    updateMutation.reset();
    reset(
      guardian
        ? {
            name: guardian.name,
            phone: guardian.phone ?? '',
            email: guardian.email ?? '',
          }
        : { name: '', phone: '', email: '' },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, guardian, reset]);

  const onSubmit = (values: GuardianFormValues) => {
    const payload = {
      name: values.name,
      phone: values.phone ? values.phone : null,
      email: values.email ? values.email : null,
    };
    if (isEdit && guardian) {
      updateMutation.mutate(
        { id: guardian.id, ...payload },
        {
          onSuccess: () => {
            toast.success('Data wali murid berhasil diperbarui');
            onOpenChange(false);
          },
        },
      );
      return;
    }
    createMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Wali murid baru berhasil ditambahkan');
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Ubah wali murid' : 'Tambah wali murid'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Perbarui nama dan kontak wali murid.'
              : 'Tambahkan data orang tua atau wali siswa.'}
          </DialogDescription>
        </DialogHeader>

        <form
          id="guardian-form"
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
            <Label htmlFor="guardian-name">Nama lengkap</Label>
            <Input id="guardian-name" placeholder="Nama orang tua / wali" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="guardian-phone">Nomor HP (opsional)</Label>
            <Input
              id="guardian-phone"
              type="tel"
              inputMode="tel"
              placeholder="0812xxxxxxxx"
              {...register('phone')}
            />
            {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="guardian-email">Email (opsional)</Label>
            <Input
              id="guardian-email"
              type="email"
              placeholder="wali@contoh.id"
              {...register('email')}
            />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>
        </form>

        <DialogFooter className="border-t pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="submit" form="guardian-form" disabled={mutation.isPending}>
            {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Component() {
  const { data: me } = useMe();
  const canUpdate = (me?.permissions ?? []).includes('core.student.update');

  const [search, setSearch] = useUrlSearch();
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingGuardian, setEditingGuardian] = useState<Guardian | null>(null);

  const {
    data: guardiansRes,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGuardians({
    page,
    pageSize,
    search: debouncedSearch || undefined,
  });

  const guardians = guardiansRes?.data ?? [];
  const meta = guardiansRes?.meta ?? { page: 1, pageSize, total: 0 };
  const hasActiveFilters = !!debouncedSearch;

  const resetFilters = () => {
    setSearch('');
    setPage(1);
  };

  const columns = useMemo<DataTableColumn<Guardian>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama',
        sortValue: (g) => g.name,
        className: 'font-medium',
        hideable: false,
        cell: (g) => g.name,
      },
      {
        id: 'phone',
        header: 'Nomor HP',
        sortValue: (g) => g.phone ?? '',
        cell: (g) => g.phone ?? '—',
      },
      {
        id: 'email',
        mobile: 'full',
        header: 'Email',
        sortValue: (g) => g.email ?? '',
        cell: (g) => g.email ?? '—',
      },
      {
        id: 'students',
        mobile: 'full',
        header: 'Siswa tertaut',
        cell: (g) =>
          g.students.length === 0 ? (
            <span className="text-muted-foreground">—</span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {g.students.map((s) => (
                <Badge key={s.id} variant="outline">
                  {s.name} ({RELATION_LABELS[s.relation]})
                </Badge>
              ))}
            </div>
          ),
      },
      ...(canUpdate
        ? [
            {
              id: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              hideable: false,
              cell: (g: Guardian) => (
                <RowActions label={g.name}>
                  <RowActionButton
                    icon={Pencil}
                    onClick={() => {
                      setEditingGuardian(g);
                      setSheetOpen(true);
                    }}
                  >
                    Ubah
                  </RowActionButton>
                </RowActions>
              ),
            },
          ]
        : []),
    ],
    [canUpdate],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Wali murid"
        description="Data orang tua dan wali siswa"
        actions={
          canUpdate ? (
            <Button
              type="button"
              onClick={() => {
                setEditingGuardian(null);
                setSheetOpen(true);
              }}
            >
              <Plus className="size-4" aria-hidden="true" />
              Tambah wali
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={guardians}
            columns={columns}
            getRowId={(g) => g.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
            emptyAction={
              canUpdate ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setEditingGuardian(null);
                    setSheetOpen(true);
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah wali
                </Button>
              ) : undefined
            }
            emptyMessage="Belum ada data wali murid."
            emptyFilteredMessage="Tidak ada wali murid yang sesuai dengan pencarian."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="guardians-search"
                  label="Cari wali murid"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama, nomor HP, atau email"
                />
              </FilterBar>
            }
            renderMobileCard={(g) => (
              <div className="flex items-start justify-between gap-3 rounded-lg border p-3.5">
                <div className="min-w-0">
                  <div className="font-semibold">{g.name}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {[g.phone, g.email].filter(Boolean).join(' · ') || 'Tanpa kontak'}
                  </div>
                  {g.students.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {g.students.map((s) => (
                        <Badge key={s.id} variant="outline">
                          {s.name} ({RELATION_LABELS[s.relation]})
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                {canUpdate && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingGuardian(g);
                      setSheetOpen(true);
                    }}
                  >
                    Ubah
                  </Button>
                )}
              </div>
            )}
            pagination={{
              page: meta.page,
              pageSize: meta.pageSize,
              total: meta.total,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
          />
        </CardContent>
      </Card>

      <GuardianFormSheet open={sheetOpen} onOpenChange={setSheetOpen} guardian={editingGuardian} />
    </div>
  );
}
