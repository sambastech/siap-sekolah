import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { z } from 'zod';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api';
import {
  PASSWORD_HINT,
  PASSWORD_MIN_LENGTH,
  PASSWORD_PATTERN,
  PASSWORD_RULE_MESSAGE,
} from '@/lib/password';
import { ME_KEY } from '@/lib/query-client';

import { changePassword } from '../api';
import { useLogout } from '../use-logout';
import { useMe } from '../use-me';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi'),
    newPassword: z
      .string()
      .min(PASSWORD_MIN_LENGTH, PASSWORD_RULE_MESSAGE)
      .max(200)
      .regex(PASSWORD_PATTERN, PASSWORD_RULE_MESSAGE),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Konfirmasi kata sandi tidak sama',
  });

type FormValues = z.infer<typeof schema>;
type FieldName = keyof FormValues;

const FIELDS: { name: FieldName; label: string; autoComplete: string }[] = [
  { name: 'currentPassword', label: 'Kata sandi saat ini', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'Kata sandi baru', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Ulangi kata sandi baru', autoComplete: 'new-password' },
];

export function Component() {
  const { data: me } = useMe();
  const forced = me?.mustChangePassword ?? false;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const logout = useLogout();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: (v: FormValues) =>
      changePassword({ currentPassword: v.currentPassword, newPassword: v.newPassword }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ME_KEY });
      toast.success('Kata sandi berhasil diganti. Sesi di perangkat lain telah dikeluarkan.');
      void navigate('/app', { replace: true });
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) return;
      for (const d of error.details ?? []) {
        if (d.field === 'currentPassword' || d.field === 'newPassword') {
          setError(d.field, { message: d.messages[0] });
        }
      }
    },
  });

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-5 bg-[#172554] p-4">
      <Card className="w-full max-w-[420px] border-t-4 border-t-[#fbbf24] [--card-spacing:--spacing(5)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <KeyRound className="size-4" aria-hidden="true" />
            Ganti kata sandi
          </CardTitle>
          <CardDescription>
            {forced
              ? 'Akun Anda memakai kata sandi sementara. Buat kata sandi baru untuk melanjutkan.'
              : `${PASSWORD_HINT.slice(0, -1)}, berbeda dari kata sandi lama, dan tidak memuat nama email.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit((v) => mutation.mutate(v))}
            noValidate
            className="flex flex-col gap-3"
          >
            {mutation.error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{mutation.error.message}</AlertDescription>
              </Alert>
            )}
            {FIELDS.map((f) => (
              <div key={f.name} className="flex flex-col gap-2">
                <Label htmlFor={f.name}>{f.label}</Label>
                <Input
                  id={f.name}
                  type="password"
                  autoComplete={f.autoComplete}
                  className="h-11"
                  aria-invalid={!!errors[f.name]}
                  aria-describedby={errors[f.name] ? `${f.name}-error` : undefined}
                  {...register(f.name)}
                />
                {errors[f.name] && (
                  <p id={`${f.name}-error`} className="text-sm text-destructive">
                    {errors[f.name]?.message}
                  </p>
                )}
              </div>
            ))}
            <Button type="submit" className="h-11 w-full" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {mutation.isPending ? 'Menyimpan...' : 'Simpan kata sandi baru'}
            </Button>
            {forced ? (
              <Button
                type="button"
                variant="ghost"
                className="h-11 w-full"
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
              >
                Keluar
              </Button>
            ) : (
              <Button asChild variant="ghost" className="h-11 w-full">
                <Link to="/app">Batal</Link>
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
