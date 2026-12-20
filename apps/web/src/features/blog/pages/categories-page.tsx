import { AlertCircle, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';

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

import {
  useBlogCategories,
  useCreateBlogCategory,
  useDeleteBlogCategory,
  useUpdateBlogCategory,
} from '../hooks';
import type { BlogCategory } from '../types';

export function Component() {
  const { data: me } = useMe();
  const canManage = (me?.permissions ?? []).includes('blog.category.manage');

  const { data: categories = [], isLoading, isFetching, error, refetch } = useBlogCategories();
  const createMut = useCreateBlogCategory();
  const updateMut = useUpdateBlogCategory();
  const deleteMut = useDeleteBlogCategory();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<BlogCategory | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');

  const openSheet = useCallback(
    (cat: BlogCategory | null) => {
      createMut.reset();
      updateMut.reset();
      setEditing(cat);
      setName(cat?.name ?? '');
      setSlug(cat?.slug ?? '');
      setSheetOpen(true);
    },
    [createMut, updateMut],
  );

  const mut = editing ? updateMut : createMut;

  const columns = useMemo<DataTableColumn<BlogCategory>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama kategori',
        sortValue: (c) => c.name,
        className: 'font-medium',
        hideable: false,
        cell: (c) => c.name,
      },
      {
        id: 'slug',
        header: 'Slug',
        sortValue: (c) => c.slug,
        className: 'font-mono text-xs',
        cell: (c) => c.slug,
      },
      {
        id: 'postCount',
        header: 'Artikel',
        align: 'right',
        sortValue: (c) => c.postCount,
        cell: (c) => <Badge variant="secondary">{c.postCount}</Badge>,
      },
      ...(canManage
        ? [
            {
              id: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              hideable: false,
              cell: (c: BlogCategory) => (
                <RowActions
                  label={c.name}
                  items={[
                    {
                      label: 'Hapus',
                      icon: Trash2,
                      destructive: true,
                      confirm: {
                        title: `Hapus kategori "${c.name}"?`,
                        description: 'Berita di kategori ini tidak ikut terhapus.',
                        confirmLabel: 'Hapus',
                        destructive: true,
                      },
                      onSelect: () =>
                        deleteMut.mutate(c.id, {
                          onSuccess: () => toast.success('Kategori dihapus'),
                          onError: (err) => toast.error(err.message),
                        }),
                    },
                  ]}
                >
                  <RowActionButton icon={Pencil} onClick={() => openSheet(c)}>
                    Ubah
                  </RowActionButton>
                </RowActions>
              ),
            },
          ]
        : []),
    ],
    [canManage, openSheet, deleteMut],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      updateMut.mutate(
        { id: editing.id, name: name.trim(), slug: slug.trim() || undefined },
        {
          onSuccess: () => {
            toast.success('Kategori diperbarui');
            setSheetOpen(false);
          },
        },
      );
      return;
    }
    createMut.mutate(
      { name: name.trim(), slug: slug.trim() || undefined },
      {
        onSuccess: () => {
          toast.success('Kategori ditambahkan');
          setSheetOpen(false);
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kategori berita"
        description="Kelompokkan berita dan informasi website sekolah"
        actions={
          canManage ? (
            <Button type="button" onClick={() => openSheet(null)}>
              <Plus className="size-4" aria-hidden="true" />
              Tambah kategori
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={categories}
            columns={columns}
            getRowId={(c) => c.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            emptyAction={
              canManage ? (
                <Button type="button" size="sm" onClick={() => openSheet(null)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah kategori
                </Button>
              ) : undefined
            }
            emptyMessage="Belum ada kategori berita."
          />
        </CardContent>
      </Card>

      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Ubah kategori' : 'Tambah kategori'}</DialogTitle>
            <DialogDescription>Contoh: Pengumuman, Prestasi, Kegiatan, SPMB.</DialogDescription>
          </DialogHeader>
          <form id="blog-cat-form" onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
            {mut.error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{mut.error.message}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="bc-name">Nama kategori</Label>
              <Input
                id="bc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Pengumuman"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="bc-slug">Slug (opsional)</Label>
              <Input
                id="bc-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="pengumuman"
              />
            </div>
          </form>
          <DialogFooter className="border-t pt-4">
            <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="blog-cat-form" disabled={mut.isPending}>
              {mut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
