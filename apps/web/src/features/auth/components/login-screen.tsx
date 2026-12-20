import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Eye, EyeOff, GraduationCap, Loader2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { z } from 'zod';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getPublicWebsiteHome } from '@/features/blog/api';
import { applySchoolFavicon, usePageSeo } from '@/lib/seo';
import {
  APP_DOMAIN,
  BRAND,
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASSWORD,
  DEMO_MODE,
  getCustomDomainSlug,
} from '@/lib/site-host';

import { resolvePostLoginTarget, useLogin } from '../use-login';
import { useMe } from '../use-me';

const schema = z.object({
  email: z.email('Email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

type FormValues = z.infer<typeof schema>;

export function LoginScreen({ variant }: { variant: 'school' | 'platform' }) {
  const isPlatform = variant === 'platform';
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const schoolParam = isPlatform ? '' : (searchParams.get('school') ?? getCustomDomainSlug() ?? '');
  const { data: me } = useMe();
  const { data: siteHome } = useQuery({
    queryKey: ['public-website-home', schoolParam],
    queryFn: () => getPublicWebsiteHome(schoolParam),
    enabled: schoolParam !== '',
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const brandName = isPlatform
    ? `${BRAND.name} Super Admin`
    : (siteHome?.school.name ?? BRAND.name);
  const brandLogo = siteHome?.school.logoUrl ?? null;
  const subtitle = isPlatform
    ? 'Panel pengelola platform'
    : siteHome
      ? 'Portal Admin & Staf Sekolah'
      : BRAND.shortTagline;

  useEffect(() => {
    applySchoolFavicon(brandLogo);
  }, [brandLogo]);

  usePageSeo({
    title: isPlatform ? `Masuk | ${BRAND.name} Super Admin` : `Masuk | ${brandName}`,
    noIndex: true,
    themeColor: siteHome?.school.primaryColor,
  });

  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const handleFillDemo = () => {
    setValue('email', DEMO_ADMIN_EMAIL, { shouldValidate: true });
    setValue('password', DEMO_ADMIN_PASSWORD, { shouldValidate: true });
  };

  if (me) {
    const target = isPlatform
      ? '/platform'
      : resolvePostLoginTarget(location.state, location.search);
    return <Navigate to={target} replace />;
  }

  const onSubmit = (values: FormValues) => {
    login.mutate(values);
  };

  return (
    <main
      className={`flex min-h-svh flex-col items-center justify-center gap-5 p-4 ${isPlatform ? 'bg-slate-950' : 'bg-[#172554]'}`}
    >
      <div className="flex flex-col items-center gap-2 text-center text-white">
        {brandLogo ? (
          <img
            src={brandLogo}
            alt={brandName}
            className="size-16 rounded-xl bg-white/95 p-1.5 object-contain shadow-sm"
          />
        ) : isPlatform ? (
          <ShieldCheck className="size-14 text-[#fbbf24]" aria-hidden="true" />
        ) : (
          <GraduationCap className="size-14 text-[#fbbf24]" aria-hidden="true" />
        )}
        <h1 className="text-[22px] font-bold">{brandName}</h1>
        <p className={`text-sm ${isPlatform ? 'text-slate-400' : 'text-blue-200'}`}>{subtitle}</p>
      </div>
      <Card className="w-full max-w-[380px] border-t-4 border-t-[#fbbf24] [--card-spacing:--spacing(5)]">
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            {isPlatform ? 'Masuk ke Panel Platform' : 'Masuk ke Portal Admin'}
          </CardTitle>
          <CardDescription>
            {isPlatform
              ? `Khusus akun pengelola ${BRAND.name}`
              : 'Gunakan akun staf atau guru dari sekolah Anda'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3">
            {login.error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{login.error.message}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoFocus
                autoComplete="username"
                inputMode="email"
                placeholder={isPlatform ? `admin@${APP_DOMAIN}` : 'nama@sekolah.sch.id'}
                className="h-11"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email')}
              />
              {errors.email && (
                <p id="email-error" className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Kata sandi</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="h-11 pr-12"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                  {...register('password')}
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
              {errors.password && (
                <p id="password-error" className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>
            <Button type="submit" className="h-11 w-full" disabled={login.isPending}>
              {login.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {login.isPending ? 'Memproses...' : 'Masuk'}
            </Button>
            {DEMO_MODE && !isPlatform && (
              <div className="rounded-lg border border-amber-300/80 bg-amber-50 p-3 text-xs text-amber-950">
                <div className="font-semibold">Mode Demo Publik</div>
                <div className="mt-1 space-y-0.5 font-mono text-[11px] text-amber-900">
                  <div>Email : {DEMO_ADMIN_EMAIL}</div>
                  <div>Sandi : {DEMO_ADMIN_PASSWORD}</div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleFillDemo}
                  className="mt-2.5 h-8 w-full border-amber-400/80 bg-white text-amber-950 hover:bg-amber-100"
                >
                  Isi Otomatis Akun Admin Demo
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
      {!isPlatform && (
        <p className="mt-2 text-center text-sm text-blue-100">
          Siswa atau orang tua?{' '}
          <Link
            to={
              schoolParam
                ? `/portal/login?school=${encodeURIComponent(schoolParam)}`
                : '/portal/login'
            }
            className="font-semibold text-[#fbbf24] underline-offset-4 hover:text-amber-300 hover:underline"
          >
            Masuk ke Portal Siswa
          </Link>
        </p>
      )}
    </main>
  );
}
