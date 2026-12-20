import { SearchableSelect } from '@/components/searchable-select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { type BlogCategory } from '../types';
import { NONE } from '@/lib/select-values';

export function PostDetailsCard({
  categories,
  categoryId,
  excerpt,
  setCategoryId,
  setExcerpt,
  setSlug,
  slug,
}: {
  categories: BlogCategory[];
  categoryId: string;
  excerpt: string;
  setCategoryId: React.Dispatch<React.SetStateAction<string>>;
  setExcerpt: React.Dispatch<React.SetStateAction<string>>;
  setSlug: React.Dispatch<React.SetStateAction<string>>;
  slug: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Detail &amp; Kategori</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="post-cat">Kategori</Label>
          <SearchableSelect
            id="post-cat"
            value={categoryId}
            onValueChange={setCategoryId}
            options={[
              { value: NONE, label: 'Tanpa kategori' },
              ...categories.map((c) => ({
                value: c.id,
                label: c.name,
              })),
            ]}
            placeholder="Pilih kategori"
            searchPlaceholder="Cari kategori..."
            emptyMessage="Kategori tidak ditemukan."
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="post-slug">Slug URL (opsional)</Label>
          <Input
            id="post-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Otomatis dari judul"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="post-excerpt">Ringkasan singkat</Label>
          <Textarea
            id="post-excerpt"
            rows={3}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Ringkasan 1–2 kalimat yang tampil di kartu daftar berita"
          />
        </div>
      </CardContent>
    </Card>
  );
}
