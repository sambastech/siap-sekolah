import {
  AlertCircle,
  ArrowLeft,
  Bold,
  Columns2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Quote,
  Save,
  Send,
} from 'lucide-react';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/use-me';

import {
  useBlogCategories,
  useBlogPost,
  useCreateBlogPost,
  usePublishBlogPost,
  useUpdateBlogPost,
} from '../hooks';
import { RichContent } from '../components/rich-content';
import { normalizeImageUrl, type BlogCategory, type BlogPostDetail } from '../types';
import { NONE } from '@/lib/select-values';
import { PostCoverCard } from '../components/post-cover-card';
import { PostDetailsCard } from '../components/post-details-card';

function PostEditorForm({
  existing,
  categories,
  canPublish,
}: {
  existing: BlogPostDetail | undefined;
  categories: BlogCategory[];
  canPublish: boolean;
}) {
  const isEdit = !!existing;
  const navigate = useNavigate();
  const createMut = useCreateBlogPost();
  const updateMut = useUpdateBlogPost();
  const publishMut = usePublishBlogPost();

  const [title, setTitle] = useState(existing?.title ?? '');
  const [slug, setSlug] = useState(existing?.slug ?? '');
  const [categoryId, setCategoryId] = useState(existing?.category?.id ?? NONE);
  const [excerpt, setExcerpt] = useState(existing?.excerpt ?? '');
  const [coverImageUrl, setCoverImageUrl] = useState(existing?.coverImageUrl ?? '');
  const [content, setContent] = useState(existing?.content ?? '');
  const [isPinned, setIsPinned] = useState(existing?.isPinned ?? false);
  const dirty =
    title !== (existing?.title ?? '') ||
    slug !== (existing?.slug ?? '') ||
    categoryId !== (existing?.category?.id ?? NONE) ||
    excerpt !== (existing?.excerpt ?? '') ||
    coverImageUrl !== (existing?.coverImageUrl ?? '') ||
    content !== (existing?.content ?? '') ||
    isPinned !== (existing?.isPinned ?? false);
  const { allowNavigation } = useUnsavedChanges(dirty);

  const [showImageBar, setShowImageBar] = useState(false);
  const [imgUrl, setImgUrl] = useState('');
  const [imgAlt, setImgAlt] = useState('');
  const [showLinkBar, setShowLinkBar] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const busy = createMut.isPending || updateMut.isPending || publishMut.isPending;
  const mutError = createMut.error ?? updateMut.error ?? publishMut.error;

  const insertAtCursor = (before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${before}${placeholder}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = `${content.slice(0, start)}${before}${selected}${after}${content.slice(end)}`;
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const insertLinePrefix = (prefix: string, placeholder: string) => {
    const el = textareaRef.current;
    const needsNewline = el && el.selectionStart > 0 && content[el.selectionStart - 1] !== '\n';
    insertAtCursor(`${needsNewline ? '\n' : ''}${prefix}`, '', placeholder);
  };

  const handleInsertImage = () => {
    const cleanUrl = imgUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(cleanUrl)) {
      toast.error('URL gambar harus diawali http:// atau https://');
      return;
    }
    const alt = imgAlt.trim() || 'Dokumentasi kegiatan';
    insertAtCursor(`\n\n![${alt}](${cleanUrl})\n\n`);
    setImgUrl('');
    setImgAlt('');
    setShowImageBar(false);
  };

  const handleInsertLink = () => {
    const cleanUrl = linkUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(cleanUrl)) {
      toast.error('URL tautan harus diawali http:// atau https://');
      return;
    }
    const label = linkText.trim() || cleanUrl;
    insertAtCursor(`[${label}](${cleanUrl})`);
    setLinkUrl('');
    setLinkText('');
    setShowLinkBar(false);
  };

  const save = async (andPublish: boolean) => {
    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      categoryId: categoryId !== NONE ? categoryId : null,
      excerpt: excerpt.trim() || null,
      coverImageUrl: coverImageUrl.trim() || null,
      content: content.trim(),
      isPinned,
    };

    try {
      const saved =
        isEdit && existing
          ? await updateMut.mutateAsync({ id: existing.id, ...payload })
          : await createMut.mutateAsync(payload);

      if (andPublish && canPublish && saved.status !== 'PUBLISHED') {
        await publishMut.mutateAsync(saved.id);
        toast.success('Berita disimpan dan dipublikasikan');
      } else {
        toast.success(isEdit ? 'Berita berhasil diperbarui' : 'Draft berita berhasil disimpan');
      }
      allowNavigation();
      void navigate('/blog/posts');
    } catch {}
  };

  const previewCover = normalizeImageUrl(coverImageUrl);

  const editorToolbar = (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1 rounded-t-lg border bg-muted/40 p-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          title="Subjudul (H2)"
          onClick={() => insertLinePrefix('## ', 'Subjudul')}
        >
          <Heading2 className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          title="Sub-subjudul (H3)"
          onClick={() => insertLinePrefix('### ', 'Bagian')}
        >
          <Heading3 className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          title="Tebal"
          onClick={() => insertAtCursor('**', '**', 'teks tebal')}
        >
          <Bold className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          title="Miring"
          onClick={() => insertAtCursor('*', '*', 'teks miring')}
        >
          <Italic className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          title="Daftar poin"
          onClick={() => insertLinePrefix('- ', 'Poin daftar')}
        >
          <List className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          title="Daftar bernomor"
          onClick={() => insertLinePrefix('1. ', 'Langkah pertama')}
        >
          <ListOrdered className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2"
          title="Kutipan"
          onClick={() => insertLinePrefix('> ', 'Kutipan penting')}
        >
          <Quote className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant={showLinkBar ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 px-2"
          title="Sisipkan tautan"
          onClick={() => {
            setShowLinkBar((v) => !v);
            setShowImageBar(false);
          }}
        >
          <Link2 className="size-4" aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant={showImageBar ? 'secondary' : 'ghost'}
          size="sm"
          className="h-8 gap-1 px-2.5 text-xs"
          title="Sisipkan gambar via URL / Google Drive"
          onClick={() => {
            setShowImageBar((v) => !v);
            setShowLinkBar(false);
          }}
        >
          <ImagePlus className="size-4" aria-hidden="true" />
          Gambar URL
        </Button>
      </div>

      {showImageBar && (
        <div className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/20 p-3 sm:grid-cols-12">
          <Input
            className="sm:col-span-6"
            value={imgUrl}
            onChange={(e) => setImgUrl(e.target.value)}
            placeholder="URL gambar / link Google Drive publik (https://...)"
          />
          <Input
            className="sm:col-span-4"
            value={imgAlt}
            onChange={(e) => setImgAlt(e.target.value)}
            placeholder="Keterangan gambar (opsional)"
          />
          <Button type="button" size="sm" className="sm:col-span-2" onClick={handleInsertImage}>
            Sisipkan
          </Button>
        </div>
      )}

      {showLinkBar && (
        <div className="grid grid-cols-1 gap-2 rounded-lg border bg-muted/20 p-3 sm:grid-cols-12">
          <Input
            className="sm:col-span-4"
            value={linkText}
            onChange={(e) => setLinkText(e.target.value)}
            placeholder="Teks tautan"
          />
          <Input
            className="sm:col-span-6"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
          />
          <Button type="button" size="sm" className="sm:col-span-2" onClick={handleInsertLink}>
            Sisipkan
          </Button>
        </div>
      )}
    </div>
  );

  const previewBox = (
    <div className="min-h-[460px] rounded-lg border bg-card p-6">
      <h2 className="text-2xl font-bold tracking-tight text-foreground">
        {title || '(Tanpa judul)'}
      </h2>
      {excerpt && <p className="mt-2 text-sm text-muted-foreground">{excerpt}</p>}
      {previewCover && (
        <div className="mt-4 overflow-hidden rounded-lg border">
          <img
            src={previewCover}
            alt={title || 'Gambar sampul'}
            className="max-h-72 w-full object-cover"
          />
        </div>
      )}
      <div className="mt-5 border-t pt-5">
        {content.trim() ? (
          <RichContent content={content} />
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada isi berita.</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 max-md:pb-20">
      {mutError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{mutError.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <CardContent className="flex flex-col gap-5 pt-6 max-md:pt-0">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="post-title">Judul berita</Label>
              <Input
                id="post-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Jadwal Penilaian Akhir Semester Ganjil 2026/2027"
                className="h-11 text-base font-medium"
              />
            </div>

            <Tabs defaultValue="write" className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <TabsList>
                  <TabsTrigger value="write">Editor konten</TabsTrigger>
                  <TabsTrigger value="split" className="hidden gap-1.5 lg:inline-flex">
                    <Columns2 className="size-3.5" aria-hidden="true" />
                    Berdampingan
                  </TabsTrigger>
                  <TabsTrigger value="preview">Pratinjau</TabsTrigger>
                </TabsList>
                <span className="text-xs text-muted-foreground">{content.length} karakter</span>
              </div>

              <TabsContent value="write" className="mt-0 flex flex-col gap-2">
                {editorToolbar}
                <Textarea
                  ref={textareaRef}
                  rows={20}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Tulis isi berita lengkap di sini... Mendukung subjudul (##), tebal (**teks**), miring (*teks*), daftar (-), kutipan (>), tautan, dan gambar via URL/Google Drive."
                  className="min-h-[460px] max-md:min-h-[320px] resize-y font-mono text-base leading-relaxed md:text-sm"
                />
              </TabsContent>

              <TabsContent value="split" className="mt-0 flex flex-col gap-2">
                {editorToolbar}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <Textarea
                    ref={textareaRef}
                    rows={20}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Tulis isi berita di kiri, pratinjau langsung tampil di kanan..."
                    className="min-h-[460px] resize-y font-mono text-base leading-relaxed md:text-sm"
                  />
                  <div className="max-h-[600px] overflow-y-auto">{previewBox}</div>
                </div>
              </TabsContent>

              <TabsContent value="preview" className="mt-0">
                {previewBox}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5 xl:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Publikasi</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <label className="flex items-start gap-2.5 text-sm">
                <Checkbox
                  checked={isPinned}
                  onCheckedChange={(c) => setIsPinned(c === true)}
                  className="mt-0.5"
                />
                <span>
                  <span className="font-medium text-foreground">Sematkan (Pin)</span>
                  <span className="block text-xs text-muted-foreground">
                    Tampilkan di bagian Pengumuman Penting beranda website.
                  </span>
                </span>
              </label>

              <div className="flex flex-col gap-2 border-t pt-4 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:flex-row max-md:border-t max-md:bg-background/95 max-md:p-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:backdrop-blur max-md:[&>*]:flex-1">
                {canPublish && (
                  <Button
                    type="button"
                    className="w-full"
                    disabled={busy || !title.trim() || !content.trim()}
                    onClick={() => void save(true)}
                  >
                    {busy ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="size-4" aria-hidden="true" />
                    )}
                    Simpan &amp; Terbitkan
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={busy || !title.trim() || !content.trim()}
                  onClick={() => void save(false)}
                >
                  {busy ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="size-4" aria-hidden="true" />
                  )}
                  Simpan draft
                </Button>
              </div>
            </CardContent>
          </Card>

          <PostDetailsCard
            categories={categories}
            categoryId={categoryId}
            excerpt={excerpt}
            setCategoryId={setCategoryId}
            setExcerpt={setExcerpt}
            setSlug={setSlug}
            slug={slug}
          />

          <PostCoverCard
            coverImageUrl={coverImageUrl}
            previewCover={previewCover}
            setCoverImageUrl={setCoverImageUrl}
          />
        </div>
      </div>
    </div>
  );
}

export function Component() {
  const { id } = useParams();
  const isEdit = !!id;
  const { data: me } = useMe();
  const canPublish = (me?.permissions ?? []).includes('blog.post.publish');

  const { data: existing, isLoading } = useBlogPost(id);
  const { data: categories = [] } = useBlogCategories();

  if (isEdit && isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/blog/posts">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke daftar berita
          </Link>
        </Button>
      </div>

      <PageHeader
        title={isEdit ? 'Ubah berita' : 'Tulis berita baru'}
        description="Tulis informasi, pengumuman, atau prestasi sekolah dengan editor konten dan dukungan URL gambar / Google Drive"
      />

      <PostEditorForm
        key={existing?.id ?? 'new'}
        existing={existing}
        categories={categories}
        canPublish={canPublish}
      />
    </div>
  );
}
