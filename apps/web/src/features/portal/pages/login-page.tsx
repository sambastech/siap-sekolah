import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, GraduationCap, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getPublicWebsiteHome } from '@/features/blog/api';
import { ApiError } from '@/lib/api';
import { applySchoolFavicon, usePageSeo } from '@/lib/seo';
import { DEMO_MODE } from '@/lib/site-host';

import { portalKeys, portalLogin } from '../api';

export function Component() {
  const [searchParams] = useSearchParams();
  const schoolParam = searchParams.get('school') ?? '';
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: siteHome } = useQuery({
    queryKey: ['public-website-home', schoolParam],
    queryFn: () => getPublicWebsiteHome(schoolParam),
    enabled: schoolParam !== '',
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const schoolName = siteHome?.school.name ?? 'Portal Siswa';
  const schoolLogo = siteHome?.school.logoUrl ?? null;

  useEffect(() => {
    applySchoolFavicon(schoolLogo);
  }, [schoolLogo]);

  usePageSeo({
    title: siteHome ? `Portal Siswa — ${siteHome.school.name}` : 'Portal Siswa',
    noIndex: true,
    themeColor: siteHome?.school.primaryColor,
  });

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [schoolSlug, setSchoolSlug] = useState('');
  const [needsSchoolSlug, setNeedsSchoolSlug] = useState(false);

  const loginMut = useMutation({
    mutationFn: () =>
      portalLogin({
        identifier,
        password,
        ...(schoolSlug.trim() || schoolParam
          ? { schoolSlug: schoolSlug.trim() || schoolParam }
          : {}),
      }),
    onSuccess: (profile) => {
      qc.setQueryData(portalKeys.me, profile);
      void navigate(profile.mustChangePassword ? '/portal/change-password' : '/portal', {
        replace: true,
      });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'MULTIPLE_SCHOOLS_MATCH') {
        setNeedsSchoolSlug(true);
      }
    },
  });

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 p-4">
      <div className="flex w-full max-w-sm flex-col gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          {schoolLogo ? (
            <img
              src={schoolLogo}
              alt={schoolName}
              className="size-14 rounded-xl bg-background p-1.5 object-contain shadow-xs ring-1 ring-border"
            />
          ) : (
            <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <GraduationCap className="size-6" aria-hidden="true" />
            </div>
          )}
          {siteHome && <div className="text-base font-semibold">{siteHome.school.name}</div>}
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Portal Siswa</CardTitle>
            <CardDescription>
              Masuk dengan NISN atau NIS untuk memantau tagihan SPP dan kehadiran sekolah.
            </CardDescription>
            {DEMO_MODE && (
              <div className="mt-2 rounded-lg border border-amber-300/80 bg-amber-50 p-2.5 text-xs text-amber-950">
                <div className="font-semibold">Akun Portal Siswa Demo</div>
                <div className="mt-0.5 font-mono text-[11px] text-amber-900">
                  NIS: 260001 · Sandi: Demo12345!
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIdentifier('260001');
                    setPassword('Demo12345!');
                  }}
                  className="mt-2 h-8 w-full border-amber-400/80 bg-white text-amber-950 hover:bg-amber-100"
                >
                  Isi Otomatis Akun Siswa Demo
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            <form
              className="flex flex-col gap-3.5"
              onSubmit={(e) => {
                e.preventDefault();
                loginMut.mutate();
              }}
            >
              {loginMut.error && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertDescription>{loginMut.error.message}</AlertDescription>
                </Alert>
              )}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="portal-idf">NISN atau NIS</Label>
                <Input
                  id="portal-idf"
                  autoFocus
                  required
                  autoComplete="username"
                  inputMode="numeric"
                  placeholder="Contoh: 0091234567"
                  className="h-11"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="portal-pass">Kata sandi</Label>
                <div className="relative">
                  <Input
                    id="portal-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    className="h-11 pr-12"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {needsSchoolSlug && (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="portal-slug">Kode Sekolah</Label>
                  <Input
                    id="portal-slug"
                    required
                    placeholder="contoh: sman-1-nusantara"
                    className="h-11"
                    value={schoolSlug}
                    onChange={(e) => setSchoolSlug(e.target.value)}
                  />
                </div>
              )}

              <Button type="submit" className="mt-1 h-11 w-full" disabled={loginMut.isPending}>
                {loginMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                {loginMut.isPending ? 'Memproses...' : 'Masuk'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Guru atau staf sekolah?{' '}
          <Link
            to={schoolParam ? `/login?school=${encodeURIComponent(schoolParam)}` : '/login'}
            className="font-medium text-primary hover:underline"
          >
            Masuk ke Portal Admin
          </Link>
        </p>
      </div>
    </main>
  );
}
