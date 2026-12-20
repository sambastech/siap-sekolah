import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorText } from '@/lib/error-text';
import { usePageSeo } from '@/lib/seo';
import { BRAND } from '@/lib/site-host';

import { saApi } from '../sa-api';
import type { SaProfile } from '../sa-types';

export function SaLoginPage({ saPath }: { saPath: string }) {
  usePageSeo({
    title: `Masuk Super Admin | ${BRAND.name}`,
    noIndex: true,
  });

  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loginMutation = useMutation({
    mutationFn: (payload: { email: string; password: string; totpCode?: string }) =>
      saApi.post<{ superAdmin: SaProfile }>(saPath, '/auth/login', payload),
    onSuccess: (res) => {
      qc.setQueryData(['sa', saPath, 'me'], res.superAdmin);
      toast.success(`Selamat datang, ${res.superAdmin.name}`);
    },
    onError: (err) => {
      setErrorMsg(errorText(err, 'Email, kata sandi, atau kode 2FA tidak valid'));
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanEmail = email.trim().toLowerCase();
    const cleanTotp = totpCode.replace(/\s+/g, '');
    if (!cleanEmail || !password) {
      setErrorMsg('Email dan kata sandi wajib diisi');
      return;
    }
    loginMutation.mutate({
      email: cleanEmail,
      password,
      ...(cleanTotp ? { totpCode: cleanTotp } : {}),
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0f172a] via-[#131d3b] to-[#172554] p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg ring-1 ring-indigo-400/40">
            <ShieldCheck className="size-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight text-white">{BRAND.name}</h1>
          <p className="mt-1 text-xs text-indigo-200/80">
            Panel Operasional SaaS Terbatas (Akses Terproteksi 2FA)
          </p>
        </div>

        <Card className="border-slate-200/90 bg-white shadow-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg text-slate-900">Masuk Super Admin</CardTitle>
            <CardDescription>
              Masukkan kredensial internal beserta kode 6 digit Authenticator Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <Alert variant="destructive" className="border-rose-200 bg-rose-50">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{errorMsg}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="sa-email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="sa-email"
                    type="email"
                    autoComplete="username"
                    placeholder="admin@sambastech.web.id"
                    className="pl-9"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sa-password">Kata Sandi</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="sa-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi"
                    className="pl-9"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sa-totp">Kode 2FA TOTP (6 Digit)</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="sa-totp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    placeholder="123456"
                    className="pl-9 font-mono tracking-widest"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Buka aplikasi Authenticator (Google Authenticator / Authy / 1Password).
                </p>
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full bg-indigo-600 text-white hover:bg-indigo-700"
              >
                {loginMutation.isPending ? 'Memverifikasi...' : 'Masuk ke Panel'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
