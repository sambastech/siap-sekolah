import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  isValidPassword,
  PASSWORD_HINT,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RULE_MESSAGE,
} from '@/lib/password';

import { portalChangePassword, portalKeys, type PortalProfile } from '../api';
import { softCard } from '../styles';

export function Component() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [cached] = useState(() => qc.getQueryData<PortalProfile>(portalKeys.me));
  const forced = cached?.mustChangePassword ?? true;

  const mut = useMutation({
    mutationFn: () => portalChangePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      qc.setQueryData<PortalProfile>(portalKeys.me, (old) =>
        old ? { ...old, mustChangePassword: false } : old,
      );
      void qc.invalidateQueries({ queryKey: ['portal'] });
      toast.success('Kata sandi berhasil diperbarui');
      void navigate('/portal', { replace: true });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!isValidPassword(newPassword)) {
      setLocalError(PASSWORD_RULE_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setLocalError('Konfirmasi kata sandi tidak cocok');
      return;
    }
    mut.mutate();
  };

  const errMsg = localError ?? mut.error?.message;

  return (
    <div className="flex min-h-dvh items-center justify-center bg-linear-to-b from-primary/6 to-muted/40 p-4">
      <Card className={`${softCard} w-full max-w-sm rounded-3xl py-6`}>
        <CardHeader className="px-6">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-primary/8 text-primary">
            <KeyRound className="size-5" aria-hidden="true" />
          </div>
          <CardTitle className="text-lg font-semibold">
            {forced ? 'Buat Kata Sandi Baru' : 'Ganti Kata Sandi'}
          </CardTitle>
          <CardDescription className="leading-relaxed">
            {forced
              ? 'Demi keamanan, ganti kata sandi sementara sebelum menggunakan Portal Siswa.'
              : 'Masukkan kata sandi lama, lalu buat kata sandi baru.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6">
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            {errMsg && (
              <Alert variant="destructive" className="rounded-xl">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{errMsg}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-cur">Kata sandi saat ini</Label>
              <Input
                id="p-cur"
                type="password"
                autoComplete="current-password"
                required
                className="h-11 rounded-xl"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-new">Kata sandi baru</Label>
              <Input
                id="p-new"
                type="password"
                autoComplete="new-password"
                required
                minLength={PASSWORD_MIN_LENGTH}
                className="h-11 rounded-xl"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">{PASSWORD_HINT}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="p-conf">Ulangi kata sandi baru</Label>
              <Input
                id="p-conf"
                type="password"
                autoComplete="new-password"
                required
                minLength={PASSWORD_MIN_LENGTH}
                className="h-11 rounded-xl"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="mt-1 h-11 w-full rounded-xl" disabled={mut.isPending}>
              {mut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan Kata Sandi
            </Button>
            {!forced && (
              <Button asChild variant="ghost" className="h-10 w-full rounded-xl">
                <Link to="/portal/profile">Batal</Link>
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
