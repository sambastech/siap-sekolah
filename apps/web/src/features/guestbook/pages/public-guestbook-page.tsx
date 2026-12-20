import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Loader2, NotebookPen } from 'lucide-react';
import { useState } from 'react';

import { ErrorView } from '@/components/error-view';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useSiteSlug } from '@/features/blog/use-site-slug';
import { ApiError } from '@/lib/api';

import { getPublicInfo, publicCheckIn } from '../api';

const EMPTY = {
  name: '',
  institution: '',
  phone: '',
  purpose: '',
  meetWith: '',
  visitorCount: '1',
};

export function Component() {
  const schoolSlug = useSiteSlug();
  const info = useQuery({
    queryKey: ['public-guestbook', schoolSlug],
    queryFn: () => getPublicInfo(schoolSlug),
    retry: false,
  });
  const [form, setForm] = useState(EMPTY);
  const [website, setWebsite] = useState('');
  const submit = useMutation({
    mutationFn: () =>
      publicCheckIn(schoolSlug, {
        name: form.name.trim(),
        institution: form.institution.trim() || undefined,
        phone: form.phone.trim() || undefined,
        purpose: form.purpose.trim(),
        meetWith: form.meetWith.trim() || undefined,
        visitorCount: Number(form.visitorCount) || 1,
        website: website || undefined,
      }),
  });

  if (info.isLoading) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-4 px-4 py-10">
        <Skeleton className="h-10 w-60" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }
  if (info.error instanceof ApiError && info.error.status === 404) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-muted/30 px-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="items-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <NotebookPen className="size-6" aria-hidden="true" />
            </span>
            <CardTitle className="mt-2">Buku tamu online belum tersedia</CardTitle>
            <CardDescription>{info.error.message}</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Silakan melapor langsung ke petugas atau pos keamanan sekolah.
          </CardContent>
        </Card>
      </main>
    );
  }
  if (info.error || !info.data) {
    return (
      <ErrorView
        code={info.error instanceof ApiError ? String(info.error.status) : '404'}
        fullScreen
      />
    );
  }

  const { school, welcomeMessage } = info.data;
  const set =
    (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="min-h-dvh bg-muted/40 px-4 py-8">
      <div className="mx-auto flex max-w-lg flex-col gap-6">
        <div className="flex items-center gap-3">
          {school.logoUrl ? (
            <img src={school.logoUrl} alt="" className="size-12 rounded-xl object-contain" />
          ) : (
            <span className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <NotebookPen className="size-6" aria-hidden="true" />
            </span>
          )}
          <div>
            <div className="text-sm text-muted-foreground">Buku tamu</div>
            <h1 className="text-xl font-bold tracking-tight">{school.name}</h1>
          </div>
        </div>
        {submit.isSuccess ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <CheckCircle2 className="size-12 text-emerald-600" aria-hidden="true" />
              <div className="text-lg font-semibold">Terima kasih, {submit.data.name}</div>
              <p className="text-sm text-muted-foreground">
                Kunjungan Anda sudah tercatat. Silakan menunggu petugas.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setForm(EMPTY);
                  submit.reset();
                }}
              >
                Isi untuk tamu lain
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Isi data kunjungan</CardTitle>
              <CardDescription>{welcomeMessage}</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                className="flex flex-col gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit.mutate();
                }}
              >
                {submit.error && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertDescription>{submit.error.message}</AlertDescription>
                  </Alert>
                )}
                <div className="flex flex-col gap-2">
                  <Label htmlFor="g-name">Nama lengkap</Label>
                  <Input
                    id="g-name"
                    value={form.name}
                    onChange={set('name')}
                    maxLength={120}
                    required
                    autoComplete="name"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="g-inst">Instansi / asal (opsional)</Label>
                    <Input
                      id="g-inst"
                      value={form.institution}
                      onChange={set('institution')}
                      maxLength={150}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="g-phone">No. HP (opsional)</Label>
                    <Input
                      id="g-phone"
                      value={form.phone}
                      onChange={set('phone')}
                      inputMode="tel"
                      maxLength={20}
                      autoComplete="tel"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="g-purpose">Keperluan</Label>
                  <Textarea
                    id="g-purpose"
                    value={form.purpose}
                    onChange={set('purpose')}
                    maxLength={300}
                    required
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="g-meet">Ingin bertemu (opsional)</Label>
                    <Input
                      id="g-meet"
                      value={form.meetWith}
                      onChange={set('meetWith')}
                      maxLength={120}
                      placeholder="Nama guru atau bagian"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="g-count">Jumlah orang</Label>
                    <Input
                      id="g-count"
                      value={form.visitorCount}
                      onChange={set('visitorCount')}
                      inputMode="numeric"
                      maxLength={3}
                    />
                  </div>
                </div>
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={!form.name.trim() || !form.purpose.trim() || submit.isPending}
                >
                  {submit.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                  Kirim
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
